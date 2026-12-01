/**
 * Deploy dist/ to the Cloudflare Pages project, serving files from a D1
 * database. The same idea as pages-kv-deploy.mjs, for when KV's free daily
 * write allowance (1,000 writes, shared across the account) is used up: D1's
 * free tier allows 100,000 row writes a day.
 *
 *   npm run build && NODE_USE_ENV_PROXY=1 node tools/pages-d1-deploy.mjs [preview|main]
 *
 * Files are stored once per content hash (a file that hasn't changed since an
 * earlier deploy costs nothing), base64-encoded and split into chunks under
 * D1's row limits. The deployment is a small `_worker.js` with the route table
 * (path -> hash, type) built in; it reads a file's chunks from D1 and serves
 * them with the right type and caching. Old files stay in the database, so a
 * rollback to an earlier deployment still finds what it needs.
 *
 * Env: CLOUDFLARE_ACCOUNT_ID, and a Cloudflare API token (injected by the
 * environment's proxy, or CLOUDFLARE_API_TOKEN).
 */
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const DIST = join(ROOT, 'dist');
const PROJECT = 'math-market-atollingo';
const DATABASE = 'math-market-site';
const BRANCH = process.argv[2] || 'preview';
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID;
const API = 'https://api.cloudflare.com/client/v4';
const CHUNK = 300 * 1024; // base64 characters per row
if (!ACCOUNT) throw new Error('CLOUDFLARE_ACCOUNT_ID is not set');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf',
  '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8',
};

async function api(method, path, body, headers = {}) {
  const auth = process.env.CLOUDFLARE_API_TOKEN ? { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` } : {};
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(`${API}${path}`, { method, body, headers: { ...auth, ...headers } });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.success !== false) return j.result;
    if (attempt < 3 && (r.status >= 500 || r.status === 429)) { await new Promise((ok) => setTimeout(ok, 1500 * (attempt + 1))); continue; }
    throw new Error(`${method} ${path} -> ${r.status} ${JSON.stringify(j.errors ?? j)}`);
  }
}
const sql = (db, query, params = []) => api('POST', `/accounts/${ACCOUNT}/d1/database/${db}/query`, JSON.stringify({ sql: query, params }), { 'Content-Type': 'application/json' });

async function walk(dir, out = []) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) await walk(p, out); else out.push(p);
  }
  return out;
}

// ---- 1. the files, each named by its content hash
const files = [];
const whole = createHash('sha1');
for (const f of (await walk(DIST)).sort()) {
  const data = await readFile(f);
  const path = '/' + relative(DIST, f).split('\\').join('/');
  whole.update(path).update(data);
  files.push({ path, data, type: TYPES[extname(f).toLowerCase()] ?? 'application/octet-stream', etag: createHash('sha1').update(data).digest('hex').slice(0, 20) });
}
const BUILD = whole.digest('hex').slice(0, 12);
console.log(`build ${BUILD}: ${files.length} files, ${(files.reduce((n, f) => n + f.data.length, 0) / 1024).toFixed(0)} KB`);

// ---- 2. the database
const dbs = await api('GET', `/accounts/${ACCOUNT}/d1/database?name=${DATABASE}`);
let db = dbs.find((d) => d.name === DATABASE);
if (!db) db = await api('POST', `/accounts/${ACCOUNT}/d1/database`, JSON.stringify({ name: DATABASE }), { 'Content-Type': 'application/json' });
const DB = db.uuid;
await sql(DB, 'CREATE TABLE IF NOT EXISTS blobs (etag TEXT NOT NULL, chunk INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY (etag, chunk))');
await sql(DB, 'CREATE TABLE IF NOT EXISTS blob_meta (etag TEXT PRIMARY KEY, chunks INTEGER NOT NULL, bytes INTEGER NOT NULL)');
const stored = new Set((await sql(DB, 'SELECT etag FROM blob_meta'))[0].results.map((r) => r.etag));
const todo = [...new Map(files.filter((f) => !stored.has(f.etag)).map((f) => [f.etag, f])).values()];
console.log(`${files.length - todo.length} files already stored, ${todo.length} to upload`);

let done = 0;
async function upload(f) {
  const b64 = f.data.toString('base64');
  const n = Math.max(1, Math.ceil(b64.length / CHUNK));
  for (let i = 0; i < n; i++) {
    await sql(DB, 'INSERT OR REPLACE INTO blobs (etag, chunk, data) VALUES (?, ?, ?)', [f.etag, i, b64.slice(i * CHUNK, (i + 1) * CHUNK)]);
  }
  // written last: a file only counts as stored once every chunk is in
  await sql(DB, 'INSERT OR REPLACE INTO blob_meta (etag, chunks, bytes) VALUES (?, ?, ?)', [f.etag, n, f.data.length]);
  done++;
  if (done % 50 === 0) console.log(`  ${done}/${todo.length}`);
}
const queue = [...todo];
await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await upload(queue.shift()); }));
console.log(`uploaded ${done} files to D1 database ${DATABASE}`);

// ---- 3. bind the database to the Pages project (production and preview)
await api('PATCH', `/accounts/${ACCOUNT}/pages/projects/${PROJECT}`, JSON.stringify({
  deployment_configs: {
    production: { d1_databases: { SITEDB: { id: DB } } },
    preview: { d1_databases: { SITEDB: { id: DB } } },
  },
}), { 'Content-Type': 'application/json' });

// ---- 4. a deployment that is only a worker serving this build from D1
const routes = Object.fromEntries(files.map((f) => [f.path, [f.etag, f.type]]));
const worker = `// Generated by tools/pages-d1-deploy.mjs: serves build ${BUILD} from D1.
const ROUTES = ${JSON.stringify(routes)};
const decode = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
    let path = decodeURIComponent(url.pathname);
    if (path.endsWith('/')) path += 'index.html';
    if (!ROUTES[path] && !/\\.[a-z0-9]+$/i.test(path)) path = '/index.html'; // single-page app
    const route = ROUTES[path];
    if (!route) return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    const [tag, type] = route;
    const etag = '"' + tag + '"';
    // Vite fingerprints /assets/*, and art is requested with ?v=<version>:
    // both are that exact content forever. Everything else is checked each load.
    const immutable = path.startsWith('/assets/') || url.searchParams.has('v');
    const headers = {
      'content-type': type,
      'cache-control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
      etag,
      'x-content-type-options': 'nosniff',
    };
    if (request.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers });
    if (request.method === 'HEAD') return new Response(null, { headers });
    const { results } = await env.SITEDB.prepare('SELECT data FROM blobs WHERE etag = ? ORDER BY chunk').bind(tag).all();
    if (!results.length) return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    return new Response(decode(results.map((r) => r.data).join('')), { headers });
  },
};
`;
console.log(`worker: ${(worker.length / 1024).toFixed(0)} KB`);
const form = new FormData();
form.append('manifest', '{}');
form.append('branch', BRANCH);
form.append('_worker.js', new Blob([worker], { type: 'application/javascript+module' }), '_worker.js');
const dep = await api('POST', `/accounts/${ACCOUNT}/pages/projects/${PROJECT}/deployments`, form);
console.log(`deployment ${dep.short_id} (${dep.environment}) ${dep.url}`);
