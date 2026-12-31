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
    assert.strictEqual(h.phase, 'done'); assert(x.beats[x.beats.length - 1].count);
    opener = h.bid.by; const r = h.settle(10); console.log(r); return r.pay;
});
assert.deepStrictEqual(pays, [[10, 10, -40, 10, 10], [40, -10, -10, -10, -10]]);
x = L.hands.flatMap(h => h.beats.map(b => b.say.replace(/<[^>]+>/g, '').match(/[\d]+%/g))).filter(Boolean); console.log('percentages shown', JSON.stringify(x));
console.log('walkthrough is legal and pays as described');
