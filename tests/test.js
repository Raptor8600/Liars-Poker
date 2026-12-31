// Run: node tests/test.js
const assert = require('assert'), LP = require('../engine.js');
let n = 0; const t = (name, f) => { f(); n++; console.log('ok  ' + name); };
const bill = s => [...s].map(Number);
const bills = ['66612345', '61111111', '22222222', '33333333', '44444444'].map(bill); // four 6s

t('higher bids: same count of a higher digit, or more of any digit', () => {
    const b = { q: 3, d: 6 };
    for (const d of [7, 8, 9]) assert(LP.beats({ q: 3, d }, b));
    for (const d of [0, 1, 5, 6]) assert(!LP.beats({ q: 3, d }, b));
    assert(LP.beats({ q: 4, d: 5 }, b)); assert(LP.beats({ q: 4, d: 0 }, b)); assert(!LP.beats({ q: 2, d: 9 }, b));
});
t('play goes clockwise; count needs every other player; a raise resets challenges', () => {
    const h = new LP.Hand(bills, 0, false);
    assert.throws(() => h.challenge(0)); h.makeBid(0, 3, 6);
    assert.throws(() => h.challenge(2)); h.challenge(1); h.challenge(2); h.challenge(3);
    assert.strictEqual(h.phase, 'turn'); h.makeBid(4, 4, 6);
    for (const p of [0, 1, 2]) h.challenge(p);
    assert.strictEqual(h.phase, 'turn'); h.challenge(3); assert.strictEqual(h.phase, 'done');
    const r = h.settle(10); // exactly four 6s: "at least" makes it good
    assert.deepStrictEqual([r.total, r.good, r.pay], [4, true, [-10, -10, -10, -10, 40]]);
});
t('a missed bid pays every opponent', () => {
    const h = new LP.Hand(bills, 0, false); h.makeBid(0, 5, 6); [1, 2, 3, 4].forEach(p => h.challenge(p));
    assert.deepStrictEqual(h.settle(1).pay, [-4, 1, 1, 1, 1]);
});
t('rebid rule: one rebid, then the count', () => {
    const h = new LP.Hand(bills, 0, true); h.makeBid(0, 3, 6); [1, 2, 3, 4].forEach(p => h.challenge(p));
    assert.strictEqual(h.phase, 'rebid'); assert.throws(() => h.makeBid(0, 3, 5));
    h.makeBid(0, 4, 6); assert.strictEqual(h.turn, 1); [1, 2, 3, 4].forEach(p => h.challenge(p));
    assert.strictEqual(h.phase, 'done');
});
t('odds match the binomial formula and a simulation', () => {
    assert(Math.abs(LP.atLeast(32, 3) - 0.6333) < 0.001, LP.atLeast(32, 3));
    const rng = LP.mulberry32(1); let hit = 0; const N = 200000;
    for (let i = 0; i < N; i++) { let c = 0; for (let k = 0; k < 32; k++) if (rng() < 0.1) c++; if (c >= 3) hit++; }
    assert(Math.abs(hit / N - LP.atLeast(32, 3)) < 0.005);
});

console.log(n + ' rule tests passed');
