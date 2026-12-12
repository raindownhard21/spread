// Daily puzzles. One array per day, five questions each, in play order.
// Day 1 is the launch date in config.js; after the last day the list starts again.
//
// Fields
//   c   category shown above the question
//   q   the question (say the unit in it: "in kilometers")
//   k   'log'  any positive amount, number line is logarithmic (1, 10, 100...). Payout = low / high.
//       'year' a year. Use negative numbers for BC (0 = 1 BC, -499 = 500 BC).
//       'pct'  a percentage from 0 to 100
//       'lin'  any other number on a plain line (needs s, see below)
//   a   the answer
//   ok  optional [low, high] of answers that also count (rounding, sources that differ)
//   al  optional answer label, e.g. 'about 400 km'
//   min, max  ends of the number line. Keep the answer away from the middle AND the edges
//       so the line itself is no clue (the tests check this). Not needed for pct.
//   u   unit after the number (' km', '°C'); p prefix ('$')
//   s   'lin' only: range width that halves the payout
//   f   one fun fact shown after answering
// Run `node test/test.js` after editing: it checks every question.
(function (root) {
  const P = [
    // #1
    [
      { c: 'Body', q: 'How many bones are in the adult human body?', k: 'log', a: 206, min: 10, max: 10000, u: ' bones',
        f: 'Newborns have closer to 300. Many fuse together as you grow.' },
      { c: 'History', q: 'In what year did the Eiffel Tower open?', k: 'year', a: 1889, min: 1700, max: 2026,
        f: "It was built for the 1889 World's Fair, which marked 100 years since the French Revolution." },
      { c: 'Space', q: 'On average, how far is the Moon from Earth, in kilometers?', k: 'log', a: 384400, min: 1000, max: 1e7, u: ' km',
        f: 'At that average distance, all the other planets in the solar system could just about fit side by side in the gap.' },
      { c: 'Music', q: 'How many keys are on a standard piano?', k: 'log', a: 88, min: 1, max: 1000, u: ' keys',
        f: '52 white keys and 36 black keys.' },
      { c: 'Earth', q: "What percentage of Earth's surface is covered by water?", k: 'pct', a: 71,
        f: 'And about 97% of all that water is salty ocean.' },
    ],
    // #2
    [
      { c: 'Tech', q: 'In what year did the first iPhone go on sale?', k: 'year', a: 2007, min: 1980, max: 2026,
        f: 'Steve Jobs unveiled it in January 2007 and it went on sale that June.' },
      { c: 'Games', q: 'How many squares are on a chessboard?', k: 'log', a: 64, min: 1, max: 10000, u: ' squares',
        f: 'Count every square of every size, from 1×1 up to the whole 8×8 board, and you get 204.' },
      { c: 'World', q: 'How many member states are in the United Nations?', k: 'log', a: 193, min: 1, max: 10000, u: ' countries',
        f: 'The newest member, South Sudan, joined in 2011.' },
      { c: 'Earth', q: 'How tall is Mount Everest, in meters?', k: 'log', a: 8849, ok: [8848, 8849], min: 100, max: 1e5, u: ' m',
        f: 'China and Nepal jointly announced a new official height of 8,848.86 m in 2020.' },
      { c: 'Science', q: 'How fast does light travel, in kilometers per second?', k: 'log', a: 299792, ok: [299792, 300000], min: 100, max: 1e8, u: ' km/s',
        f: 'Exactly 299,792,458 meters per second. The meter is now defined using it.' },
    ],
    // #3
    [
      { c: 'Games', q: 'How many cards are in a standard deck, not counting jokers?', k: 'log', a: 52, min: 1, max: 1000, u: ' cards',
        f: 'Add up every card (Ace = 1 up to King = 13) and you get 364. Add one joker: 365.' },
      { c: 'Business', q: 'In what year was the LEGO company founded?', k: 'year', a: 1932, min: 1800, max: 2026,
        f: 'Danish carpenter Ole Kirk Christiansen started it making wooden toys. The classic brick came in 1958.' },
      { c: 'Nature', q: "How many bones are in a giraffe's neck?", k: 'log', a: 7, min: 1, max: 1000, u: ' bones',
        f: 'The same number as yours, but each one can be about 25 cm (10 in) long.' },
      { c: 'Sports', q: 'Including both end zones, how long is an American football field, in yards?', k: 'log', a: 120, min: 10, max: 10000, u: ' yards',
        f: '100 yards of field plus two 10-yard end zones.' },
      { c: 'Space', q: 'How many seconds does sunlight take to reach Earth?', k: 'log', a: 499, ok: [490, 500], min: 1, max: 1e5, u: ' seconds',
        f: 'About 8 minutes 20 seconds, so the Sun you see is always slightly in the past.' },
    ],
    // #4
    [
      { c: 'Body', q: 'How many teeth are in a full adult set, including wisdom teeth?', k: 'log', a: 32, min: 1, max: 1000, u: ' teeth',
        f: 'Kids have 20 baby teeth.' },
      { c: 'Tech', q: 'In what year did Tim Berners-Lee first propose the World Wide Web?', k: 'year', a: 1989, min: 1900, max: 2026,
        f: 'He wrote the proposal at CERN. His boss scribbled "Vague but exciting..." on the cover.' },
      { c: 'Money', q: 'How many grams does a modern US penny weigh?', k: 'log', a: 2.5, min: 0.1, max: 100, u: ' g',
        f: 'Since 1982 it has been 97.5% zinc with a thin copper coating.' },
      { c: 'Sports', q: 'How long is a marathon, in kilometers?', k: 'log', a: 42.195, ok: [42.195, 42.2], min: 1, max: 1000, u: ' km',
        f: 'The odd distance comes from the 1908 London Olympics course, which started at Windsor Castle.' },
      { c: 'Body', q: 'Roughly how many neurons are in the human brain?', k: 'log', a: 86e9, ok: [86e9, 100e9], min: 1e6, max: 1e15, u: ' neurons',
        al: 'about 86 billion', f: 'Textbooks long said 100 billion. A 2009 count came in at about 86 billion.' },
    ],
    // #5
    [
      { c: 'Nature', q: 'How many hearts does an octopus have?', k: 'log', a: 3, min: 1, max: 100, u: ' hearts',
        f: 'Two pump blood through the gills and one through the body. Its blood is blue.' },
      { c: 'Space', q: 'In what year did Sputnik 1, the first artificial satellite, launch?', k: 'year', a: 1957, min: 1900, max: 2026,
        f: 'It was about the size of a beach ball and beeped radio signals for about three weeks.' },
      { c: 'Time', q: 'How many seconds are in a day?', k: 'log', a: 86400, min: 100, max: 1e7, u: ' seconds',
        f: '60 × 60 × 24. Every so often a leap second has been added.' },
      { c: 'Places', q: 'How tall is the Burj Khalifa, in meters?', k: 'log', a: 828, ok: [828, 830], min: 10, max: 1e5, u: ' m',
        f: "It has been the world's tallest building since it opened in 2010." },
      { c: 'Money', q: 'On Black Monday in October 1987, by what percentage did the Dow fall in a single day?', k: 'pct', a: 22.6,
        f: 'It is still the largest one-day percentage drop in the history of the Dow.' },
    ],
    // #6
    [
      { c: 'Film', q: 'In what year was the first Star Wars film released?', k: 'year', a: 1977, min: 1900, max: 2026,
        f: 'It was later retitled Episode IV – A New Hope.' },
      { c: 'Body', q: 'How many chromosomes are in a typical human cell?', k: 'log', a: 46, min: 1, max: 1000, u: ' chromosomes',
        f: '23 pairs, one set from each parent. Dogs have 78.' },
      { c: 'Sports', q: 'How long is an Olympic swimming pool, in meters?', k: 'log', a: 50, min: 1, max: 1000, u: ' m',
        f: 'At its minimum depth of 2 m, it holds at least 2.5 million liters of water.' },
      { c: 'Science', q: 'At sea level, water boils at how many degrees Fahrenheit?', k: 'log', a: 212, min: 10, max: 10000, u: '°F',
        f: 'That puts exactly 180 degrees between freezing (32°F) and boiling.' },
      { c: 'Space', q: 'About how many Earths could fit inside the Sun?', k: 'log', a: 1.3e6, ok: [1.29e6, 1.31e6], min: 10, max: 1e9, u: ' Earths',
        al: 'about 1.3 million', f: 'The Sun is about 109 Earths wide, and volume grows with the cube: 109 × 109 × 109 ≈ 1.3 million.' },
    ],
    // #7
    [
      { c: 'Games', q: 'What do all the dots on a standard six-sided die add up to?', k: 'log', a: 21, min: 1, max: 1000, u: ' dots',
        f: 'Opposite faces always add up to 7.' },
      { c: 'History', q: 'In what year was the Magna Carta sealed?', k: 'year', a: 1215, min: 1000, max: 2026,
        f: 'King John sealed it at Runnymede, beside the River Thames.' },
      { c: 'Places', q: 'How many US states border Canada?', k: 'log', a: 13, min: 1, max: 100, u: ' states',
        f: 'Alaska has the longest stretch. Ohio and Pennsylvania only touch Canada across Lake Erie.' },
      { c: 'Measure', q: 'How many feet are in a mile?', k: 'log', a: 5280, min: 10, max: 1e5, u: ' feet',
        f: 'An English law fixed the length of the mile at 5,280 feet in 1593.' },
      { c: 'Nature', q: 'How many months is an African elephant pregnant?', k: 'log', a: 22, ok: [21, 22], min: 1, max: 1000, u: ' months',
        al: 'about 22 months', f: 'The longest pregnancy of any land mammal.' },
    ],
    // #8
    [
      { c: 'Space', q: 'How many people have walked on the Moon?', k: 'log', a: 12, min: 1, max: 1000, u: ' people',
        f: 'All of them between 1969 and 1972, on six Apollo missions.' },
      { c: 'Food', q: 'In what year did the McDonald brothers open their first restaurant?', k: 'year', a: 1940, min: 1850, max: 2026,
        f: 'It was in San Bernardino, California. Ray Kroc opened his first franchise in 1955.' },
      { c: 'Science', q: 'How many elements are on the periodic table?', k: 'log', a: 118, min: 1, max: 10000, u: ' elements',
        f: 'The last four got their names in 2016, including tennessine and oganesson.' },
      { c: 'Games', q: 'How much cash does each player start with in classic US Monopoly?', k: 'log', a: 1500, min: 10, max: 1e5, p: '$',
        f: 'Two $500s, two $100s, two $50s, six $20s, and five each of the $10s, $5s and $1s.' },
      { c: 'Science', q: 'Absolute zero, the coldest possible temperature, is how many degrees Celsius?', k: 'lin', a: -273.15, ok: [-273.15, -273], min: -1000, max: 0, s: 25, u: '°C',
        f: 'At absolute zero, atoms have the least energy they can possibly have.' },
    ],
    // #9
    [
      { c: 'Sports', q: 'How many laps are in the Indianapolis 500?', k: 'log', a: 200, min: 1, max: 10000, u: ' laps',
        f: '200 laps of a 2.5-mile oval makes 500 miles.' },
      { c: 'Games', q: 'In what year was Tetris created?', k: 'year', a: 1984, min: 1950, max: 2026,
        f: 'Alexey Pajitnov wrote it on a Soviet computer called the Electronika 60.' },
      { c: 'Sports', q: 'How many double stitches are on an official MLB baseball?', k: 'log', a: 108, min: 1, max: 10000, u: ' stitches',
        f: 'Every one of them is sewn by hand.' },
      { c: 'Space', q: 'How many Earth days does one year on Mars last?', k: 'log', a: 687, min: 10, max: 1e5, u: ' days',
        f: 'A day on Mars, called a sol, is only about 40 minutes longer than ours.' },
      { c: 'Tech', q: 'How many possible IPv4 internet addresses are there?', k: 'log', a: 4294967296, min: 1000, max: 1e15, u: ' addresses',
        f: '2 to the 32nd power: 4,294,967,296. The world ran short, which is why IPv6 exists.' },
    ],
    // #10
    [
      { c: 'Nature', q: 'How many teeth does an adult dog have?', k: 'log', a: 42, min: 1, max: 1000, u: ' teeth',
        f: 'Ten more than an adult human.' },
      { c: 'Business', q: 'In what year was Apple founded?', k: 'year', a: 1976, min: 1900, max: 2026,
        f: 'By Steve Jobs, Steve Wozniak and Ronald Wayne, who sold his 10% stake for $800 within two weeks.' },
      { c: 'Places', q: 'How tall is the Statue of Liberty from the ground to the tip of the torch, in feet?', k: 'log', a: 305, ok: [305, 305.1], min: 1, max: 10000, u: ' ft',
        f: 'The copper statue itself is 151 ft. The rest is pedestal and foundation.' },
      { c: 'Space', q: "Thanks to a slight wobble, what percentage of the Moon's surface can we see from Earth over time?", k: 'pct', a: 59,
        f: 'Not 50%. The wobble, called libration, lets us peek a little way around the edges.' },
      { c: 'Games', q: "How many different ways can a Rubik's Cube be scrambled?", k: 'log', a: 43252003274489856000, ok: [4.3e19, 4.33e19], min: 1e6, max: 1e30, u: ' positions',
        al: 'about 43 quintillion', f: 'About 43 quintillion, yet every one of them can be solved in 20 moves or fewer.' },
    ],
    // #11
    [
      { c: 'History', q: 'In what year did the Titanic sink?', k: 'year', a: 1912, min: 1800, max: 2026,
        f: 'On April 15, 1912, during its first voyage.' },
      { c: 'Sports', q: 'How high is an NBA basketball rim, in feet?', k: 'log', a: 10, min: 1, max: 1000, u: ' ft',
        f: 'The same height James Naismith used when he nailed peach baskets to a balcony in 1891.' },
      { c: 'Food', q: 'How many calories are in one gram of fat?', k: 'log', a: 9, min: 0.1, max: 1000, u: ' calories',
        f: 'Carbs and protein each have about 4.' },
      { c: 'Sports', q: 'How long is a cricket pitch, in yards?', k: 'log', a: 22, min: 1, max: 1000, u: ' yards',
        f: 'Exactly one chain, an old surveying unit.' },
      { c: 'Earth', q: 'How old is the Earth, in years?', k: 'log', a: 4.54e9, ok: [4.5e9, 4.6e9], min: 1000, max: 1e12, u: ' years',
        al: 'about 4.54 billion years', f: 'Worked out from meteorites and the oldest rocks on Earth.' },
    ],
    // #12
    [
      { c: 'Sports', q: 'How many teams are in the NFL?', k: 'log', a: 32, min: 1, max: 10000, u: ' teams',
        f: 'Two conferences of 16, each split into four divisions of four.' },
      { c: 'Games', q: 'In what year did Ernő Rubik invent his cube?', k: 'year', a: 1974, min: 1900, max: 2026,
        f: 'He made it to help teach 3D geometry, and it reportedly took him about a month to solve.' },
      { c: 'Games', q: 'How many spaces are on a Monopoly board?', k: 'log', a: 40, min: 1, max: 10000, u: ' spaces',
        f: 'That includes the four corners: Go, Jail, Free Parking and Go to Jail.' },
      { c: 'Science', q: 'How fast does sound travel through air at 20°C, in meters per second?', k: 'log', a: 343, ok: [340, 344], min: 1, max: 1e5, u: ' m/s',
        f: 'About 1 km every 3 seconds. Count the seconds after lightning and divide by 3 to get kilometers to the storm.' },
      { c: 'Earth', q: "What percentage of Earth's atmosphere is nitrogen?", k: 'pct', a: 78, ok: [78, 78.1],
        f: 'Oxygen is about 21%. Most of the last 1% is argon.' },
    ],
    // #13
    [
      { c: 'Sports', q: 'What is a perfect score in ten-pin bowling?', k: 'log', a: 300, min: 1, max: 10000, u: ' points',
        f: 'Twelve strikes in a row.' },
      { c: 'History', q: 'In what year did Mount Vesuvius bury Pompeii?', k: 'year', a: 79, min: -1000, max: 1600,
        f: 'The ash preserved the town so well that loaves of bread were found still in an oven.' },
      { c: 'Nature', q: 'How many eyes does a honeybee have?', k: 'log', a: 5, min: 1, max: 100, u: ' eyes',
        f: 'Two big compound eyes, plus three small simple eyes on top of its head.' },
      { c: 'TV', q: 'How many episodes of Friends were made?', k: 'log', a: 236, min: 1, max: 10000, u: ' episodes',
        f: 'Ten seasons, from 1994 to 2004.' },
      { c: 'Earth', q: 'How deep is Lake Baikal, the deepest lake on Earth, in meters?', k: 'log', a: 1642, ok: [1620, 1642], min: 10, max: 1e5, u: ' m',
        f: "It holds roughly a fifth of the world's unfrozen fresh surface water." },
    ],
    // #14
    [
      { c: 'Music', q: 'How many symphonies did Beethoven complete?', k: 'log', a: 9, min: 1, max: 1000, u: ' symphonies',
        f: 'He was almost completely deaf by the time he wrote the Ninth.' },
      { c: 'Sports', q: 'In what year was the first Super Bowl played?', k: 'year', a: 1967, min: 1900, max: 2026,
        f: "Green Bay beat Kansas City 35–10. It wasn't officially called the Super Bowl yet." },
      { c: 'Politics', q: 'How many voting members are in the US House of Representatives?', k: 'log', a: 435, min: 1, max: 10000, u: ' members',
        f: 'Fixed at 435 since 1913, apart from a brief bump to 437 when Alaska and Hawaii joined.' },
      { c: 'Money', q: 'How many $100 bills does it take to make $1 million?', k: 'log', a: 10000, min: 1, max: 1e7, u: ' bills',
        f: 'A US bill weighs about 1 gram, so the stack weighs about 10 kg (22 lb).' },
      { c: 'Space', q: 'About how high above Earth does the International Space Station orbit, in kilometers?', k: 'log', a: 400, ok: [370, 460], min: 1, max: 1e5, u: ' km',
        al: 'about 400 km', f: 'Its height slowly drops, so it gets regular boosts. It circles Earth about every 90 minutes.' },
    ],
    // #15
    [
      { c: 'Sports', q: 'How many Olympic gold medals did Michael Phelps win?', k: 'log', a: 23, min: 1, max: 1000, u: ' golds',
        f: 'He won 28 medals in all. Both numbers are all-time records.' },
      { c: 'History', q: 'In what year did the Wright brothers make the first powered airplane flight?', k: 'year', a: 1903, min: 1700, max: 2026,
        f: 'The first flight lasted 12 seconds and covered 120 feet.' },
      { c: 'Places', q: 'How tall is the Empire State Building to its roof, in feet?', k: 'log', a: 1250, min: 10, max: 1e5, u: ' ft',
        f: 'The antenna takes it to 1,454 ft. It went up in just over a year.' },
      { c: 'Science', q: 'At what temperature does iron melt, in °C?', k: 'log', a: 1538, min: 10, max: 1e5, u: '°C',
        f: 'Lava is often 700–1,200°C: not hot enough to melt an iron pan.' },
      { c: 'Nature', q: 'What percentage of their DNA do humans share with chimpanzees?', k: 'pct', a: 98.8, ok: [98.6, 99],
        al: 'about 98.8%', f: 'Chimps and bonobos are our closest living relatives.' },
    ],
    // #16
    [
      { c: 'Nature', q: 'How many teeth does an adult cat have?', k: 'log', a: 30, min: 1, max: 1000, u: ' teeth',
        f: 'Kittens have 26 baby teeth.' },
      { c: 'Film', q: 'In what year was "Steamboat Willie", the famous Mickey Mouse debut, released?', k: 'year', a: 1928, min: 1850, max: 2026,
        f: 'That early version of Mickey entered the US public domain in 2024.' },
      { c: 'World', q: 'How many countries are in Africa?', k: 'log', a: 54, min: 1, max: 1000, u: ' countries',
        f: 'The newest, South Sudan, became independent in 2011.' },
      { c: 'Sports', q: 'What is the maximum break in snooker?', k: 'log', a: 147, min: 1, max: 10000, u: ' points',
        f: 'All 15 reds, each followed by the black, then all six colors.' },
      { c: 'Space', q: 'How fast does Earth travel around the Sun, in kilometers per hour?', k: 'log', a: 107000, ok: [106000, 108000], min: 100, max: 1e8, u: ' km/h',
        al: 'about 107,000 km/h', f: 'About 30 km every second, and you feel none of it.' },
    ],
    // #17
    [
      { c: 'Politics', q: 'How many amendments does the US Constitution have?', k: 'log', a: 27, min: 1, max: 1000, u: ' amendments',
        f: 'The 27th was proposed in 1789 and ratified in 1992, over 200 years later.' },
      { c: 'Sports', q: 'In what year was the first FIFA World Cup held?', k: 'year', a: 1930, min: 1850, max: 2026,
        f: 'Uruguay hosted it, and won it.' },
      { c: 'Games', q: 'How many Pokémon were in the original Pokédex?', k: 'log', a: 151, min: 1, max: 10000, u: ' Pokémon',
        f: 'Mew, number 151, was slipped in late in development.' },
      { c: 'Sports', q: 'How long is the Kentucky Derby, in miles?', k: 'log', a: 1.25, min: 0.1, max: 100, u: ' miles',
        f: 'It is known as "the most exciting two minutes in sports."' },
      { c: 'World', q: 'In November 2022, the UN said the world population had reached what number?', k: 'log', a: 8e9, min: 1e6, max: 1e12, u: ' people',
        f: 'It took only about 11 years to go from 7 billion to 8 billion.' },
    ],
    // #18
    [
      { c: 'Places', q: 'How many stripes are on the US flag?', k: 'log', a: 13, min: 1, max: 1000, u: ' stripes',
        f: 'One for each of the original 13 colonies.' },
      { c: 'History', q: 'In what year was the US Constitution signed?', k: 'year', a: 1787, min: 1500, max: 2026,
        f: '39 delegates signed it in Philadelphia.' },
      { c: 'Sports', q: 'How many points is the bullseye (inner bull) worth in standard darts?', k: 'log', a: 50, min: 1, max: 1000, u: ' points',
        f: 'The outer bull is worth 25, and the most you can score with three darts is 180.' },
      { c: 'Film', q: 'How long is the 1997 film Titanic, in minutes?', k: 'log', a: 194, min: 1, max: 10000, u: ' minutes',
        f: 'It won 11 Oscars, tied for the most ever.' },
      { c: 'Space', q: 'How many Earth years does Neptune take to orbit the Sun?', k: 'log', a: 165, ok: [164, 165], min: 1, max: 10000, u: ' years',
        f: 'Discovered in 1846, it finished its first full orbit since then in 2011.' },
    ],
    // #19
    [
      { c: 'Music', q: 'How many strings does a standard guitar have?', k: 'log', a: 6, min: 1, max: 100, u: ' strings',
        f: 'Standard tuning, low to high: E A D G B E.' },
      { c: 'Money', q: "In what year did President Nixon end the US dollar's convertibility into gold?", k: 'year', a: 1971, min: 1900, max: 2026,
        f: 'He announced it in a Sunday night TV address in August 1971. It became known as the Nixon shock.' },
      { c: 'World', q: 'How many time zones does Russia span?', k: 'log', a: 11, min: 1, max: 1000, u: ' time zones',
        f: 'When it is 8 a.m. in Kaliningrad, it is 6 p.m. in Kamchatka.' },
      { c: 'Space', q: 'How wide is the Moon, in kilometers?', k: 'log', a: 3474, ok: [3474, 3476], min: 10, max: 1e5, u: ' km',
        f: 'That is narrower than Australia is wide.' },
      { c: 'Math', q: 'Put 1 grain of rice on the first square of a chessboard, then double it on each square. How many grains land on the 64th square?', k: 'log', a: 9223372036854775808, ok: [9.2e18, 9.23e18], min: 1000, max: 1e24, u: ' grains',
        al: 'about 9.2 quintillion', f: "Exactly 2 to the 63rd power. That's hundreds of years of the whole world's rice harvest." },
    ],
    // #20
    [
      { c: 'Nature', q: 'How many legs does a lobster have?', k: 'log', a: 10, min: 1, max: 1000, u: ' legs',
        f: 'Lobsters are decapods, meaning "ten feet". The big claws count as the first pair.' },
      { c: 'Books', q: 'In what year was the first Harry Potter book published?', k: 'year', a: 1997, min: 1900, max: 2026,
        f: 'Twelve publishers turned it down before Bloomsbury said yes.' },
      { c: 'Food', q: 'How many cups are in a US gallon?', k: 'log', a: 16, min: 1, max: 1000, u: ' cups',
        f: '16 cups = 8 pints = 4 quarts = 1 gallon.' },
      { c: 'Time', q: 'How many hours are in a year that is not a leap year?', k: 'log', a: 8760, min: 10, max: 1e6, u: ' hours',
        f: '365 × 24. A leap year adds 24 more.' },
      { c: 'Sports', q: 'How many regular-season NHL goals did Wayne Gretzky score in his career?', k: 'log', a: 894, min: 1, max: 10000, u: ' goals',
        f: 'The record stood until Alex Ovechkin passed it in April 2025.' },
    ],
    // #21
    [
      { c: 'Politics', q: 'How many members are in the US Senate?', k: 'log', a: 100, min: 1, max: 10000, u: ' senators',
        f: 'Two per state, each serving six-year terms.' },
      { c: 'Space', q: 'In what year did humans first land on the Moon?', k: 'year', a: 1969, min: 1900, max: 2026,
        f: "Apollo 11's guidance computer had about 4 KB of working memory." },
      { c: 'World', q: 'How many countries border China?', k: 'log', a: 14, min: 1, max: 1000, u: ' countries',
        f: 'Tied with Russia for the most neighbors by land.' },
      { c: 'Science', q: 'What is the atomic number of gold?', k: 'log', a: 79, min: 1, max: 1000,
        f: 'Its symbol, Au, comes from the Latin word aurum.' },
      { c: 'Earth', q: 'How wide is the Earth (its diameter), in kilometers?', k: 'log', a: 12742, ok: [12713, 12756], min: 100, max: 1e6, u: ' km',
        f: 'It bulges slightly at the equator because it spins.' },
    ],
    // #22
    [
      { c: 'Money', q: 'How many stocks are in the Dow Jones Industrial Average?', k: 'log', a: 30, min: 1, max: 1000, u: ' stocks',
        f: 'It started in 1896 with just 12.' },
      { c: 'History', q: 'In what year did the Berlin Wall fall?', k: 'year', a: 1989, min: 1900, max: 2026,
        f: 'Germany officially reunified less than a year later, in October 1990.' },
      { c: 'Sports', q: 'How many players does each rugby union team have on the field?', k: 'log', a: 15, min: 1, max: 1000, u: ' players',
        f: 'Rugby league uses 13, and rugby sevens uses 7.' },
      { c: 'Games', q: 'How many tiles are in a standard English Scrabble set?', k: 'log', a: 100, min: 1, max: 10000, u: ' tiles',
        f: 'That includes two blanks, which are worth zero points.' },
      { c: 'Space', q: "How hot is the surface of the Sun, in °C?", k: 'log', a: 5500, ok: [5490, 5510], min: 10, max: 1e6, u: '°C',
        al: 'about 5,500°C', f: 'Its outer atmosphere, the corona, tops a million degrees, and nobody is fully sure why.' },
    ],
    // #23
    [
      { c: 'Politics', q: 'How many justices sit on the US Supreme Court?', k: 'log', a: 9, min: 1, max: 1000, u: ' justices',
        f: 'It has been nine since 1869.' },
      { c: 'Food', q: 'In what year was Coca-Cola invented?', k: 'year', a: 1886, min: 1800, max: 2026,
        f: 'Pharmacist John Pemberton first sold it in Atlanta for 5 cents a glass.' },
      { c: 'Sports', q: "What is Usain Bolt's 100 m world record, in seconds?", k: 'log', a: 9.58, min: 1, max: 100, u: ' s',
        f: 'He set it in Berlin in 2009, reaching a top speed of about 44.7 km/h.' },
      { c: 'Earth', q: 'How far is it around the Earth at the equator, in kilometers?', k: 'log', a: 40075, ok: [40000, 40075], min: 100, max: 1e7, u: ' km',
        f: 'The meter was first defined so that a trip around the Earth through the poles would be 40,000 km.' },
      { c: 'Money', q: 'At its 1933 peak, what was the US unemployment rate during the Great Depression?', k: 'pct', a: 24.9, ok: [24.9, 25],
        f: 'Roughly one in four workers had no job.' },
    ],
    // #24
    [
      { c: 'Games', q: 'How many hotels come in a classic Monopoly set?', k: 'log', a: 12, min: 1, max: 1000, u: ' hotels',
        f: 'Plus 32 houses. The rules call it a housing shortage when they run out.' },
      { c: 'Business', q: 'In what year was Nintendo founded?', k: 'year', a: 1889, min: 1800, max: 2026,
        f: 'It started in Kyoto making hanafuda playing cards, the same year the Eiffel Tower opened.' },
      { c: 'Food', q: 'How many teaspoons are in a US cup?', k: 'log', a: 48, min: 1, max: 1000, u: ' teaspoons',
        f: '16 tablespoons, with 3 teaspoons in each.' },
      { c: 'Space', q: "How many minutes did Yuri Gagarin's first spaceflight last?", k: 'log', a: 108, min: 1, max: 10000, u: ' minutes',
        f: 'One orbit of Earth, on April 12, 1961.' },
      { c: 'Space', q: 'How far does light travel in one year, in kilometers?', k: 'log', a: 9.46e12, ok: [9.4e12, 9.5e12], min: 1e6, max: 1e18, u: ' km',
        al: 'about 9.46 trillion km', f: 'That distance is one light-year. The nearest star after the Sun is about 4.2 light-years away.' },
    ],
    // #25
    [
      { c: 'Sports', q: 'How many teams are in Major League Baseball?', k: 'log', a: 30, min: 1, max: 1000, u: ' teams',
        f: '15 in the American League and 15 in the National League.' },
      { c: 'Tech', q: 'In what year was the first text message (SMS) sent?', k: 'year', a: 1992, min: 1900, max: 2026,
        f: 'It said "Merry Christmas" and was sent from a computer to a phone.' },
      { c: 'Tech', q: 'What was the original character limit of a tweet?', k: 'log', a: 140, min: 1, max: 10000, u: ' characters',
        f: 'It doubled to 280 in 2017.' },
      { c: 'Space', q: 'How many Earth years does Pluto take to orbit the Sun?', k: 'log', a: 248, ok: [247, 249], min: 1, max: 10000, u: ' years',
        f: 'It was reclassified as a dwarf planet in 2006.' },
      { c: 'Earth', q: "What percentage of Earth's water is fresh water?", k: 'pct', a: 2.5, ok: [2.5, 3],
        al: 'about 2.5–3%', f: 'And most of that is frozen in ice caps and glaciers.' },
    ],
    // #26
    [
      { c: 'Games', q: 'How many squares are in a standard Sudoku grid?', k: 'log', a: 81, min: 1, max: 1000, u: ' squares',
        f: 'A puzzle needs at least 17 starting clues to have only one solution.' },
      { c: 'Money', q: 'In what year did brokers sign the Buttonwood Agreement, which started the New York Stock Exchange?', k: 'year', a: 1792, min: 1600, max: 2026,
        f: '24 brokers signed it. Legend says they met under a buttonwood tree on Wall Street.' },
      { c: 'Politics', q: 'How many votes out of 100 does it take to end a filibuster in the US Senate?', k: 'lin', a: 60, min: 0, max: 100, s: 10, u: ' votes',
        f: 'It is called cloture. Most nominations now need only a simple majority.' },
      { c: 'Places', q: "How long is the Golden Gate Bridge's main span, in feet?", k: 'log', a: 4200, min: 10, max: 1e5, u: ' ft',
        f: "It was the world's longest suspension bridge span when it opened in 1937." },
      { c: 'Nature', q: 'How many years ago did the dinosaurs (apart from birds) die out?', k: 'log', a: 66e6, ok: [65e6, 66.1e6], min: 1000, max: 1e10, u: ' years',
        al: 'about 66 million years', f: 'An asteroid about 10 km wide struck near what is now Chicxulub, Mexico.' },
    ],
    // #27
    [
      { c: 'Space', q: 'How many planets in our solar system have rings?', k: 'log', a: 4, min: 1, max: 100, u: ' planets',
        f: "Saturn's are the showiest, but Jupiter, Uranus and Neptune have faint ones too." },
      { c: 'Sports', q: 'In what year were the first modern Olympic Games held?', k: 'year', a: 1896, min: 1800, max: 2026,
        f: 'In Athens, with athletes from 14 nations.' },
      { c: 'Space', q: 'How long is one day on Jupiter, in hours?', k: 'log', a: 9.93, ok: [9.9, 10], min: 0.1, max: 1000, u: ' hours',
        f: 'The fastest spin of any planet: just under 10 hours.' },
      { c: 'Science', q: "How fast must a rocket go to escape Earth's gravity, in kilometers per second?", k: 'log', a: 11.2, ok: [11.1, 11.2], min: 0.1, max: 1000, u: ' km/s',
        f: 'That is about 40,000 km/h.' },
      { c: 'World', q: "In 2018, what percentage of the world's people did the UN say lived in cities?", k: 'pct', a: 55,
        f: 'It expects that to reach 68% by 2050.' },
    ],
    // #28
    [
      { c: 'Games', q: 'How many pockets are on an American roulette wheel?', k: 'log', a: 38, min: 1, max: 1000, u: ' pockets',
        f: '1 to 36, plus 0 and 00. That extra 00 gives the house a bigger edge than in European roulette.' },
      { c: 'Tech', q: 'In what year was Google founded?', k: 'year', a: 1998, min: 1900, max: 2026,
        f: 'Its original name was BackRub.' },
      { c: 'Measure', q: 'How many liters are in a US gallon?', k: 'log', a: 3.785, ok: [3.785, 3.79], min: 0.1, max: 100, u: ' L',
        f: 'A UK (imperial) gallon is bigger: about 4.55 liters.' },
      { c: 'Nature', q: 'How tall is Hyperion, the tallest known living tree, in meters?', k: 'log', a: 116, ok: [115.5, 116.1], min: 1, max: 10000, u: ' m',
        al: 'about 116 m', f: 'It is a coast redwood in California, and its exact location is kept secret to protect it.' },
      { c: 'Body', q: 'By mass, what percentage of the human body is oxygen?', k: 'pct', a: 65, ok: [61, 65],
        al: 'about 61–65%', f: 'Most of it is locked up in water. Carbon comes second, at about 18%.' },
    ],
    // #29
    [
      { c: 'Science', q: 'What is the atomic number of uranium?', k: 'log', a: 92, min: 1, max: 1000,
        f: 'The heaviest element found in nature in large amounts.' },
      { c: 'Music', q: 'In what year did the Beatles first appear on The Ed Sullivan Show?', k: 'year', a: 1964, min: 1900, max: 2026,
        f: 'About 73 million Americans tuned in.' },
      { c: 'Sports', q: 'How many points did Wilt Chamberlain score in a single NBA game in 1962?', k: 'log', a: 100, min: 1, max: 1000, u: ' points',
        f: "It is still the single-game record. Kobe Bryant's 81 is second." },
      { c: 'Places', q: 'How many rooms are in Buckingham Palace?', k: 'log', a: 775, min: 1, max: 10000, u: ' rooms',
        f: 'Including 78 bathrooms.' },
      { c: 'Space', q: 'On average, how far is Earth from the Sun, in kilometers?', k: 'log', a: 149.6e6, ok: [149.6e6, 150e6], min: 1e5, max: 1e11, u: ' km',
        al: 'about 149.6 million km', f: 'That distance is called one astronomical unit (AU).' },
    ],
    // #30
    [
      { c: 'Sports', q: 'How many teams played in the 2026 FIFA World Cup?', k: 'log', a: 48, min: 1, max: 1000, u: ' teams',
        f: 'Up from 32, and the first World Cup shared by three host countries.' },
      { c: 'Tech', q: 'In what year did YouTube launch?', k: 'year', a: 2005, min: 1950, max: 2026,
        f: 'The first video, "Me at the zoo", is 19 seconds long.' },
      { c: 'History', q: 'How long was the Titanic, in meters?', k: 'log', a: 269, ok: [269, 269.1], min: 1, max: 10000, u: ' m',
        f: 'About two and a half American football fields, end zones included.' },
      { c: 'Science', q: 'At what temperature do the Celsius and Fahrenheit scales show the same number?', k: 'lin', a: -40, min: -100, max: 100, s: 5, u: '°',
        f: '−40°C is exactly −40°F.' },
      { c: 'Earth', q: 'How tall is Mount Kilimanjaro, in meters?', k: 'log', a: 5895, ok: [5885, 5895], min: 10, max: 1e5, u: ' m',
        f: "Africa's highest peak, and the tallest mountain in the world that stands on its own rather than in a range." },
    ],
  ];

  // pct questions always use a 0–100 line
  for (const day of P) for (const q of day) if (q.k === 'pct') { q.min = 0; q.max = 100; }

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.SPREAD_PUZZLES = P;
})(typeof globalThis !== 'undefined' ? globalThis : this);
