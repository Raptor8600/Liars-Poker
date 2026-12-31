// How each trader really plays, so the descriptions on the seats stay true. Run: node tests/people.js
const LP = require('../engine.js'), N = 5, names = [null, 'quant', 'bluffer', 'oldhand', 'rookie'], HANDS = +process.argv[2] || 6000;
const rng = LP.mulberry32(11), S = {}; names.slice(1).forEach(k => { S[k] = { turns: 0, bids: 0, none: 0, leap: 0, raises: 0, chal: 0, odds: 0, called: 0, good: 0, net: 0 }; });
// All seats are filled with the four styles; the fifth chair rotates so nobody gets an easier table
for (let h = 0; h < HANDS; h++) {
    const seats = names.slice(1); seats.push(names[1 + h % 4]); for (let i = 4; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [seats[i], seats[j]] = [seats[j], seats[i]]; }
    const H = new LP.Hand(seats.map(() => LP.dealBill(rng)), Math.floor(rng() * N), 0), rep = Array(N).fill(1), press = Array(N).fill(0);
    while (H.phase !== 'done') {
        const p = H.turn, s = S[seats[p]], b = H.bid;
        const a = LP.decide({ hand: H.bills[p], n: N, me: p, bid: b, phase: H.phase, challenges: H.challenges, log: H.log, rep, press, style: LP.STYLES[seats[p]] }, rng);
        if (b) s.turns++;
        if (a.type === 'bid') {
            s.bids++; if (!LP.countOf(H.bills[p], a.d)) s.none++; s.odds += LP.handOdds(H.bills[p], N, a.q, a.d);
            if (b) { s.raises++; if (a.q > (a.d > b.d ? b.q : b.q + 1)) s.leap++; }
            H.makeBid(p, a.q, a.d);
        } else { s.chal++; H.challenge(p); }
    }
    const r = H.settle(1); r.pay.forEach((x, i) => { S[seats[i]].net += x; }); S[seats[H.bid.by]].called++; if (r.good) S[seats[H.bid.by]].good++;
}
const pc = (a, b) => (100 * a / b).toFixed(1) + '%';
for (const k in S) { const s = S[k]; console.log(k.padEnd(8), 'bids holding none', pc(s.none, s.bids), '| raises when it could challenge', pc(s.raises, s.turns), '| leaps', pc(s.leap, s.raises), '| avg odds of own bids', pc(s.odds, s.bids), '| counted bids good', pc(s.good, s.called)); }
