// When does challenging pay? Plays you by a simple rule against the AI traders. Run: node tests/advice.js [cutoff%] [hands]
// The rule: challenge when the bid is below the cutoff from your own bill, otherwise make your safest raise.
const LP = require('../engine.js'), cut = (+process.argv[2] || 50) / 100, M = +process.argv[3] || 2500, rng = LP.mulberry32(11);
const styles = [null, 'quant', 'bluffer', 'oldhand', 'rookie'], N = 5;
const safest = (bill, bid) => { let b = null; for (let d = 9; d >= 0; d--) { const q = !bid ? 3 : d > bid.d ? bid.q : bid.q + 1, p = LP.handOdds(bill, N, q, d); if (!b || p > b.p + 1e-9) b = { q, d, p }; } return b; };
let pnl = 0, opener = 0, asBid = 0, asBidWon = 0; const rep = [1, 1, 1, 1, 1], seen = Array.from({ length: 5 }, () => [0, 0]);
for (let k = 0; k < M; k++) {
    const bills = styles.map(() => LP.dealBill(rng)), h = new LP.Hand(bills, opener, false);
    while (h.phase !== 'done') {
        const p = h.turn;
        if (p) { const a = LP.decide({ hand: bills[p], n: N, me: p, bid: h.bid, phase: h.phase, challenges: h.challenges, log: h.log, rep, style: LP.STYLES[styles[p]] }, rng); a.type === 'bid' ? h.makeBid(p, a.q, a.d) : h.challenge(p); continue; }
        const o = h.bid ? LP.handOdds(bills[0], N, h.bid.q, h.bid.d) : 1;
        if (h.bid) { const s = seen[Math.min(4, Math.floor(o * 5))]; s[0]++; s[1] += bills.reduce((t, b) => t + LP.countOf(b, h.bid.d), 0) >= h.bid.q; }
        if (h.bid && o < cut) h.challenge(0); else { const r = safest(bills[0], h.bid); h.makeBid(0, r.q, r.d); }
    }
    const r = h.settle(1); pnl += r.pay[0]; if (h.bid.by === 0) { asBid++; asBidWon += r.good; } LP.updateRep(rep, h); opener = h.bid.by;
}
console.log(`cutoff ${cut * 100}%: ${(pnl / M).toFixed(3)} stakes a hand, you were the counted bidder ${(100 * asBid / M).toFixed(0)}% (good ${(100 * asBidWon / asBid).toFixed(0)}%) | bids actually true, by odds from your bill: ` + seen.map((s, i) => `${i * 20}-${i * 20 + 20}%: ${s[0] ? Math.round(100 * s[1] / s[0]) : '-'}% of ${s[0]}`).join(', '));
