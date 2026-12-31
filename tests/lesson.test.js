// Replays the walkthrough through the real rules. Run: node tests/lesson.test.js
const assert = require('assert'), LP = require('../engine.js'), L = require('../lesson.js');
let opener = null;
const pays = L.hands.map(x => {
    const h = new LP.Hand(x.bills, x.opener, false);
    if (opener !== null) assert.strictEqual(x.opener, opener, 'the last bidder opens the next hand');
    x.bills.forEach(b => assert.strictEqual(b.length, 8));
    x.beats.forEach((b, i) => {
        const m = b.ai || b.you; if (!m) return;
        const p = b.ai ? m.p : 0;
        if (m.type === 'bid') { h.makeBid(p, m.q, m.d); console.log(`P${p} ${m.q}x${m.d} held ${LP.countOf(x.bills[p], m.d)} odds ${LP.handOdds(x.bills[p], 5, m.q, m.d).toFixed(3)}`); }
        else { const o = LP.handOdds(x.bills[p], 5, h.bid.q, h.bid.d); console.log(`P${p} challenges, bid good from their bill ${o.toFixed(3)}`); h.challenge(p); }
    });
    assert.strictEqual(h.phase, 'done'); assert.strictEqual(x.beats.filter(b => b.count).length, 1);
    const c = x.beats.findIndex(b => b.count); x.beats.slice(c + 1).forEach(b => assert(b.after || b.quiz)); x.beats.slice(0, c).forEach(b => assert(!b.after));
    x.beats.filter(b => b.quiz).forEach(b => assert.strictEqual(b.options.filter(o => o[1]).length, 1));
    opener = h.bid.by; const r = h.settle(10); console.log(r); return r.pay;
});
assert.deepStrictEqual(pays, [[10, 10, -40, 10, 10], [40, -10, -10, -10, -10], [10, 10, 10, 10, -40], [-40, 10, 10, 10, 10]]);
// Every running total the text mentions has to match the money
let mine = 500; pays.forEach((p, i) => { mine += p[0]; assert(L.hands[i].beats.some(b => b.after && (b.say || '').includes('$' + mine)), `hand ${i + 1} names $${mine}`); });
const x = L.hands.flatMap(h => h.beats.map(b => (b.say || '').replace(/<[^>]+>/g, '').match(/[\d]+%/g))).filter(Boolean); console.log('percentages shown', JSON.stringify(x));
// The trust meter joins once, in the last hand, before you bluff
assert.deepStrictEqual(L.hands.map(h => h.beats.filter(b => b.meter).length), [0, 0, 0, 1]); assert(L.hands[3].beats.findIndex(b => b.meter) < L.hands[3].beats.findIndex(b => b.ai || b.you));
// One spin, in the first hand, before anybody bids
assert.deepStrictEqual(L.hands.map(h => h.beats.filter(b => b.wheel).length), [1, 0, 0, 0]); assert(L.hands[0].beats.find(b => b.wheel).spin); assert(L.hands[0].beats.findIndex(b => b.wheel) < L.hands[0].beats.findIndex(b => b.ai || b.you));
console.log('walkthrough is legal and pays as described');
