/* The walkthrough: four fixed hands that play out the same way every time.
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
    const C = ['56577521', '40971836', '82930488', '66029374', '33189072'].map(bill);
    const D = ['90318462', '30581426', '60453312', '99214035', '88502713'].map(bill);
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
                { spot: '#seat1', say: `<b>How the money works.</b> Everyone sits down with <b>$500</b>. Yours is on the brass plate by your bill, and it's repeated at the top of these notes. This table plays for <b>$10 per opponent</b>. Bidding costs nothing: cash moves once per hand, after the bills are counted.` },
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
                { after: true, spot: '#pay', say: `<b>Follow the money.</b> The bidder settles with each opponent separately. Vic was wrong, so he pays $10 to Hal, $10 to Skip, $10 to you and $10 to Anita. That's four payments, so <b>he drops from $500 to $460 and you go from $500 to $510</b>. If he'd been right, all four of you would have paid him $10 instead.` },
                { after: true, spot: '#pay', say: `<b>Keeping track.</b> Your $510 carries into the next hand. The small +$10 beside it is how far up you are since you sat down. The five piles always add up to $2,500, because every dollar won is a dollar somebody else lost.` }
            ]
        },
        {
            title: 'Hand 2: make them pay you', bills: B, opener: VIC,
            beats: [
                { spot: '#me', say: `New bills, same money: you start this hand with $510. You have <b>four 5s</b>, a rare hand, since an average bill holds less than one of any digit. This time you want to be the bidder. The last bidder opens, so Vic starts.` },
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
                { after: true, spot: '#pay', say: `<b>Follow the money again.</b> This time the bidder was right, so the four challengers each pay you $10: <b>+$40</b>. Your $510 becomes <b>$550</b>. Vic paid $40 last hand and $10 now, so he's down to $450.` },
                { quiz: 'Last check: at $10 per opponent, you challenge a bid, everyone else does too, and the bid turns out to be good. What do you pay?', options: [
                    ['$10 to the bidder', true, 'Right. Each challenger pays the bidder one stake, and nobody else.'],
                    ['$10 to every player', false, 'No. Only the bidder settles with everybody. A challenger deals with the bidder alone.'],
                    ['$40 to the bidder', false, 'No. $40 is what the bidder collects in total, $10 from each of you.']] },
                { after: true, say: `<b>So far you've told the truth.</b> Both times you bid the digit you had most of. That's solid play, but do it every hand and the table can read your bill from your bids. It's called Liar's Poker for a reason. Next: lying on purpose.` }
            ]
        },
        {
            title: 'Hand 3: lie to the table', bills: C, opener: YOU,
            beats: [
                { spot: '#me', say: `You have <b>5 6 5 7 7 5 2 1</b>: three 5s, two 7s and a single 1. You made the last bid, so you open. The honest bid is <b>three 5s</b>. You already hold all three, so it can't lose. But it also tells four people exactly what you've got.` },
                { you: { type: 'bid', q: 3, d: 1 }, spot: '#controls', say: `<b>Lie instead: bid three 1s.</b> You hold only one, so everyone will picture a bill you don't have. And it's a cheap lie. You need two more 1s from 32 hidden digits, which happens <b>${pc(odds(C, YOU, 3, 1))}</b> of the time. Even if they counted it, you'd usually win.` },
                { ai: { p: ANITA, type: 'bid', q: 4, d: 1 }, tell: 2, say: `<b>Anita took the bait.</b> She has one 1 and thinks you have a few more, so she bids four 1s. She's now building on something that isn't there.` },
                { ai: { p: VIC, type: 'challenge' }, say: `Vic has no 1s and challenges. One light.` },
                { ai: { p: HAL, type: 'bid', q: 4, d: 6 }, tell: 0, say: `Hal raises to four 6s, which switches the light off. He does hold two 6s.` },
                { ai: { p: SKIP, type: 'bid', q: 5, d: 1 }, tell: 2, say: `Skip goes back to 1s: <b>five of them</b>. He has just one. He heard you and Anita both bid 1s and assumed you both had plenty.` },
                { quiz: 'You know something nobody else does. What is it?', options: [
                    ['You hold three 5s, so bid 5s now', false, 'True, and nobody knows it. But look at the bid in front of you: what do you know about the 1s?'],
                    ['The 1s story started with your lie', true, 'Right. Two traders have raised on 1s partly because of you, and you only have one.'],
                    ['Skip must be strong in 1s', false, 'That\'s what an outsider would think. You know where the 1s talk came from.']] },
                { you: { type: 'challenge' }, spot: '#controls', say: `From your bill alone, five 1s is ${pc(odds(C, YOU, 5, 1))} to be good. The others would call it likelier than that, because they believe your bid. You know better. <b>Challenge.</b>` },
                { ai: { p: ANITA, type: 'challenge' }, say: `Anita challenges. Four was as far as she'd go.` },
                { ai: { p: VIC, type: 'challenge' }, say: `Vic challenges. Three lights.` },
                { ai: { p: HAL, type: 'challenge' }, say: `Four lights. Skip has to stand behind a story you made up.` },
                { count: true, say: `Only <b>${word(total(C, 1))} 1s</b>, and Skip needed five. <b>Your lie set the trap, and he's the one who pays.</b>` },
                { after: true, spot: '#pay', say: `Skip pays everyone $10, so you're at <b>$560</b>. Notice you never had to win your own bid. <b>A bluff doesn't have to be true. It has to get somebody else to bid.</b>` }
            ]
        },
        {
            title: 'Hand 4: get caught', bills: D, opener: SKIP,
            beats: [
                { spot: '#me', say: `A weak bill: eight different digits, nothing to build on, and <b>no 7s at all</b>. Weak bills are when you need to bluff. You have $560, and this hand will show you what a bluff can cost.` },
                { ai: { p: SKIP, type: 'bid', q: 3, d: 8 }, tell: 0, say: `Skip lost last hand, so he opens: three 8s. Very likely good, so a challenge won't earn you much.` },
                { you: { type: 'bid', q: 4, d: 7 }, spot: '#controls', say: `<b>Now a pure bluff: bid four 7s, holding none.</b> It's only ${pc(odds(D, YOU, 4, 7))} to be true. But you pay only if <b>all four</b> traders challenge. If just one raises, you're off the hook and nobody learns you lied.` },
                { ai: { p: ANITA, type: 'challenge' }, say: `Anita doesn't buy it. One light.` },
                { ai: { p: VIC, type: 'challenge' }, say: `Neither does Vic. Two lights. Two more and it costs you $40.` },
                { ai: { p: HAL, type: 'bid', q: 4, d: 9 }, tell: 0, say: `<b>Hal raises, and you got away with it.</b> He has two 9s and would rather bid them than argue. Your lie is gone from the board, and it cost you nothing.` },
                { ai: { p: SKIP, type: 'bid', q: 5, d: 8 }, tell: 0, say: `Skip goes to five 8s. You hold one 8, so from your bill it's ${pc(odds(D, YOU, 5, 8))} to be good. The sensible move is to challenge.` },
                { you: { type: 'bid', q: 7, d: 7 }, spot: '#controls', say: `But let's be greedy, so you can see it go wrong. <b>Bid seven 7s.</b> You still hold none, and it's ${pc(odds(D, YOU, 7, 7))} to be true. Worse, it's so high that nobody will want to raise it. Your escape route is gone.` },
                { ai: { p: ANITA, type: 'challenge' }, say: `Anita challenges at once. To let you off, she'd have to bid seven 8s or higher herself.` },
                { ai: { p: VIC, type: 'challenge' }, say: `Vic challenges. Two lights.` },
                { ai: { p: HAL, type: 'challenge' }, say: `Hal challenges. Last time he saved you. Not at this height.` },
                { ai: { p: SKIP, type: 'challenge' }, say: `Four lights. You have to show your bill.` },
                { count: true, say: `<b>${word(total(D, 7))[0].toUpperCase() + word(total(D, 7)).slice(1)} 7</b> on the whole table, and it isn't yours. You were the bidder, so you pay all four traders.` },
                { after: true, spot: '#pay', say: `That's <b>−$40</b>: your $560 is now <b>$520</b>. There's a second cost. Everyone saw you had no 7s, so in a real game they'll trust your next bids less. That cuts both ways: once they think you're a liar, they'll doubt you when you're strong, and pay you for it.` },
                { quiz: 'You hold no 4s. Which bluff is most likely to go unpunished?', options: [
                    ['A small one, early, that others are happy to raise', true, 'Right. A bluff is safest when somebody after you would rather bid than challenge.'],
                    ['A huge one, to scare everybody', false, 'That\'s what just happened. When nobody dares to raise, everybody challenges.'],
                    ['Any size, as long as you sound sure', false, 'Size matters. The higher the bid, the fewer people are willing to raise it.']] },
                { after: true, spot: '#pay', say: `<b>That's the whole game.</b> You finish with $520, up $20. On your turn you have three choices: <b>tell the truth</b> about what you hold, <b>lie small</b> to hide it or bait someone, or <b>challenge</b> a bid you don't believe. Mix them up. If you always do the same thing, the table will work you out.` }
            ]
        }
    ];
    return { hands };
});
