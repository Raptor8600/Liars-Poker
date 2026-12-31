// Is Easy easier and Hard harder? Three kinds of player sit down at each level. Run: node tests/levels.js [hands] [seed] [level]
const LP = require('../engine.js'), [M = 8000, seed = 5, only, custom] = process.argv.slice(2), N = 5, kinds = [null, 'quant', 'bluffer', 'oldhand', 'rookie'];
const safest = (bill, bid) => { let b = null; for (let d = 9; d >= 0; d--) { const q = !bid ? 3 : d > bid.d ? bid.q : bid.q + 1, p = LP.handOdds(bill, N, q, d); if (!b || p > b.p + 1e-9) b = { q, d, p }; } return b; };
const players = {
    careful: (o, r) => o < 0.5,                 // follows the tip in the game
    bold: (o, r) => r < 0.45,                   // raises whenever a raise is close
    wild: (o, r, rng) => rng() < 0.5            // a beginner guessing
};
const mod = custom ? JSON.parse(custom) : null, tweak = (s, m) => { const t = { ...s }; for (const k in m) t[k] = s[k] * m[k]; return t; };
for (const lv of only !== undefined && only !== '' ? [+only] : [0, 1, 2]) {
    const out = []; let none = Array(N).fill(0), bids = Array(N).fill(0);
    for (const who in players) {
        const rng = LP.mulberry32(+seed), st = kinds.map(k => k && (mod ? tweak(LP.STYLES[k], mod) : LP.styleAt ? LP.styleAt(k, lv) : LP.STYLES[k])); let sum = 0, sq = 0, rep, press, opener = 0;
        for (let k = 0; k < +M; k++) {
            if (k % 10 === 0) { rep = Array(N).fill(1); press = Array(N).fill(0); opener = Math.floor(rng() * N); }
            const bills = kinds.map(() => LP.dealBill(rng)), h = new LP.Hand(bills, opener, false);
            while (h.phase !== 'done') {
                const p = h.turn, b = h.bid;
                if (p) { const a = LP.decide({ hand: bills[p], n: N, me: p, bid: b, phase: h.phase, challenges: h.challenges, log: h.log, rep, press, style: st[p] }, rng); if (a.type === 'bid') { bids[p]++; none[p] += !LP.countOf(bills[p], a.d); h.makeBid(p, a.q, a.d); } else h.challenge(p); continue; }
                const r = safest(bills[0], b);
                if (b && players[who](LP.handOdds(bills[0], N, b.q, b.d), r.p, rng)) h.challenge(0); else h.makeBid(0, r.q, r.d);
            }
            const r = h.settle(1); sum += r.pay[0]; sq += r.pay[0] ** 2; LP.updateRep(rep, h); LP.updatePress(press, h); opener = h.bid.by;
        }
        const m = sum / M, se = Math.sqrt((sq / M - m * m) / M); out.push(`${who} ${m.toFixed(3)} ±${(1.96 * se).toFixed(3)}`);
    }
    console.log(`${custom || 'level ' + lv}`.padEnd(48), out.join(' | '), '| bluffs', kinds.slice(1).map((k, i) => `${k} ${(100 * none[i + 1] / bids[i + 1]).toFixed(0)}%`).join(' '));
}
