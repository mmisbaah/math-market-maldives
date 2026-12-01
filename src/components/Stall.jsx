import React, { useState } from 'react';
import { ART, stallUrl, layerUrl } from '../art';
import { SHOP_UPGRADES } from '../data';
import Art from './Art';

/**
 * The player's stall: the rendered stall with every equipped upgrade stacked
 * on top (all rendered from one camera, so any combination lines up), and the
 * shopkeeper standing beside it. Without the renders it falls back to emoji.
 */
export function StallView({ shop, equipped, avatar, mood = 'neutral', label, localUpgrade, compact = false }) {
  const [failed, setFailed] = useState(false);
  const layers = ART.layerOrder.flatMap((type) => SHOP_UPGRADES.filter((u) => u.type === type && equipped[u.type] === u.id && ART.layers.includes(u.id)));
  if (!ART.stalls.includes(shop.id) || failed) {
    return <div className="stall-fallback" aria-label={label}>
      <span className="text-3xl" aria-hidden="true">{avatar.avatar}</span>
      <span className="font-display font-extrabold">{label}</span>
      {SHOP_UPGRADES.filter((u) => equipped[u.type] === u.id).map((u) => <span key={u.id} className="text-2xl" title={localUpgrade?.(u)}>{u.icon}</span>)}
    </div>;
  }
  const w = compact ? 480 : 960;
  return <figure className={`stall-view ${compact ? 'is-compact' : ''}`} aria-label={label}>
    <div className="stall-stack">
      <img className="stall-base" src={stallUrl(shop.id, w)} srcSet={`${stallUrl(shop.id, 480)} 480w, ${stallUrl(shop.id, 960)} 960w`} sizes={compact ? '240px' : '(max-width: 640px) 90vw, 480px'}
        alt="" width="960" height="720" loading="lazy" decoding="async" onError={() => setFailed(true)} />
      {layers.map((u) => <img key={u.id} className="stall-layer" src={layerUrl(u.id, w)} srcSet={`${layerUrl(u.id, 480)} 480w, ${layerUrl(u.id, 960)} 960w`}
        sizes={compact ? '240px' : '(max-width: 640px) 90vw, 480px'} alt="" width="960" height="720" loading="lazy" decoding="async" />)}
    </div>
    <div className="stall-keeper"><Art kind="character" id={avatar.id} extra={mood} emoji={avatar.avatar} size={compact ? 72 : 128} label={avatar.name} /></div>
    {label && <figcaption className="sr-only">{label}</figcaption>}
  </figure>;
}

export default StallView;
