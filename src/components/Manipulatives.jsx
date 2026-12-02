import React, { useMemo, useRef, useState } from 'react';
import { ART, coinUrl, noteUrl, scaleUrl, sliceUrl, boardUrl, trayUrl } from '../art';
import { fill } from '../i18n';
import Art from './Art';
import {
  DENOMINATIONS, drawerTotal, changeFeedback, drawerChoices, needleAngle, sliceAt, sliceMid,
  addToTray, addToEach, dealRound, trayTotal, fairShare, fractionFruit,
} from '../manipulatives';

const fmt = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(2));

function Money({ id, size = 'md' }) {
  const d = DENOMINATIONS.find((x) => x.id === id);
  const coin = id.startsWith('c');
  const has = coin ? ART.coins.includes(id) : ART.notes.includes(id);
  const label = coin ? `${d.label} ${d.unit}` : `${d.value} MVR`;
  if (!has) return <span className={`money-fallback ${coin ? 'is-coin' : 'is-note'} size-${size}`} style={{ '--money': d.color }}>{label}</span>;
  return <img className={`money ${coin ? 'is-coin' : 'is-note'} size-${size}`} src={coin ? coinUrl(id, size === 'lg' ? 192 : 96) : noteUrl(id, size === 'lg' ? 384 : 192)}
    alt={label} draggable="false" loading="lazy" decoding="async" />;
}

/** Count change out of a drawer of play money; the total adds up as you go. */
export function CashDrawer({ price, paid, tr, onExact, onMiss }) {
  const [tray, setTray] = useState([]);
  const owed = paid - price;
  const total = drawerTotal(tray);
  const choices = drawerChoices(paid);
  const paidNote = DENOMINATIONS.find((d) => !d.id.startsWith('c') && d.value === paid);
  const give = () => {
    const fb = changeFeedback(total, owed);
    if (fb.status === 'exact') onExact(total);
    else onMiss(fill(tr(fb.status === 'over' ? 'tooMuch' : 'tooLittle'), { n: fmt(fb.diff) }));
  };
  return <div className="manip cash-drawer">
    <div className="drawer-top" data-paid={paid} data-price={price}>
      <div><span className="manip-label">{tr('drawerPaid')}</span>{paidNote ? <Money id={paidNote.id} size="lg" /> : <strong>{paid} MVR</strong>}</div>
      <div className="drawer-price"><span className="manip-label">{tr('drawerPrice')}</span><strong>{fmt(price)} MVR</strong></div>
    </div>
    <p className="manip-lead">{tr('tapMoney')}</p>
    <div className="drawer-bins" role="group" aria-label={tr('drawerTitle')}>
      {choices.map((d) => <button key={d.id} type="button" className="drawer-bin" onClick={() => setTray((t) => [...t, d.id])}
        aria-label={`+ ${d.id.startsWith('c') ? `${d.label} ${d.unit}` : `${d.value} MVR`}`}><Money id={d.id} /></button>)}
    </div>
    <div className="drawer-tray" aria-live="polite">
      <div className="drawer-tray-head"><span className="manip-label">{tr('drawerChange')}</span><strong className="drawer-total">{fmt(total)} MVR</strong></div>
      {/* identical pieces stack up with a count, so the tray never outgrows its box */}
      <div className="drawer-pieces">
        {DENOMINATIONS.filter((d) => tray.includes(d.id)).map((d) => {
          const n = tray.filter((x) => x === d.id).length;
          return <button key={d.id} type="button" className="drawer-piece" onClick={() => setTray((t) => { const i = t.lastIndexOf(d.id); return t.filter((_, k) => k !== i); })}
            aria-label={`${tr('remove')} ${d.id}`}><Money id={d.id} size="sm" />{n > 1 && <span className="drawer-n">×{n}</span>}</button>;
        })}
      </div>
    </div>
    <div className="manip-actions">
      <button type="button" className="manip-btn ghost" onClick={() => setTray([])} disabled={!tray.length}>{tr('clearTray')}</button>
      <button type="button" className="manip-btn primary" onClick={give} disabled={!tray.length}>{tr('giveChange')}</button>
    </div>
  </div>;
}

