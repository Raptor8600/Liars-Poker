/* The daily game, career record, and achievements. Plain data in, plain data out: no page code, so Node can test it. */
(function (root, make) {
    if (typeof module === 'object' && module.exports) module.exports = make();
    else root.CAREER = make();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    const HANDS = 10, FIRST_DAY = Date.UTC(2026, 11, 31);
    const parts = key => key.split('-').map(Number);

    /* ---------- Daily ---------- */
    const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const dayNumber = key => { const [y, m, d] = parts(key); return Math.max(1, Math.round((Date.UTC(y, m - 1, d) - FIRST_DAY) / 864e5) + 1); }; // never 0 where it is still the day before
    const dayBefore = key => { const [y, m, d] = parts(key); return dayKey(new Date(y, m - 1, d - 1)); };
    function seed(key, hand) { // FNV-1a, so each hand of each day has its own fixed deal
        let h = 2166136261;
        for (const c of `liars-poker ${key} ${hand}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
        return h >>> 0;
    }
    /* ---------- No Tears: one sitting that lasts until you're broke or cash out ---------- */
    const TEARS = { stake: 10, every: 10 };
    const tearsStake = hand => TEARS.stake * 2 ** Math.floor((hand - 1) / TEARS.every);

    const liveStreak = (daily, today) => daily.last === today || daily.last === dayBefore(today) ? daily.streak : 0;

    /* ---------- What gets saved ---------- */
    const EMPTY = {
        career: { hands: 0, handsWon: 0, net: 0, sound: 0, lies: 0, caught: 0, liars: 0 },
        daily: { last: null, streak: 0, longest: 0, played: 0, results: {}, run: null },
        tears: { best: null, hands: 0, played: 0, run: null }, // best = most cash walked away with
        badges: {}
    };
    // Fills in anything an older or damaged save is missing
    function prepare(store) {
        for (const k of Object.keys(EMPTY)) {
            const had = store[k] && typeof store[k] === 'object' && !Array.isArray(store[k]) ? store[k] : {};
            store[k] = Object.assign(JSON.parse(JSON.stringify(EMPTY[k])), had);
        }
        if (!store.daily.results || typeof store.daily.results !== 'object') store.daily.results = {};
        return store;
    }
    const newGame = () => ({ hands: 0, landed: 0, sound: 0, bidsWon: 0 });

    /* ---------- Achievements: good decisions first, results second ---------- */
    const BADGES = [
        ['bell', 'Opening Bell', 'Finish your first game.'],
        ['liar', 'Caught a Liar', 'Challenge a counted bid whose bidder held none of the digit, and be right.'],
        ['last', 'The Deciding Vote', 'Cast the fourth challenge on a bid that turns out to be false.'],
        ['face', 'Straight Face', 'Get away with three bluffs in one game.'],
        ['ten', 'Make It Ten Million', 'Holding none of the digit, raise the count by two or more and don\'t get called.'],
        ['unlucky', 'Good Bid, Bad Luck', 'Lose a bid that was at least 80% to be good. It was still right.'],
        ['discipline', 'Discipline', 'Have the odds on your side at all ten counts of a game, and win at least one with your own bid.'],
        ['head', 'In Your Head', 'Finish a game in profit with the odds helper off.'],
        ['tears', 'Back for More', 'Finish a game down ten stakes or more, then come back and finish another.'],
        ['king', 'King of the Game', 'Finish a game with more cash than anyone else at the table.'],
        ['walk', 'Walk Away', 'Cash out of No Tears with at least double what you sat down with.'],
        ['long', 'Last One Standing', 'Last 50 hands in one No Tears sitting.'],
        ['three', 'Regular at the Desk', 'Finish the daily three days in a row.'],
        ['week', 'Full Week', 'Finish the daily seven days in a row.']
    ].map(([id, name, how]) => ({ id, name, how }));
    function award(store, ids) {
        const fresh = BADGES.filter(b => ids.includes(b.id) && !store.badges[b.id]);
        fresh.forEach(b => { store.badges[b.id] = 1; });
        return fresh;
    }

    // Reads one counted hand from your seat. `held(p, d)` is how many of digit d player p had.
    function readHand(log, bid, good, odds, held) {
        const mine = bid.by === 0, lies = []; let prev = null, votes = [];
        for (const e of log) {
            if (e.type !== 'bid') { votes.push(e.by); continue; }
            votes = [];
            if (e.by === 0 && !held(0, e.d)) lies.push({ jump: prev ? e.q - prev.q : 0, final: e === log.filter(x => x.type === 'bid').pop() });
            prev = e;
        }
        const caught = mine && !held(0, bid.d) && !good;
        return {
            mine, good, lies: lies.length, caught, landed: lies.length - (caught ? 1 : 0),
            sound: mine ? odds >= 0.5 : odds < 0.5,
            bold: lies.some(l => l.jump >= 2 && !l.final),
            liar: !mine && !good && !held(bid.by, bid.d),
            decided: !mine && !good && votes[votes.length - 1] === 0,
            unlucky: mine && !good && odds >= 0.8
        };
    }
    // Adds a counted hand to the record. `pay` is in dollars.
    function addHand(store, game, f, pay) {
        const c = store.career;
        c.hands++; c.handsWon += pay > 0 ? 1 : 0; c.net += pay; c.sound += f.sound ? 1 : 0; c.lies += f.lies; c.caught += f.caught ? 1 : 0; c.liars += f.liar ? 1 : 0;
        game.hands++; game.landed += f.landed; game.sound += f.sound ? 1 : 0; game.bidsWon += f.mine && f.good ? 1 : 0;
        return award(store, [f.liar && 'liar', f.decided && 'last', f.bold && 'ten', f.unlucky && 'unlucky', game.landed >= 3 && 'face']);
    }
    // Closes a full game. `pnl` is everyone's result in dollars, you first; `day` is set only for a scored daily.
    function addGame(store, game, pnl, stake, oddsOff, day, marks, level = 1) {
        const me = pnl[0], wasDown = !!store.career.down;
        const old = store.bestStakes ?? -Infinity, got = me / stake; if (got > old || (got === old && level > (store.bestLevel ?? 1))) store.bestLevel = level; // which traders the best result came against
        store.games++; store.bestStakes = Math.max(store.bestStakes ?? -Infinity, me / stake); // in stakes, so a bigger stake isn't a bigger score
        store.career.down = me <= -10 * stake;
        if (day) {
            const d = store.daily;
            d.streak = d.last === dayBefore(day) ? d.streak + 1 : 1; d.longest = Math.max(d.longest, d.streak);
            d.last = day; d.played++; d.results[day] = me; d.run = null; d.marks = { [day]: marks || '' };
            for (const old of Object.keys(d.results).sort().slice(0, -60)) delete d.results[old];
        }
        return award(store, ['bell', game.sound === HANDS && game.bidsWon > 0 && 'discipline', oddsOff && me > 0 && 'head', wasDown && 'tears',
            pnl.slice(1).every(x => x < me) && 'king', day && store.daily.streak >= 3 && 'three', day && store.daily.streak >= 7 && 'week']);
    }
    // Closes a No Tears sitting. `cash` is what you leave with, 0 if you went broke.
    function endTears(store, cash, hands, start) {
        const t = store.tears;
        t.played++; t.best = Math.max(t.best ?? 0, cash); t.hands = Math.max(t.hands, hands); t.run = null;
        return award(store, [cash >= 2 * start && 'walk', hands >= 50 && 'long']);
    }
    /* ---------- Results to paste somewhere. Squares show hands won and lost, never the bills. ---------- */
    const LINK = 'https://raptor8600.github.io/Liars-Poker/';
    const usd = x => '$' + Math.abs(x).toLocaleString('en-US');
    function shareDaily(store, key) {
        const x = store.daily.results[key], marks = (store.daily.marks || {})[key] || '', streak = liveStreak(store.daily, key);
        const squares = marks.length === HANDS ? ' ' + [...marks].map(m => m === 'w' ? '🟩' : '🟥').join('') : '';
        return `💵 Liar's Poker · Daily #${dayNumber(key)}\n${x > 0 ? '+' : x < 0 ? '−' : ''}${usd(x)}${squares}${streak > 1 ? ` · 🔥${streak}-day streak` : ''}\n${LINK}`;
    }
    const shareTears = (cash, hands) => `💵 Liar's Poker · No Tears\n${cash ? `Walked away with ${usd(cash)}` : 'Went broke'} after ${hands} hand${hands === 1 ? '' : 's'}${cash ? '' : '. No tears.'}\n${LINK}`;
    // Clears everything earned or counted. Settings such as the stake, the clock, and the volume stay.
    function reset(store) {
        for (const k of Object.keys(EMPTY)) delete store[k];
        delete store.bestStakes; delete store.bestLevel; store.games = 0; store.best = null;
        return prepare(store);
    }
    return { reset, shareDaily, shareTears, TEARS, tearsStake, endTears, HANDS, BADGES, dayKey, dayNumber, dayBefore, seed, liveStreak, prepare, newGame, readHand, addHand, addGame };
});
