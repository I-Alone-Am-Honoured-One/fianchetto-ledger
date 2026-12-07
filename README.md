# Fianchetto Ledger

A practice book of chess openings. Pick an opening, then play its moves from memory on the board. The board answers with the book reply, marks wrong moves, and after two misses shows which piece moves next.

- **Basic**: 149 openings, each with only its first moves, up to where it splits into variations.
- **Advanced**: all 3,865 named variations, grouped by opening, searchable by name or ECO code.
- **Today**: every day, 5 new openings and 5 of the most played variations of openings you have started (max 2 per opening), plus a mixed review of everything so far: playing lines and naming them. Spaced repetition decides what comes back when.
- **Branches**: pick an opening. Roulette spins a main line (weighted by how often masters play it), tells you its name, walks you through it once, then you play it from memory. Free run lets the board pick replies by real frequency. Study lists every book move with how often it is played.
- **Counters**: 17 tricks that players under 1000 use (Scholar's Mate, Fried Liver, Englund, Stafford, London, Smith-Morra and more), each with their idea, your answer, and the counter line to practise. Every line checked with the Lichess cloud engine.
- **Name drill**: rounds of 10 on three levels, with speed bonus, streak multiplier, best scores, and missed lines you can send to daily practice.

Lines you finish without a mistake get a tick. Progress is saved in your browser.

Live: https://i-alone-am-honoured-one.github.io/fianchetto-ledger/

## Credits
- Opening names and moves: [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings) (CC0)
- Pieces: cburnett set by Colin M.L. Burnett (GPLv2+ / CC BY-SA 3.0), via Lichess
- Move rules: [chess.js](https://github.com/jhlywa/chess.js) (BSD-2-Clause)

To rebuild `openings.json`, put the Lichess `a.tsv`–`e.tsv` files in `data/` and run `python3 tools/build_data.py`.
