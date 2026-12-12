# Spread

A daily trivia game where you guess a **range**, not a number. Five questions a day, every answer is a number (a year, a height, a count). Drag two brackets around where you think the answer is: the tighter your range, the bigger the payout, up to $100 per question. If the answer is outside your range you get $0 ("picked off"). Your daily score is your P&L out of $500.

**Live:** https://raindownhard21.github.io/spread/ (GitHub Pages; every push to `main` redeploys it).

## Play it on your computer
Open `index.html` in a browser, or run a tiny local server from this folder:

```bash
python3 -m http.server 8417
```

then visit http://localhost:8417. Add `#adpreview` to the address to see where ads will go.

## Files
```
index.html        the game page
about.html        about page (AdSense likes to see one)
privacy.html      privacy policy template: fill in before launch
css/style.css     all styling, light and dark
js/config.js      name, launch date, site URL, timer, ads on/off
js/core.js        game rules: scoring, number formatting, dates (no page code)
js/puzzles.js     the daily questions
js/app.js         screens, the draggable number line, stats, sharing, ads
test/test.js      checks the rules and every puzzle
LAUNCH.md         step-by-step: domain, hosting, AdSense
```

## How scoring works
- Most questions sit on a logarithmic line (1, 10, 100, 1,000…). Payout = low ÷ high × $100. So 300–400 pays $75, 100–1,000 pays $10.
- Year questions pay `100 × s / (s + width)`, where `s` is a tenth of how many years ago your range is (minimum 3). A 10-year range is great for the 1400s but loose for the 2000s.
- Percentage questions use `s = 10` points.
- Tiers: Locked (95+), Tight (70+), Fair (40+), Wide (1+), Picked off (miss).

## Adding puzzles
Puzzles are in `js/puzzles.js`, one array of five questions per day. Day 1 is `launchDate` in `config.js`. When the list runs out, it starts again from day 1, so keep adding days. The comment at the top of the file explains every field.

Good questions:
- have one well-documented number for an answer (avoid things that change, like populations or records that could be broken);
- say the unit in the question ("in meters");
- use `ok: [low, high]` when sources round differently;
- set `min`/`max` so the answer is NOT near the middle or the ends of the line (the tests enforce 8–92%).

After editing, run the tests:

```bash
node test/test.js
```

(Node lives at `~/.local/node/bin` on this Mac: `export PATH=~/.local/node/bin:$PATH` first.)
