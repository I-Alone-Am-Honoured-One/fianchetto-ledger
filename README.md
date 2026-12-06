# Fianchetto Ledger

A practice book of chess openings. Pick an opening, then play its moves from memory on the board. The board answers with the book reply, marks wrong moves, and after two misses shows which piece moves next.

- **Basic**: 149 openings, each with only its first moves, up to where it splits into variations.
- **Advanced**: all 3,865 named variations, grouped by opening, searchable by name or ECO code.
- **Today**: a daily session using spaced repetition. A few new lines a day (common openings first), reviews mixed together, and a quiz where the board plays a line and you pick its name.
- **Branches**: pick an opening and the board plays random book replies, steering you to variations you have not cleared. Study mode lists every book move and where it leads.
- **Name drill**: endless name quiz with a streak counter.

Lines you finish without a mistake get a tick. Progress is saved in your browser.

Live: https://i-alone-am-honoured-one.github.io/fianchetto-ledger/

## Credits
- Opening names and moves: [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings) (CC0)
- Pieces: cburnett set by Colin M.L. Burnett (GPLv2+ / CC BY-SA 3.0), via Lichess
- Move rules: [chess.js](https://github.com/jhlywa/chess.js) (BSD-2-Clause)

To rebuild `openings.json`, put the Lichess `a.tsv`–`e.tsv` files in `data/` and run `python3 tools/build_data.py`.
