// The arithmetic behind the hands-on helpers, kept apart from the React so it
// can be tested on its own (tests/manipulatives.test.mjs).
import { MONEY } from './art-catalog.js';

export const DENOMINATIONS = [...MONEY.notes, ...MONEY.coins].sort((a, b) => b.value - a.value);
const byId = Object.fromEntries(DENOMINATIONS.map((d) => [d.id, d]));
const cents = (v) => Math.round(v * 100);

/** Sum of the money in the tray, exact to the laari. */
export const drawerTotal = (ids) => ids.reduce((sum, id) => sum + cents(byId[id]?.value ?? 0), 0) / 100;

/** How the counted change compares with what is owed. */
export function changeFeedback(total, owed) {
  const d = cents(total) - cents(owed);
  if (d === 0) return { status: 'exact', diff: 0 };
  return { status: d > 0 ? 'over' : 'under', diff: Math.abs(d) / 100 };
}

/** The notes the customer could have paid with: only what is worth less than it goes in the drawer. */
export const drawerChoices = (paid) => DENOMINATIONS.filter((d) => d.value < paid);

/** The fewest notes and coins that make an amount (what a cashier would hand over). */
export function fewestPieces(amount) {
  let left = cents(amount);
  const out = [];
  for (const d of DENOMINATIONS) {
    while (left >= cents(d.value)) { out.push(d.id); left -= cents(d.value); }
  }
  return left === 0 ? out : null;
}

/** Needle angle for a reading, clamped to the dial. */
export const needleAngle = (kg, degPerKg, maxKg) => Math.max(0, Math.min(maxKg, kg)) * degPerKg;

/**
 * Which of n equal slices a point is on, counting clockwise from 12 o'clock.
 * (x, y) and the centre are in the same screen units, y growing downwards.
 */
export function sliceAt(x, y, cx, cy, n, radius = Infinity) {
  const dx = x - cx;
  const dy = cy - y;
  if (Math.hypot(dx, dy) > radius) return -1;
  let a = Math.atan2(dx, dy);
  if (a < 0) a += 2 * Math.PI;
  return Math.min(n - 1, Math.floor(a / (2 * Math.PI / n)));
}

/** Where a slice's middle is, as a unit vector (for lifting it and labelling it). */
export const sliceMid = (i, n) => {
  const a = (2 * Math.PI * (i + 0.5)) / n;
  return { x: Math.sin(a), y: -Math.cos(a) };
};

/** Fill mode: one more item in tray i. */
export const addToTray = (trays, i) => trays.map((c, k) => (k === i ? c + 1 : c));
/** Fill mode: one more item in every tray. */
export const addToEach = (trays) => trays.map((c) => c + 1);
/** Share mode: deal one round from the pile, one to each tray, while it lasts. */
export function dealRound(trays, pile) {
  const next = [...trays];
  let left = pile;
  for (let i = 0; i < next.length && left > 0; i++) { next[i] += 1; left -= 1; }
  return { trays: next, pile: left };
}
export const trayTotal = (trays) => trays.reduce((a, b) => a + b, 0);
/** Every tray holds the same, and the pile is empty: the fair share is found. */
export const fairShare = (trays, pile) => (pile === 0 && trays.length && trays.every((c) => c === trays[0]) ? trays[0] : null);

/** Which fruit a fraction is cut from: watermelon halves, quarters and eighths; papaya thirds and fifths. */
export const fractionFruit = (den) => (den % 2 === 0 ? 'watermelon' : 'papaya');

/** Basket picture for how full the order is (0 empty .. states-1 heaped). */
export const basketState = (count, target, states = 5) => (count <= 0 ? 0 : Math.min(states - 1, Math.ceil((count / Math.max(1, target)) * (states - 1))));
