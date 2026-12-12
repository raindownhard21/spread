# Launching Spread and putting ads on it

The game is a plain static website (HTML, CSS, JavaScript, no server code), which is the cheapest kind of site to host. The path to ads is: **own domain → free hosting → traffic → AdSense approval → switch ads on**.

**Where it stands:** hosting is done. The game is live on GitHub Pages at https://raindownhard21.github.io/spread/ (code: https://github.com/raindownhard21/spread). Every `git push` to `main` updates the live site within a minute or two. What's left is steps 1, 3, 4 and 5.

## 1. Pick the final name and buy a domain
- "Spread" is a working title. Search the name plus "game" first, and check the app stores, so you don't collide with an existing game.
- Buy a domain (about $10–15 a year at Cloudflare, Namecheap, Porkbun, etc.). AdSense wants a domain you own; it generally won't approve a free `something.github.io` or `something.netlify.app` address.
- To rename the game, change `name` in `js/config.js`, plus the `<title>` and text in `index.html`, `about.html` and `privacy.html`.

## 2. Host it for free (done: GitHub Pages)
The site is served by GitHub Pages from the `main` branch (repo Settings > Pages). When you buy a domain:
1. In the repo, go to Settings > Pages > Custom domain, type the domain and Save.
2. At your domain registrar, add the DNS records GitHub's "Managing a custom domain for your GitHub Pages site" guide lists (search that title), then tick "Enforce HTTPS" once it's offered.
3. In `js/config.js`, set `siteUrl` to the new address so shared results link there.

`launchDate` in `js/config.js` is 2026-12-12, so puzzle #1 is that day. If you'd rather "launch" later, change it to your real day one.

## 3. Get people playing before you apply
AdSense reviews the site by hand, and thin or empty sites get rejected for "low value content". Before applying:
- Re-read `privacy.html`. Its contact line points to the GitHub repo's Issues page; swap in an email address once you have one on your own domain.
- Have at least a few weeks of puzzles ready (there are 30 now; see "Adding puzzles" in README.md).
- Share it: the share button is the growth engine for daily games. Post your own results, send it to friends, try communities that like daily puzzles.
- Optional: add analytics so you can see traffic. Cloudflare Web Analytics is free and cookie-free; Google Analytics is free but needs a cookie consent setup.

## 4. Apply for Google AdSense
1. Sign up at adsense.google.com with your domain.
2. AdSense gives you a code snippet to prove you own the site. The game already loads the AdSense script when ads are on, but during review you can paste their snippet into the `<head>` of `index.html` as instructed.
3. Create a file called `ads.txt` in the site's root folder with the one line AdSense shows you. It looks like:
   `google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0` (with your own publisher number).
4. Set up the consent message: AdSense > Privacy & messaging > create a GDPR message. Google requires a certified consent tool for visitors from the EEA, UK and Switzerland, and its own one is free.
5. Wait for review. It can take from days to a few weeks.

## 5. Switch the ads on
Once approved, create ad units in AdSense (Ads > By ad unit > Display ads) and copy their IDs into `js/config.js`:

```js
ads: {
  enabled: true,
  client: 'ca-pub-0000000000000000',   // your publisher ID
  slots: { top: '111', results: '222', railLeft: '333', railRight: '444' },
},
```

Where the ads appear (add `#adpreview` to the address to see the spots without real ads):
- **top**: a banner under the header, on every screen
- **results**: a box on the end-of-game screen (usually the best performer: people linger there)
- **railLeft / railRight**: tall ads beside the game on wide screens only

A slot with an empty ID is simply skipped.

## Rules that get accounts banned
- Never click your own ads, and don't ask friends to.
- Don't put ads where people will tap them by accident (for example right next to the Lock in button). The current spots keep a gap.
- Don't change the ad code AdSense gives you beyond what's above.

## Later: more money
- **Bigger ad networks.** Once you have steady traffic, managed ad networks that specialize in games and publishers can pay more than AdSense. They set minimum monthly traffic, so check their current requirements when you get there.
- **Paid extras**, like Krillion's one-time unlock: charge for the archive (past games), an unlimited practice mode, or themed packs (a "Finance" pack, a "Sports" pack). This needs a payment provider such as Stripe and a little server code.
- **More content = more pageviews.** The archive already lets people play past days; every extra game played is extra ad views.

## Honest caveats
- Ad income is usually quoted as RPM (dollars per 1,000 pageviews) and varies a lot by country, season and audience. Small sites earn little; it only adds up with real traffic.
- Anyone determined can read the answers in the page source (Wordle had the same issue). It's fine for a casual game.
