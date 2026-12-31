/* Old machinery, made with Web Audio: register keys, a ratchet lever, knuckles on a bar, a cash drawer.
   No audio files. Each hit varies a little, the way real metal and wood do. */
(function (root) {
    'use strict';
    function kit(ctx, out, rnd = Math.random) {
        const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = rnd() * 2 - 1;
        const vary = (x, by = 0.06) => x * (1 + (rnd() * 2 - 1) * by);
        function env(t, dur, gain, attack) {
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack);
            g.gain.exponentialRampToValueAtTime(0.0001, t + attack + dur); g.connect(out); return g;
        }
        function noise(t, dur, freq, q, gain, type = 'bandpass', attack = 0.001) {
            const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
            s.buffer = buf; f.type = type; f.frequency.value = vary(freq); f.Q.value = q;
            s.connect(f).connect(env(t, dur, vary(gain, 0.12), attack)); s.start(t, rnd() * 0.5); s.stop(t + dur + attack + 0.02);
        }
        function tone(t, freq, dur, gain, to) {
            const o = ctx.createOscillator(); o.frequency.setValueAtTime(freq, t);
            if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
            o.connect(env(t, dur, gain, 0.001)); o.start(t); o.stop(t + dur + 0.03);
        }
        const clack = (t, g = 1) => { noise(t, 0.018, 3200, 1.2, 0.6 * g); noise(t + 0.004, 0.035, 900, 1, 0.5 * g); tone(t, vary(170), 0.05, 0.35 * g, 110); };
        const pawl = (t, g = 1) => { noise(t, 0.009, 4300, 3, 0.6 * g); tone(t, vary(1250), 0.012, 0.08 * g); };
        const thunk = (t, g = 1) => { tone(t, vary(130), 0.13, 0.7 * g, 62); noise(t, 0.04, 420, 0.8, 0.6 * g); noise(t, 0.012, 2100, 1, 0.25 * g); };
        const bell = (t, g = 1) => { const f = vary(2150, 0.004); [[1, 1, 0.9], [1.006, 0.5, 0.8], [2.76, 0.4, 0.38], [5.4, 0.16, 0.14]].forEach(([r, a, d]) => tone(t, f * r, d, 0.2 * a * g)); };
        return {
            key: t => clack(t, 0.7),                                        // picking a digit
            notch: t => { pawl(t); pawl(t + 0.035, 0.6); },                 // changing the count
            lever: t => { [0, 0.075, 0.14, 0.195, 0.24, 0.275].forEach((d, i) => pawl(t + d, 0.55 + i * 0.08)); thunk(t + 0.33, 0.8); tone(t + 0.36, 415, 0.12, 0.03);
                [0.4, 0.45, 0.505, 0.565].forEach(d => pawl(t + d, 0.4)); clack(t + 0.43, 0.45); clack(t + 0.63, 0.8); thunk(t + 0.635, 0.45); }, // a bid: the lever, then the count and the digit stop
            deal: t => { noise(t, 0.09, 4200, 0.4, 0.15, 'highpass', 0.03); thunk(t + 0.07, 0.22); }, // one bill lands
            chairs: t => { noise(t, 0.3, 520, 1.6, 0.16, 'bandpass', 0.09); noise(t + 0.22, 0.26, 430, 1.6, 0.13, 'bandpass', 0.07); thunk(t + 0.62, 0.35); thunk(t + 0.7, 0.25); }, // chair legs on a wooden floor
            peg: t => pawl(t, 0.75),                                        // the wheel passes a peg
            settle: t => { clack(t, 0.6); thunk(t + 0.02, 0.45); },          // and stops
            lock: t => { pawl(t, 0.8); clack(t, 0.22); },                   // a serial digit stops
            made: t => bell(t, 0.5),                                        // the count reaches the bid
            thud: t => { thunk(t, 0.9); thunk(t + 0.09, 0.4); },            // it falls short
            knock: t => { thunk(t, 0.7); thunk(t + 0.14, 0.5); },           // a challenge
            paper: t => { noise(t, 0.13, 3800, 0.4, 0.16, 'highpass', 0.05); noise(t + 0.15, 0.1, 4600, 0.4, 0.13, 'highpass', 0.03); }, // bills dealt or turned
            tally: t => { clack(t, 0.55); tone(t, vary(2400), 0.03, 0.04); }, // one more on the counter
            kaching: t => {                                                 // you collect
                clack(t, 0.9); thunk(t + 0.08, 0.5); bell(t + 0.13); bell(t + 0.23, 0.45);
                noise(t + 0.17, 0.2, 750, 0.7, 0.2, 'bandpass', 0.04); thunk(t + 0.4, 0.55);
                for (let i = 0; i < 4; i++) tone(t + 0.45 + i * 0.045 + rnd() * 0.02, 3600 + rnd() * 2200, 0.05, 0.03);
            },
            shut: t => { noise(t, 0.16, 600, 0.7, 0.22, 'bandpass', 0.06); thunk(t + 0.2, 1); pawl(t + 0.25, 0.5); } // you pay: the drawer closes, no bell
        };
    }
    let ctx = null, sounds = null, master = null, level = 0.8;
    const gain = () => 0.86 * level * level; // squared, so the slider sounds even from end to end
    function play(name) { // browsers only allow sound after a click or key press
        try {
            if (!ctx) {
                ctx = new (root.AudioContext || root.webkitAudioContext)();
                const soft = ctx.createDynamicsCompressor(); master = ctx.createGain(); master.gain.value = gain();
                master.connect(soft).connect(ctx.destination); sounds = kit(ctx, master);
            }
            if (ctx.state === 'suspended') ctx.resume();
            sounds[name](ctx.currentTime + 0.01);
        } catch (e) { /* no audio on this device */ }
    }
    function setVolume(v) { level = Math.max(0, Math.min(1, v)); if (master) master.gain.setTargetAtTime(gain(), ctx.currentTime, 0.01); }
    root.SND = { play, kit, setVolume, gain };
})(window);
