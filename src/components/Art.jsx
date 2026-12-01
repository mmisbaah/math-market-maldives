import React, { useState } from 'react';
import { artUrl, hasArt, squareSources } from '../art';

// Below this size a render turns to mush; the emoji stays crisp.
export const MIN_RENDER_PX = 32;

/**
 * A rendered image with the fallback chain WebP -> PNG -> emoji.
 * kind: product | stall | track | character | badge. `extra` picks the
 * expression for characters and the tier for badges.
 */
export function Art({ kind, id, extra, emoji, size = 48, label, className = '', eager = false }) {
  const [failed, setFailed] = useState(false);
  const src = squareSources(kind, id, extra);
  const usable = src && hasArt(kind, id) && !failed && size >= MIN_RENDER_PX;
  if (!usable) {
    return <span className={`art-emoji ${className}`} style={{ fontSize: Math.round(size * 0.78), width: size, height: size }}
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>{emoji}</span>;
  }
  const srcSet = src.sizes.map((s) => `${artUrl(`${src.stem}-${s}.webp`)} ${s}w`).join(', ');
  return <picture className={`art-pic ${className}`} style={{ width: size, height: size }}>
    <source type="image/webp" srcSet={srcSet} sizes={`${size}px`} />
    <img src={artUrl(src.png || `${src.stem}-${src.sizes[src.sizes.length - 1]}.webp`)} width={size} height={size}
      alt={label || ''} aria-hidden={label ? undefined : true} loading={eager ? 'eager' : 'lazy'} decoding="async"
      onError={() => setFailed(true)} draggable="false" />
  </picture>;
}

export default Art;
