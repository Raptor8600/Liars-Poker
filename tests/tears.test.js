// No Tears: stakes, going all in, records, and traders who notice. Run: node tests/tears.test.js
const assert = require('assert'), C = require('../career.js'), LP = require('../engine.js');
assert.deepStrictEqual([1, 10, 11, 20, 21, 51].map(C.tearsStake), [10, 10, 20, 20, 40, 320]);
console.log('ok  the stake doubles every ten hands');

const rng = LP.mulberry32(9);
for (let i = 0; i < 20000; i++) {
    const by = Math.floor(rng() * 5), good = rng() < 0.5 ? 1 : -1, stake = 10 * 2 ** Math.floor(rng() * 7), cash = 1 + Math.floor(rng() * 900);
    const pay = Array.from({ length: 5 }, (_, j) => (j === by ? 4 : -1) * good * stake), out = LP.cover(pay, by, cash);
    assert.strictEqual(out.reduce((a, b) => a + b), 0); assert(cash + out[0] >= 0);
    assert.strictEqual(Math.abs(out[0]), Math.min(cash, Math.abs(pay[0]))); assert.strictEqual(Math.sign(out[0]), Math.sign(pay[0]));
    out.forEach((x, j) => { assert(Number.isInteger(x)); assert(Math.abs(x) <= Math.abs(pay[j])); });
}
assert.deepStrictEqual(LP.cover([-40, 10, 10, 10, 10], 0, 30), [-30, 8, 8, 7, 7]);
assert.deepStrictEqual(LP.cover([20, -80, 20, 20, 20], 1, 5), [5, -65, 20, 20, 20]);
console.log('ok  you can never lose or win more than you have, and every dollar is accounted for');

let s = C.prepare({ games: 0, best: null });
const ids = l => l.map(b => b.id);
assert.deepStrictEqual(ids(C.endTears(s, 1000, 22, 500)), ['walk']);
s.tears.run = { id: 1 };
assert.deepStrictEqual(ids(C.endTears(s, 0, 50, 500)), ['long']);
assert.deepStrictEqual(s.tears, { best: 1000, hands: 50, played: 2, run: null });
s = C.prepare({ games: 3, best: 800 });
C.addGame(s, C.newGame(), [80, 0, 0, 0, -80], 10, false, null);
C.addGame(s, C.newGame(), [100, 0, 0, 0, -100], 100, false, null);
assert.strictEqual(s.bestStakes, 8); assert.strictEqual(s.best, 800);
console.log('ok  records: best cash, longest sitting, and best game in stakes');

// You hold three 7s, so three 7s is an easy raise over three 3s
const bills = ['77724091', '33380516', '18062945', '66951820', '88164207'].map(b => [...b].map(Number)), press = Array(5).fill(0);
const passUp = () => { const x = new LP.Hand(bills, 1, false); x.makeBid(1, 3, 3); [2, 3, 4, 0].forEach(p => x.challenge(p)); return x; };
const takeIt = () => { const x = new LP.Hand(bills, 1, false); x.makeBid(1, 3, 3); [2, 3, 4].forEach(p => x.challenge(p)); x.makeBid(0, 3, 7); [1, 2, 3, 4].forEach(p => x.challenge(p)); return x; };
for (let i = 0; i < 10; i++) LP.updatePress(press, passUp());
assert(press[0] > LP.PRESS.from, press[0]);
for (let i = 0; i < 6; i++) LP.updatePress(press, takeIt());
assert(press[0] < LP.PRESS.from, press[0]);
console.log('ok  traders notice constant challenging, and forget once you raise');

// Changing seats: you stay put, somebody always moves, and it's the same after a reload
const seat = h => LP.seating(5, h, k => C.seed('seats 7', k)), seen = new Set();
for (let h = 1; h <= 200; h++) { const o = seat(h); assert.strictEqual(o[0], 0); assert.deepStrictEqual(o.slice().sort(), [0, 1, 2, 3, 4]); assert.deepStrictEqual(o, seat(h)); assert.notDeepStrictEqual(o, h > 1 ? seat(h - 1) : [0, 1, 2, 3, 4]); seen.add(o.join('')); }
assert.strictEqual(seen.size, 24);
const h2 = new LP.Hand(bills, 3, false, [0, 2, 4, 1, 3]), went = []; h2.makeBid(3, 3, 3); while (h2.phase !== 'done') { went.push(h2.turn); h2.challenge(h2.turn); }
assert.deepStrictEqual(went, [0, 2, 4, 1]); assert.deepStrictEqual(new LP.Hand(bills, 3, false).order, [0, 1, 2, 3, 4]);
console.log('ok  traders can change seats, and play follows the new order');

// The trust meter: the traders' own score, in words
const deal = (d) => { const x = new LP.Hand(bills, 0, false); x.makeBid(0, 3, d); [1, 2, 3, 4].forEach(p => x.challenge(p)); return x; }, words = []; // you hold three 7s, one 2, and no 5s
let r = [1, 1, 1, 1, 1]; assert.strictEqual(LP.trustOf(1).label, 'No read yet');
for (let i = 0; i < 5; i++) { const was = r[0]; LP.updateRep(r, deal(5)); words.push(LP.trustOf(r[0]).label); assert(/5s with none/.test(LP.trustWhy(deal(5), 0, was, r[0]))); }
assert.deepStrictEqual(words, ['Mixed', 'Doubted', 'Doubted', 'Doubted', 'Known bluffer']);
for (let i = 0; i < 12; i++) { const was = r[0]; LP.updateRep(r, deal(7)); assert(/held what you bid/.test(LP.trustWhy(deal(7), 0, was, r[0]))); } assert.strictEqual(LP.trustOf(r[0]).label, 'Trusted');
{ const was = r[0]; LP.updateRep(r, deal(2)); assert(/only one of the 2s/.test(LP.trustWhy(deal(2), 0, was, r[0]))); }
const L = require('../lesson.js'), told = [1, 1, 1, 1, 1], at = L.hands.map(x => { const h = new LP.Hand(x.bills, x.opener, false); x.beats.forEach(b => { const m = b.ai || b.you; if (m) m.type === 'bid' ? h.makeBid(b.ai ? m.p : 0, m.q, m.d) : h.challenge(b.ai ? m.p : 0); }); LP.updateRep(told, h); return LP.trustOf(told[0]).label; });
assert.deepStrictEqual(at.slice(-2), ['Trusted', 'Mixed']); // what the last walkthrough hand says
console.log('ok  the trust meter follows your bids, and the walkthrough describes it truthfully');
// Three or more digits read as a list with an Oxford comma
{ const x = { log: [5, 7, 8].map(d => ({ type: 'bid', by: 0, d })), bills: [[0, 1, 2, 3, 4, 6, 9, 9]] }; assert(/bid 5s, 7s, and 8s with none/.test(LP.trustWhy(x, 0, 1, 0.9))); }
