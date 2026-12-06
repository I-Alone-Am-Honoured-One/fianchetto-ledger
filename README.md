# Fianchetto Ledger

A practice book of chess openings. Pick an opening, then play its moves from memory on the board. The board answers with the book reply, marks wrong moves, and after two misses shows which piece moves next.

- **Basic**: 149 openings, each with only its first moves, up to where it splits into variations.
- **Advanced**: all 3,865 named variations, grouped by opening, searchable by name or ECO code.
- **Today**: every day, 5 new openings and 5 of the most played variations of openings you have started (max 2 per opening), plus a mixed review of everything so far: playing lines and naming them. Spaced repetition decides what comes back when.
- **Branches**: the board plays replies as often as masters do (Lichess masters database). Main lines mode skips rare sidelines; progress is the share of master games you cover. Study mode lists book moves with how often each is played.
- **Name drill**: rounds of 10 on three levels, with speed bonus, streak multiplier, best scores, and missed lines you can send to daily practice.

Lines you finish without a mistake get a tick. Progress is saved in your browser.

Live: https://i-alone-am-honoured-one.github.io/fianchetto-ledger/

## Credits
- Opening names and moves: [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings) (CC0)
- Pieces: cburnett set by Colin M.L. Burnett (GPLv2+ / CC BY-SA 3.0), via Lichess
- Move rules: [chess.js](https://github.com/jhlywa/chess.js) (BSD-2-Clause)

To rebuild `openings.json`, put the Lichess `a.tsv`–`e.tsv` files in `data/` and run `python3 tools/build_data.py`.
