import assert from 'node:assert/strict';
import { drawerTotal, changeFeedback, drawerChoices, fewestPieces, needleAngle, sliceAt, sliceMid, addToTray, addToEach, dealRound, trayTotal, fairShare, fractionFruit, basketState } from '../src/manipulatives.js';
import { SHOPS } from '../src/data.js';
import { generateUniqueMission } from '../src/missions.js';

// Cash drawer
assert.equal(drawerTotal(['n50', 'n10', 'c2', 'c2', 'c1']), 65);
assert.equal(drawerTotal(['c25l', 'c25l', 'c50l']), 1);
assert.deepEqual(changeFeedback(60, 60), { status: 'exact', diff: 0 });
assert.deepEqual(changeFeedback(65, 60), { status: 'over', diff: 5 });
assert.deepEqual(changeFeedback(58, 60), { status: 'under', diff: 2 });
assert.deepEqual(changeFeedback(0.75, 1), { status: 'under', diff: 0.25 });
assert.ok(drawerChoices(100).every((d) => d.value < 100));
assert.ok(!drawerChoices(20).some((d) => d.id === 'n50'));
// every change mission can be paid out exactly from the drawer
for (const [track, level] of [['explorer', 4], ['manager', 4]]) {
  for (const shop of Object.values(SHOPS)) {
    for (let c = 0; c < 30; c++) {
      const m = generateUniqueMission(track, level, shop, c, new Set());
      assert.equal(m.params.manipulative, 'drawer');
      const owed = m.params.paid - m.params.price;
      assert.equal(owed, m.expectedNumeric);
      const pieces = fewestPieces(owed);
      assert.ok(pieces, `can't make ${owed}`);
      assert.ok(pieces.every((id) => drawerChoices(m.params.paid).some((d) => d.id === id)), `change for ${owed} uses a note worth the payment`);
      assert.deepEqual(changeFeedback(drawerTotal(pieces), owed).status, 'exact');
    }
  }
}

// Market scale
assert.equal(needleAngle(3, 30, 10), 90);
assert.equal(needleAngle(14, 30, 10), 300);
assert.equal(needleAngle(-1, 30, 10), 0);
for (const shop of Object.values(SHOPS)) {
  for (let c = 0; c < 20; c++) {
    const m = generateUniqueMission('planner', 2, shop, c, new Set());
    assert.equal(m.params.manipulative, 'scale');
    assert.ok(m.params.kg >= 1 && m.params.kg <= 10, `weight ${m.params.kg} kg fits the dial`);
    assert.equal(m.params.kg * m.params.rate, m.expectedNumeric);
  }
}

// Fruit slices: clockwise from 12 o'clock, screen y downwards
assert.equal(sliceAt(100, 0, 100, 100, 4), 0);     // straight up
assert.equal(sliceAt(200, 101, 100, 100, 4), 1);   // just below 3 o'clock
assert.equal(sliceAt(99, 200, 100, 100, 4), 2);    // just left of 6 o'clock
assert.equal(sliceAt(0, 99, 100, 100, 4), 3);      // just above 9 o'clock
assert.equal(sliceAt(130, 40, 100, 100, 8), 0);
assert.equal(sliceAt(300, 300, 100, 100, 4, 50), -1); // off the fruit
for (let n of [2, 3, 4, 5, 8]) {
  for (let i = 0; i < n; i++) {
    const m = sliceMid(i, n);
    assert.equal(sliceAt(100 + 60 * m.x, 100 + 60 * m.y, 100, 100, n), i, `middle of slice ${i}/${n} maps back`);
  }
}
assert.equal(fractionFruit(4), 'watermelon');
assert.equal(fractionFruit(5), 'papaya');
for (const shop of Object.values(SHOPS)) {
  const m = generateUniqueMission('manager', 5, shop, 0, new Set());
  assert.equal(m.params.manipulative, 'slices');
  assert.equal(m.params.total / m.params.den * m.params.num, m.expectedNumeric);
}

// Equal-group trays
assert.deepEqual(addToTray([0, 0, 0], 1), [0, 1, 0]);
assert.deepEqual(addToEach([1, 2, 3]), [2, 3, 4]);
let state = { trays: [0, 0, 0, 0], pile: 10 };
state = dealRound(state.trays, state.pile);
assert.deepEqual(state, { trays: [1, 1, 1, 1], pile: 6 });
state = dealRound(state.trays, state.pile); state = dealRound(state.trays, state.pile);
assert.deepEqual(state, { trays: [3, 3, 2, 2], pile: 0 });
assert.equal(fairShare(state.trays, state.pile), null, 'uneven shares are not a fair share');
for (const shop of Object.values(SHOPS)) {
  const fill = generateUniqueMission('manager', 2, shop, 0, new Set());
  let trays = Array(fill.params.groups).fill(0);
  for (let k = 0; k < fill.params.per; k++) trays = addToEach(trays);
  assert.equal(trayTotal(trays), fill.expectedNumeric);
  const share = generateUniqueMission('manager', 3, shop, 0, new Set());
  let s = { trays: Array(share.params.groups).fill(0), pile: share.params.total };
  while (s.pile > 0) s = dealRound(s.trays, s.pile);
  assert.equal(fairShare(s.trays, s.pile), share.expectedNumeric);
}

// Basket fill
assert.equal(basketState(0, 6), 0);
assert.equal(basketState(6, 6), 4);
assert.equal(basketState(9, 6), 4);
assert.ok(basketState(1, 8) >= 1);

console.log('Manipulatives: cash drawer, scale, slices, trays and basket checks passed.');
