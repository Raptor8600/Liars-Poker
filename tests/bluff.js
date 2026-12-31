// Do bluffs move the AI traders? Run: node tests/bluff.js [hands]
const LP = require('../engine.js'), M = +process.argv[2] || 1500, rng = LP.mulberry32(7);
const styles = [null, 'quant', 'bluffer', 'oldhand', 'rookie'];
// You open with (q, d) holding `held` of d; play on until it's your turn again or your bid is counted.
function run(q, d, held, rep0) {
    let called = 0, follow = 0, bids = 0;
    for (let k = 0; k < M; k++) {
        const bills = styles.map(() => LP.dealBill(rng));
        bills[0] = Array.from({ length: 8 }, (_, i) => i < held ? d : (d + 1 + Math.floor(rng() * 9)) % 10);
        const h = new LP.Hand(bills, 0, false), rep = [rep0, 1, 1, 1, 1]; h.makeBid(0, q, d);
        while (h.phase !== 'done' && h.turn !== 0) {
            const p = h.turn, a = LP.decide({ hand: bills[p], n: 5, me: p, bid: h.bid, phase: h.phase, challenges: h.challenges, log: h.log, rep, style: LP.STYLES[styles[p]] }, rng);
            if (a.type === 'bid') { bids++; follow += a.d === d; h.makeBid(p, a.q, a.d); } else h.challenge(p);
        }
        called += h.phase === 'done' && h.bid.by === 0;
    }
    return { called: (100 * called / M).toFixed(1) + '%', follow: (100 * follow / bids).toFixed(1) + '%' };
}
for (const q of [3, 4, 5, 6, 7]) {
    const a = run(q, 1, 0, 1), b = run(q, 1, 0, 0.4);
    console.log(`open ${q}x1 holding none: counted on you ${a.called}, later bids that copy your digit ${a.follow} | known bluffer: counted ${b.called}, copy ${b.follow}`);
}
