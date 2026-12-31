(function () {
    'use strict';
    const $ = id => document.getElementById(id), HANDS = 10, N = 5, KEY = 'liarsPoker.v1';
    const params = new URLSearchParams(location.search), PACE = params.has('fast') ? 60 : 1050;
    const CAST = [
        { name: 'You' },
        { name: 'Anita Rao', job: 'Arbitrage, Ph.D.', style: 'quant', tells: ['taps a pencil twice', 'looks at the ceiling', 'squares up her notepad'] },
        { name: 'Vic Moretti', job: 'Mortgages, very loud', style: 'bluffer', tells: ['grins at the whole desk', 'reaches for a cheeseburger', 'leans back in his chair'] },
        { name: 'Hal Brandt', job: 'Governments, 20 years in', style: 'oldhand', tells: ['relights his cigar', 'folds his arms', 'clears his throat'] },
        { name: 'Skip Dunne', job: 'Trainee, week three', style: 'rookie', tells: ['checks his bill again', 'straightens his tie', 'laughs too quickly'] }
    ];
    const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
    const say = (q, d) => `${WORDS[q] || q} ${d}${q === 1 ? '' : 's'}`;
    const cap = s => s[0].toUpperCase() + s.slice(1);
    const pct = p => p > 0.995 && p < 1 ? '>99%' : p < 0.005 && p > 0 ? '<1%' : Math.round(p * 100) + '%';
    const cash = x => (x < 0 ? '−$' : x > 0 ? '+$' : '$') + Math.abs(x).toLocaleString('en-US');
    const START = 50, dollars = x => '$' + x.toLocaleString('en-US'); // everyone sits down with 50 stakes, more than ten lost bids can cost
    const pile = i => dollars(START * S.stake + S.pnl[i]);
    const diff = x => x ? `<small class="${tone(x)}">${cash(x)}</small>` : '';
    const tone = x => x > 0 ? 'good' : x < 0 ? 'bad' : '';

    let store = { stake: 10, rebid: 0, odds: 1, sound: 1, volume: 0.8, games: 0, best: null };
    try { store = Object.assign(store, JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* private mode */ }
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* private mode */ } };
    const play = name => { if (store.sound && store.volume > 0) SND.play(name); };
    SND.setVolume(store.volume);

    let S = null, H = null, timer = null, pick = { q: 1, d: 0 };

    /* ---------- Start screen ---------- */
    // True of bonds in any year, so nothing here poses as a real 1986 quote.
    const TAPE = ['LIAR\'S POKER', 'YIELDS UP, BOND PRICES DOWN', '1 BASIS POINT = 0.01%', 'TREASURIES TRADE IN 32NDS: 99-16 = 99.50', 'LONGER BONDS SWING MORE WHEN RATES MOVE', 'NINE IS HIGH', 'A MORTGAGE BOND GETS PAID BACK EARLY WHEN HOMEOWNERS REFINANCE', 'CREDIT SPREAD = EXTRA YIELD OVER TREASURIES'];
    $('tape').innerHTML = [...TAPE, ...TAPE].map(t => `<span>${t}</span>`).join('');
    function renderStart() {
        document.querySelectorAll('.seg').forEach(seg => seg.querySelectorAll('button').forEach(b => {
            const on = +b.dataset.v === store[seg.dataset.opt]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
        }));
        $('rebidNote').textContent = store.rebid ? 'A common rule for the game, not described in the book.' : 'As the book describes it.';
        $('stakeNote').textContent = `Everyone sits down with ${dollars(START * store.stake)}. A bidder wins or loses ${dollars(4 * store.stake)} when the bills are counted.`;
        $('record').textContent = store.games ? `${store.games} game${store.games === 1 ? '' : 's'} finished. Best result: ${cash(store.best)}.` : '';
        renderSound();
    }
    function renderSound() {
        const on = !!store.sound && store.volume > 0, v = $('volume');
        v.value = Math.round(store.volume * 100); v.style.setProperty('--v', v.value + '%'); v.classList.toggle('off', !on);
        $('soundBtn').textContent = on ? 'Sound on' : 'Sound off'; $('soundBtn').setAttribute('aria-pressed', on);
    }
    function shuffle(a, rng) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

    function newGame() {
        const seed = params.has('seed') ? +params.get('seed') : Math.floor(Math.random() * 2 ** 32), rng = LP.mulberry32(seed);
        S = {
            rng, hand: 0, stake: store.stake, pnl: Array(N).fill(0), rep: Array(N).fill(1), opener: Math.floor(rng() * N),
            // habits[p] = [strong-bill habit, weak-bill habit, neutral habit]
            habits: CAST.map(c => c.tells ? shuffle(c.tells.slice(), rng) : null), notes: {}, sound: 0, lucky: 0, lies: 0, caught: 0
        };
        document.body.classList.remove('lesson'); $('start').hidden = true; $('game').hidden = false; nextHand();
    }
    function leave() { clearTimeout(timer); S = H = null; $('coach').hidden = true; document.body.classList.remove('lesson'); spot(); $('game').hidden = true; $('start').hidden = false; renderStart(); }

    function nextHand() {
        S.hand++;
        H = new LP.Hand(CAST.map(() => LP.dealBill(S.rng)), S.opener, store.rebid);
        S.letters = CAST.map(() => 'ABCDEFGHIJKLMNPQRSTUVWXY'[Math.floor(S.rng() * 24)]);
        S.said = Array(N).fill(''); S.tell = Array(N).fill(''); S.shown = [];
        S.open = new Set();
        $('debrief').hidden = true; $('controls').hidden = false;
        play('paper'); step();
    }

    /* ---------- Turn loop ---------- */
    function step() {
        clearTimeout(timer);
        if (S.lesson) return lessonNext(); // only your own moves come through here
        if (H.phase === 'done') { render(); timer = setTimeout(() => countBills(showdown), PACE); return; }
        if (H.turn === 0) resetPick();
        render();
        if (H.turn !== 0) timer = setTimeout(aiMove, PACE);
    }
    function aiMove() {
        const p = H.turn, c = CAST[p];
        // The AI gets its own bill and the public log only.
        const a = LP.decide({ hand: H.bills[p], n: N, me: p, bid: H.bid, phase: H.phase, challenges: H.challenges, log: H.log, rep: S.rep, style: LP.STYLES[c.style] }, S.rng);
        if (a.type === 'bid') {
            const held = LP.countOf(H.bills[p], a.d), truth = held >= 2 ? 0 : held === 0 ? 1 : 2;
            const k = S.rng() < 0.65 ? truth : Math.floor(S.rng() * 3), habit = S.habits[p][k];
            S.tell[p] = habit; S.shown.push({ p, habit, held }); act(p, 'bid', a.q, a.d);
        } else { S.tell[p] = ''; act(p, a.type); }
    }
    function act(p, type, q, d) {
        if (type === 'bid') { H.makeBid(p, q, d); S.said = S.said.map((s, i) => i === p ? cap(say(q, d)) : ''); }
        else if (type === 'count') { H.count(p); S.said[p] = 'Count them'; }
        else { H.challenge(p); S.said[p] = 'Challenge'; }
        play(type === 'bid' ? 'lever' : 'knock'); step(); if (type === 'bid') pull();
    }

    /* ---------- Controls ---------- */
    function resetPick() {
        const b = H.bid; // start on the lowest legal raise
        pick = !b ? { q: 3, d: best() } : b.d < 9 ? { q: b.q, d: b.d + 1 } : { q: b.q + 1, d: 0 };
    }
    function best() { let d = 0; for (let i = 1; i < 10; i++) if (LP.countOf(H.bills[0], i) >= LP.countOf(H.bills[0], d)) d = i; return d; }
    const need = () => S.lesson ? S.lesson.need : null; // in the walkthrough, the one move being taught
    const myTurn = () => (!S || !S.lesson || need()) && H && H.phase !== 'done' && H.turn === 0;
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
        if (!open) return '<div class="bill back" aria-label="Hidden bill">● ● ● ●</div>';
        const l = S.letters[i];
        return `<div class="bill"><i>B</i> ${H.bills[i].map(x => `<b class="${x === hit ? 'hit' : ''}">${x}</b>`).join('')} <i>${l}</i></div>`;
    }
    function render(open) {
        const b = H.bid, hit = open || S.open.size ? b.d : -1;
        $('hudHand').textContent = S.lesson ? S.lesson.hands[S.hand - 1].title : `Hand ${S.hand} of ${HANDS} · $${S.stake} per opponent`;
        $('hudPnl').innerHTML = `Your cash: <b>${pile(0)}</b> ${diff(S.pnl[0])}`;
        $('seats').innerHTML = CAST.map((c, i) => i ? `<div id="seat${i}" class="seat ${H.phase !== 'done' && H.turn === i ? 'turn' : ''}"><div class="name">${c.name}</div><div class="job">${c.job}</div><div class="pl"><span>Cash</span> <b>${pile(i)}</b> ${diff(S.pnl[i])}</div>
            <div class="said">${S.said[i] ? `<span class="${S.said[i] === 'Challenge' ? 'ch' : ''}">${S.said[i]}</span>` : ''}</div><div class="tell">${S.tell[i]}</div>${billHTML(i, open || S.open.has(i), hit)}</div>` : '').join('');
        $('me').innerHTML = billHTML(0, true, open || S.open.has(0) ? hit : -1) + `<div class="till"><span>Your cash</span> <b>${pile(0)}</b> ${S.pnl[0] ? `<small>${cash(S.pnl[0])} so far</small>` : ''}</div><div class="cap">Your bill. Play goes clockwise: you, then ${CAST[1].name.split(' ')[0]}.</div>`;
        $('boardLabel').textContent = !b ? 'No bid yet' : b.by === 0 ? (b.rebid ? 'You raised your own bid' : 'You bid') : `${CAST[b.by].name} ${b.rebid ? 'raised their own bid' : 'bid'}`;
        $('boardBid').textContent = b ? cap(say(b.q, b.d)) : '—';
        $('boardSub').textContent = !b ? `${CAST[H.turn].name} open${H.turn ? 's' : ''} the bidding` : H.phase === 'rebid' ? 'Everyone challenged' : `${H.challenges} of ${N - 1} have challenged`;
        // One light per opponent. A raise puts them all out.
        $('lights').innerHTML = b ? Array.from({ length: N - 1 }, (_, k) => `<i class="${k < (H.phase === 'turn' ? H.challenges : N - 1) ? 'on' : ''}"></i>`).join('') : '';
        $('log').innerHTML = H.log.map(e => `<li class="${e.type === 'bid' ? '' : 'c'}">${CAST[e.by].name}: ${e.type === 'bid' ? `<b>${say(e.q, e.d)}</b>${e.rebid ? ' (raised own bid)' : ''}` : 'challenge'}</li>`).join('') || '<li class="c">No bids yet</li>';
        $('log').scrollTop = 1e6;
        renderNotes(); renderControls();
    }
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
        $('odds').innerHTML = !on ? (H.phase === 'done' ? 'Everyone has challenged. Counting the bills.' : S.lesson ? 'Read the note, then continue' : `Waiting for ${CAST[H.turn].name}`) : !store.odds && !S.lesson ? 'Your move' :
            `${b ? `${cap(say(b.q, b.d))} is good: ${line(b.q, b.d)}<br>` : ''}${cap(say(pick.q, pick.d))} is good: ${line(pick.q, pick.d)}`;
        if (on) $('odds').innerHTML += `<div class="risk">${LP.countOf(me, pick.d) ? '' : `<b>Bluff:</b> you hold no ${pick.d}s. `}If it's counted: your bid wins or loses ${dollars((N - 1) * S.stake)}${b && !rebid ? `, a challenge ${dollars(S.stake)}` : ''}.</div>`;
    }
    function renderNotes() {
        const out = [];
        for (let p = 1; p < N; p++) for (const h of CAST[p].tells) {
            const r = S.notes[p + h]; if (r) out.push(`<p><b>${CAST[p].name.split(' ')[0]}</b> ${h}: held ${(r.held / r.n).toFixed(1)} of the digit on average (${r.n} bid${r.n === 1 ? '' : 's'})</p>`);
        }
        $('notes').innerHTML = out.join('') || '<p>After each count, this records what each trader held when they showed a habit. An average bill holds 0.8 of any digit.</p>';
    }

    /* ---------- Showdown and debrief ---------- */
    // The bills turn over one at a time, starting left of the bidder, and a counter ticks up each match.
    function countBills(done) {
        const b = H.bid, order = Array.from({ length: N }, (_, k) => (b.by + 1 + k) % N); let total = 0, k = 0;
        const next = () => {
            if (k === N) { timer = setTimeout(done, PACE * 0.5); return; }
            const i = order[k++]; let left = LP.countOf(H.bills[i], b.d);
            S.open.add(i); play('paper'); show();
            const tick = () => {
                if (!left) { timer = setTimeout(next, PACE * 0.32); return; }
                left--; total++; play('tally'); show(); flip(); timer = setTimeout(tick, PACE * 0.13);
            };
            timer = setTimeout(tick, PACE * 0.24);
        };
        const show = () => { render(); $('boardLabel').textContent = `Counting ${b.d}s. The bid needs ${b.q}`; $('boardBid').textContent = total; $('boardSub').textContent = `${S.open.size} of ${N} bills`; };
        next();
    }
    const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
    const flip = () => restart($('boardBid'), 'flip');
    const pull = () => { restart($('lever'), 'pull'); flip(); };
    function showdown() {
        const r = H.settle(S.stake), b = H.bid, me = H.bills[0], mine = b.by === 0;
        r.pay.forEach((x, i) => { S.pnl[i] += x; });
        S.shown.forEach(s => { const n = S.notes[s.p + s.habit] ??= { n: 0, held: 0 }; n.n++; n.held += s.held; });
        LP.updateRep(S.rep, H); S.opener = b.by;
        const p = LP.handOdds(me, N, b.q, b.d), won = r.pay[0] > 0, sound = mine ? p >= 0.5 : p < 0.5;
        S.sound += sound; if (won && !sound) S.lucky++;
        play(won ? 'kaching' : 'shut'); render(true);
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
        const pay = CAST.map((c, i) => `<tr><td>${c.name}${i === b.by ? ' (bidder)' : ''}</td><td class="n ${tone(r.pay[i])}">${cash(r.pay[i])}</td><td class="n">${pile(i)}</td></tr>`).join('');
        const last = S.hand >= HANDS && !S.lesson;
        $('controls').hidden = true; $('debrief').hidden = false;
        $('debrief').innerHTML = `<h2>${won ? 'You collect' : 'You pay'} <span class="${tone(r.pay[0])}">$${Math.abs(r.pay[0]).toLocaleString('en-US')}</span>. You now have ${pile(0)}</h2><p>${what} ${verdict}${bluffed}</p>
            <div id="pay"><p><b>Who pays:</b> ${flow}</p><table><thead><tr><th>Trader</th><th>This hand</th><th>Cash now</th></tr></thead><tbody>${pay}</tbody></table></div>
            <div class="scroll"><table><thead><tr><th>Bidder</th><th>Bid</th><th>They held</th><th>Odds from their bill</th><th>On the table</th></tr></thead><tbody>${rows}</tbody></table></div>
            <p class="note">Odds count one bill only. They ignore anything learned from other bids.</p><div class="row actions"><button id="nextBtn" class="primary">${last ? 'See the final tally' : 'Next hand'}</button></div>`;
        if (S.lesson) { $('nextBtn').parentElement.remove(); return; }
        $('nextBtn').onclick = last ? finish : nextHand; $('nextBtn').focus({ preventScroll: true }); $('debrief').scrollIntoView({ block: 'nearest' });
    }
    function finish() {
        const me = S.pnl[0]; play(me > 0 ? 'kaching' : 'shut'); store.games++; store.best = store.best === null ? me : Math.max(store.best, me); save();
        const order = CAST.map((c, i) => i).sort((a, b) => S.pnl[b] - S.pnl[a]);
        $('debrief').innerHTML = `<h2>You finish with ${pile(0)}, <span class="${tone(me)}">${me === 0 ? 'even' : (me > 0 ? 'up ' : 'down ') + '$' + Math.abs(me).toLocaleString('en-US')}</span></h2>
            <p>The odds from your bill were on your side in ${S.sound} of ${HANDS} counts. ${S.lucky ? `You won ${S.lucky} with the odds against you.` : ''} ${S.lies ? `You bluffed ${S.lies} time${S.lies === 1 ? '' : 's'} and were caught ${S.caught}.` : 'You never bid a digit you had none of. Try a small bluff next game.'}</p>
            <table><thead><tr><th>Trader</th><th>Cash</th><th>Won or lost</th></tr></thead><tbody>${order.map(i => `<tr><td>${CAST[i].name}</td><td class="n">${pile(i)}</td><td class="n ${tone(S.pnl[i])}">${cash(S.pnl[i])}</td></tr>`).join('')}</tbody></table>
            <h3>Their habits this game</h3>${CAST.slice(1).map((c, i) => `<p>${c.name}: usually ${S.habits[i + 1][0]} with a strong bill, ${S.habits[i + 1][1]} on a bluff.</p>`).join('')}
            <div class="row actions"><button id="nextBtn" class="primary">Play again</button></div>`;
        $('nextBtn').onclick = newGame; $('nextBtn').focus({ preventScroll: true }); $('debrief').scrollIntoView({ block: 'nearest' });
    }

    /* ---------- Walkthrough ---------- */
    function startLesson() {
        S = {
            rng: LP.mulberry32(1986), hand: 0, stake: 10, pnl: Array(N).fill(0), rep: Array(N).fill(1), opener: 0,
            habits: CAST.map(c => c.tells ? c.tells.slice() : null), notes: {}, sound: 0, lucky: 0, lies: 0, caught: 0, lesson: { hands: LESSON.hands, need: null, i: -1 }
        };
        S.habits[2] = [CAST[2].tells[1], CAST[2].tells[0], CAST[2].tells[2]]; // Vic grins when he has nothing
        document.body.classList.add('lesson'); $('start').hidden = true; $('game').hidden = false; window.scrollTo(0, 0); lessonHand();
        if (getComputedStyle($('coach')).position !== 'fixed') window.scrollTo({ top: document.querySelector('.layout').getBoundingClientRect().top + window.scrollY - 10, behavior: 'instant' }); // the whole table fits from here
    }
    function lessonHand() {
        const x = S.lesson.hands[S.hand++];
        H = new LP.Hand(x.bills, x.opener, false);
        S.letters = ['D', 'K', 'H', 'A', 'M']; S.said = Array(N).fill(''); S.tell = Array(N).fill(''); S.shown = []; S.open = new Set(); play('paper');
        S.lesson.i = -1; $('debrief').hidden = true; $('controls').hidden = false; lessonNext();
    }
    function spot(sel) { document.querySelectorAll('.spot').forEach(e => e.classList.remove('spot')); if (sel) document.querySelector(sel).classList.add('spot'); }
    function lessonNext() {
        const L = S.lesson, x = L.hands[S.hand - 1], b = x.beats[++L.i]; let text = b.say;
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
        if (b.count) { // let the count play out, then explain it
            spot(); $('coach').classList.add('idle'); $('coachGo').disabled = true; bringIn('.board', NEAR);
            countBills(() => { showdown(); coach(text, L.i + 1, x.beats.length, b); });
            return;
        }
        render(); if (b.ai && b.ai.type === 'bid') pull();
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
        const last = i === n, end = last && S.hand === S.lesson.hands.length;
        $('coach').hidden = false; $('coach').classList.remove('idle');
        $('coach').innerHTML = `<div class="step"><span>Step ${i} of ${n}</span><span>Your cash: ${pile(0)}</span></div><p>${html}</p>${b.quiz ? `<div class="quiz">${b.options.map((o, k) => `<button data-k="${k}">${o[0]}</button>`).join('')}</div><p class="reply" role="status"></p>` : ''}<div class="row">${b.you ? '' : end ? '<button id="coachGo">Play a real game</button><button id="coachAgain" class="plain">Replay the walkthrough</button>' : `<button id="coachGo">${last ? 'Next hand' : 'Continue'}</button>`}<button id="coachQuit" class="plain">${end ? 'Back to the menu' : 'Leave walkthrough'}</button></div>`;
        if ($('coachGo')) { $('coachGo').onclick = end ? () => { $('coach').hidden = true; newGame(); } : last ? lessonHand : lessonNext; $('coachGo').focus({ preventScroll: true }); }
        if (b.quiz) { // Continue unlocks on the right answer; wrong ones explain why and let you retry
            $('coachGo').disabled = true;
            $('coach').querySelectorAll('.quiz button').forEach(q => { q.onclick = () => {
                const [, right, reply] = b.options[+q.dataset.k];
                $('coach').querySelector('.reply').textContent = reply; q.classList.add(right ? 'right' : 'wrong'); play(right ? 'tally' : 'key');
                if (right) { $('coach').querySelectorAll('.quiz button').forEach(z => { z.disabled = true; }); $('coachGo').disabled = false; $('coachGo').focus({ preventScroll: true }); }
            }; });
        }
        if ($('coachAgain')) $('coachAgain').onclick = startLesson;
        $('coachQuit').onclick = leave;
        const at = document.querySelector('.spot');
        if (at) bringIn('.spot', NEAR);
    }

    /* ---------- Events ---------- */
    document.querySelectorAll('.seg').forEach(seg => seg.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { play('key'); store[seg.dataset.opt] = +b.dataset.v; save(); renderStart(); } }));
    $('dealBtn').onclick = newGame; $('learnBtn').onclick = startLesson; $('quitBtn').onclick = leave; $('helpBtn').onclick = () => $('help').showModal();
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
        if (!H || $('help').open || e.target.id === 'volume' || e.ctrlKey || e.metaKey || e.altKey || !myTurn()) return;
        if (/^[0-9]$/.test(e.key)) setD(+e.key);
        else if (e.key === 'ArrowUp') { e.preventDefault(); setQ(pick.q + 1); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); setQ(pick.q - 1); }
        else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') myBid();
        else if (e.key.toLowerCase() === 'c' && !e.repeat) myChallenge();
    });
    renderStart();
})();
