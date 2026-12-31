/* The walkthrough: four fixed hands that play out the same way every time.
   Every percentage is worked out from the bills below, so the text can't drift from the rules. */
(function (root, make) {
    if (typeof module === 'object' && module.exports) module.exports = make(require('./engine.js'));
    else root.LESSON = make(root.LP);
})(typeof self !== 'undefined' ? self : this, function (LP) {
    'use strict';
    const bill = s => [...s].map(Number), N = 5;
    const YOU = 0, ANITA = 1, VIC = 2, HAL = 3, NED = 4;
    const A = ['77724091', '33380516', '18062945', '66951820', '88164207'].map(bill);
    const B = ['55551830', '20946517', '22271694', '99930845', '11145762'].map(bill);
    const C = ['56577521', '40971836', '82930488', '66029374', '33189072'].map(bill);
    const D = ['90318462', '30581426', '60453312', '99214035', '88502713'].map(bill);
    const odds = (bills, p, q, d) => LP.handOdds(bills[p], N, q, d);
    const pc = x => Math.round(x * 100) + '%';
    const word = n => ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n];
    const total = (bills, d) => bills.reduce((s, b) => s + LP.countOf(b, d), 0);

    // Beats: { say } = read and continue · { ai } = a trader moves, then explain · { you } = your move
    //        { wheel } = show `spin` while the wheel turns, then `say`. It always stops on the same opener here
    //        { meter } = the trust meter joins the table
    //        { count } = turn the bills over · { after } = read on after the count · { quiz } = a quick check
    const hands = [
        {
            title: 'Hand 1: catch a bluff', bills: A, opener: HAL,
            beats: [
                { say: `<b>New York, 1986.</b> You're new on a bond trading desk. It's a slow afternoon, and the traders around you are doing what they do most slow afternoons: playing Liar's Poker with dollar bills. They say it's good practice, because trading bonds is also about sizing up odds and people. Today they've dealt you in.` },
                { dollar: true, spot: '#dollar', say: `<b>Here's the dollar you were dealt.</b> Every bill has a <b>serial number</b>, printed in green in two places: upper right, circled here, and lower left. It's the same number both times. The letter in front says which Federal Reserve Bank issued the bill, and B is New York. The game is played with the <b>eight digits</b> between the letters.` },
                { spot: '#me', say: `<b>This is your hand.</b> It's the same dollar with everything but the serial number taken away, and that's how you'll see bills from here on. Only the eight digits matter, and yours has <b>three 7s</b>. Four traders each hold a bill you can't see.` },
                { spot: '.board', say: `<b>A bid is a claim about all five bills together.</b> There are 40 digits on the table: 8 you can see and 32 you can't. Each digit from 0 to 9 is equally likely, so on average any number shows up about 4 times.` },
                { spot: '#seat1', say: `<b>How the money works.</b> Everyone sits down with <b>$500</b>. Yours is on the brass plate by your bill, and it's repeated at the top of these notes. This table plays for <b>$10 per opponent</b>. Bidding costs nothing: cash moves once per hand, after the bills are counted.` },
                { wheel: true, spot: '#seat3', spin: `<b>Who goes first?</b> A wheel picks at random. Whoever stops under the red arrow opens, and play goes clockwise from there.`, say: `<b>Hal goes first.</b> After him, play goes clockwise: Ned, you, Anita, Vic. The numbers on the desks show the order, so you're <b>third</b>. The wheel only spins for the first hand. From then on, whoever made the last bid opens the next one.` },
                { ai: { p: HAL, type: 'bid', q: 3, d: 6 }, tell: 0, say: `Hal opens. He claims there are <b>at least three 6s</b> across everyone's bills. The average is 4, so that's a safe start and tells you little. Now each player, going clockwise, must do one of two things: <b>raise</b> or <b>challenge</b>.` },
                { ai: { p: NED, type: 'challenge' }, say: `Ned, the trainee, says <b>"Challenge."</b> He's telling Hal: "I don't believe there are three 6s." This is between Ned and Hal. <b>It costs you nothing so far.</b> But you're next, so you'll have to pick a side.` },
                { spot: '.board', say: `<b>What does one challenge do? Nothing yet.</b> Think of it as a vote. Hal has four opponents, so there are four red lights under his bid, and Ned just lit one. The bulb on Ned's desk is lit too, so you can see who challenged. If all four of you challenge this bid, everyone shows their bills and the 6s are counted. Three votes aren't enough.` },
                { spot: '.board', say: `<b>What happens at a count?</b> If Hal was right, each of you pays him $10. If he was wrong, he pays each of you $10. So a challenge is a $10 bet that the bid is false, and it only counts if everybody joins in.` },
                { spot: '#controls', say: `<b>So what can you do on your turn?</b> Two things: <b>challenge</b> the bid, or <b>raise</b> it with a higher one. There's no pass. You can challenge as often as you like, once per turn. The simple rule: challenge when the bid looks less than 50% likely, and raise when it looks true.` },
                { you: { type: 'bid', q: 4, d: 7 }, spot: '#controls', say: `<b>Your turn.</b> Should you join Ned? Even with no 6s on your bill, three 6s is good ${pc(odds(A, YOU, 3, 6))} of the time. So raise. A raise is the <b>same count of a higher digit</b> (three 7s, 8s, or 9s) or a <b>bigger count of any digit</b>. You're strong in 7s: <b>set the count to 4, choose 7, and bid.</b>` },
                { spot: '.board', say: `<b>Your raise switched Ned's lights off</b>, on the board and on his desk. His vote was against Hal's bid, and that bid is gone. Hal is safe now. The bid on the board is yours, and it starts with no votes against it.` },
                { spot: '.board', say: `<b>What if they challenge you?</b> One, two, or three challenges cost you nothing. If somebody raises, you're off the hook, just like Hal. But if <b>all four</b> challenge, your bid gets counted: right, and each of them pays you $10, so <b>+$40</b>. Wrong, and you pay each of them, so <b>−$40</b>.` },
                { spot: '#me', say: `Why yours was a good bid: you hold three 7s, so you need just <b>one more</b> among 32 hidden digits. Each one misses 90% of the time, but all 32 miss only ${pc(1 - odds(A, YOU, 4, 7))} of the time. That makes your bid <b>${pc(odds(A, YOU, 4, 7))}</b> to be good.` },
                { quiz: 'Quick check: two players have challenged a bid, then the next player raises. What happens to the two challenges?', options: [
                    ['The bills get counted', false, 'Not yet. The count needs all four opponents to challenge the same bid.'],
                    ['They\'re wiped, and the count starts over', true, 'Right. A raise makes a new bid, and challenges never carry over.'],
                    ['Those two players pay $10', false, 'No. A challenge costs nothing unless the bills are counted and the bid is good.']] },
                { ai: { p: ANITA, type: 'bid', q: 5, d: 3 }, tell: 0, say: `Anita raises to five 3s. To beat your four 7s she needed four 8s, four 9s, or five of anything, so a lower digit is fine with a bigger count. People tend to bid what they hold, so <b>she probably has a few 3s</b>. A bid is also a clue.` },
                { ai: { p: VIC, type: 'bid', q: 7, d: 3 }, tell: 1, say: `Vic leaps to <b>seven 3s</b> and grins at the whole desk. Five 4s would have been enough, but <b>a raise can be any higher bid</b>. A leap usually means somebody's strong. It can also be a try at scaring you off, and the average is only 4. Is he strong, or just leaning on Anita's bid?` },
                { ai: { p: HAL, type: 'challenge' }, say: `Hal says "Challenge." <b>One light.</b> Three more and Vic has to prove it.` },
                { ai: { p: NED, type: 'challenge' }, say: `Ned says "Challenge." <b>Two lights.</b> It's down to you and Anita. If either of you raises, Vic gets away with it.` },
                { you: { type: 'challenge' }, spot: '#controls', say: `<b>Raise or challenge?</b> You hold no 3s, so all seven would have to be on the other bills. From your bill alone that's <b>${pc(odds(A, YOU, 7, 3))}</b>. Anita's bid makes the true chance somewhat better, but still poor. If it's counted and he's wrong, he pays you $10. If he's right, you pay him $10. <b>Challenge.</b>` },
                { ai: { p: ANITA, type: 'challenge' }, say: `Anita has 3s, and even she doesn't believe it. <b>All four lights are on</b>, so nobody can raise any more. Time to turn the bills over.` },
                { count: true, say: `Only <b>${word(total(A, 3))} 3s</b>, and Vic claimed at least seven. He held none at all. He heard Anita's bid and hoped somebody would raise him.` },
                { after: true, say: `<b>Why your challenge mattered.</b> Suppose you'd raised. Vic's bid would be gone and <b>he'd have paid nothing</b>. You'd be the bidder on something even harder, like seven 7s, with <b>$40 at risk instead of $10</b>. A challenge keeps the pressure on him. A raise takes it off him and puts it on you.` },
                { after: true, spot: '#pay', say: `<b>Follow the money.</b> The bidder settles with each opponent separately. Vic was wrong, so he pays $10 to Hal, $10 to Ned, $10 to you, and $10 to Anita. That's four payments, so <b>he drops from $500 to $460 and you go from $500 to $510</b>. If he'd been right, all four of you would have paid him $10 instead.` },
                { after: true, spot: '#pay', say: `<b>Keeping track.</b> Your $510 carries into the next hand. The small +$10 beside it is how far up you are since you sat down. The five piles always add up to $2,500, because every dollar won is a dollar somebody else lost.` },
                { after: true, say: `<b>When to challenge in a real game.</b> Check the odds under the board. <b>Below 50%? Challenge.</b> Above 50%, raise if you have a raise that's likely too. If you don't, challenge anyway, since it risks $10 and a raise risks $40. You won't always be right. People tend to bid what they hold, so bids come true more often than your own bill suggests.` },
                { quiz: 'A bid looks 20% likely from your bill, and the three others have already challenged it. What happens if you raise?', options: [
                    ['The bills get counted', false, 'That\'s what a challenge would do. Yours would be the fourth vote.'],
                    ['The bidder gets away, and you\'re the one at risk', true, 'Right. Your raise wipes the three challenges and makes you the bidder.'],
                    ['Nothing, I just skip my turn', false, 'There\'s no skipping. A raise is a new bid, and now you have to back it.']] }
            ]
        },
        {
            title: 'Hand 2: make them pay you', bills: B, opener: VIC,
            beats: [
                { spot: '#me', say: `New bills, same money: you start this hand with $510. You have <b>four 5s</b>, a rare hand, since an average bill holds less than one of any digit. This time you want to be the bidder. The last bidder opens, so Vic starts.` },
                { ai: { p: VIC, type: 'bid', q: 4, d: 2 }, tell: 0, say: `Vic says four 2s. This time he does something different: he {habit}. Traders have habits, and your notebook records what they held each time. In a real game you work out which habit means what.` },
                { ai: { p: HAL, type: 'bid', q: 4, d: 9 }, tell: 0, say: `Four 9s: the same count with the top digit. No digit is higher than 9, so the next raise has to be five of something.` },
                { ai: { p: NED, type: 'bid', q: 5, d: 1 }, tell: 0, say: `Five 1s from Ned. You're next.` },
                { you: { type: 'bid', q: 6, d: 5 }, spot: '#controls', say: `Five 5s would be ${pc(odds(B, YOU, 5, 5))} safe, but it may only invite a raise, and <b>you get paid as the bidder only if they all doubt you</b>. Six 5s sounds bold, yet you need just two more from 32 digits: <b>${pc(odds(B, YOU, 6, 5))}</b>. <b>Bid six 5s.</b>` },
                { spot: '.board', say: `<b>Know what's at stake.</b> You're now the bidder, so you settle with all four opponents: <b>win $40 or lose $40</b>. Each of them risks only $10. So bid when the odds are clearly with you, and don't get stuck with a bid you can't back.` },
                { ai: { p: ANITA, type: 'challenge' }, say: `Anita sees one 5 on her own bill and thinks six is too many. She can't see your four. One light.` },
                { ai: { p: VIC, type: 'challenge' }, say: `Vic challenges. Two lights. You want this: every challenger is somebody who'll owe you $10 if you're right.` },
                { ai: { p: HAL, type: 'challenge' }, say: `Hal challenges. Three lights. If Ned raises, your bid is gone and you win nothing. If he challenges, they count.` },
                { ai: { p: NED, type: 'challenge' }, say: `Four lights. Time to count the 5s.` },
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
                { spot: '#me', say: `You have <b>5 6 5 7 7 5 2 1</b>: three 5s, two 7s, and a single 1. You made the last bid, so you open. The honest bid is <b>three 5s</b>. You already hold all three, so it can't lose. But it also tells four people exactly what you've got.` },
                { spot: '#me', say: `<b>Notice your place in line.</b> You were third in the first hand, fourth in the second, and now you're first. Nobody changes seats, but the last bidder always opens, so the order keeps shifting. It never changes the odds of what's on the bills. It changes what you know: go first and you've heard nothing, but you get to start the story. Go last and you've heard everyone.` },
                { you: { type: 'bid', q: 3, d: 1 }, spot: '#controls', say: `<b>Lie instead: bid three 1s.</b> You hold only one, so everyone will picture a bill you don't have. And it's a cheap lie. You need two more 1s from 32 hidden digits, which happens <b>${pc(odds(C, YOU, 3, 1))}</b> of the time. Even if they counted it, you'd usually win.` },
                { ai: { p: ANITA, type: 'bid', q: 4, d: 1 }, tell: 2, say: `<b>Anita took the bait.</b> She has one 1 and thinks you have a few more, so she bids four 1s. She's now building on something that isn't there.` },
                { ai: { p: VIC, type: 'challenge' }, say: `Vic has no 1s and challenges. One light.` },
                { ai: { p: HAL, type: 'bid', q: 4, d: 6 }, tell: 0, say: `Hal raises to four 6s, which switches the light off. He does hold two 6s.` },
                { ai: { p: NED, type: 'bid', q: 5, d: 1 }, tell: 2, say: `Ned goes back to 1s: <b>five of them</b>. He has just one. He heard you and Anita both bid 1s and assumed you both had plenty.` },
                { quiz: 'You know something nobody else does. What is it?', options: [
                    ['You hold three 5s, so bid 5s now', false, 'True, and nobody knows it. But look at the bid in front of you: what do you know about the 1s?'],
                    ['The 1s story started with your lie', true, 'Right. Two traders have raised on 1s partly because of you, and you only have one.'],
                    ['Ned must be strong in 1s', false, 'That\'s what an outsider would think. You know where the 1s talk came from.']] },
                { you: { type: 'challenge' }, spot: '#controls', say: `From your bill alone, five 1s is ${pc(odds(C, YOU, 5, 1))} to be good. The others would call it likelier than that, because they believe your bid. You know better. <b>Challenge.</b>` },
                { ai: { p: ANITA, type: 'challenge' }, say: `Anita challenges. Four was as far as she'd go.` },
                { ai: { p: VIC, type: 'challenge' }, say: `Vic challenges. Three lights.` },
                { ai: { p: HAL, type: 'challenge' }, say: `Four lights. Ned has to stand behind a story you made up.` },
                { count: true, say: `Only <b>${word(total(C, 1))} 1s</b>, and Ned needed five. <b>Your lie set the trap, and he's the one who pays.</b>` },
                { after: true, spot: '#pay', say: `Ned pays everyone $10, so you're at <b>$560</b>. Notice you never had to win your own bid. <b>A bluff doesn't have to be true. It has to get somebody else to bid.</b>` },
                { after: true, spot: '#pay', say: `<b>So how does a bluff make money?</b> Not by itself. If someone raises over your lie, you're off the hook, but you're paid nothing. A bluff pays in three ways. Someone builds on it and gets caught, like Ned just did: <b>+$10</b>. It turns out to be true anyway: <b>+$40</b>. Or people stop believing you, and all challenge you when you're strong: <b>+$40</b>. <b>Raising never makes the stakes bigger.</b> It only makes you the one with $40 on the line.` }
            ]
        },
        {
            title: 'Hand 4: get caught', bills: D, opener: NED,
            beats: [
                { spot: '#me', say: `A weak bill: eight different digits, nothing to build on, and <b>no 7s at all</b>. Weak bills are when you need to bluff. You have $560, and this hand will show you what a bluff can cost.` },
                { meter: true, spot: '#trust', say: `<b>One last piece of the table: the Trust meter.</b> We kept it out until now to keep things simple. It shows how much the traders believe your bids, and it moves after each count, once everyone has seen your bill. You've mostly bid what you held, so you're <b>Trusted</b>. Now your table looks just like the real game.` },
                { ai: { p: NED, type: 'bid', q: 3, d: 8 }, tell: 0, say: `Ned lost last hand, so he opens: three 8s. Very likely good, so a challenge won't earn you much.` },
                { you: { type: 'bid', q: 4, d: 7 }, spot: '#controls', say: `<b>Now a pure bluff: bid four 7s, holding none.</b> It's only ${pc(odds(D, YOU, 4, 7))} to be true. But you pay only if <b>all four</b> traders challenge. If just one raises, you're off the hook and it costs you nothing.` },
                { ai: { p: ANITA, type: 'challenge' }, say: `Anita doesn't buy it. One light.` },
                { ai: { p: VIC, type: 'challenge' }, say: `Neither does Vic. Two lights. Two more and it costs you $40.` },
                { ai: { p: HAL, type: 'bid', q: 4, d: 9 }, tell: 0, say: `<b>Hal raises, and you got away with it.</b> He has two 9s and would rather bid them than argue. Your lie is gone from the board, and it cost you nothing.` },
                { ai: { p: NED, type: 'bid', q: 5, d: 8 }, tell: 0, say: `Ned goes to five 8s. You hold one 8, so from your bill it's ${pc(odds(D, YOU, 5, 8))} to be good. The sensible move is to challenge.` },
                { you: { type: 'bid', q: 7, d: 7 }, spot: '#controls', say: `But let's be greedy, so you can see it go wrong. <b>Bid seven 7s.</b> You still hold none, and it's ${pc(odds(D, YOU, 7, 7))} to be true. Worse, it's so high that nobody will want to raise it. Your escape route is gone.` },
                { ai: { p: ANITA, type: 'challenge' }, say: `Anita challenges at once. To let you off, she'd have to bid seven 8s or higher herself.` },
                { ai: { p: VIC, type: 'challenge' }, say: `Vic challenges. Two lights.` },
                { ai: { p: HAL, type: 'challenge' }, say: `Hal challenges. Last time he saved you. Not at this height.` },
                { ai: { p: NED, type: 'challenge' }, say: `Four lights. You have to show your bill.` },
                { count: true, say: `<b>${word(total(D, 7))[0].toUpperCase() + word(total(D, 7)).slice(1)} 7</b> on the whole table, and it isn't yours. You were the bidder, so you pay all four traders.` },
                { after: true, spot: '#trust', say: `That's <b>−$40</b>: your $560 is now <b>$520</b>. There's a second cost. Everyone saw you had no 7s, so your <b>Trust</b> fell from Trusted to <b>Mixed</b>, and your next bids will sway them less. Bids you can back up earn it back. It cuts both ways: once they think you're a liar, they'll doubt you when you're strong, and pay you for it.` },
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
