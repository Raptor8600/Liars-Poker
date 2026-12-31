/* The walkthrough: two fixed hands that play out the same way every time.
   Every percentage is worked out from the bills below, so the text can't drift from the rules. */
(function (root, make) {
    if (typeof module === 'object' && module.exports) module.exports = make(require('./engine.js'));
    else root.LESSON = make(root.LP);
})(typeof self !== 'undefined' ? self : this, function (LP) {
    'use strict';
    const bill = s => [...s].map(Number), N = 5;
    const YOU = 0, ANITA = 1, VIC = 2, HAL = 3, SKIP = 4;
    const A = ['77724091', '33380516', '18062945', '66951820', '88164207'].map(bill);
    const B = ['55551830', '20946517', '22271694', '99930845', '11145762'].map(bill);
    const odds = (bills, p, q, d) => LP.handOdds(bills[p], N, q, d);
    const pc = x => Math.round(x * 100) + '%';
    const word = n => ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n];
    const total = (bills, d) => bills.reduce((s, b) => s + LP.countOf(b, d), 0);

    // Beats: { say } = read and continue · { ai } = a trader moves, then explain · { you } = your move · { count } = turn the bills over
    const hands = [
        {
            title: 'Hand 1: catch a bluff', bills: A, opener: HAL,
            beats: [
                { spot: '#me', say: `<b>This is your hand.</b> Forget the dollar. Only the eight digits in the middle matter, and yours has <b>three 7s</b>. Four traders each hold a bill you can't see.` },
                { spot: '.board', say: `<b>A bid is a claim about all five bills together.</b> There are 40 digits on the table: 8 you can see and 32 you can't. Each digit from 0 to 9 is equally likely, so on average any number shows up about 4 times.` },
                { ai: { p: HAL, type: 'bid', q: 3, d: 6 }, tell: 0, say: `Hal claims there are <b>at least three 6s</b> across everyone's bills. That's a safe start, since the average is 4. It tells you little.` },
                { ai: { p: SKIP, type: 'bid', q: 3, d: 8 }, tell: 0, say: `Each bid has to beat the last one: the <b>same count of a higher digit</b>, or a <b>bigger count of any digit</b>. Three 8s beats three 6s because 8 is higher than 6.` },
                { you: { type: 'bid', q: 4, d: 7 }, spot: '#controls', say: `<b>Your turn: raise or challenge.</b> You hold no 8s, but the hidden 32 digits have three or more ${pc(odds(A, YOU, 3, 8))} of the time, so doubting Skip is a poor bet. You're strong in 7s. <b>Set the count to 4, choose 7, and bid.</b>` },
                { spot: '.board', say: `Why that was a good bid: you hold three 7s, so you only need <b>one more</b> among 32 hidden digits. Each one misses 90% of the time, and all 32 miss just ${pc(1 - odds(A, YOU, 4, 7))} of the time. That makes your bid <b>${pc(odds(A, YOU, 4, 7))}</b> to be good.` },
                { ai: { p: ANITA, type: 'bid', q: 5, d: 3 }, tell: 0, say: `Anita jumps to five 3s. People tend to bid what they hold, so <b>she probably has a few 3s</b>. A bid is also a clue.` },
                { ai: { p: VIC, type: 'bid', q: 7, d: 3 }, tell: 1, say: `Vic leaps to <b>seven 3s</b> and grins at the whole desk. Two things to notice: the jump is big, and the average is only 4. Is he strong, or leaning on Anita's bid?` },
                { ai: { p: HAL, type: 'challenge' }, say: `Hal challenges. That doesn't end the hand. The bills turn over only when <b>everyone except the bidder</b> has challenged the same bid. Until then, anyone can still raise.` },
                { ai: { p: SKIP, type: 'challenge' }, say: `Skip challenges too. Two down, two to go: you and Anita.` },
                { you: { type: 'challenge' }, spot: '#controls', say: `<b>Raise or challenge?</b> You hold no 3s, so all seven would have to be in the other bills. From your bill alone that's <b>${pc(odds(A, YOU, 7, 3))}</b>. Anita's bid means the true chance is somewhat better than that, but still poor. <b>Challenge.</b>` },
                { ai: { p: ANITA, type: 'challenge' }, say: `Anita has 3s, and even she doesn't believe it. All four of you have now challenged, so the bills get counted.` },
                { count: true, say: `Only <b>${word(total(A, 3))} 3s</b>. Vic held none at all. He heard Anita's bid and hoped somebody would raise him. He pays <b>every</b> opponent, so you collect $10 and he loses $40. The table below shows what each bidder really had.` }
            ]
        },
        {
            title: 'Hand 2: make them pay you', bills: B, opener: VIC,
            beats: [
                { spot: '#me', say: `New bills. You have <b>four 5s</b>, a rare hand: an average bill holds less than one of any digit. This time you want to be the bidder. The last bidder opens, so Vic starts.` },
                { ai: { p: VIC, type: 'bid', q: 4, d: 2 }, tell: 0, say: `Vic says four 2s. This time he does something different: he ${'{habit}'}. Traders have habits, and your notebook records what they held each time. In a real game you work out which habit means what.` },
                { ai: { p: HAL, type: 'bid', q: 4, d: 9 }, tell: 0, say: `Four 9s: the same count with the top digit. The next raise has to be five of something.` },
                { ai: { p: SKIP, type: 'bid', q: 5, d: 1 }, tell: 0, say: `Five 1s from Skip. Your turn next.` },
                { you: { type: 'bid', q: 6, d: 5 }, spot: '#controls', say: `Five 5s would be ${pc(odds(B, YOU, 5, 5))} safe, but it may only invite a raise, and <b>you get paid as the bidder only if they all doubt you</b>. Six 5s sounds bold, yet you need just two more from 32 digits: <b>${pc(odds(B, YOU, 6, 5))}</b>. <b>Bid six 5s.</b>` },
                { spot: '.board', say: `<b>Know what's at stake.</b> The bidder wins or loses $10 with each of four opponents: <b>$40 either way</b>. A challenger risks only $10. So bid when the odds are clearly with you, and don't get stuck holding a bid you can't back.` },
                { ai: { p: ANITA, type: 'challenge' }, say: `Anita sees one 5 on her own bill and thinks six is too many. She can't see your four.` },
                { ai: { p: VIC, type: 'challenge' }, say: `Vic challenges.` },
                { ai: { p: HAL, type: 'challenge' }, say: `Hal challenges. One more and they count.` },
                { ai: { p: SKIP, type: 'challenge' }, say: `That's everyone. Time to count the 5s.` },
                { count: true, say: `There are <b>${word(total(B, 5))} 5s</b> on the table, and you needed six. All four pay you: <b>+$40</b>. It wasn't certain. About one time in six this bid loses, and it would still be the right bid. Judge the decision, not just the result.` }
            ]
        }
    ];
    return { hands };
});
