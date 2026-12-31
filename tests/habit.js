// Does constant challenging still pay once the traders notice it? Plays you by fixed habits, in sittings of 40 hands.
// Run: node tests/habit.js [always|careful|patient|mixed] [hands] [seed] [off]   ("off" = traders who never notice)
const LP = require('../engine.js'), [who = 'always', M = 3000, seed = 5, off] = process.argv.slice(2), rng = LP.mulberry32(+seed), N = 5;
const styles = [null, 'quant', 'bluffer', 'oldhand', 'rookie'];
const safest = (bill, bid) => { let b = null; for (let d = 9; d >= 0; d--) { const q = !bid ? 3 : d > bid.d ? bid.q : bid.q + 1, p = LP.handOdds(bill, N, q, d); if (!b || p > b.p + 1e-9) b = { q, d, p }; } return b; };
const you = { // true = challenge
    always: () => true,                                    // never raises
    careful: (o) => o < 0.5,                               // the tip shown in the game
    patient: (o, r) => o < 0.5 || r < 0.6,                 // raises only with a comfortable bid
    mixed: (o, r) => r < (rng() < 0.3 ? 0.25 : 0.55)       // raises often, sometimes thin
}[who];
let sum = 0, sq = 0, heat = 0, bidder = 0, good = 0, rep, press, opener = 0;
for (let k = 0; k < +M; k++) {
    if (k % 40 === 0) { rep = Array(N).fill(1); press = Array(N).fill(0); opener = Math.floor(rng() * N); }
    const bills = styles.map(() => LP.dealBill(rng)), h = new LP.Hand(bills, opener, false);
    while (h.phase !== 'done') {
        const p = h.turn, b = h.bid;
        if (p) { const a = LP.decide({ hand: bills[p], n: N, me: p, bid: b, phase: h.phase, challenges: h.challenges, log: h.log, rep, press: off ? null : press, style: LP.STYLES[styles[p]] }, rng); a.type === 'bid' ? h.makeBid(p, a.q, a.d) : h.challenge(p); continue; }
        const r = safest(bills[0], b);
        if (b && you(LP.handOdds(bills[0], N, b.q, b.d), r.p)) h.challenge(0); else h.makeBid(0, r.q, r.d);
    }
    const r = h.settle(1); sum += r.pay[0]; sq += r.pay[0] ** 2; good += r.good; bidder += h.bid.by === 0; LP.updateRep(rep, h); if (LP.updatePress) LP.updatePress(press, h); heat += press[0]; opener = h.bid.by;
}
const m = sum / M, se = Math.sqrt((sq / M - m * m) / M);
console.log(`${who.padEnd(8)}${off ? 'unnoticed' : 'noticed  '} ${m.toFixed(3)} ± ${(1.96 * se).toFixed(3)} stakes a hand | noticed ${(heat / M).toFixed(2)} | counted bids true ${(100 * good / M).toFixed(0)}% | yours ${(100 * bidder / M).toFixed(0)}%`);
