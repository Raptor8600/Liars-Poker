(function () {
    'use strict';
    const $ = id => document.getElementById(id), HANDS = 10, N = 5, KEY = 'liarsPoker.v1';
    const params = new URLSearchParams(location.search), PACE = params.has('fast') ? 60 : 1050;
    // `type` and `about` describe how the engine really plays them: measured with tests/people.js
    const CAST = [
        { name: 'You' },
        { name: 'Anita Rao', job: 'Arbitrage, Ph.D.', style: 'quant', type: 'Plays the odds', about: 'Works out the odds and sticks close to them. She does bluff, on about one bid in four, but most of her bids are likely to be true.', tells: ['taps a pencil twice', 'looks at the ceiling', 'squares up her notepad'] },
        { name: 'Vic Moretti', job: 'Mortgages, very loud', style: 'bluffer', type: 'Bluffer', about: 'On almost half his bids, he holds none of the digit he names. He\'s also slow to believe other people.', tells: ['grins at the whole desk', 'reaches for a cheeseburger', 'leans back in his chair'] },
        { name: 'Hal Brandt', job: 'Governments, 20 years in', style: 'oldhand', type: 'Plays it straight', about: 'Almost never bluffs. If he names a digit, he\'s nearly always holding at least one, so raise it with care.', tells: ['relights his cigar', 'folds his arms', 'clears his throat'] },
        { name: 'Ned Dunne', job: 'Trainee, week three', style: 'rookie', type: 'Gets carried away', about: 'Believes what he hears and raises more than anyone. He seldom bluffs, but he bids too high: most of his counted bids fall short.', tells: ['checks his bill again', 'straightens his tie', 'laughs too quickly'] }
    ];
    const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
    const say = (q, d) => `${WORDS[q] || q} ${d}${q === 1 ? '' : 's'}`;
    const cap = s => s[0].toUpperCase() + s.slice(1);
    const pct = p => p > 0.995 && p < 1 ? '>99%' : p < 0.005 && p > 0 ? '<1%' : Math.round(p * 100) + '%';
    const cash = x => (x < 0 ? '−$' : x > 0 ? '+$' : '$') + Math.abs(x).toLocaleString('en-US');
    const LEVEL = ['Easy', 'Normal', 'Hard'];
    const START = 50, dollars = x => '$' + x.toLocaleString('en-US'); // everyone sits down with 50 stakes, more than ten lost bids can cost
    const cashOf = i => START * (S.tears ? CAREER.TEARS.stake : S.stake) + S.pnl[i] + (S.buys ? S.buys[i] : 0), pile = i => dollars(cashOf(i));
    const diff = x => x ? `<small class="${tone(x)}">${cash(x)}</small>` : '';
    const tone = x => x > 0 ? 'good' : x < 0 ? 'bad' : '';

    let store = { stake: 10, rebid: 0, odds: 1, clock: 0, level: 1, mix: 0, sound: 1, volume: 0.8, games: 0, best: null };
    try { store = Object.assign(store, JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* private mode */ }
    CAREER.prepare(store);
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* private mode */ } };
    let quiet = false; // on while Previous replays the walkthrough behind the scenes
    const play = name => { if (!quiet && store.sound && store.volume > 0) SND.play(name); };
    SND.setVolume(store.volume);
    FX.set({ speed: PACE / 1050, muted: () => quiet, sound: play });

    // One moment per hand, over a single afternoon. Invented, in the spirit of the book: played at work, between trades.
    const SCENES = [
        ['2:05', 'The phones have gone quiet. Vic turns his chair around and pulls a dollar from his pocket.'],
        ['2:12', 'A salesman leans over to watch. Nobody explains the rules to him.'],
        ['2:20', 'Hal takes a call, sells some Treasuries, and hangs up without putting down his bill.'],
        ['2:31', 'Somebody\'s lunch arrives, two hours late. Vic eats half of it.'],
        ['2:40', 'Anita is working out odds on the back of a trade ticket.'],
        ['2:52', 'Prices jump on the screens. Everyone looks up, then back down at their dollars.'],
        ['3:04', 'Two trainees have stopped to watch. Ned sits up straighter.'],
        ['3:15', 'The chairman is walking the floor with a cigar. Suddenly everybody is on the phone.'],
        ['3:24', 'The chairman has moved on. The dollar bills come back out.'],
        ['3:33', 'Last hand. Hal reminds you of the code: you never turn down a challenge.']
    ];
    // No Tears starts when the market closes. The stake lines come up on their own, every ten hands.
    const LATE = [
        'The screens go dark one by one. Nobody at this desk is leaving.',
        'A cleaner empties the bins around Vic\'s feet.',
        'Ned calls home to say he\'ll be late.',
        'Somebody orders pizza. Vic orders his own.',
        'Hal lights another cigar and says he has all night.',
        'Anita has run out of trade tickets and is writing on a napkin.',
        'A phone rings on the far side of the floor. Nobody gets up.',
        'Two salesmen are betting on who goes broke first.',
        'Ned loosens his tie. Then he takes it off.',
        'It\'s quiet enough to hear the dollar bills.'
    ];
    function lateScene(hand) {
        const m = 240 + hand * 4, up = hand > 1 && (hand - 1) % CAREER.TEARS.every === 0;
        $('scene').innerHTML = `<b>${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, '0')}</b> ${up ? `The stake doubles to ${dollars(S.stake)} per opponent. No tears.` : LATE[(hand - 1) % LATE.length]}`;
    }
    const scene = (time, text) => { $('scene').innerHTML = `<b>${time} p.m.</b> ${text}`; };

    let S = null, H = null, timer = null, pick = { q: 1, d: 0 };

    /* ---------- Start screen ---------- */
    // True of bonds in any year, so nothing here poses as a real 1986 quote.
    const TAPE = ['LIAR\'S POKER', 'YIELDS UP, BOND PRICES DOWN', '1 BASIS POINT = 0.01%', 'TREASURIES TRADE IN 32NDS: 99-16 = 99.50', 'LONGER BONDS SWING MORE WHEN RATES MOVE', 'NINE IS HIGH', 'A MORTGAGE BOND GETS PAID BACK EARLY WHEN HOMEOWNERS REFINANCE', 'CREDIT SPREAD = EXTRA YIELD OVER TREASURIES'];
    $('tape').innerHTML = [...TAPE, ...TAPE].map(t => `<span>${t}</span>`).join('');
    function renderStart() {
        document.querySelectorAll('.seg').forEach(seg => seg.querySelectorAll('button').forEach(b => {
            const on = +b.dataset.v === store[seg.dataset.opt]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
        }));
        $('rebidNote').textContent = store.rebid ? 'If everyone challenges your bid, you get a choice: have the bills counted, or raise your own bid once. A raise wipes the challenges and everyone decides again. If they all challenge the new bid too, the bills are counted. The traders can do it as well, so a bid you thought was finished can grow. A common rule, not from the book.' : 'Once all four others challenge a bid, the bills are turned over and counted straight away. This is how the book describes it.';
        $('stakeNote').textContent = `Everyone sits down with ${dollars(START * store.stake)}. A bidder wins or loses ${dollars(4 * store.stake)} when the bills are counted.`;
        $('record').textContent = store.games ? `${store.games} game${store.games === 1 ? '' : 's'} finished. Best result: ${bestGame()}.` : '';
        // One line that says what's set, so the options can stay closed
        $('levelNote').textContent = ['The traders make more loose calls and are slower to read your bids. A good place to start.', 'The standard table.', 'The traders rarely slip, and your bids sway them less. Following the odds alone won\'t be enough.'][store.level];
        $('mixNote').textContent = store.mix ? 'You keep your chair and the traders swap around you, so who plays before and after you keeps changing.' : 'Play always goes you, Anita, Vic, Hal, Ned.';
        $('optSummary').textContent = [`${LEVEL[store.level]} traders`, `$${store.stake} per opponent`, store.rebid ? 'bidder may raise once' : 'count when everyone challenges', store.odds ? 'odds shown' : 'odds hidden', ...(store.clock ? ['20-second clock'] : [])].join(', ');
        renderDaily(); renderTears(); renderSound();
    }
    /* ---------- Daily game and career record ---------- */
    const today = () => CAREER.dayKey(new Date()), days = n => `${n} day${n === 1 ? '' : 's'}`;
    const openRun = () => { const r = store.daily.run; return r && r.key === today() && r.hand < HANDS && !(r.key in store.daily.results) ? r : null; };
    function renderDaily() {
        const key = today(), done = store.daily.results[key], run = openRun(), streak = CAREER.liveStreak(store.daily, key), no = CAREER.dayNumber(key);
        $('dailyBtn').textContent = done !== undefined ? `Replay daily no. ${no} for practice` : run ? `Continue daily no. ${no}, hand ${run.hand + 1}` : `Play daily no. ${no}`;
        $('dailyShare').hidden = done === undefined; $('dailyShare').textContent = 'Copy today\'s result';
        $('dailyNote').textContent = (done !== undefined ? `Today's result: ${done ? cash(done) : 'even'}. New deals at midnight.` : 'The same ten deals for everyone today, at $10. One scored try.') + (streak ? ` Streak: ${days(streak)}.` : '') + ' Not live: you play computer traders, and your score stays in this browser.';
    }
    // Best results are kept in stakes. Saves from before that only have dollars, with no record of the stake.
    const bestGame = () => { const b = store.bestStakes, on = store.bestLevel === 0 || store.bestLevel === 2 ? ` on ${LEVEL[store.bestLevel]}` : ''; return typeof b === 'number' ? (b ? `${b > 0 ? '+' : '−'}${Math.abs(b)} stake${Math.abs(b) === 1 ? '' : 's'}` : 'Even') + on : store.best === null ? 'None yet' : `${cash(store.best)}, stake unknown`; };
    const tearsRun = () => { const r = store.tears.run; return r && r.id && r.hand > 0 && r.state ? r : null; };
    const runCash = r => START * CAREER.TEARS.stake + r.state.pnl[0];
    function renderTears() {
        const r = tearsRun(), t = store.tears;
        $('tearsBtn').textContent = r ? `Continue No Tears, hand ${r.hand + 1}` : 'Play No Tears';
        $('tearsCash').hidden = !r; delete $('tearsCash').dataset.sure; if (r) $('tearsCash').textContent = `Cash out ${dollars(runCash(r))}`;
        $('tearsNote').textContent = (r ? `You have ${dollars(runCash(r))} on the table.` : `No last hand. Sit down with ${dollars(START * CAREER.TEARS.stake)}, and the stake doubles every ${CAREER.TEARS.every} hands. Play until you cash out or go broke.`) + (t.best !== null ? ` Best: walked away with ${dollars(t.best)}. Longest: ${t.hands} hand${t.hands === 1 ? '' : 's'}.` : '');
    }
    function showCareer() {
        const c = store.career, d = store.daily, t = store.tears, rate = (a, b) => b ? `${Math.round(100 * a / b)}%` : 'None yet', got = CAREER.BADGES.filter(b => store.badges[b.id]).length;
        const facts = [['Games finished', store.games], ['Best game', bestGame()], ['No Tears, best cash-out', t.best === null ? 'None yet' : dollars(t.best)], ['No Tears, most hands', t.hands || 'None yet'], ['Won or lost in all', cash(c.net)], ['Hands won', rate(c.handsWon, c.hands)],
            ['Odds on your side', rate(c.sound, c.hands)], ['Bluffs you got away with', c.lies ? `${c.lies - c.caught} of ${c.lies}` : 'None yet'], ['Liars caught', c.liars], ['Daily streak', `${CAREER.liveStreak(d, today())} (longest ${d.longest})`]];
        $('careerBody').innerHTML = `<dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><h3>Achievements: ${got} of ${CAREER.BADGES.length}</h3>
            <ul class="tags">${CAREER.BADGES.map(b => `<li class="${store.badges[b.id] ? 'got' : ''}"><b>${b.name}</b><span>${b.how}</span>${store.badges[b.id] ? '<em>Earned</em>' : ''}</li>`).join('')}</ul>`;
        askReset(false); $('resetDone').textContent = '';
        if (!$('career').open) openBox('career');
    }
    // Focus goes to the heading, not the Close button at the end, so a long window opens at its top
    function openBox(id) { $(id).showModal(); $(id).querySelector('h2').focus({ preventScroll: true }); $(id).scrollTop = 0; }
    // Wiping a record can't be undone, so the button only opens the question
    function askReset(on) { $('resetAsk').hidden = !on; $('resetBtn').hidden = on; }
    $('resetBtn').onclick = () => { $('resetDone').textContent = ''; askReset(true); play('key'); $('resetNo').focus(); $('resetAsk').scrollIntoView({ block: 'nearest' }); };
    $('resetNo').onclick = () => { askReset(false); play('key'); $('resetBtn').focus(); };
    $('resetYes').onclick = () => {
        CAREER.reset(store); save(); renderStart(); showCareer(); play('shut');
        $('resetDone').textContent = 'Stats reset. You\'re back to a clean sheet.'; $('resetBtn').focus();
    };
    // Copies a result, or selects it to copy by hand where the browser won't allow that
    async function copyResult(text, btn, shown) {
        let ok = false;
        try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
            const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.className = 'offscreen'; document.body.appendChild(t); t.select();
            try { ok = document.execCommand('copy'); } catch (e2) { /* fall through to selecting it */ }
            t.remove();
        }
        if (!ok && shown) getSelection().selectAllChildren(shown);
        play('key'); btn.textContent = ok ? 'Copied. Paste it anywhere' : shown ? 'Selected. Press Ctrl+C to copy' : 'Couldn\'t copy in this browser'; btn.focus({ preventScroll: true });
    }
    const shareBox = text => `<div class="sharebox"><pre id="shareText">${text}</pre><button id="shareBtn">Copy result</button></div>`; // our own text only
    const wireShare = () => { const b = $('shareBtn'), t = $('shareText'); if (b) b.onclick = () => copyResult(t.textContent, b, t); };
    const earned = list => list.map(b => `<p class="earned"><b>${b.name}</b> ${b.how}</p>`).join('');
    // The daily is saved after every hand, so you can leave and pick it up later the same day
    function startDaily() {
        const key = today();
        newGame({ key, scored: !(key in store.daily.results), run: openRun() });
    }
    function renderSound() {
        const on = !!store.sound && store.volume > 0, v = $('volume');
        v.value = Math.round(store.volume * 100); v.style.setProperty('--v', v.value + '%'); v.classList.toggle('off', !on);
        $('soundBtn').textContent = on ? 'Sound on' : 'Sound off'; $('soundBtn').setAttribute('aria-pressed', on);
    }
    function shuffle(a, rng) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

    // One open No Tears sitting at a time, saved after every hand. Each hand's deal is fixed, so reloading can't change it.
    function startTears() {
        const run = tearsRun();
        newGame({ tears: true, id: run ? run.id : Math.floor(Math.random() * 2 ** 32) + 1, run });
    }
    function cashOutFromMenu() {
        const r = tearsRun(), b = $('tearsCash'); if (!r) return;
        if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = `Sure? Leave with ${dollars(runCash(r))}`; play('key'); return; } // it ends the sitting, so ask once
        CAREER.endTears(store, runCash(r), r.hand, START * CAREER.TEARS.stake); save(); play('kaching'); renderStart();
    }
    function newGame(daily) {
        const late = daily && daily.tears ? daily : null;
        if (!daily || !daily.key) daily = null; // buttons pass their click event
        const seed = daily ? CAREER.seed(daily.key, 0) : late ? CAREER.seed(`tears ${late.id}`, 0) : params.has('seed') ? +params.get('seed') : Math.floor(Math.random() * 2 ** 32), rng = LP.mulberry32(seed);
        S = {
            rng, daily, tears: late && { id: late.id }, marks: '', press: Array(N).fill(0), buys: Array(N).fill(0), game: CAREER.newGame(), counts: !daily || daily.scored, oddsOff: !store.odds, hand: 0, stake: daily || late ? 10 : store.stake, rebid: daily || late ? 0 : store.rebid, clock: !daily && !!store.clock, level: daily || late ? 1 : store.level, pnl: Array(N).fill(0), rep: Array(N).fill(1), opener: Math.floor(rng() * N),
            // habits[p] = [strong-bill habit, weak-bill habit, neutral habit]
            habits: CAST.map(c => c.tells ? shuffle(c.tells.slice(), rng) : null), notes: {}, sound: 0, lucky: 0, lies: 0, caught: 0
        };
        const saved = (daily || late || {}).run;
        if (saved) Object.assign(S, JSON.parse(JSON.stringify(saved.state)), { hand: saved.hand });
        document.body.classList.remove('lesson'); $('start').hidden = true; $('game').hidden = false; nextHand();
    }
    function leave() { clearTimeout(timer); FX.clear(); putDollarAway(); stopClock(); S = H = null; $('coach').hidden = true; document.body.classList.remove('lesson'); spot(); $('game').hidden = true; $('start').hidden = false; renderStart(); }

    function nextHand() {
        S.hand++;
        if (S.daily) S.rng = LP.mulberry32(CAREER.seed(S.daily.key, S.hand)); // your play can't change what's dealt later
        if (S.tears) {
            S.rng = LP.mulberry32(CAREER.seed(`tears ${S.tears.id}`, S.hand)); S.stake = CAREER.tearsStake(S.hand);
            if ((S.hand - 1) % CAREER.TEARS.every === 0) S.game = CAREER.newGame(); // achievements still look at ten hands at a time
            for (let i = 1; i < N; i++) if (cashOf(i) < (N - 1) * S.stake) S.buys[i] += START * S.stake - cashOf(i); // the firm backs the traders
        }
        const bills = CAST.map(() => LP.dealBill(S.rng)), seats = S.tears && store.mix ? LP.seating(N, S.hand, h => CAREER.seed(`seats ${S.tears.id}`, h)) : null, moved = S.hand > 1 && !!seats && H ? FX.whereSeats() : null; // its own seed, so the bills are the same either way
        H = new LP.Hand(bills, S.opener, S.rebid, seats);
        S.letters = CAST.map(() => 'ABCDEFGHIJKLMNPQRSTUVWXY'[Math.floor(S.rng() * 24)]);
        S.said = Array(N).fill(''); S.tell = Array(N).fill(''); S.shown = [];
        S.open = new Set();
        $('debrief').hidden = true; $('controls').hidden = false;
        if (S.tears) lateScene(S.hand); else scene(...SCENES[(S.hand - 1) % SCENES.length]);
        const begin = () => { S.drawing = false; step(dealt()); };
        // Only the first opener is random, so only the first hand gets the wheel. Later hands just renumber the seats.
        if (S.hand === 1 && FX.on()) { S.drawing = true; clearTimeout(timer); stopClock(); render(); FX.wheel(H.order.map(i => cap(first(i))), H.order.indexOf(S.opener), begin); }
        else if (moved && FX.on()) { S.drawing = 'seats'; clearTimeout(timer); stopClock(); render(); timer = setTimeout(begin, FX.reseat(moved)); } // everyone changes chairs, then the bills are dealt
        else begin();
        if (S.hand > 1 || phone()) backToTable(); // a phone starts with the table, not the header
    }
    // The review is long, so the next hand can start with the table off screen. Shows as much of it as fits above the buttons.
    const phone = () => matchMedia('(max-width:620px)').matches;
    function backToTable() {
        const box = q => document.querySelector(q).getBoundingClientRect();
        if (phone()) { // the bid buttons are pinned, so only the digits have to clear them
            window.scrollBy({ top: Math.max(box('.table').top - 4, box('#digits').bottom + box('.controls > .actions').height + 8 - window.innerHeight), behavior: 'instant' });
            return;
        }
        const low = box('#controls').bottom, SPARE = 90; // the odds take more lines on your turn
        if (box('#me').top >= 0 && low <= window.innerHeight) return;
        window.scrollBy({ top: Math.max(box('.table').top - 10, Math.min(low + SPARE - window.innerHeight, box('.board').top - 10)), behavior: 'instant' });
    }

    /* ---------- Turn loop ---------- */
    // Deals the bills on screen and returns how long that takes, so nobody bids before you've seen yours
    let fresh = false;
    const dealt = () => { fresh = true; return FX.dealTime(); };
    function step(wait = 0) {
        clearTimeout(timer); stopClock();
        if (S.lesson) return lessonNext(); // only your own moves come through here
        if (H.phase === 'done') { render(); timer = setTimeout(() => countBills(showdown), PACE); return; }
        if (H.turn === 0) resetPick();
        render();
        if (H.turn !== 0) timer = setTimeout(aiMove, PACE + wait); else if (S.clock) startClock(wait);
    }
    /* ---------- Turn clock: optional, and never in the daily or the walkthrough ---------- */
    const LIMIT = 20, HURRY = ['Anita looks at her watch.', 'Vic says, "Any day now."', 'Hal drums his fingers on the desk.', 'Ned whispers, "Is it always this long?"'];
    let clock = null, ranOut = false;
    function startClock(wait) {
        clock = { left: LIMIT * 1000, wait, last: performance.now(), hurry: HURRY[Math.floor(Math.random() * HURRY.length)] }; // not S.rng, so the deals stay the same with or without it
        clock.id = setInterval(tick, 100); paintClock();
    }
    function stopClock() { if (clock) clearInterval(clock.id); clock = null; paintClock(); }
    function tick() {
        const now = performance.now(), gone = Math.min(1000, now - clock.last), before = Math.ceil(clock.left / 1000); clock.last = now;
        if (document.hidden || document.querySelector('dialog[open]')) return; // reading the rules or another tab doesn't cost you time
        if (clock.wait > 0) { clock.wait -= gone; return; }
        clock.left -= gone; const secs = Math.ceil(clock.left / 1000);
        if (clock.left <= 0) return timeUp();
        if (secs !== before && secs <= 5) play('notch');
        paintClock();
    }
    function timeUp() {
        stopClock(); if (!myTurn()) return;
        if (H.phase === 'rebid') return act(0, 'count');
        ranOut = true; if (H.bid) act(0, 'challenge'); else act(0, 'bid', pick.q, pick.d);
    }
    function paintClock() {
        const el = $('clock'), secs = clock ? Math.ceil(clock.left / 1000) : 0;
        el.hidden = !(S && S.clock); el.classList.toggle('low', !!clock && secs <= 5);
        el.querySelector('i').style.width = clock ? `${100 * clock.left / (LIMIT * 1000)}%` : '0';
        el.querySelector('b').textContent = clock ? `${secs}s` : ''; el.querySelector('em').textContent = clock && secs <= 10 ? clock.hurry : '';
    }
    function aiMove() {
        const p = H.turn, c = CAST[p];
        // The AI gets its own bill and the public log only.
        const a = LP.decide({ hand: H.bills[p], n: N, me: p, bid: H.bid, phase: H.phase, challenges: H.challenges, log: H.log, rep: S.rep, press: S.press, style: LP.styleAt(c.style, S.level) }, S.rng);
        if (a.type === 'bid') {
            const held = LP.countOf(H.bills[p], a.d), truth = held >= 2 ? 0 : held === 0 ? 1 : 2;
            const k = S.rng() < 0.65 ? truth : Math.floor(S.rng() * 3), habit = S.habits[p][k];
            S.tell[p] = habit; S.shown.push({ p, habit, held }); act(p, 'bid', a.q, a.d);
        } else { S.tell[p] = ''; act(p, a.type); }
    }
    function act(p, type, q, d) {
        const lit = quiet ? [] : FX.litNow();
        if (type === 'bid') { H.makeBid(p, q, d); S.said = S.said.map((s, i) => i === p ? cap(say(q, d)) : ''); }
        else if (type === 'count') { H.count(p); S.said[p] = 'Count them'; }
        else { H.challenge(p); S.said[p] = 'Challenge'; }
        if (ranOut) { H.log[H.log.length - 1].late = true; ranOut = false; }
        play(type === 'bid' ? 'lever' : 'knock'); step(); if (type === 'bid') pull(p, lit); else if (type === 'challenge') FX.challenge(p);
    }

    /* ---------- Controls ---------- */
    function resetPick() {
        const b = H.bid; // start on the lowest legal raise
        pick = !b ? { q: 3, d: best() } : b.d < 9 ? { q: b.q, d: b.d + 1 } : { q: b.q + 1, d: 0 };
    }
    function best() { let d = 0; for (let i = 1; i < 10; i++) if (LP.countOf(H.bills[0], i) >= LP.countOf(H.bills[0], d)) d = i; return d; }
    const need = () => S.lesson ? S.lesson.need : null; // in the walkthrough, the one move being taught
    const myTurn = () => !(S && S.drawing) && (!S || !S.lesson || need()) && H && H.phase !== 'done' && H.turn === 0;
    function setQ(q) {
        if (!myTurn()) return;
        q = Math.max(H.bid ? H.bid.q : 1, Math.min(N * LP.DIGITS, q));
        if (H.bid && q === H.bid.q && H.bid.d === 9) return; // no higher digit at this count
        pick.q = q; if (!H.legal(q, pick.d)) pick.d = H.bid.d + 1; play('notch'); renderControls();
    }
    function setD(d) {
        if (!myTurn()) return;
        pick.d = d; if (!H.legal(pick.q, d) && pick.q < N * LP.DIGITS) pick.q++; play('key'); renderControls();
    }
    const isNeeded = () => need() && need().type === 'bid' && need().q === pick.q && need().d === pick.d;
    function myBid() { if (myTurn() && H.legal(pick.q, pick.d) && (!S.lesson || isNeeded())) act(0, 'bid', pick.q, pick.d); }
    function myChallenge() { if (myTurn() && H.phase === 'turn' && H.bid && (!S.lesson || need().type === 'challenge')) act(0, 'challenge'); }

    /* ---------- Rendering (all text here is our own, never user input) ---------- */
    function billHTML(i, open, hit) {
        let left = S.shownHits && i in S.shownHits ? S.shownHits[i] : 8; // during a count, matches light up one at a time
        if (!open) return '<div class="bill back" aria-label="Hidden bill">● ● ● ●</div>';
        const l = S.letters[i];
        return `<div class="bill"><i>B</i> ${H.bills[i].map(x => `<b class="${x === hit && left-- > 0 ? 'hit' : ''}">${x}</b>`).join('')} <i>${l}</i></div>`;
    }
    // Who goes in what order this hand, starting with the opener
    const first = i => i ? CAST[i].name.split(' ')[0] : 'you';
    const openerNow = () => H.log.length ? H.log[0].by : H.turn;
    const badge = i => S.drawing || S.unspun ? '' : `<i class="ord" title="Place in this hand\'s order">${(H.order.indexOf(i) - H.order.indexOf(openerNow()) + N) % N + 1}</i>`;
    function lineUp() {
        if (S.drawing === 'seats') return 'The traders are changing seats.';
        if (S.drawing) return 'The wheel picks who opens. Tap it to skip.';
        if (S.unspun) return 'Nobody has opened yet.';
        const from = openerNow(), order = H.order.map((_, k) => H.after(from, k));
        return `Order this hand: ${order.map(i => i ? first(i) : '<b>you</b>').join(', ')}. You're ${['first', 'second', 'third', 'fourth', 'last'][order.indexOf(0)]}.`;
    }
    // How each bid beat the one before it
    function howRaised(e, prev) {
        if (!prev) return 'opens';
        const over = e.q - (e.d > prev.d ? prev.q : prev.q + 1);
        return over > 0 ? `leaps ${over} past the smallest raise` : e.q === prev.q ? 'same count, higher digit' : 'one more';
    }
    // The red bulb on a desk: on while that player has challenged the bid on the board. A raise clears them all.
    function bulb(i) {
        const from = H.log.map(e => e.type).lastIndexOf('bid'), on = H.log.some((e, k) => k > from && e.by === i && e.type === 'challenge');
        return `<i class="bulb ${on ? 'on' : ''}" title="${on ? 'Has challenged this bid' : 'Lights up on a challenge'}"></i>`;
    }
    function render(open) {
        const b = H.bid, hit = open || S.open.size ? b.d : -1;
        document.querySelector('.table').classList.toggle('drawing', !!S.drawing);
        $('hudHand').textContent = S.lesson ? S.lesson.hands[S.hand - 1].title : S.daily ? `Daily no. ${CAREER.dayNumber(S.daily.key)}${S.daily.scored ? '' : ' (practice)'} · Hand ${S.hand} of ${HANDS}` : S.tears ? `No Tears · Hand ${S.hand} · ${dollars(S.stake)} per opponent` : `Hand ${S.hand} of ${HANDS} · $${S.stake} per opponent${S.level === 1 ? '' : ` · ${LEVEL[S.level]}`}`;
        $('hudPnl').innerHTML = `Your cash: <b>${pile(0)}</b> ${diff(S.pnl[0])}`;
        $('seats').innerHTML = H.order.map(i => [CAST[i], i]).map(([c, i]) => i ? `<div id="seat${i}" class="seat ${H.phase !== 'done' && H.turn === i && !S.drawing && !S.unspun ? 'turn' : ''}"><div class="name"><button class="who" aria-label="About ${c.name}: ${c.type}">${badge(i)}${c.name}</button>${bulb(i)}</div><div class="job">${c.job}</div><div class="type">${c.type}</div><div class="pl"><span>Cash</span> <b>${pile(i)}</b> ${diff(S.pnl[i])}</div>
            <div class="said">${S.said[i] ? `<span class="${S.said[i] === 'Challenge' ? 'ch' : ''}">${S.said[i]}</span>` : ''}</div><div class="tell">${S.tell[i] || `<span class="stand-in">${c.type}</span>`}</div>${billHTML(i, open || S.open.has(i), hit)}</div>` : '').join('');
        $('me').innerHTML = billHTML(0, true, open || S.open.has(0) ? hit : -1) + `<div class="plates ${trustOn() ? 'both' : ''}"><div class="till">${badge(0)}${bulb(0)}<span class="yours"><span class="long">Your cash</span><span class="short">Cash</span></span> <b>${pile(0)}</b> ${S.pnl[0] ? `<small>${cash(S.pnl[0])} so far</small>` : ''}</div>${trustMeter()}</div><div class="cap">${lineUp()}</div>`;
        $('boardLabel').textContent = !b ? 'No bid yet' : b.by === 0 ? (b.rebid ? 'You raised your own bid' : 'You bid') : `${CAST[b.by].name} ${b.rebid ? 'raised their own bid' : 'bid'}`;
        $('boardBid').textContent = b ? cap(say(b.q, b.d)) : '—';
        $('boardSub').textContent = S.drawing === 'seats' ? 'Changing seats' : S.drawing ? 'Spinning for who opens' : S.unspun ? 'Nobody has opened yet' : !b ? `${CAST[H.turn].name} open${H.turn ? 's' : ''}${S.hand === 1 ? ', drawn at random' : " (made the last bid)"}` : H.phase === 'rebid' ? 'Everyone challenged' : `${H.challenges} of ${N - 1} have challenged`;
        // One light per opponent. A raise puts them all out.
        $('lights').innerHTML = b ? Array.from({ length: N - 1 }, (_, k) => `<i class="${k < (H.phase === 'turn' ? H.challenges : N - 1) ? 'on' : ''}"></i>`).join('') : '';
        const bids = H.log.filter(e => e.type === 'bid');
        $('log').innerHTML = H.log.map(e => `<li class="${e.type === 'bid' ? '' : 'c'}">${CAST[e.by].name}: ${e.type === 'bid' ? `<b>${say(e.q, e.d)}</b>${e.rebid ? ' (raised own bid)' : ''}<small>${howRaised(e, bids[bids.indexOf(e) - 1])}</small>` : 'challenge'}${e.late ? '<small>Out of time</small>' : ''}</li>`).join('') || '<li class="c">No bids yet</li>';
        $('log').scrollTop = 1e6;
        renderNotes(); renderControls();
        if (fresh) { fresh = false; if (FX.on()) FX.deal(H.order.map((_, k) => H.after(H.turn, k))); else play('paper'); }
    }
    // How far the traders believe your bids: S.rep[0], the score they really use. The walkthrough adds it in the last hand.
    const trustOn = () => !S.lesson || !!S.meter;
    function trustMeter() {
        if (!trustOn()) return '';
        const t = LP.trustOf(S.rep[0]);
        return `<div id="trust" class="trust ${t.label.split(' ')[0].toLowerCase()}" role="img" aria-label="Table's trust in you: ${t.label}" title="How much the traders believe your bids. It moves after each count."><span class="long">Table's trust in you</span><span class="short">Trust</span><span class="bar"><i style="width:${t.pct}%"></i></span><b><span class="long">${t.label}</span><span class="short">${t.label.replace('Known b', 'B').replace(' yet', '')}</span></b></div>`;
    }
    const atRisk = x => S.tears ? Math.min(x, cashOf(0)) : x;
    function renderControls() {
        const on = myTurn(), b = H.bid, me = H.bills[0];
        $('controls').classList.toggle('wait', !on);
        $('qOut').textContent = pick.q;
        $('digits').innerHTML = Array.from({ length: 10 }, (_, d) => `<button data-d="${d}" class="${d === pick.d ? 'on' : ''}" aria-pressed="${d === pick.d}" ${on ? '' : 'disabled'}>${d}</button>`).join('');
        $('qDown').disabled = !on || pick.q <= (b ? b.q + (b.d === 9 ? 1 : 0) : 1); $('qUp').disabled = !on || pick.q >= N * LP.DIGITS;
        const rebid = H.phase === 'rebid';
        $('bidBtn').disabled = !on || !H.legal(pick.q, pick.d) || (!!S.lesson && !isNeeded());
        $('bidBtn').textContent = `${rebid ? 'Raise to' : 'Bid'} ${say(pick.q, pick.d)}`;
        $('chalBtn').hidden = on && rebid; $('chalBtn').disabled = !on || !b || (!!S.lesson && need().type !== 'challenge'); $('countBtn').hidden = !(on && rebid);
        const line = (q, d) => { const held = LP.countOf(me, d), need = Math.max(0, q - held); return `<b>${pct(LP.handOdds(me, N, q, d))}</b> (you hold ${held}, ${need ? `need ${need} more from ${(N - 1) * LP.DIGITS} hidden digits` : 'already covered'})`; };
        $('odds').innerHTML = !on ? (S.drawing === 'seats' ? 'Changing seats' : S.drawing ? 'Spinning for who opens' : H.phase === 'done' ? 'Everyone has challenged. Counting the bills.' : S.lesson ? 'Read the note, then continue' : `Waiting for ${CAST[H.turn].name}`) : !store.odds && !S.lesson ? 'Your move' :
            `${b ? `${cap(say(b.q, b.d))} is good: ${line(b.q, b.d)}<br>` : ''}${cap(say(pick.q, pick.d))} is good: ${line(pick.q, pick.d)}`;
        if (on) $('odds').innerHTML += `<div class="risk">${LP.countOf(me, pick.d) ? '' : `<b>Bluff:</b> you hold no ${pick.d}s. `}If it's counted: your bid wins or loses ${dollars(atRisk((N - 1) * S.stake))}${b && !rebid ? `, a challenge ${dollars(atRisk(S.stake))}` : ''}.${S.tears && cashOf(0) < (N - 1) * S.stake ? ' You can\'t lose more than you have.' : ''}</div>${store.odds && !S.lesson && b && !rebid ? advice() : ''}`;
    }
    // Plain advice for real games. The 50% cutoff is the one that won money in tests/advice.js.
    function advice() {
        const b = H.bid, me = H.bills[0], p = LP.handOdds(me, N, b.q, b.d), who = CAST[b.by].name.split(' ')[0], left = N - 2 - H.challenges;
        let best = null;
        for (let d = 9; d >= 0; d--) { const q = d > b.d ? b.q : b.q + 1, o = LP.handOdds(me, N, q, d); if (!best || o > best.o + 1e-9) best = { q, d, o }; }
        const call = p < 0.5 ? `<b>Challenge looks right.</b> From your bill, ${who}'s bid is more likely false than true.`
            : best.o >= 0.5 ? `<b>Raising looks fine.</b> ${who}'s bid is probably true. Your safest raise is ${say(best.q, best.d)}, ${pct(best.o)}.`
            : `<b>Close one.</b> ${who}'s bid is probably true, but any raise is a long shot. Challenging risks less.`;
        const next = left ? `If you challenge, ${WORDS[left]} more must too before the bills are counted.` : `You're the last to decide: challenge and the bills are counted now, raise and ${who} is off the hook.`;
        return `<div class="tip">${call} ${next}</div>`;
    }
    function renderNotes() {
        const out = [];
        for (let p = 1; p < N; p++) for (const h of CAST[p].tells) {
            const r = S.notes[p + h]; if (r) out.push(`<p><b>${CAST[p].name.split(' ')[0]}</b> ${h}: held ${(r.held / r.n).toFixed(1)} of the digit on average (${r.n} bid${r.n === 1 ? '' : 's'})</p>`);
        }
        $('notes').innerHTML = `<p>${CAST.slice(1).map(c => `<b>${c.name.split(' ')[0]}:</b> ${c.type.toLowerCase()}`).join('<br>')}</p>` + (out.join('') || '<p>After each count, this records what each trader held when they showed a habit. An average bill holds 0.8 of any digit.</p>');
    }

    /* ---------- Showdown and debrief ---------- */
    // The bills turn over one at a time, starting left of the bidder, and a counter ticks up each match.
    function countBills(done) {
        if (quiet) { CAST.forEach((c, i) => S.open.add(i)); done(); return; }
        const b = H.bid, order = H.order.map((_, k) => H.after(b.by, k + 1)); let total = 0, k = 0;
        S.shownHits = {};
        const next = () => {
            if (k === N) { if (total < b.q) { FX.missed(); play('thud'); } S.shownHits = null; timer = setTimeout(done, PACE * 0.5); return; }
            const i = order[k++]; let left = LP.countOf(H.bills[i], b.d);
            S.open.add(i); S.shownHits[i] = 0; play('paper'); show(); FX.turnOver(i);
            const matches = [...document.querySelectorAll(`${i ? `#seat${i}` : '#me'} .bill b`)].filter(e => +e.textContent === b.d);
            const tick = () => {
                if (!left) { timer = setTimeout(next, PACE * 0.32); return; }
                const e = matches[S.shownHits[i]++]; left--; total++; play('tally'); $('boardBid').textContent = total; flip();
                if (e) { e.classList.add('hit'); FX.match(e); }
                if (total === b.q) { FX.made(); play('made'); }
                timer = setTimeout(tick, PACE * 0.17);
            };
            timer = setTimeout(tick, PACE * 0.24);
        };
        const show = () => { render(); $('boardLabel').textContent = `Counting ${b.d}s. The bid needs ${b.q}`; $('boardBid').textContent = total; $('boardSub').textContent = `${S.open.size} of ${N} bills`; };
        next();
    }
    const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
    const flip = () => restart($('boardBid'), 'flip');
    // The lever comes down, the board spins to the new bid, and any lit bulbs die out
    const pull = (p, lit) => {
        if (quiet) return;
        restart($('lever'), 'pull'); FX.goDark(lit); FX.spoke(p);
        if (FX.on()) FX.spin(...cap(say(H.bid.q, H.bid.d)).split(' ')); else flip();
    };
    function showdown() {
        const r = H.settle(S.stake), b = H.bid, me = H.bills[0], mine = b.by === 0;
        const full = Math.abs(r.pay[0]);
        if (S.tears) r.pay = LP.cover(r.pay, b.by, cashOf(0));
        const allIn = Math.abs(r.pay[0]) < full;
        const before = CAST.map((c, i) => cashOf(i)); r.pay.forEach((x, i) => { S.pnl[i] += x; });
        S.shown.forEach(s => { const n = S.notes[s.p + s.habit] ??= { n: 0, held: 0 }; n.n++; n.held += s.held; });
        const trusted = S.rep[0]; LP.updateRep(S.rep, H); if (S.press) LP.updatePress(S.press, H);
        const knew = S.known; S.known = !!S.press && S.press[0] > LP.PRESS.from; S.opener = b.by;
        const p = LP.handOdds(me, N, b.q, b.d), won = r.pay[0] > 0, sound = mine ? p >= 0.5 : p < 0.5;
        S.sound += sound; if (won && !sound) S.lucky++;
        play(won ? 'kaching' : 'shut'); render(true); FX.pay(r.pay, b.by, before, CAST.map((c, i) => cashOf(i)), dollars); if (trustOn()) FX.trust(LP.trustOf(trusted).pct);
        $('boardLabel').textContent = `${mine ? 'You' : CAST[b.by].name} bid ${say(b.q, b.d)}`;
        $('boardBid').textContent = `${r.total} on the table`; $('boardSub').textContent = r.good ? 'The bid is good' : 'The bid falls short';
        const what = mine ? `From your bill alone, your bid was ${pct(p)} to be good.` : `From your bill alone, the bid you challenged was ${pct(p)} to be good.`;
        const verdict = sound ? (won ? 'The odds were with you and it paid.' : 'The odds were with you. You were unlucky.')
            : (won ? 'The odds were against you, so this was either a good read or good luck.' : 'The odds were against you, so you needed a read to justify it.');
        // Bids on a digit you held none of, and whether the table ever made you prove one
        const lies = H.log.filter(e => e.type === 'bid' && e.by === 0 && !LP.countOf(me, e.d)), caught = mine && !LP.countOf(me, b.d) && !r.good;
        S.lies += lies.length; S.caught += caught;
        const bluffed = caught ? ` You were caught bluffing: you held no ${b.d}s.` : lies.length ? ` You bluffed ${lies.length === 1 ? 'once' : lies.length + ' times'} this hand and weren't caught.` : '';
        const rows = H.log.filter(e => e.type === 'bid').map(e => {
            const held = LP.countOf(H.bills[e.by], e.d), tot = H.bills.reduce((s, x) => s + LP.countOf(x, e.d), 0);
            return `<tr><td>${CAST[e.by].name}</td><td>${cap(say(e.q, e.d))}</td><td class="n">${held}${held ? '' : ' (bluff)'}</td><td class="n">${pct(LP.handOdds(H.bills[e.by], N, e.q, e.d))}</td><td class="n ${tot >= e.q ? 'good' : 'bad'}">${tot}, ${tot >= e.q ? 'good' : 'short'}</td></tr>`;
        }).join('');
        // Who pays whom: the bidder settles with each opponent separately
        const others = `${mine ? 'each opponent' : 'each of you'}`, who = mine ? 'You' : CAST[b.by].name;
        const flow = r.good ? `The bid was good, so each challenger pays ${mine ? 'you' : who} $${S.stake}.` : `The bid fell short, so ${mine ? 'you pay' : `${who} pays`} ${others} $${S.stake}.`;
        const short = allIn ? ` You couldn't cover the full stake, so you played for the ${dollars(Math.abs(r.pay[0]))} you had.` : '';
        const pay = CAST.map((c, i) => `<tr><td>${c.name}${i === b.by ? ' (bidder)' : ''}</td><td class="n ${tone(r.pay[i])}">${cash(r.pay[i])}</td><td class="n">${pile(i)}</td></tr>`).join('');
        const broke = !!S.tears && cashOf(0) <= 0, last = S.tears ? broke : S.hand >= HANDS && !S.lesson;
        const spotted = !S.known ? '' : knew ? '<p class="spotted">The table still expects you to challenge everything.</p>' : '<p class="spotted"><b>The table has noticed.</b> You keep challenging when you had a comfortable raise. The traders now bluff less and count on you to challenge true bids. Raise a few good ones and they\'ll forget.</p>';
        const next = S.tears && !broke ? CAREER.tearsStake(S.hand + 1) : S.stake, steps = next > S.stake ? `<p class="spotted"><b>The stake doubles next hand,</b> to ${dollars(next)} per opponent. ${cashOf(0) > (N - 1) * next ? `A lost bid will cost ${dollars((N - 1) * next)}` : 'One lost bid can take everything you have'}. You have ${pile(0)}.</p>` : '';
        const fresh = S.lesson || !S.counts ? [] : keepScore(r, p, last);
        $('controls').hidden = true; $('debrief').hidden = false;
        $('debrief').innerHTML = `<h2>${won ? 'You collect' : 'You pay'} <span class="${tone(r.pay[0])}">$${Math.abs(r.pay[0]).toLocaleString('en-US')}</span>. You now have ${pile(0)}</h2>${earned(fresh)}<p>${what} ${verdict}${bluffed}</p>${trustOn() ? `<p class="spotted"><b>Trust: ${LP.trustOf(S.rep[0]).label}.</b> ${LP.trustWhy(H, 0, trusted, S.rep[0])}</p>` : ''}${steps}${spotted}
            <div id="pay"><p><b>Who pays:</b> ${flow}${short}</p><table><thead><tr><th>Trader</th><th>This hand</th><th>Cash now</th></tr></thead><tbody>${pay}</tbody></table></div>
            <div class="scroll"><table><thead><tr><th>Bidder</th><th>Bid</th><th>They held</th><th>Odds from their bill</th><th>On the table</th></tr></thead><tbody>${rows}</tbody></table></div>
            <p class="note">Odds count one bill only. They ignore anything learned from other bids.${last || S.lesson ? '' : ` ${cap(first(b.by))} made the last bid, so ${first(b.by)} open${b.by ? 's' : ''} the next hand.`}</p><div class="row actions">${S.tears && !broke ? `<button id="cashBtn">Cash out ${pile(0)}</button>` : ''}<button id="nextBtn" class="primary">${last ? 'See the final tally' : 'Next hand'}</button></div>`;
        if (S.lesson) { $('nextBtn').parentElement.remove(); return; }
        if ($('cashBtn')) $('cashBtn').onclick = () => { S.closing = CAREER.endTears(store, cashOf(0), S.hand, START * CAREER.TEARS.stake); save(); finishTears(); };
        $('nextBtn').onclick = broke ? finishTears : last ? finish : nextHand; $('nextBtn').focus({ preventScroll: true });
        const btn = $('nextBtn'); timer = setTimeout(() => { if (btn.isConnected) $('debrief').scrollIntoView({ block: 'nearest', behavior: FX.on() ? 'smooth' : 'auto' }); }, FX.payTime()); // let the money land first
    }
    // Records a counted hand as soon as it's settled, and the whole game with the last one
    function keepScore(r, p, last) {
        const f = CAREER.readHand(H.log, H.bid, r.good, p, (i, d) => LP.countOf(H.bills[i], d));
        if (store.odds) S.oddsOff = false;
        S.marks += r.pay[0] > 0 ? 'w' : 'l';
        const fresh = CAREER.addHand(store, S.game, f, r.pay[0]);
        if (S.tears) {
            S.top = Math.max(S.top || 0, cashOf(0));
            if (last) S.closing = CAREER.endTears(store, 0, S.hand, START * CAREER.TEARS.stake); // broke counts at once, so closing the page can't undo it
            else store.tears.run = { id: S.tears.id, hand: S.hand, state: snapshot() };
        } else if (last) S.closing = CAREER.addGame(store, S.game, S.pnl, S.stake, S.oddsOff, S.daily && S.daily.key, S.marks, S.level);
        else if (S.daily) store.daily.run = { key: S.daily.key, hand: S.hand, state: snapshot() };
        save(); return fresh;
    }
    // What a sitting needs to carry on later. Habits come back from the seed.
    function snapshot() {
        const { pnl, rep, press, buys, opener, notes, sound, lucky, lies, caught, game, oddsOff, top, known, marks } = S;
        return JSON.parse(JSON.stringify({ pnl, rep, press, buys, opener, notes, sound, lucky, lies, caught, game, oddsOff, top, known, marks }));
    }
    const shoutout = () => `<div class="support">${$('support').innerHTML}</div>`; // the same box as the start screen
    function finishTears() {
        const left = cashOf(0), t = store.tears; play(left > START * CAREER.TEARS.stake ? 'kaching' : 'shut');
        $('scene').innerHTML = left ? '<b>Time to go.</b> You fold the dollar bill into your wallet and get your coat. Vic says you\'re leaving too early.' : '<b>No tears.</b> You turn out your pockets, shake hands around the desk, and walk to the elevator. Nobody whines. That\'s the rule.';
        $('debrief').innerHTML = `<h2>${left ? `You walk away with <span class="${tone(left - START * CAREER.TEARS.stake)}">${pile(0)}</span>` : '<span class="bad">You\'re broke</span>'} after ${S.hand} hand${S.hand === 1 ? '' : 's'}</h2>${earned(S.closing || [])}
            <p>You sat down with ${dollars(START * CAREER.TEARS.stake)}. The most you had was ${dollars(Math.max(S.top || 0, START * CAREER.TEARS.stake))}, and the stake reached ${dollars(S.stake)} per opponent.</p>
            <p>The odds from your bill were on your side in ${S.sound} of ${S.hand} counts. ${S.lies ? `You bluffed ${S.lies} time${S.lies === 1 ? '' : 's'} and were caught ${S.caught}.` : 'You never bid a digit you had none of.'}</p>
            <p><b>Your records:</b> best walk-away ${dollars(t.best)}, longest sitting ${t.hands} hand${t.hands === 1 ? '' : 's'}.</p>
            ${shareBox(CAREER.shareTears(left, S.hand))}${shoutout()}<div class="row actions"><button id="menuBtn">Back to the menu</button><button id="nextBtn" class="primary">Sit down again</button></div>`;
        wireShare(); $('menuBtn').onclick = leave; $('nextBtn').onclick = startTears; $('nextBtn').focus({ preventScroll: true }); $('debrief').scrollIntoView({ block: 'nearest' });
    }
    function finish() {
        const me = S.pnl[0]; play(me > 0 ? 'kaching' : 'shut');
        const streak = store.daily.streak, dailyLine = !S.daily ? '' : S.daily.scored ? `<p><b>Daily no. ${CAREER.dayNumber(S.daily.key)} is in the book.</b> ${streak > 1 ? `That's ${days(streak)} in a row.` : 'Come back tomorrow to build a streak.'} New deals at midnight.</p>` : '<p>That was a practice replay, so your scored result stands.</p>';
        scene('3:40', `The phones light up again. Chairs swivel back to the desks and the dollars go back in their pockets.${me < 0 ? ' No tears.' : ''}`);
        const order = CAST.map((c, i) => i).sort((a, b) => S.pnl[b] - S.pnl[a]);
        $('debrief').innerHTML = `<h2>You finish with ${pile(0)}, <span class="${tone(me)}">${me === 0 ? 'even' : (me > 0 ? 'up ' : 'down ') + '$' + Math.abs(me).toLocaleString('en-US')}</span></h2>${earned(S.closing || [])}${dailyLine}${S.daily && S.daily.key in store.daily.results ? shareBox(CAREER.shareDaily(store, S.daily.key)) : ''}
            <p>The odds from your bill were on your side in ${S.sound} of ${HANDS} counts. ${S.lucky ? `You won ${S.lucky} with the odds against you.` : ''} ${S.lies ? `You bluffed ${S.lies} time${S.lies === 1 ? '' : 's'} and were caught ${S.caught}.` : 'You never bid a digit you had none of. Try a small bluff next game.'}</p>
            <table><thead><tr><th>Trader</th><th>Cash</th><th>Won or lost</th></tr></thead><tbody>${order.map(i => `<tr><td>${CAST[i].name}</td><td class="n">${pile(i)}</td><td class="n ${tone(S.pnl[i])}">${cash(S.pnl[i])}</td></tr>`).join('')}</tbody></table>
            <h3>Their habits this game</h3>${CAST.slice(1).map((c, i) => `<p>${c.name}: usually ${S.habits[i + 1][0]} with a strong bill, ${S.habits[i + 1][1]} on a bluff.</p>`).join('')}
            ${shoutout()}<div class="row actions"><button id="nextBtn" class="primary">${S.daily ? 'Back to the menu' : 'Play again'}</button></div>`;
        wireShare(); $('nextBtn').onclick = S.daily ? leave : newGame; $('nextBtn').focus({ preventScroll: true }); $('debrief').scrollIntoView({ block: 'nearest' });
    }

    /* ---------- Walkthrough ---------- */
    const solved = new Set(); // quizzes already answered, so going back never locks Continue again
    function setLesson() {
        pick = { q: 1, d: 0 };
        S = {
            rng: LP.mulberry32(1986), hand: 0, stake: 10, pnl: Array(N).fill(0), rep: Array(N).fill(1), opener: 0,
            habits: CAST.map(c => c.tells ? c.tells.slice() : null), notes: {}, sound: 0, lucky: 0, lies: 0, caught: 0, unspun: true, lesson: { hands: LESSON.hands, need: null, i: -1 } // unspun: nobody knows the order until the wheel step
        };
        S.habits[2] = [CAST[2].tells[1], CAST[2].tells[0], CAST[2].tells[2]]; // Vic grins when he has nothing
    }
    // Previous: replay the script quietly from the start to the step before, so the table, the cash, and the note always agree.
    function lessonBack() {
        let hand = S.hand, i = S.lesson.i - 1;
        if (i < 0) { if (hand === 1) return; hand--; i = S.lesson.hands[hand - 1].beats.length - 1; }
        clearTimeout(timer); FX.clear(); putDollarAway(); quiet = true;
        try {
            setLesson(); lessonHand();
            while (S.hand < hand || S.lesson.i < i) {
                const beats = S.lesson.hands[S.hand - 1].beats, you = beats[S.lesson.i].you;
                if (you) { pick = { q: you.q || pick.q, d: you.d ?? pick.d }; act(0, you.type, you.q, you.d); }
                else if (S.lesson.i + 1 < beats.length) lessonNext(); else lessonHand();
            }
        } finally { quiet = false; }
        play('key'); coach(...S.lesson.note);
        if (!$('coachBack').disabled) $('coachBack').focus({ preventScroll: true });
    }
    function startLesson() {
        solved.clear(); setLesson();
        document.body.classList.add('lesson'); $('start').hidden = true; $('game').hidden = false; window.scrollTo(0, 0); lessonHand();
        if (getComputedStyle($('coach')).position !== 'fixed') window.scrollTo({ top: document.querySelector('.layout').getBoundingClientRect().top + window.scrollY - 10, behavior: 'instant' }); // the whole table fits from here
    }
    function lessonHand() {
        const x = S.lesson.hands[S.hand++];
        H = new LP.Hand(x.bills, x.opener, false);
        S.letters = ['D', 'K', 'H', 'A', 'M']; S.said = Array(N).fill(''); S.tell = Array(N).fill(''); S.shown = []; S.open = new Set(); dealt();
        S.lesson.i = -1; $('debrief').hidden = true; $('controls').hidden = false; lessonNext();
    }
    // The real dollar at the start: covers your bill until you continue, then turns into it
    let lifting = false;
    function putDollarAway() { const el = $('dollar'); el.getAnimations({ subtree: true }).forEach(a => a.cancel()); el.hidden = true; lifting = false; }
    function placeDollar() { const el = $('dollar'), b = document.querySelector('#me .bill'); if (!el.hidden && !lifting && b) el.style.top = b.getBoundingClientRect().bottom - el.parentElement.getBoundingClientRect().top - el.parentElement.clientTop - el.offsetHeight + 'px'; }
    function dollar(b) {
        const el = $('dollar');
        if (b.dollar) {
            const chars = ['B', ...H.bills[0], S.letters[0]], row = (x, y) => chars.map((c, k) => `<text x="${x + k * 12.2 + (k > 0) * 4 + (k > 8) * 4}" y="${y}">${c}</text>`).join('');
            $('serialTop').innerHTML = row(287, 72); $('serialLow').innerHTML = row(66, 148);
            putDollarAway(); el.hidden = false; placeDollar(); FX.showDollar(el);
        } else if (!el.hidden && !lifting) {
            if (!FX.on()) return putDollarAway();
            lifting = true; FX.liftSerial(el, putDollarAway);
        }
    }
    window.addEventListener('resize', placeDollar);
    function spot(sel) { document.querySelectorAll('.spot').forEach(e => e.classList.remove('spot')); if (sel) document.querySelector(sel).classList.add('spot'); }
    function lessonNext() {
        const L = S.lesson, x = L.hands[S.hand - 1], b = x.beats[++L.i], lit = quiet || !b.ai ? [] : FX.litNow(); let text = b.say;
        if (b.quiz || b.after) { L.need = null; if (!b.after && H.phase !== 'done') renderControls(); spot(b.spot); coach(text || b.quiz, L.i + 1, x.beats.length, b); return; }
        L.need = b.you || null;
        if (b.ai) {
            const { p, type, q, d } = b.ai;
            if (type === 'bid') {
                const habit = S.habits[p][b.tell]; S.tell[p] = habit; S.shown.push({ p, habit, held: LP.countOf(H.bills[p], d) });
                H.makeBid(p, q, d); S.said = S.said.map((s, i) => i === p ? cap(say(q, d)) : ''); text = text.replace('{habit}', habit);
            } else { S.tell[p] = ''; H.challenge(p); S.said[p] = 'Challenge'; }
            play(type === 'bid' ? 'lever' : 'knock');
        }
        if (b.you) resetPick();
        if (b.wheel) { // explain the wheel while it spins, then where it landed
            const landed = () => { S.unspun = false; render(); spot(b.spot); coach(text, L.i + 1, x.beats.length, b); };
            if (!FX.on()) return landed();
            spot(); coach(b.spin, L.i + 1, x.beats.length, b); $('coachGo').disabled = $('coachBack').disabled = true; // Continue comes back once it stops
            FX.wheel(CAST.map((c, i) => cap(first(i))), x.opener, landed); bringIn('.wheel svg', []); return;
        }
        if (b.count) { // let the count play out, then explain it
            spot(); if (!quiet) { $('coach').classList.add('idle'); $('coachGo').disabled = $('coachBack').disabled = true; bringIn('.board', NEAR); }
            countBills(() => { showdown(); coach(text, L.i + 1, x.beats.length, b); });
            return;
        }
        const alone = b.meter && FX.on() ? FX.whereTill() : null; if (b.meter) S.meter = true;
        render(); if (alone) FX.meterIn(alone); if (b.ai) { if (b.ai.type === 'bid') pull(b.ai.p, lit); else FX.challenge(b.ai.p); }
        spot(b.ai ? (b.ai.type === 'challenge' ? '.board' : `#seat${b.ai.p}`) : b.spot);
        coach(text, L.i + 1, x.beats.length, b);
    }
    // Scrolls only when the thing being explained is off screen, and then brings in as much of the table around it as fits.
    function bringIn(spot, groups) {
        const dock = $('coach'), top = 10, bottom = (getComputedStyle(dock).position === 'fixed' ? dock.getBoundingClientRect().top : window.innerHeight) - 10;
        const box = (list) => { const r = list.map((q) => document.querySelector(q)).filter((e) => e && e.offsetHeight).map((e) => e.getBoundingClientRect()); return { top: Math.min(...r.map((x) => x.top)), bottom: Math.max(...r.map((x) => x.bottom)) }; };
        const s = box([spot]); if (!Number.isFinite(s.top) || (s.top >= top - 2 && s.bottom <= bottom + 2)) return;
        const fits = (g) => g.bottom - g.top <= bottom - top, b = groups.map(box).find((g) => fits(g) && g.top <= s.top && g.bottom >= s.bottom) || s;
        const by = b.top < top || !fits(b) ? b.top - top : b.bottom - bottom;
        window.scrollBy({ top: by, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    const NEAR = [['.table', '#controls'], ['.board', '#me', '#controls'], ['.table'], ['#seats', '.board'], ['.board', '#me']];
    function coach(html, i, n, b) {
        S.lesson.note = [html, i, n, b]; if (quiet) return;
        dollar(b);
        const last = i === n, end = last && S.hand === S.lesson.hands.length;
        $('coach').hidden = false; $('coach').classList.remove('idle');
        $('coach').innerHTML = `<div class="step"><span>Step ${i} of ${n}</span><span>Your cash: ${pile(0)}</span></div><p>${html}</p>${b.quiz ? `<div class="quiz">${b.options.map((o, k) => `<button data-k="${k}">${o[0]}</button>`).join('')}</div><p class="reply" role="status"></p>` : ''}<div class="row">${b.you ? '' : end ? '<button id="coachGo">Play a real game</button><button id="coachAgain" class="plain">Replay the walkthrough</button>' : `<button id="coachGo">${last ? 'Next hand' : 'Continue'}</button>`}<button id="coachBack" class="plain" ${i === 1 && S.hand === 1 ? 'disabled' : ''}>Previous</button><button id="coachQuit" class="plain">${end ? 'Back to the menu' : 'Leave walkthrough'}</button></div>`;
        if ($('coachGo')) { $('coachGo').onclick = end ? () => { $('coach').hidden = true; newGame(); } : last ? lessonHand : lessonNext; $('coachGo').focus({ preventScroll: true }); }
        if (b.quiz) { // Continue unlocks on the right answer; wrong ones explain why and let you retry
            $('coachGo').disabled = !solved.has(b);
            $('coach').querySelectorAll('.quiz button').forEach(q => { q.onclick = () => {
                const [, right, reply] = b.options[+q.dataset.k];
                $('coach').querySelector('.reply').textContent = reply; q.classList.add(right ? 'right' : 'wrong'); play(right ? 'tally' : 'key');
                if (right) { solved.add(b); $('coach').querySelectorAll('.quiz button').forEach(z => { z.disabled = true; }); $('coachGo').disabled = false; $('coachGo').focus({ preventScroll: true }); }
            }; });
        }
        if ($('coachAgain')) $('coachAgain').onclick = startLesson;
        $('coachBack').onclick = lessonBack; $('coachQuit').onclick = leave;
        const at = document.querySelector('.spot');
        if (at) bringIn('.spot', NEAR);
    }

    /* ---------- Events ---------- */
    document.querySelectorAll('.seg').forEach(seg => seg.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { play('key'); store[seg.dataset.opt] = +b.dataset.v; save(); renderStart(); } }));
    $('dealBtn').onclick = newGame; $('dailyBtn').onclick = startDaily; $('dailyShare').onclick = () => { const k = today(); if (k in store.daily.results) copyResult(CAREER.shareDaily(store, k), $('dailyShare')); else renderDaily(); }; $('tearsBtn').onclick = startTears; $('tearsCash').onclick = cashOutFromMenu; $('careerBtn').onclick = showCareer; $('learnBtn').onclick = startLesson; $('quitBtn').onclick = leave; $('helpBtn').onclick = () => openBox('help');
    $('people').querySelector('.cast').innerHTML = $('helpCast').innerHTML = CAST.slice(1).map(c => `<li><b>${c.name}</b> <em>${c.type}</em><span>${c.job.replace(/\.$/, '')}. ${c.about}</span></li>`).join('');
    $('seats').onclick = e => { if (e.target.closest('.seat')) openBox('people'); };
    $('soundBtn').onclick = () => { // turning sound back on from zero needs a level you can hear
        const on = store.sound && store.volume > 0; store.sound = on ? 0 : 1;
        if (!on && !store.volume) { store.volume = 0.5; SND.setVolume(0.5); }
        save(); renderSound(); play('key'); };
    // Drag to set the level; letting go plays one key so you can judge it
    $('volume').oninput = e => { store.volume = +e.target.value / 100; store.sound = 1; SND.setVolume(store.volume); save(); renderSound(); };
    $('volume').onchange = () => play('key');
    $('qDown').onclick = () => setQ(pick.q - 1); $('qUp').onclick = () => setQ(pick.q + 1);
    $('digits').onclick = e => { const b = e.target.closest('button'); if (b) { setD(+b.dataset.d); $('digits').children[pick.d].focus(); } };
    $('bidBtn').onclick = myBid; $('chalBtn').onclick = myChallenge; $('countBtn').onclick = () => { if (myTurn() && H.phase === 'rebid') act(0, 'count'); };
    document.addEventListener('keydown', e => {
        if (!H || document.querySelector('dialog[open]') || e.target.id === 'volume' || e.ctrlKey || e.metaKey || e.altKey || !myTurn()) return;
        if (/^[0-9]$/.test(e.key)) setD(+e.key);
        else if (e.key === 'ArrowUp') { e.preventDefault(); setQ(pick.q + 1); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); setQ(pick.q - 1); }
        else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') myBid();
        else if (e.key.toLowerCase() === 'c' && !e.repeat) myChallenge();
    });
    renderStart();
})();
