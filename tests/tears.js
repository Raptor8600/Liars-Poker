// How long does a No Tears sitting last, and what is cashing out worth? Run: node tests/tears.js [careful|always] [sittings]
const LP = require('../engine.js'), C = require('../career.js'), [who = 'careful', M = 400] = process.argv.slice(2), rng = LP.mulberry32(21), N = 5;
const styles = [null, 'quant', 'bluffer', 'oldhand', 'rookie'];
const safest = (bill, bid) => { let b = null; for (let d = 9; d >= 0; d--) { const q = !bid ? 3 : d > bid.d ? bid.q : bid.q + 1, p = LP.handOdds(bill, N, q, d); if (!b || p > b.p + 1e-9) b = { q, d, p }; } return b; };
const last = [], at = { 10: [], 20: [], 30: [], 40: [], 50: [], 60: [] };
for (let g = 0; g < +M; g++) {
    let cash = 500, hand = 0, opener = Math.floor(rng() * N);
    const rep = Array(N).fill(1), press = Array(N).fill(0);
    while (cash > 0 && hand < 200) {
        hand++;
        const bills = styles.map(() => LP.dealBill(rng)), h = new LP.Hand(bills, opener, false);
        while (h.phase !== 'done') {
            const p = h.turn, b = h.bid;
            if (p) {
                const a = LP.decide({ hand: bills[p], n: N, me: p, bid: b, phase: h.phase, challenges: h.challenges, log: h.log, rep, press, style: LP.STYLES[styles[p]] }, rng);
                if (a.type === 'bid') h.makeBid(p, a.q, a.d); else h.challenge(p);
                continue;
            }
            const r = safest(bills[0], b);
            if (b && (who === 'always' || LP.handOdds(bills[0], N, b.q, b.d) < 0.5)) h.challenge(0); else h.makeBid(0, r.q, r.d);
        }
        cash += LP.cover(h.settle(C.tearsStake(hand)).pay, h.bid.by, cash)[0];
        LP.updateRep(rep, h); LP.updatePress(press, h); opener = h.bid.by;
        if (at[hand]) at[hand].push(cash);
    }
    last.push(hand);
}
const q = (a, x) => a.slice().sort((m, n) => m - n)[Math.floor(a.length * x)];
console.log(`${who}: goes broke after ${q(last, 0.1)} / ${q(last, 0.5)} / ${q(last, 0.9)} hands (short, typical, long) if you never cash out`);
for (const [k, a] of Object.entries(at)) console.log(`  cash out after ${k}: still in ${Math.round(100 * a.filter(x => x > 0).length / M)}%, average score $${Math.round(a.reduce((x, y) => x + y, 0) / M)}, doubled up ${Math.round(100 * a.filter(x => x >= 1000).length / M)}%`);
