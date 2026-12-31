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

HOUSE RULES (the book does not spell these out)
- The bidder wins or loses one stake with each opponent
- Everyone starts with 50 stakes, so nobody can go broke in a 10-hand game
- The last bidder opens the next hand
- 0 is the lowest digit (other rule sets rank it highest, as a ten)
- Optional: a bidder everyone challenges may raise their own bid once

LEARN BY PLAYING
Four fixed hands, the same every time, with every move explained: catch a bluff,
get paid as the bidder, plant a false story, and get caught bluffing.
Edit them in lesson.js; the percentages are calculated from the bills.

AI
Each trader sees only their own bill and the public bidding. They estimate what
others hold from their bids, trust proven bluffers less, and bluff in their own style.

FILES
engine.js  rules, odds and AI (no page code)
game.js    table, controls, debrief and walkthrough
sound.js   mechanical sounds, made in code (no audio files)
lesson.js  the walkthrough's hands and text
tests/     node tests/test.js                     rules and odds
           node tests/lesson.test.js              walkthrough replay
           node tests/calibrate.js book|rebid     AI balance and belief accuracy
           node tests/bluff.js                    how the traders react to bluffs
