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

    // Beats: { say } = read and continue · { ai } = a trader moves, then explain · { you } = your move
    //        { count } = turn the bills over · { after } = read on after the count · { quiz } = a quick check
    const hands = [
        {
            title: 'Hand 1: catch a bluff', bills: A, opener: HAL,
            beats: [
                { spot: '#me', say: `<b>This is your hand.</b> Forget the dollar itself. Only the eight digits in the middle matter, and yours has <b>three 7s</b>. Four traders each hold a bill you can't see.` },
                { spot: '.board', say: `<b>A bid is a claim about all five bills together.</b> There are 40 digits on the table: 8 you can see and 32 you can't. Each digit from 0 to 9 is equally likely, so on average any number shows up about 4 times.` },
                { spot: '#seat1', say: `<b>How the money works.</b> Nobody puts money in up front. This table plays for <b>$10 per opponent</b>, and money moves only once per hand, after the bills are counted. The dollar figure under each name is that trader's running total. Everyone starts at $0.` },
                { ai: { p: HAL, type: 'bid', q: 3, d: 6 }, tell: 0, say: `Hal claims there are <b>at least three 6s</b> across everyone's bills. The average is 4, so that's a safe start and tells you little. Now each player, going clockwise, must do one of two things: <b>raise</b> or <b>challenge</b>.` },
                { ai: { p: SKIP, type: 'challenge' }, say: `Skip <b>challenges</b>. That means "I don't believe that bid." It costs him nothing right now, and it doesn't stop the hand. See the board: <b>one light of four is on</b>. The bills get counted only if all four of Hal's opponents challenge this same bid.` },
                { you: { type: 'bid', q: 4, d: 7 }, spot: '#controls', say: `<b>Your turn.</b> You could challenge too, but even with no 6s on your bill, three 6s is good ${pc(odds(A, YOU, 3, 6))} of the time. So raise. A raise is the <b>same count of a higher digit</b> (three 7s, 8s or 9s) or a <b>bigger count of any digit</b>. You're strong in 7s: <b>set the count to 4, choose 7, and bid.</b>` },
                { spot: '.board', say: `<b>Your raise switched Skip's light off.</b> His challenge was against Hal's bid, and that bid is gone. Now there's a new bid, yours, and it needs four new challenges. Hal is off the hook too: <b>only the last bidder can win or lose the big money</b>.` },
                { spot: '#me', say: `Why yours was a good bid: you hold three 7s, so you need just <b>one more</b> among 32 hidden digits. Each one misses 90% of the time, but all 32 miss only ${pc(1 - odds(A, YOU, 4, 7))} of the time. That makes your bid <b>${pc(odds(A, YOU, 4, 7))}</b> to be good.` },
                { quiz: 'Quick check: two players have challenged a bid, then the next player raises. What happens to the two challenges?', options: [
                    ['The bills get counted', false, 'Not yet. The count needs all four opponents to challenge the same bid.'],
                    ['They\'re wiped, and the count starts over', true, 'Right. A raise makes a new bid, and challenges never carry over.'],
                    ['Those two players pay $10', false, 'No. A challenge costs nothing unless the bills are counted and the bid is good.']] },
                { ai: { p: ANITA, type: 'bid', q: 5, d: 3 }, tell: 0, say: `Anita raises to five 3s: a lower digit, but a bigger count, so it's allowed. People tend to bid what they hold, so <b>she probably has a few 3s</b>. A bid is also a clue.` },
                { ai: { p: VIC, type: 'bid', q: 7, d: 3 }, tell: 1, say: `Vic leaps to <b>seven 3s</b> and grins at the whole desk. The jump is big, and the average is only 4. Is he strong, or just leaning on Anita's bid?` },
                { ai: { p: HAL, type: 'challenge' }, say: `Hal challenges: <b>one light</b>. Three more and Vic has to prove it.` },
                { ai: { p: SKIP, type: 'challenge' }, say: `Skip challenges: <b>two lights</b>. It's down to you and Anita. If either of you raises, Vic gets away with it.` },
                { you: { type: 'challenge' }, spot: '#controls', say: `<b>Raise or challenge?</b> You hold no 3s, so all seven would have to be on the other bills. From your bill alone that's <b>${pc(odds(A, YOU, 7, 3))}</b>. Anita's bid makes the true chance somewhat better, but still poor. If it's counted and he's wrong, he pays you $10. If he's right, you pay him $10. <b>Challenge.</b>` },
                { ai: { p: ANITA, type: 'challenge' }, say: `Anita has 3s, and even she doesn't believe it. <b>All four lights are on</b>, so nobody can raise any more. Time to turn the bills over.` },
                { count: true, say: `Only <b>${word(total(A, 3))} 3s</b>, and Vic claimed at least seven. He held none at all. He heard Anita's bid and hoped somebody would raise him.` },
                { after: true, spot: '#pay', say: `<b>Follow the money.</b> The bidder settles with each opponent separately. Vic was wrong, so he pays $10 to Hal, $10 to Skip, $10 to you and $10 to Anita. That's four payments, so <b>he's down $40 and each of you is up $10</b>. If he'd been right, all four of you would have paid him $10 instead.` },
                { after: true, spot: '#pay', say: `<b>Keeping track.</b> The "Total" column carries over from hand to hand, and it's the same number you see under each name. All five totals always add up to zero, because every dollar won is a dollar somebody else lost. At a real table you could pay in cash after each hand or keep a tally like this one.` }
            ]
        },
        {
            title: 'Hand 2: make them pay you', bills: B, opener: VIC,
            beats: [
                { spot: '#me', say: `New bills, and the totals carry over: you start this hand at +$10. You have <b>four 5s</b>, a rare hand, since an average bill holds less than one of any digit. This time you want to be the bidder. The last bidder opens, so Vic starts.` },
                { ai: { p: VIC, type: 'bid', q: 4, d: 2 }, tell: 0, say: `Vic says four 2s. This time he does something different: he {habit}. Traders have habits, and your notebook records what they held each time. In a real game you work out which habit means what.` },
                { ai: { p: HAL, type: 'bid', q: 4, d: 9 }, tell: 0, say: `Four 9s: the same count with the top digit. No digit is higher than 9, so the next raise has to be five of something.` },
                { ai: { p: SKIP, type: 'bid', q: 5, d: 1 }, tell: 0, say: `Five 1s from Skip. You're next.` },
                { you: { type: 'bid', q: 6, d: 5 }, spot: '#controls', say: `Five 5s would be ${pc(odds(B, YOU, 5, 5))} safe, but it may only invite a raise, and <b>you get paid as the bidder only if they all doubt you</b>. Six 5s sounds bold, yet you need just two more from 32 digits: <b>${pc(odds(B, YOU, 6, 5))}</b>. <b>Bid six 5s.</b>` },
                { spot: '.board', say: `<b>Know what's at stake.</b> You're now the bidder, so you settle with all four opponents: <b>win $40 or lose $40</b>. Each of them risks only $10. So bid when the odds are clearly with you, and don't get stuck with a bid you can't back.` },
                { ai: { p: ANITA, type: 'challenge' }, say: `Anita sees one 5 on her own bill and thinks six is too many. She can't see your four. One light.` },
                { ai: { p: VIC, type: 'challenge' }, say: `Vic challenges. Two lights. You want this: every challenger is somebody who'll owe you $10 if you're right.` },
                { ai: { p: HAL, type: 'challenge' }, say: `Hal challenges. Three lights. If Skip raises, your bid is gone and you win nothing. If he challenges, they count.` },
                { ai: { p: SKIP, type: 'challenge' }, say: `Four lights. Time to count the 5s.` },
                { count: true, say: `There are <b>${word(total(B, 5))} 5s</b> on the table, and you needed six. Your bid is good.` },
                { after: true, spot: '#pay', say: `<b>Follow the money again.</b> This time the bidder was right, so the four challengers each pay you $10: <b>+$40</b>. Add the $10 from the first hand and your total is <b>+$50</b>. Vic paid $40 last hand and $10 now, so he's at −$50.` },
                { quiz: 'Last check: at $10 per opponent, you challenge a bid, everyone else does too, and the bid turns out to be good. What do you pay?', options: [
                    ['$10 to the bidder', true, 'Right. Each challenger pays the bidder one stake, and nobody else.'],
                    ['$10 to every player', false, 'No. Only the bidder settles with everybody. A challenger deals with the bidder alone.'],
                    ['$40 to the bidder', false, 'No. $40 is what the bidder collects in total, $10 from each of you.']] },
                { after: true, say: `<b>That's the whole game.</b> On your turn, ask: is this bid likely to be true? If not, challenge. If so, find a raise you can back. Your six 5s wasn't certain: about one time in six it loses, and it would still have been the right bid. Judge the decision, not just the result.` }
            ]
        }
    ];
    return { hands };
});
