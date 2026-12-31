// Do the AI's beliefs match what the bills show? Run: node tests/calibrate.js [book|rebid] [seed] [hands]
const LP = require('../engine.js'), T = LP.TUNE;
function run(styles, hands, seed, rebid) {
    const rng = LP.mulberry32(seed), n = styles.length, cal = styles.map(() => Array.from({ length: 5 }, () => [0, 0, 0]));
    let rep = styles.map(() => 1), op = 0, good = 0, fin = 0, bids = 0, zero = 0, by = {}, pnl = styles.map(() => 0);
    for (let i = 0; i < hands; i++) {
        const h = new LP.Hand(styles.map(() => LP.dealBill(rng)), op, rebid);
        while (h.phase !== 'done') {
            const p = h.turn, a = LP.decide({ hand: h.bills[p], n, me: p, bid: h.bid, phase: h.phase, challenges: h.challenges, log: h.log, rep, style: styles[p] }, rng);
            const q = a.q ?? h.bid.q, d = a.d ?? h.bid.d, c = cal[p][Math.min(4, Math.floor(a.p * 5))];
            c[0]++; c[1] += a.p; c[2] += h.bills.reduce((s, b) => s + LP.countOf(b, d), 0) >= q;
            if (a.type === 'bid') { bids++; zero += !LP.countOf(h.bills[p], d); (by[q] ??= [0, 0])[0]++; h.makeBid(p, q, d); } else if (a.type === 'count') h.count(p); else h.challenge(p);
        }
        const r = h.settle(1); if (r.pay.reduce((a, b) => a + b)) throw new Error('not zero-sum'); good += r.good; fin += h.bid.q; by[h.bid.q][1]++; r.pay.forEach((x, j) => pnl[j] += x); op = h.bid.by; LP.updateRep(rep, h);
    }
    return { good: (good / hands).toFixed(2), fin: (fin / hands).toFixed(2), bids: (bids / hands).toFixed(1), empty: (zero / bids).toFixed(2), pnl: pnl.map(x => (x / hands).toFixed(2)).join(' '),
        called: Object.entries(by).map(([q, [a, b]]) => q + ':' + (b / a).toFixed(2)).join(' '),
        cal: cal.map(s => s.map(c => c[0] > 50 ? (c[1] / c[0]).toFixed(2) + '>' + (c[2] / c[0]).toFixed(2) : '-').join('  ')) };
}
module.exports = run;
if (require.main === module) {
    const { quant, bluffer, oldhand, rookie } = LP.STYLES;
    const [mode = 'book', seed = 3, hands = 2000] = process.argv.slice(2);
    const r = run([quant, quant, bluffer, oldhand, rookie], +hands, +seed, mode === 'rebid');
    console.log(mode, seed, { ...r, cal: undefined });
    r.cal.forEach((c, i) => console.log(['quant', 'quant', 'bluffer', 'oldhand', 'rookie'][i].padEnd(8), 'believed>actual', c));
}
