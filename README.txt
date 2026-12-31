LIAR'S POKER · BOND FLOOR, 1986
A browser version of the dollar-bill bluffing game, inspired by Michael Lewis's
"Liar's Poker" (1989). Unofficial. The four AI traders are invented characters.

RUN
Open index.html in a browser. No server or install needed.

FROM THE BOOK
- 2 to 10 players in a circle, each hiding a dollar bill (this table seats 5)
- A bid means "at least this many of this digit across every bill, mine included"
- Clockwise play: bid higher or challenge
- Higher = same count of a higher number, or more of any number. 9 is the top digit
- The bills are counted only when all the other players challenge one bid

THE FOUR TRADERS
Each plays a different way (STYLES in engine.js) and the desks say so. The wording
matches how they measure: Vic holds none of the digit on about 47% of his bids,
Anita 23%, Ned 7%, Hal 1%. Re-check with node tests/people.js after any tuning.
A wheel shows the random first opener (always Hal in the walkthrough); later hands
start with the last bidder.

DIFFICULTY
Easy, Normal, or Hard in regular games (LEVELS in engine.js). The daily, No Tears, and
the walkthrough are always Normal. A player who follows the in-game tip averages
about +0.5 stakes a hand on Easy, +0.16 on Normal, and -0.09 on Hard. Re-check with
node tests/levels.js.

HOUSE RULES (the book does not spell these out)
- The bidder wins or loses one stake with each opponent
- Everyone starts with 50 stakes, so nobody can go broke in a 10-hand game
  (No Tears has no last hand, so there you can)
- The last bidder opens the next hand
- 0 is the lowest digit (other rule sets rank it highest, as a ten)
- Optional: a bidder everyone challenges may raise their own bid once
- Optional: a 20-second turn clock. Out of time means you challenge, or your set bid
  goes in if you're opening. Not in the daily or the walkthrough

STORY
The start screen tells the book's story in our own words. The setting follows it:
a trading floor, mid-afternoon, played between trades. The line above the table
changes every hand (SCENES in game.js) and is invented.

DAILY, RECORD AND ACHIEVEMENTS
One daily a day: the same ten deals for everyone, $10 stakes, count-the-bills rule.
The first run is scored and saved after every hand; replays are practice. Everything
is kept in the browser's localStorage, and nothing is sent anywhere. It isn't live:
the date picks the bills, and there are no other players and no leaderboard. Results
are compared by copying them (shareDaily and shareTears in career.js). "Reset all stats"
under Your record clears everything except the settings, after asking once.

NO TEARS
No last hand. $500 to start, $10 per opponent, doubling every ten hands. Cash out
after any hand, or play until you're broke (score $0). You can't win or lose more
than you have. Saved after every hand; each hand's deal is fixed, so reloading
doesn't change it. Best game results are kept in stakes, so $1, $10, and $100 compare.
Option: the traders change seats every hand (seating in engine.js). You keep your
chair, and the bills are the same either way.

LEARN BY PLAYING
Four fixed hands, the same every time, with every move explained: catch a bluff,
get paid as the bidder, plant a false story, and get caught bluffing.
Edit them in lesson.js; the percentages are calculated from the bills.

AI
Each trader sees only their own bill and the public bidding. They estimate what
others hold from their bids, trust proven bluffers less, and bluff in their own style.
The Trust meter by your cash shows that same score for you (trustOf in engine.js).
They also notice anyone who challenges when they had a comfortable raise, and
answer with fewer bluffs and more true bids (updatePress in engine.js).

FILES
engine.js  rules, odds, and AI (no page code)
game.js    table, controls, debrief, and walkthrough
career.js  daily deals, streaks, career record, and achievements
fx.js      movement: the deal, the spinning board, the count, the money
sound.js   mechanical sounds, made in code (no audio files)
lesson.js  the walkthrough's hands and text
tests/     node tests/test.js                     rules and odds
           node tests/lesson.test.js              walkthrough replay
           node tests/career.test.js              daily, streaks, saves, achievements
           node tests/tears.test.js               No Tears rules and records
           node tests/tears.js careful|always     how long a No Tears sitting lasts
           node tests/habit.js always|careful     what constant challenging earns
           node tests/calibrate.js book|rebid     AI balance and belief accuracy
           node tests/bluff.js                    how the traders react to bluffs
           node tests/advice.js 50                how a simple challenge rule does
           node tests/position.js 4               results with 0-4 players bidding before you
