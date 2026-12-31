// Daily numbering, streaks, saves, and achievements. Run: node tests/career.test.js
const assert = require('assert'), C = require('../career.js'), LP = require('../engine.js');
const fresh = () => C.prepare({ games: 0, best: null }), g10 = () => Object.assign(C.newGame(), { hands: 10 }), ids = l => l.map(b => b.id);
const play = (s, day, me = 10) => C.addGame(s, g10(), [me, 0, 0, 0, -me], 10, false, day);

assert.strictEqual(C.dayNumber('2026-12-31'), 1); assert.strictEqual(C.dayNumber('2026-12-30'), 1); assert.strictEqual(C.dayNumber('2027-01-01'), 2);
assert.strictEqual(C.dayBefore('2027-01-01'), '2026-12-31'); assert.strictEqual(C.dayBefore('2028-03-01'), '2028-02-29');
// Every day of a year follows the one before, clock changes included
for (let i = 0, k = '2027-01-01'; i < 365; i++) { const [y, m, d] = k.split('-').map(Number), n = C.dayKey(new Date(y, m - 1, d + 1)); assert.strictEqual(C.dayBefore(n), k); assert.strictEqual(C.dayNumber(n), C.dayNumber(k) + 1); k = n; }
console.log('ok  days are numbered and ordered');

const deal = (day, h) => JSON.stringify(Array.from({ length: 5 }, (() => { const r = LP.mulberry32(C.seed(day, h)); return () => LP.dealBill(r); })()));
assert.strictEqual(deal('2027-01-05', 3), deal('2027-01-05', 3));
const all = new Set(); for (let d = 1; d <= 28; d++) for (let h = 1; h <= 10; h++) all.add(deal(`2027-02-${String(d).padStart(2, '0')}`, h)); assert.strictEqual(all.size, 280);
console.log('ok  same deal for the same day and hand, different otherwise');

let s = fresh(); play(s, '2027-01-01'); play(s, '2027-01-02');
assert.strictEqual(C.liveStreak(s.daily, '2027-01-02'), 2); assert.strictEqual(C.liveStreak(s.daily, '2027-01-03'), 2); assert.strictEqual(C.liveStreak(s.daily, '2027-01-04'), 0);
assert.deepStrictEqual(ids(play(s, '2027-01-03')), ['three']);
play(s, '2027-01-05'); assert.strictEqual(s.daily.streak, 1); assert.strictEqual(s.daily.longest, 3);
s = fresh(); let got = []; for (let d = 1; d <= 7; d++) got.push(...ids(play(s, `2027-03-0${d}`))); assert(got.includes('week')); assert.strictEqual(got.filter(x => x === 'three').length, 1);
console.log('ok  streaks grow, survive until the next day ends, and reset');

s = fresh(); assert(!ids(play(s, null, -100)).includes('tears')); assert(ids(play(s, null, -20)).includes('tears'));
s = fresh(); assert(!ids(C.addGame(s, g10(), [20, 20, -20, -20, 0], 10, true, null)).includes('king')); assert(s.badges.head && s.badges.bell);
s = fresh(); C.addGame(s, Object.assign(g10(), { sound: 10 }), [0, 0, 0, 0, 0], 10, false, null); assert(!s.badges.discipline, 'challenging everything is not enough'); C.addGame(s, Object.assign(g10(), { sound: 10, bidsWon: 1 }), [0, 0, 0, 0, 0], 10, false, null); assert(s.badges.discipline && !s.badges.king);
console.log('ok  game achievements');

