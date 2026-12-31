/* Movement at the table: bills dealt, serial numbers rolling, the board spinning, the count, the money.
   Everything here is decoration. The page already shows the final state, so skipping any of it changes nothing. */
(function (root) {
    'use strict';
    const still = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)');
    let speed = 1, muted = () => false, sound = () => {};
    const on = () => !muted() && !document.hidden && !(still && still.matches) && !!Element.prototype.animate;
    const ms = x => x * speed, later = (f, t) => setTimeout(f, ms(t));
    const move = (el, frames, dur, o = {}) => el && el.animate(frames, { duration: ms(dur), delay: ms(o.delay || 0), easing: o.ease || 'ease-out', fill: 'backwards' });
    const OUT = 'cubic-bezier(.16,.9,.3,1)', DROP = 'cubic-bezier(.2,1.25,.4,1)';

    /* ---------- a layer over the table for things that fly ---------- */
    const table = () => document.querySelector('.table');
    function layer() {
        let l = document.getElementById('fx');
        if (!l) { l = document.createElement('div'); l.id = 'fx'; l.setAttribute('aria-hidden', 'true'); table().appendChild(l); }
        return l;
    }
    let cancelWheel = null;
    const clear = () => { if (cancelWheel) cancelWheel(); const l = document.getElementById('fx'); if (l) l.textContent = ''; };
    function centre(el) { // measured inside the table, so scrolling can't pull things off course
        const a = el.getBoundingClientRect(), t = layer().getBoundingClientRect();
        return [a.left + a.width / 2 - t.left, a.top + a.height / 2 - t.top];
    }
    function fly(cls, text, from, to, dur, delay, landed) {
        const [x0, y0] = centre(from), [x1, y1] = centre(to), el = document.createElement('div'), lift = -34 - Math.random() * 22, tilt = (Math.random() - 0.5) * 50;
        el.className = `fly ${cls}`; el.textContent = text; layer().appendChild(el);
        const at = (x, y, r, s) => `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${r}deg) scale(${s})`;
        el.animate([
            { transform: at(x0, y0, tilt, 0.5), opacity: 0 },
            { transform: at(x0 + (x1 - x0) * 0.2, y0 + (y1 - y0) * 0.2 + lift * 0.7, tilt * 0.8, 1.05), opacity: 1, offset: 0.22 },
            { transform: at(x0 + (x1 - x0) * 0.62, y0 + (y1 - y0) * 0.62 + lift, tilt * 0.3, 1), opacity: 1, offset: 0.62 },
            { transform: at(x1, y1, 0, 0.55), opacity: 0.2 }
        ], { duration: ms(dur), delay: ms(delay), easing: 'cubic-bezier(.4,.1,.5,1)', fill: 'both' });
        later(() => { el.remove(); if (landed) landed(); }, delay + dur);
    }

    /* ---------- reels ---------- */
    // Spins one window through `items` and stops on what the element already says. The real text stays underneath.
    function reel(el, items, dur, delay) {
        const text = el.textContent, h = el.getBoundingClientRect().height, col = document.createElement('span');
        if (!h) return;
        col.className = 'col'; col.setAttribute('aria-hidden', 'true');
        for (const x of [...items, text]) { const s = document.createElement('span'); s.dataset.x = x; s.style.height = s.style.lineHeight = h + 'px'; col.appendChild(s); }
        el.classList.add('reel'); el.appendChild(col);
        const end = -items.length * h;
        col.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${end - h * 0.16}px)`, offset: 0.86, easing: 'ease-out' }, { transform: `translateY(${end}px)` }],
            { duration: ms(dur), delay: ms(delay), easing: 'cubic-bezier(.3,.25,.45,1)', fill: 'both' });
        later(() => { col.remove(); el.classList.remove('reel'); }, delay + dur);
    }

    /* ---------- the deal: a bill to each seat, yours last, then your serial number rolls into place ---------- */
    const DEAL = { gap: 95, flight: 400, roll: 420, lock: 75 };
    const dealTime = () => on() ? ms(DEAL.gap * 4 + DEAL.flight + DEAL.roll + DEAL.lock * 7) : 0;
    function deal(order) { // seat numbers in the order they're dealt; 0 is you
        clear(); if (!on()) return;
        const from = centre(document.querySelector('.board')), bill = i => document.querySelector(i ? `#seat${i} .bill` : '#me .bill');
        [...order.filter(i => i), 0].forEach((i, k) => {
            const el = bill(i); if (!el) return;
            const [x, y] = centre(el), spin = i % 2 ? -24 : 19;
            move(el, [
                { transform: `translate(${from[0] - x}px,${from[1] - y}px) rotate(${spin}deg) scale(.35)`, opacity: 0 },
                { opacity: 1, offset: 0.25 },
                { transform: `translate(0,-3px) rotate(${-spin / 9}deg) scale(1.04)`, opacity: 1, offset: 0.8 },
                { transform: 'none', opacity: 1 }
            ], DEAL.flight, { delay: k * DEAL.gap, ease: OUT });
            move(el.parentElement.querySelector('.ord'), [{ transform: 'scale(2.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260, { delay: k * DEAL.gap + DEAL.flight * 0.55 });
            later(() => { if (el.isConnected) sound('deal'); }, k * DEAL.gap + DEAL.flight * 0.55);
        });
        const start = DEAL.gap * 4 + DEAL.flight * 0.7;
        document.querySelectorAll('#me .bill b').forEach((b, k) => {
            const dur = DEAL.roll + k * DEAL.lock;
            reel(b, Array.from({ length: 7 + k * 2 }, () => Math.floor(Math.random() * 10)), dur, start);
            later(() => { if (!b.isConnected) return; sound('lock'); move(b, [{ transform: 'scale(1.3)' }, { transform: 'none' }], 170, { ease: DROP }); }, start + dur);
        });
    }

    /* ---------- the walkthrough's dollar: laid on the table, then everything but the serial number falls away ---------- */
    function showDollar(el) {
        if (!on()) return;
        move(el, [{ transform: 'translateY(26px) rotate(-5deg) scale(.6)', opacity: 0 }, { transform: 'translateY(-2px) rotate(.6deg) scale(1.02)', opacity: 1, offset: 0.75 }, { transform: 'none', opacity: 1 }], 480, { ease: OUT });
        move(el.querySelector('.ring'), [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], 520, { delay: 620, ease: 'ease-in-out' });
        sound('deal');
    }
    function liftSerial(el, done) { // the digits you play with start where the dollar prints them
        const bill = document.querySelector('#me .bill'), to = [...bill.querySelectorAll('i, b')], from = [...el.querySelectorAll('#serialTop text')];
        const mid = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.height]; };
        const a = el.getBoundingClientRect(), z = bill.getBoundingClientRect(), GLIDE = 620, WAIT = 260, all = WAIT + GLIDE + 9 * 12;
        const spots = to.map((e, k) => { const f = mid(from[k]), t = mid(e); return [f[0] - t[0], f[1] - t[1], f[2] / t[2]]; });
        bill.classList.add('lifted');
        to.forEach((e, k) => move(e, [{ transform: `translate(${spots[k][0]}px,${spots[k][1]}px) scale(${spots[k][2]})`, color: '#1f6b3f', opacity: 1 }, { transform: 'none' }], GLIDE, { delay: WAIT + k * 12, ease: 'cubic-bezier(.45,.05,.2,1)' }));
        move(bill, [{ backgroundColor: 'transparent', borderColor: 'transparent', outlineColor: 'transparent' }, {}], 200, { delay: all - 200 });
        el.querySelector('#serialTop').animate([{ opacity: 0 }, { opacity: 0 }], { duration: ms(all), fill: 'forwards' });
        el.querySelector('.art').animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms(420), fill: 'forwards' });
        const shrink = el.animate([{ transform: 'none' }, { transform: `translate(${z.left + z.width / 2 - a.left - a.width / 2}px,${z.top + z.height / 2 - a.top - a.height / 2}px) scale(${z.width / a.width},${z.height / a.height})` }],
            { duration: ms(GLIDE), delay: ms(all - GLIDE), easing: 'cubic-bezier(.45,.05,.2,1)', fill: 'both' });
        sound('paper');
        later(() => { if (shrink.playState === 'idle') return; bill.classList.remove('lifted'); sound('lock'); done(); }, all);
    }

    /* ---------- the wheel: who opens the first hand, then everyone's place, clockwise ---------- */
    const WHEEL = { spin: 2300, stamp: 150, hold: 750 };
    function wheel(names, winner, done) { // the winner is already drawn; the wheel only shows it. Click to skip
        clear();
        const n = names.length, arc = 360 / n, end = 360 * 3 - winner * arc, xy = (deg, r) => [100 + r * Math.sin(deg * Math.PI / 180), 100 - r * Math.cos(deg * Math.PI / 180)].map(v => v.toFixed(2)).join(' ');
        const box = document.createElement('div'); box.className = 'wheel';
        box.innerHTML = `<div><svg viewBox="-4 -14 208 218"><circle cx="100" cy="100" r="101" fill="#24130a" stroke="#c9973f" stroke-width="3"/><g class="disc">${names.map((x, i) => `<path class="wedge" d="M100 100L${xy((i - .5) * arc, 94)}A94 94 0 0 1 ${xy((i + .5) * arc, 94)}Z"/>`).join('')}
            ${Array.from({ length: 20 }, (_, k) => `<circle class="peg" cx="${xy(k * 18 + 9, 97).split(' ')[0]}" cy="${xy(k * 18 + 9, 97).split(' ')[1]}" r="2.4"/>`).join('')}${names.map((x, i) => `<g transform="translate(${xy(i * arc, 60)})"><g class="tag"><text class="nm" y="5">${x}</text><g class="num" opacity="0"><circle cy="-17" r="9.5"/><text y="-12.5">${(i - winner + n) % n + 1}</text></g></g></g>`).join('')}</g>
            <circle cx="100" cy="100" r="13" fill="#c9973f" stroke="#2c1a08" stroke-width="2"/><path class="hand" d="M91-12h18l-9 24z"/></svg></div>`;
        layer().appendChild(box);
        const disc = box.querySelector('.disc'), tags = box.querySelectorAll('.tag'), hand = box.querySelector('.hand'), waits = [], t0 = performance.now();
        const turn = a => { disc.setAttribute('transform', `rotate(${a} 100 100)`); tags.forEach(t => t.setAttribute('transform', `rotate(${-a})`)); }; // the names stay upright
        let frame = 0, peg = 0, last = 0;
        const stop = () => { cancelAnimationFrame(frame); waits.forEach(clearTimeout); cancelWheel = null; box.remove(); }, finish = () => { stop(); done(); };
        const roll = now => {
            const t = Math.min(1, Math.max(0, (now - t0) / ms(WHEEL.spin))), a = end * (1 - (1 - t) ** 3), at = Math.floor((a + 9) / 18);
            turn(a); hand.setAttribute('transform', `rotate(${t < 1 ? -14 * (1 - ((a + 9) % 18) / 18) : 0} 100 -12)`);
            if (at !== peg && now - last > 42) { sound('peg'); last = now; } peg = at;
            if (t < 1) frame = requestAnimationFrame(roll);
        };
        cancelWheel = stop; box.onclick = finish; turn(0); frame = requestAnimationFrame(roll);
        waits.push(later(() => { cancelAnimationFrame(frame); turn(end); hand.removeAttribute('transform'); box.querySelectorAll('.wedge')[winner].classList.add('won'); sound('settle'); }, WHEEL.spin));
        for (let k = 0; k < n; k++) waits.push(later(() => { box.querySelectorAll('.num')[(winner + k) % n].setAttribute('opacity', 1); sound('key'); }, WHEEL.spin + 260 + k * WHEEL.stamp));
        waits.push(later(finish, WHEEL.spin + 260 + n * WHEEL.stamp + WHEEL.hold));
    }

    /* ---------- changing seats: each desk slides from where it was to where it is ---------- */
    const whereSeats = () => Object.fromEntries([...document.querySelectorAll('.seat')].map(e => [e.id, centre(e)]));
    function reseat(old) { // returns how long to wait before dealing
        clear(); // any cash still in the air
        document.querySelectorAll('.seat').forEach((e, k) => {
            const was = old[e.id], [x, y] = centre(e); if (!was) return;
            const dx = was[0] - x, dy = was[1] - y; if (Math.abs(dx) + Math.abs(dy) < 2) return;
            move(e, [{ transform: `translate(${dx}px,${dy}px)` }, { transform: `translate(${dx / 2}px,${dy / 2}px) scale(.94)`, offset: 0.5 }, { transform: 'none' }], 620, { delay: k * 40, ease: 'cubic-bezier(.45,0,.25,1)' });
        });
        sound('chairs'); return ms(860);
    }

    /* ---------- a bid: the lever comes down and the board spins to the new bid ---------- */
    const COUNTS = ['Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
    function spin(q, d) { // `q` and `d` are the board's own words, such as "Seven" and "3s"
        const el = document.getElementById('boardBid'); if (!on() || el.textContent !== `${q} ${d}`) return;
        el.textContent = '';
        const parts = [q, d].map(x => { const s = document.createElement('span'); s.className = 'part'; s.textContent = x; el.appendChild(s); return s; });
        parts[0].after(' ');
        const words = COUNTS.filter(w => w.length <= q.length + 1);
        reel(parts[0], Array.from({ length: 7 }, (_, i) => words[(i * 3 + q.length) % words.length]), 330, 90);
        reel(parts[1], Array.from({ length: 12 }, () => Math.floor(Math.random() * 10) + d.slice(1)), 540, 90);
        later(() => { if (parts[1].isConnected) move(el, [{ transform: 'scale(1.09)', filter: 'brightness(1.6)' }, { transform: 'none', filter: 'none' }], 260); }, 630);
    }
    const pop = (el, from = 0.55) => move(el, [{ transform: `scale(${from})`, opacity: 0.2 }, { transform: 'scale(1.08)', opacity: 1, offset: 0.6 }, { transform: 'none' }], 240);
    const spoke = i => { if (on()) pop(document.querySelector(`#seat${i} .said span`)); };

    /* ---------- a challenge: knuckles on the desk and two bulbs flare. A raise makes the lit ones die out ---------- */
    const seatOf = i => document.querySelector(i ? `#seat${i}` : '#me .till');
    const FLARE = [{ transform: 'scale(2.4)', boxShadow: '0 0 30px 14px rgba(255,90,60,.95)' }, { transform: 'scale(.9)', offset: 0.6 }, { transform: 'none' }];
    function challenge(i) {
        if (!on()) return;
        const lit = document.querySelectorAll('#lights .on'), seat = seatOf(i);
        move(seat, [{ transform: 'none' }, { transform: 'translateY(4px)', offset: 0.12 }, { transform: 'none', offset: 0.36 }, { transform: 'translateY(3px)', offset: 0.5 }, { transform: 'none' }], 300, { ease: 'linear' });
        move(seat && seat.querySelector('.bulb'), FLARE, 420); move(lit[lit.length - 1], FLARE, 420, { delay: 60 }); spoke(i);
    }
    const litNow = () => Array.from({ length: 5 }, (_, i) => i).filter(i => { const s = seatOf(i); return s && s.querySelector('.bulb.on'); });
    function goDark(seats) {
        if (!on() || !seats.length) return;
        const die = [{ background: '#ff4a38', boxShadow: '0 0 10px 2px rgba(255,70,50,.85)' }, { background: '#5a2a1c', offset: 0.35 }, { background: '#ff4a38', boxShadow: '0 0 6px rgba(255,70,50,.6)', offset: 0.5 }, { background: '#33200f', boxShadow: 'none' }];
        seats.forEach(i => { const s = seatOf(i); move(s && s.querySelector('.bulb'), die, 420); });
        [...document.querySelectorAll('#lights i')].slice(0, seats.length).forEach(e => move(e, die, 420));
    }

    /* ---------- the count: bills turn over, and each match jumps to the counter ---------- */
    const turnOver = i => { if (on()) move(document.querySelector(i ? `#seat${i} .bill` : '#me .bill'), [{ transform: 'perspective(500px) rotateX(88deg)', filter: 'brightness(.6)' }, { transform: 'perspective(500px) rotateX(-9deg)', filter: 'brightness(1.15)', offset: 0.7 }, { transform: 'none' }], 260); };
    function match(b) {
        if (!on()) return;
        move(b, [{ transform: 'scale(1.75)' }, { transform: 'none' }], 230, { ease: DROP });
        fly('digit', b.textContent, b, document.getElementById('boardBid'), 300, 0);
    }
    const made = () => { if (on()) move(document.querySelector('.board'), [{ boxShadow: '0 0 0 3px #8fdca4,0 0 44px 8px rgba(120,230,150,.75)' }, { boxShadow: '0 0 0 0 transparent' }], 700); };
    const missed = () => { if (on()) move(document.querySelector('.board'), [0, -7, 6, -4, 3, 0].map(x => ({ transform: `translateX(${x}px)` })), 340, { ease: 'linear' }); };

    /* ---------- the money: bills cross the table, then the cash counts up or down ---------- */
    const payTime = () => on() ? ms(1150) : 0;
    function pay(amounts, by, before, after, dollars) {
        if (!on()) return;
        const till = i => document.querySelector(i ? `#seat${i} .pl b` : '#me .till b'), good = amounts[by] > 0;
        amounts.forEach((x, i) => {
            if (i === by || !x) return;
            const from = seatOf(good ? i : by), to = seatOf(good ? by : i), wait = ((i - by + 5) % 5 - 1) * 90;
            fly('cash', dollars(Math.abs(x)), from, to, 560, wait); fly('cash', '', from, to, 560, wait + 55);
        });
        amounts.forEach((x, i) => {
            const el = till(i); if (!el || !x) return;
            const end = el.textContent, steps = 12; el.textContent = dollars(before[i]);
            for (let k = 1; k <= steps; k++) later(() => { if (el.isConnected) el.textContent = k === steps ? end : dollars(Math.round(before[i] + (after[i] - before[i]) * k / steps)); }, 430 + k * 38);
            later(() => { if (el.isConnected) move(i ? el : seatOf(0), x > 0 ? [{ transform: 'scale(1.22)', filter: 'brightness(1.5)' }, { transform: 'none', filter: 'none' }] : [0, -5, 4, -3, 0].map(p => ({ transform: `translateX(${p}px)` })), 300); }, 890);
        });
    }

    /* ---------- the trust meter slides from its old level ---------- */
    function trust(from) {
        const i = document.querySelector('#trust .bar i'); if (!on() || !i || i.style.width === from + '%') return;
        move(i, [{ width: from + '%' }, { width: i.style.width }], 700, { delay: 900, ease: 'ease-in-out' });
        move(document.querySelector('#trust b'), [{ opacity: 0.2 }, { opacity: 1 }], 400, { delay: 1300 });
    }

    // Walkthrough: the meter shows up large over the table, fills, then shrinks into its place while the cash slides over
    const whereTill = () => centre(seatOf(0));
    function meterIn(was) {
        const el = document.getElementById('trust'), bar = el && el.querySelector('.bar i'); if (!on() || !bar) return;
        const [x, y] = centre(el), [bx, by] = centre(document.querySelector('.board')), wide = Math.min(1.9, table().clientWidth * 0.84 / el.offsetWidth);
        const at = (s, up = 0) => `translate(${bx - x}px,${by - y - up}px) scale(${s})`, OVER = 2300, FILL = 420, LAND = 1950;
        move(el, [{ transform: at(wide * 0.7, -14), opacity: 0 }, { transform: at(wide * 1.04), opacity: 1, offset: 0.12 }, { transform: at(wide), offset: 0.17 }, { transform: at(wide), offset: 0.6, easing: 'cubic-bezier(.5,0,.3,1)' }, { transform: 'scale(.95)', offset: 0.87 }, { transform: 'none' }], OVER, { ease: 'linear' });
        move(bar, [{ width: '0%' }, { width: bar.style.width }], 620, { delay: FILL, ease: 'cubic-bezier(.3,.2,.4,1)' });
        move(el.querySelector('b'), [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], 200, { delay: FILL + 640 });
        const till = seatOf(0), now = centre(till);
        move(till, [{ transform: `translate(${was[0] - now[0]}px,${was[1] - now[1]}px)` }, { transform: 'none' }], 560, { delay: OVER * 0.6, ease: 'cubic-bezier(.45,0,.25,1)' });
        const hear = (name, t) => later(() => { if (el.isConnected) sound(name); }, t);
        for (let k = 0; k < 6; k++) hear('peg', FILL + k * 100);
        hear('lock', FILL + 650); hear('settle', LAND);
    }

    root.FX = { set: o => { speed = o.speed; muted = o.muted; sound = o.sound; }, on, clear, wheel, whereSeats, reseat, deal, dealTime, showDollar, liftSerial, spin, spoke, challenge, litNow, goDark, turnOver, match, made, missed, pay, payTime, trust, whereTill, meterIn };
})(window);
