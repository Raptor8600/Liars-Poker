// The text people paste. Run: node tests/share.test.js
const assert = require('assert'), C = require('../career.js'), LINK = 'https://raptor8600.github.io/Liars-Poker/';
const s = C.prepare({ games: 0, best: null }), close = (day, me, marks) => C.addGame(s, C.newGame(), [me, 0, 0, 0, -me], 10, false, day, marks);

close('2026-12-30', -1040, 'wwlwwwlwwl');
assert.strictEqual(C.shareDaily(s, '2026-12-30'), `💵 Liar's Poker · Daily #1\n−$1,040 🟩🟩🟥🟩🟩🟩🟥🟩🟩🟥\n${LINK}`);
close('2026-12-31', 80, 'wwwwwwwwww');
assert.strictEqual(C.shareDaily(s, '2026-12-31'), `💵 Liar's Poker · Daily #2\n+$80 ${'🟩'.repeat(10)} · 🔥2-day streak\n${LINK}`);
close('2027-01-01', 0, 'www'); // a run started before squares were saved
assert.strictEqual(C.shareDaily(s, '2027-01-01'), `💵 Liar's Poker · Daily #3\n$0 · 🔥3-day streak\n${LINK}`);
assert.strictEqual(C.shareTears(1240, 38), `💵 Liar's Poker · No Tears\nWalked away with $1,240 after 38 hands\n${LINK}`);
assert.strictEqual(C.shareTears(0, 1), `💵 Liar's Poker · No Tears\nWent broke after 1 hand. No tears.\n${LINK}`);
console.log('ok  shared results');
