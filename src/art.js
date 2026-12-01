// URLs for the rendered art, from the manifest finalize.py writes. Everything
// here answers "is there a render?" first: if not, callers show the emoji.
import M from './art-manifest.json';
import { BADGE_TIERS } from './art-catalog.js';

export const ART = M;
const V = `?v=${M.version}`;
const BASE = `${import.meta.env?.BASE_URL ?? '/'}art/`;
export const artUrl = (rel) => `${BASE}${rel}${V}`;

const lists = {
  product: M.products, stall: M.stallIcons, track: M.trackIcons, character: M.characters, badge: M.badges,
};
export const hasArt = (kind, id) => Boolean(lists[kind]?.includes(id));

// Square art: sizes shipped and the 128 px PNG fallback where one exists.
export const squareSources = (kind, id, extra = '') => {
  if (kind === 'product') return { sizes: [64, 128, 256], stem: `products/${id}`, png: `products/${id}-128.png` };
  if (kind === 'stall') return { sizes: [64, 128], stem: `icons/stall-${id}`, png: `icons/stall-${id}-128.png` };
  if (kind === 'track') return { sizes: [64, 128], stem: `icons/track-${id}`, png: `icons/track-${id}-128.png` };
  if (kind === 'character') return { sizes: [128, 256], stem: `characters/${id}-${extra || 'neutral'}`, png: extra === 'neutral' || !extra ? `characters/${id}-neutral-128.png` : null };
  if (kind === 'badge') return { sizes: [64, 128], stem: `badges/${id}-${extra || 'bronze'}`, png: null };
  return null;
};

export const stallUrl = (shopId, w = 960) => artUrl(`stalls/${shopId}-${w}.webp`);
export const layerUrl = (uid, w = 960) => artUrl(`layers/${uid}-${w}.webp`);
export const backdropUrl = (theme, shape) => artUrl(`backdrops/${theme}-${shape}.webp`);
export const homeUrl = (w) => artUrl(`home/island-${w}.webp`);
export const coinUrl = (id, s = 192) => artUrl(`money/${id}-${s}.webp`);
export const noteUrl = (id, w = 384) => artUrl(`money/${id}-${w}.webp`);
export const scaleUrl = (part, s = 768) => artUrl(`scale/${part}-${s}.webp`);
export const sliceUrl = (fruit, n, i) => artUrl(`slices/${fruit}-${n}-${i}.webp`);
export const boardUrl = () => artUrl('slices/board.webp');
export const trayUrl = (s = 256) => artUrl(`trays/tray-${s}.webp`);
export const basketUrl = (f, s = 256) => artUrl(`basket/${f}-${s}.webp`);
export const effectUrl = (name) => artUrl(`effects/${name}.webp`);

export const badgeTier = (count) => {
  let tier = null;
  for (const t of BADGE_TIERS) if (count >= t.at) tier = t.id;
  return tier;
};

export const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
