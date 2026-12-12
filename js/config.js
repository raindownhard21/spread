// Site settings. This is the only file you need to touch to rename the game,
// change the launch date, or switch ads on. See LAUNCH.md.
window.SPREAD_CONFIG = {
  name: 'Spread',

  // Puzzle #1 is played on this date (local time). Every day after is the next puzzle.
  // Set this to your real launch day before you go live.
  launchDate: '2026-12-12',

  // Your real web address once you have one, e.g. 'https://playspread.com'.
  // It goes at the bottom of the text people share. Leave empty to use the current page address.
  siteUrl: '',

  secondsPerQuestion: 30,

  ads: {
    // Leave false until Google AdSense has approved the site (see LAUNCH.md).
    enabled: false,
    // Your AdSense publisher ID, e.g. 'ca-pub-1234567890123456'.
    client: 'ca-pub-XXXXXXXXXXXXXXXX',
    // Ad unit IDs from AdSense > Ads > By ad unit. Leave a slot empty to skip it.
    slots: {
      top: '',        // banner under the header
      results: '',    // box on the results screen
      railLeft: '',   // tall ad left of the game, wide screens only
      railRight: '',  // tall ad right of the game, wide screens only
    },
  },
};
