/* Liar's Poker engine: rules, odds, and AI. No DOM, so it runs in the browser and in Node tests. */
(function (root, make) {
    if (typeof module === 'object' && module.exports) module.exports = make();
    else root.LP = make();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    const DIGITS = 8; // digits in a US serial number

    function mulberry32(a) {
        return function () {
            a |= 0; a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    /* ---------- Rules ---------- */
    const dealBill = rng => Array.from({ length: DIGITS }, () => Math.floor(rng() * 10));
    const countOf = (hand, d) => hand.reduce((n, x) => n + (x === d ? 1 : 0), 0);

    // Book: the same quantity of a higher number, or more of any number. Nine is the top digit.
    const beats = (a, b) => !b || a.q > b.q || (a.q === b.q && a.d > b.d);

    class Hand {
        constructor(bills, opener, allowRebid, order) {
            this.order = order || bills.map((_, i) => i); // players in clockwise order around the table
            this.bills = bills; this.n = bills.length; this.allowRebid = !!allowRebid;
            this.turn = opener; this.bid = null; this.challenges = 0;
            this.phase = 'turn'; // turn | rebid | done
            this.log = [];
        }
        after(p, k = 1) { return this.order[(this.order.indexOf(p) + k) % this.n]; } // whoever sits k places clockwise of p
        legal(q, d) {
            return Number.isInteger(q) && Number.isInteger(d) && d >= 0 && d <= 9 &&
                q >= 1 && q <= this.n * DIGITS && beats({ q, d }, this.bid);
        }
        makeBid(p, q, d) {
            if (this.phase === 'done' || p !== this.turn) throw new Error('Not your turn');
            if (!this.legal(q, d)) throw new Error('Illegal bid');
            const rebid = this.phase === 'rebid';
            this.bid = { q, d, by: p, rebid };
            this.log.push({ type: 'bid', by: p, q, d, rebid });
            this.challenges = 0; this.phase = 'turn'; this.turn = this.after(p);
        }
        challenge(p) {
            if (this.phase !== 'turn' || p !== this.turn) throw new Error('Not your turn');
            if (!this.bid) throw new Error('Nothing to challenge');
            this.log.push({ type: 'challenge', by: p, q: this.bid.q, d: this.bid.d });
            this.challenges++;
            if (this.challenges < this.n - 1) { this.turn = this.after(p); return; }
            // Everyone else has challenged the same bid.
            this.turn = this.bid.by;
            const top = this.bid.q === this.n * DIGITS && this.bid.d === 9;
            this.phase = this.allowRebid && !this.bid.rebid && !top ? 'rebid' : 'done';
        }
        count(p) {
            if (this.phase !== 'rebid' || p !== this.turn) throw new Error('Cannot call the count now');
            this.phase = 'done';
        }
        settle(stake) {
            if (this.phase !== 'done') throw new Error('Hand is still live');
            const { q, d, by } = this.bid;
            const total = this.bills.reduce((s, b) => s + countOf(b, d), 0);
            const good = total >= q; // "at least"
            const pay = this.bills.map((_, i) => (i === by ? (this.n - 1) : -1) * (good ? 1 : -1) * stake);
            return { total, good, pay };
        }
    }

    // Seats that change every hand: player 0 keeps their chair, the others are shuffled around them and never stay as they were.
    // `seedOf(hand)` makes it the same every time for the same sitting, so reloading changes nothing.
    function seating(n, hand, seedOf) {
        let order = Array.from({ length: n }, (_, i) => i);
        for (let h = 1; h <= hand; h++) {
            const rng = mulberry32(seedOf(h)), next = order.slice();
            for (let i = n - 1; i > 1; i--) { const j = 1 + Math.floor(rng() * i); [next[i], next[j]] = [next[j], next[i]]; }
            if (next.every((x, i) => x === order[i])) [next[1], next[2]] = [next[2], next[1]];
            order = next;
        }
        return order;
    }

    // All in: nobody can win or lose more than you have in front of you. The other side of the bet shrinks to match.
    function cover(pay, by, cash) {
        const out = pay.slice(), sign = Math.sign(pay[0]), n = pay.length;
        if (Math.abs(pay[0]) <= cash) return out;
        out[0] = sign * cash;
        if (by) out[by] -= out[0] - pay[0];
        else for (let i = 1; i < n; i++) out[i] = -sign * (Math.floor(cash / (n - 1)) + (i <= cash % (n - 1) ? 1 : 0));
        return out;
    }

    /* ---------- Odds ---------- */
    function addDist(dist, n, p) { // add n digits, each matching with chance p
        for (let i = 0; i < n; i++) {
            const out = new Array(dist.length + 1).fill(0);
            dist.forEach((v, k) => { out[k] += v * (1 - p); out[k + 1] += v * p; });
            dist = out;
        }
        return dist;
    }
    const tail = (dist, need) => need <= 0 ? 1 : dist.slice(need).reduce((a, b) => a + b, 0);
    const memo = new Map();
    // Chance that at least `need` of `n` unseen random digits match
    function atLeast(n, need) {
        const key = n * 1000 + Math.max(0, need);
        if (!memo.has(key)) memo.set(key, tail(addDist([1], n, 0.1), need));
        return memo.get(key);
    }
    // Odds a bid is good from one player's bill alone, before reading anybody
    const handOdds = (hand, n, q, d) => atLeast((n - 1) * DIGITS, q - countOf(hand, d));

    /* ---------- AI ----------
       An AI sees its own bill plus the public log, never another bill.
       A bid on a digit tilts its estimate of how many of that digit the bidder holds. */
    const TUNE = { first: 0.7, again: 0.05, jump: 0.05, doubt: -0.2, cap: 1.5, callA: 0.6, callB: 5 };

    const PRESS = { from: 0.55, full: 0.85, easy: 0.62, learn: 0.12, sure: 0.5, calm: 1, solid: 2, trap: 1 }; // tuned with tests/habit.js

    function readTilts(log, me, n, rep) {
        const t = Array.from({ length: n }, () => new Array(10).fill(0));
        const seen = Array.from({ length: n }, () => new Array(10).fill(false));
        let prev = 0;
        for (const e of log) {
            if (e.type === 'bid') {
                if (e.by !== me) {
                    const jump = prev ? Math.max(0, e.q - prev - 1) : 0;
                    t[e.by][e.d] += ((seen[e.by][e.d] ? TUNE.again : TUNE.first) + jump * TUNE.jump) * rep[e.by];
                    seen[e.by][e.d] = true;
                }
                prev = e.q;
            } else if (e.by !== me && !seen[e.by][e.d]) t[e.by][e.d] += TUNE.doubt;
        }
        return t;
    }
    function believer(ctx) {
        const { hand, n, me, log, rep, style } = ctx;
        const tilts = readTilts(log, me, n, rep), cache = {};
        return (q, d) => {
            if (!cache[d]) {
                let dist = [1];
                for (let j = 0; j < n; j++) {
                    if (j === me) continue;
                    const e = Math.exp(Math.max(-1, Math.min(TUNE.cap, tilts[j][d] * style.trust)));
                    dist = addDist(dist, DIGITS, 0.1 * e / (0.9 + 0.1 * e));
                }
                cache[d] = dist;
            }
            return tail(cache[d], q - countOf(hand, d));
        };
    }
    // Rough chance that the whole table challenges a bid of this size
    const calledChance = (n, q) => 1 / (1 + Math.exp(TUNE.callB * atLeast(n * DIGITS, q) - TUNE.callA));

    function decide(ctx, rng) {
        const { hand, n, bid, phase, challenges, style } = ctx;
        const good = believer(ctx), opts = [], SAFE = 0.1; // small edge for staying off the hook
        // Once somebody is known to challenge everything, a bid is likelier to be counted: bluff less, and bid what's there.
        const known = ctx.press ? Math.max(...ctx.press.map((x, i) => i === ctx.me ? 0 : x)) : 0, heat = Math.max(0, Math.min(1, (known - PRESS.from) / (PRESS.full - PRESS.from))), sure = 1 - PRESS.sure * heat;
        const add = (q, d) => {
            const p = good(q, d), c = Math.pow(calledChance(n, q), sure), held = countOf(hand, d);
            let ev = c * (n - 1) * (2 * p - 1) * style.fear + (1 - c) * SAFE;
            ev += held * style.honest + (held === 0 ? style.bluff * (1 - heat * PRESS.calm) : 0) + heat * PRESS.solid * (p - 0.5);
            opts.push({ type: 'bid', q, d, p, ev });
        };
        if (!bid) {
            const mid = Math.round(n * DIGITS * 0.1);
            for (let d = 0; d < 10; d++) for (let q = Math.max(1, mid - 2); q <= mid + style.open; q++) add(q, d);
        } else {
            for (let d = 0; d < 10; d++) {
                const q = d > bid.d ? bid.q : bid.q + 1;
                for (let k = 0; k <= style.jump; k++) if (q + k <= n * DIGITS) add(q + k, d);
            }
            const p = good(bid.q, bid.d);
            if (phase === 'rebid') opts.push({ type: 'count', p, ev: (n - 1) * (2 * p - 1) });
            else {
                const left = n - 2 - challenges; // players who could still raise after me
                const end = left <= 0 ? 1 : Math.pow(calledChance(n, bid.q), left / (n - 1));
                opts.push({ type: 'challenge', p, ev: end * (1 - 2 * p) + (1 - end) * SAFE + heat * PRESS.trap * (left > 0 || p < 0.5 ? 1 : 0) });
            }
        }
        const best = Math.max(...opts.map(o => o.ev));
        const w = opts.map(o => Math.exp((o.ev - best) / style.temp));
        let r = rng() * w.reduce((a, b) => a + b, 0);
        for (let i = 0; i < opts.length; i++) if ((r -= w[i]) <= 0) return opts[i];
        return opts[opts.length - 1];
    }

    // Reputation: after a showdown everyone sees which bids had something behind them. 1 = normal trust.
    function updateRep(rep, hand) {
        const seen = new Set();
        for (const e of hand.log) {
            const key = e.by + ':' + e.d;
            if (e.type !== 'bid' || seen.has(key)) continue;
            seen.add(key);
            const k = countOf(hand.bills[e.by], e.d);
            rep[e.by] += 0.15 * ((k >= 2 ? 1.4 : k === 1 ? 0.8 : 0.1) - rep[e.by]);
        }
        return rep;
    }

    // The same score in words, for the meter by your cash. It runs from 0.1 (always bluffing) to 1.4 (always holding two or more).
    function trustOf(rep) {
        const label = rep === 1 ? 'No read yet' : rep >= 1.05 ? 'Trusted' : rep >= 0.8 ? 'Mixed' : rep >= 0.55 ? 'Doubted' : 'Known bluffer';
        return { label, pct: Math.round(100 * (rep - 0.1) / 1.3) };
    }
    // "5s", "5s and 7s", "5s, 7s, and 8s"
    const list = a => a.length < 3 ? a.join(' and ') : a.slice(0, -1).join(', ') + ', and ' + a[a.length - 1];
    // Why player p's score moved in this hand
    function trustWhy(hand, p, before, after) {
        const digits = [...new Set(hand.log.filter(e => e.type === 'bid' && e.by === p).map(e => e.d))], up = after > before;
        const held = k => list(digits.filter(d => countOf(hand.bills[p], d) === k).map(d => d + 's')), none = held(0), one = held(1);
        if (!digits.length) return 'You didn\'t bid, so the table\'s trust in you hasn\'t moved.';
        if (none) return up ? `You bid ${none} with none, but your other bids held up, so they trust you a little more.` : `You bid ${none} with none, and now everyone has seen your bill. They trust you less.`;
        return up ? 'You held what you bid, so they trust you more.' : `You held only one of the ${one} you bid, so they trust you a little less.`;
    }

    // How each player is known for challenging: 0 = picks their spots, 1 = challenges even when they had a comfortable raise.
    // Judged after a count, when every bill is face up.
    function updatePress(press, hand) {
        let prev = null;
        for (const e of hand.log) {
            if (prev && !e.rebid) {
                let best = 0;
                for (let d = 0; d < 10; d++) best = Math.max(best, handOdds(hand.bills[e.by], hand.n, d > prev.d ? prev.q : prev.q + 1, d));
                if (best >= PRESS.easy) press[e.by] += PRESS.learn * ((e.type === 'challenge' ? 1 : 0) - press[e.by]);
            }
            if (e.type === 'bid') prev = e;
        }
        return press;
    }

    const STYLES = { // tuned with tests/calibrate.js
        quant: { trust: 1.0, fear: 1.0, honest: 0.03, bluff: 0.30, jump: 1, open: 0, temp: 0.10 },
        bluffer: { trust: 0.8, fear: 0.8, honest: 0, bluff: 0.50, jump: 2, open: 1, temp: 0.22 },
        oldhand: { trust: 0.9, fear: 1.25, honest: 0.08, bluff: 0, jump: 1, open: 0, temp: 0.10 },
        rookie: { trust: 1.2, fear: 0.8, honest: 0.12, bluff: 0, jump: 1, open: 1, temp: 0.25 }
    };

    // Difficulty: 0 easy, 1 normal, 2 hard. Multiplies each style, so everyone keeps their character. Nobody ever sees hidden bills.
    // temp = how often they settle for a worse move, trust = how much a bid sways them. Measured with tests/levels.js
    const LEVELS = [{ temp: 1.8, trust: 0.3, honest: 2 }, {}, { temp: 0.4, trust: 0.7, bluff: 1.1 }];
    function styleAt(name, level = 1) {
        const s = Object.assign({}, STYLES[name]), m = LEVELS[level] || {};
        for (const k of Object.keys(m)) s[k] *= m[k];
        return s;
    }

    return { DIGITS, TUNE, PRESS, STYLES, LEVELS, styleAt, mulberry32, dealBill, countOf, beats, Hand, seating, cover, atLeast, handOdds, calledChance, decide, updateRep, trustOf, trustWhy, updatePress };
});
