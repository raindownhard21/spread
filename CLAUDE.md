# CLAUDE.md: Spread

Daily trivia web game (working title "Spread"). Five number-answer questions a day; the player sets a range with two brackets; payout grows as the range tightens, $0 on a miss. The owner is new to coding: explain changes in plain English, briefly. Goal: launch on its own domain and earn from ads (AdSense first), like Chainle and Krillion.

## Layout
- Static site, no build step, no framework. `index.html` + `css/style.css` + `js/{config,core,puzzles,app}.js`, plus `about.html`, `privacy.html`.
- `js/core.js` is pure logic (scoring, formatting, dates) and runs in Node for tests. Keep page/DOM code in `app.js`.
- `js/puzzles.js` holds the content. `test/test.js` validates every puzzle.
- `LAUNCH.md` is the domain/hosting/AdSense guide; `README.md` explains scoring and how to add puzzles.

## Commands
- Tests: `export PATH=~/.local/node/bin:$PATH && node test/test.js` (run after any change to core.js or puzzles.js).
- Local server: `python3 -m http.server 8417` in this folder. Check 390px and 1280px wide, light and dark, no sideways scroll.

## Rules
1. Facts must be accurate and stable. Prefer well-documented numbers; use `ok` ranges when sources differ; never use values that change (records likely to fall, populations without a date).
2. The payout preview must not depend on the answer (no leaks). `rawScore` uses only the player's range.
3. Saved data lives in localStorage key `spread.v1`; keep old saves loading if the shape changes.
4. Ads stay off unless `config.js` enables them; never place ads next to the Lock in button.
5. Escape any puzzle text inserted as HTML (`esc`).
6. Commit after each working change with a clear message.