/** Put produce on the pan a kilo at a time; the needle swings to the reading. */
export function MarketScale({ kg: target, rate, item, tr, localName }) {
  const [kg, setKg] = useState(0);
  const meta = ART.scale;
  if (!meta) {
    return <div className="manip"><p className="manip-lead">{tr('reading')} <strong>{kg} kg</strong></p>
      <div className="manip-actions"><button type="button" className="manip-btn" onClick={() => setKg((k) => Math.max(0, k - 1))}>{tr('removeKg')}</button>
        <button type="button" className="manip-btn primary" onClick={() => setKg((k) => Math.min(10, k + 1))}>{tr('addKg')}</button></div></div>;
  }
  const angle = needleAngle(kg, meta.degPerKg, meta.maxKg);
  return <div className="manip market-scale">
    <div className="manip-stage"><div className="scale-stage">
      <img className="scale-body" src={scaleUrl('body', 768)} alt="" draggable="false" />
      <img className="scale-needle" src={scaleUrl('needle', 768)} alt="" draggable="false"
        style={{ transformOrigin: `${meta.pivot[0] * 100}% ${meta.pivot[1] * 100}%`, transform: `rotate(${angle}deg)` }} />
      <div className="scale-pan" style={{ left: `${meta.pan[0] * 100}%`, top: `${meta.pan[1] * 100}%` }}>
        {Array.from({ length: kg }).map((_, i) => <span key={i} className="scale-item" style={{ '--i': i }}><Art kind="product" id={item.id} emoji={item.icon} size={40} /></span>)}
      </div>
      <span className="scale-sticker">{fmt(rate)} MVR <small>{tr('perKg')}</small></span>
    </div></div>
    <p className="manip-lead" aria-live="polite">{tr('reading')} <strong>{kg} kg</strong>{kg > 0 && <> · {kg} × {fmt(rate)} MVR</>}</p>
    <div className="manip-actions">
      <button type="button" className="manip-btn ghost" onClick={() => setKg((k) => Math.max(0, k - 1))} disabled={kg === 0}>{tr('removeKg')}</button>
      <button type="button" className="manip-btn primary" onClick={() => setKg((k) => Math.min(meta.maxKg, k + 1))} disabled={kg >= meta.maxKg}>{tr('addKg')}</button>
    </div>
  </div>;
}

/** A fruit cut into equal slices; tap slices to choose them, then share the units out. */
export function SliceBoard({ num, den, total, tr, onUse }) {
  const fruit = fractionFruit(den);
  const has = ART.slices?.[fruit]?.includes(den);
  const [chosen, setChosen] = useState([]);
  const [shared, setShared] = useState(false);
  const ref = useRef(null);
  const each = total / den;
  const toggle = (i) => setChosen((c) => (c.includes(i) ? c.filter((x) => x !== i) : [...c, i]));
  const onBoard = (e) => {
    const r = ref.current.getBoundingClientRect();
    const i = sliceAt(e.clientX, e.clientY, r.left + r.width / 2, r.top + r.height / 2, den, r.width * 0.42);
    if (i >= 0) toggle(i);
  };
  return <div className="manip slice-board">
    <p className="manip-lead">{tr('slicesLead')}</p>
 {has ? <div className="manip-stage"><div ref={ref} className="slice-stage" onClick={onBoard} role="group" aria-label={tr('slicesTitle')}>
      <img className="slice-board-img" src={boardUrl()} alt="" draggable="false" />
      {Array.from({ length: den }).map((_, i) => {
        const m = sliceMid(i, den);
        const on = chosen.includes(i);
        return <img key={i} className={`slice ${on ? 'is-chosen' : ''}`} src={sliceUrl(fruit, den, i)} alt="" draggable="false"
          style={{ transform: on ? `translate(${m.x * 6}%, ${m.y * 6}%)` : undefined }} />;
      })}
      {shared && Array.from({ length: den }).map((_, i) => {
        const m = sliceMid(i, den);
        return <span key={`n${i}`} className="slice-count" style={{ left: `${50 + m.x * 25}%`, top: `${50 + m.y * 25}%` }}>{each}</span>;
      })}
      {/* keyboard and screen-reader access to each slice */}
      <div className="sr-only">{Array.from({ length: den }).map((_, i) => <button key={i} type="button" onClick={(e) => { e.stopPropagation(); toggle(i); }} aria-pressed={chosen.includes(i)}>{i + 1}/{den}</button>)}</div>
    </div></div> : <div className="slice-fallback">{Array.from({ length: den }).map((_, i) => <button key={i} type="button" className={chosen.includes(i) ? 'is-chosen' : ''} onClick={() => toggle(i)}>{i + 1}</button>)}</div>}
    <p className="manip-lead" aria-live="polite"><strong>{chosen.length} / {den}</strong> {tr('slicesChosen')}{shared && <> · {each} {tr('eachSlice')}</>}</p>
    <div className="manip-actions">
      <button type="button" className="manip-btn ghost" onClick={() => setShared(true)} disabled={shared}>{fill(tr('shareUnits'), { n: total })}</button>
      <button type="button" className="manip-btn primary" onClick={() => onUse(each * chosen.length)} disabled={!shared || chosen.length !== num}>{tr('useAnswer')}</button>
    </div>
  </div>;
}

