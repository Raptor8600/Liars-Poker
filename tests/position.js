// Does your place in line matter, and what does a leap mean? Run: node tests/position.js <0-4: how many bid before you> [hands] [rule|ai]
// rule = you challenge under 50% and otherwise make your safest raise; ai = your seat is played by the quant.
const LP = require('../engine.js'), before = +process.argv[2] || 0, M = +process.argv[3] || 8000, how = process.argv[4] || 'rule', rng = LP.mulberry32(100 + before);
const styles = ['quant', 'quant', 'bluffer', 'oldhand', 'rookie'], N = 5, opener = (N - before) % N;
const safest = (bill, bid) => { let b = null; for (let d = 9; d >= 0; d--) { const q = !bid ? 3 : d > bid.d ? bid.q : bid.q + 1, p = LP.handOdds(bill, N, q, d); if (!b || p > b.p + 1e-9) b = { q, d, p }; } return b; };
let sum = 0, sq = 0, bidder = 0;
const leap = styles.map(() => ({ min: [0, 0, 0], up: [0, 0, 0] })); // [bids, digits held, held none]
for (let k = 0; k < M; k++) {
    const bills = styles.map(() => LP.dealBill(rng)), h = new LP.Hand(bills, opener, false), rep = [1, 1, 1, 1, 1];
    while (h.phase !== 'done') {
        const p = h.turn, bid = h.bid;
        if (p || how === 'ai') {
            const a = LP.decide({ hand: bills[p], n: N, me: p, bid, phase: h.phase, challenges: h.challenges, log: h.log, rep, style: LP.STYLES[styles[p]] }, rng);
            if (a.type !== 'bid') { h.challenge(p); continue; }
            if (bid) { const s = leap[p][a.q > (a.d > bid.d ? bid.q : bid.q + 1) ? 'up' : 'min'], held = LP.countOf(bills[p], a.d); s[0]++; s[1] += held; s[2] += !held; }
            h.makeBid(p, a.q, a.d); continue;
        }
        if (bid && LP.handOdds(bills[0], N, bid.q, bid.d) < 0.5) h.challenge(0); else { const r = safest(bills[0], bid); h.makeBid(0, r.q, r.d); }
    }
    const x = h.settle(1).pay[0]; sum += x; sq += x * x; bidder += h.bid.by === 0;
}
const mean = sum / M, se = Math.sqrt((sq / M - mean * mean) / M);
console.log(`${how}, ${before} before you: ${mean.toFixed(3)} stakes a hand (+/- ${(2 * se).toFixed(3)}), counted bidder ${(100 * bidder / M).toFixed(1)}%`);
if (before === 0) leap.slice(1).forEach((s, i) => console.log(`  ${styles[i + 1]}: ` + ['min', 'up'].map(k => `${k === 'min' ? 'smallest raise' : 'leap'} ${s[k][0]} times, holds ${(s[k][1] / (s[k][0] || 1)).toFixed(2)}, none ${Math.round(100 * s[k][2] / (s[k][0] || 1))}%`).join(' | ')));
