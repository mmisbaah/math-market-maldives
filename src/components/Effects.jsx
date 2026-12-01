import React, { useEffect, useState } from 'react';
import { ART, effectUrl, prefersReducedMotion } from '../art';

/** A burst of gold coins, played once each time `play` changes to a new value. */
export function CoinBurst({ play }) {
  const [shown, setShown] = useState(null);
  useEffect(() => {
    if (!play || !ART.effects.coins || prefersReducedMotion()) return undefined;
    setShown(play);
    const t = setTimeout(() => setShown(null), 1000);
    return () => clearTimeout(t);
  }, [play]);
  if (!shown) return null;
  return <span key={shown} className="coin-burst" aria-hidden="true" style={{ backgroundImage: `url("${effectUrl('coins')}")`, '--frames': ART.effects.coins }} />;
}

/** The toy dhoni sailing across while the next customer arrives. */
export function DhoniSail({ play }) {
  const [shown, setShown] = useState(null);
  useEffect(() => {
    if (!play || !ART.effects.dhoni || prefersReducedMotion()) return undefined;
    setShown(play);
    const t = setTimeout(() => setShown(null), 2200);
    return () => clearTimeout(t);
  }, [play]);
  if (!shown) return null;
  return <span key={shown} className="dhoni-sail" aria-hidden="true"><span style={{ backgroundImage: `url("${effectUrl('dhoni')}")`, '--frames': ART.effects.dhoni }} /></span>;
}