/** Trays for equal groups: fill them up (multiplying) or deal a pile out (dividing). */
export function ShareTrays({ mode, groups, per, total, item, tr, onUse }) {
  const shown = Math.min(groups, 9);
  const [trays, setTrays] = useState(() => Array(shown).fill(0));
  const [pile, setPile] = useState(mode === 'share' ? total : 0);
  const reset = () => { setTrays(Array(shown).fill(0)); setPile(mode === 'share' ? total : 0); };
  const share = fairShare(trays, pile);
  const sum = trayTotal(trays);
  return <div className="manip share-trays">
    <p className="manip-lead">{tr(mode === 'share' ? 'shareLead' : 'fillLead')}</p>
    {mode === 'share' && <p className="tray-pile" aria-live="polite"><Art kind="product" id={item.id} emoji={item.icon} size={36} /> <strong>{pile}</strong> {tr('pileLeft')}</p>}
    <div className="manip-stage"><div className="tray-grid" style={{ '--cols': Math.min(shown, shown > 4 ? Math.ceil(shown / 2) : shown), '--rows': shown > 4 ? 2 : 1 }}>
      {trays.map((c, i) => <button key={i} type="button" className="tray" disabled={mode === 'share'} onClick={() => setTrays((t) => addToTray(t, i))}
        style={ART.tray ? { backgroundImage: `url("${trayUrl(256)}")` } : undefined} aria-label={`${i + 1}: ${c}`}>
        <span className="tray-items">{Array.from({ length: Math.min(c, 8) }).map((_, k) => <span key={k} className="tray-item" style={{ '--k': k, '--n': Math.min(c, 8) }}><Art kind="product" id={item.id} emoji={item.icon} size={32} /></span>)}</span>
        <span className="tray-count">{c}</span>
      </button>)}
    </div></div>
    <p className="manip-lead" aria-live="polite">{mode === 'share'
      ? (share !== null ? <><strong>{share}</strong> {tr('inEach')}</> : <>{tr('inEach')}: {trays.join(' · ')}</>)
      : <>{tr('totalCount')}: <strong>{sum}</strong></>}</p>
    <div className="manip-actions">
      <button type="button" className="manip-btn ghost" onClick={reset}>{tr('startAgain')}</button>
      {mode === 'share'
        ? <button type="button" className="manip-btn" onClick={() => { const r = dealRound(trays, pile); setTrays(r.trays); setPile(r.pile); }} disabled={pile === 0}>{tr('dealRound')}</button>
        : <button type="button" className="manip-btn" onClick={() => setTrays((t) => addToEach(t))}>{tr('addEach')}</button>}
      <button type="button" className="manip-btn primary" onClick={() => onUse(mode === 'share' ? share : sum)} disabled={mode === 'share' ? share === null : sum === 0}>{tr('useAnswer')}</button>
    </div>
  </div>;
}