// Hands, read from real play: bill 0 has no 7s
const bills = ['90318462', '30581426', '60453312', '99214035', '88502713'].map(b => [...b].map(Number));
const run = moves => { const h = new LP.Hand(bills, moves[0][0], false); moves.forEach(([p, q, d]) => q ? h.makeBid(p, q, d) : h.challenge(p)); const r = h.settle(10); return [C.readHand(h.log, h.bid, r.good, LP.handOdds(bills[0], 5, h.bid.q, h.bid.d), (p, d) => LP.countOf(bills[p], d)), r]; };
let [f] = run([[4, 3, 8], [0, 7, 7], [1], [2], [3], [4]]); // called on a wild bluff
assert(f.mine && f.caught && f.lies === 1 && f.landed === 0 && !f.bold && !f.sound);
[f] = run([[4, 3, 8], [0, 5, 7], [1, 8, 7], [2], [3], [4], [0]]); // your jump gets away, Anita is caught with none, you vote last
assert(f.bold && f.landed === 1 && f.liar && f.decided && !f.caught);
[f] = run([[1, 8, 7], [2], [3], [4], [0]]); assert(f.liar && f.decided && f.lies === 0 && f.sound);
[f] = run([[2, 8, 3], [3], [4], [0], [1]]); assert(!f.liar && !f.decided);
s = fresh(); const g = C.newGame(); assert.deepStrictEqual(ids(C.addHand(s, g, { liar: true, landed: 2, lies: 2, sound: true }, 10)), ['liar']);
assert.deepStrictEqual(ids(C.addHand(s, g, { liar: true, landed: 1, lies: 1 }, -10)), ['face']); assert.deepStrictEqual([s.career.hands, s.career.net, s.career.lies, s.career.liars], [2, 0, 3, 2]);
console.log('ok  hand achievements and career counts');

s = C.prepare({ games: 4, best: 30, career: { hands: 5 }, daily: 'broken', badges: null });
assert.strictEqual(s.career.hands, 5); assert.strictEqual(s.career.net, 0); assert.strictEqual(s.daily.streak, 0); assert.strictEqual(s.games, 4);
s = fresh(); for (let i = 0; i < 90; i++) { const d = new Date(2027, 0, 1 + i); play(s, C.dayKey(d)); } assert.strictEqual(Object.keys(s.daily.results).length, 60); assert.strictEqual(s.daily.streak, 90);
console.log('ok  old and damaged saves still load');

s = fresh(); Object.assign(s, { stake: 100, rebid: 1, odds: 0, clock: 20, sound: 0, volume: 0.3 }); play(s, '2027-01-01'); C.addHand(s, C.newGame(), { liar: true, landed: 1, lies: 1 }, 10); s.tears.best = 900; s.tears.run = { id: 7 }; s.daily.run = { key: 'x' };
assert(s.games === 1 && Object.keys(s.badges).length && s.bestStakes !== undefined);
C.reset(s); assert.deepStrictEqual(s, C.prepare({ stake: 100, rebid: 1, odds: 0, clock: 20, sound: 0, volume: 0.3, games: 0, best: null }));
play(s, '2027-01-02'); assert.strictEqual(s.games, 1); assert.strictEqual(fresh().daily.played, 0); // a second reset starts from zero too
C.reset(s); assert.strictEqual(s.daily.streak, 0); assert.deepStrictEqual(s.daily.results, {});
console.log('ok  reset clears the record and keeps the settings');

s = fresh(); C.addGame(s, g10(), [30, 0, 0, 0, -30], 10, false, null, '', 0); assert.strictEqual(s.bestLevel, 0);
C.addGame(s, g10(), [10, 0, 0, 0, -10], 10, false, null, '', 2); assert.strictEqual(s.bestLevel, 0); // a lower score doesn't relabel the best
C.addGame(s, g10(), [30, 0, 0, 0, -30], 10, false, null, '', 2); assert.strictEqual(s.bestLevel, 2); // the same score against harder traders does
C.reset(s); assert.strictEqual(s.bestLevel, undefined); for (const k in LP.STYLES) { assert.deepStrictEqual(LP.styleAt(k, 1), LP.STYLES[k]); assert(LP.styleAt(k, 2).temp < LP.STYLES[k].temp && LP.styleAt(k, 0).temp > LP.STYLES[k].temp); }
console.log('ok  best result remembers its difficulty, and Normal is unchanged');
