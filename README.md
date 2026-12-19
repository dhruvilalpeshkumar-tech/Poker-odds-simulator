# Poker odds simulator

An interactive Texas Hold'em odds simulator that runs in the browser.

Pick your two cards, the number of players and the board. The page runs thousands of simulated deals and shows:

* your chance of winning at each street (preflop, flop, turn, river), with a likely value and a range when opponents play an unknown style
* the cards you need at each reveal: the flop ranks you want, the turn or river cards that lift you, and on the river the hands that beat you
* how your equity changes as opponents play tighter or looser
* how your equity changes as more players join
* how often you end up with each kind of hand by the river
* whether a call pays, given the pot and the amount to call
* a heatmap of all 169 starting hands, with common opening ranges by seat

Everything is one file, `index.html`, with no build step and no server. The hand evaluator and Monte Carlo engine are plain JavaScript.

Live site: https://dhruvilalpeshkumar-tech.github.io/Poker-odds-simulator/
