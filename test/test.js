// Run: node test/test.js
// Checks the scoring rules and every puzzle in js/puzzles.js.
const C = require('../js/core.js');
const P = require('../js/puzzles.js');

let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; console.log('FAIL', msg); } }
const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e;

// ---------- scoring ----------
const bones = P[0][0];
ok(C.grade(bones, 206, 206).pts === 100, 'exact answer pays 100');
ok(C.grade(bones, 200, 250).pts === 80, 'log payout is low/high');
ok(C.grade(bones, 207, 300).pts === 0, 'miss pays 0');
ok(C.grade(bones, 207, 300).tier.id === 'miss', 'miss tier');
ok(C.grade(bones, bones.min, bones.max).pts === 1, 'full range still pays 1');
ok(C.grade(bones, 200, 210).tier.id === 'locked', '200-210 is locked');
const everest = P[1][3];
ok(C.grade(everest, 8848, 8848).pts === 100, 'accepted alternative answer counts');
const yearQ = P[0][1];
ok(C.grade(yearQ, 1889, 1889).pts === 100, 'exact year pays 100');
ok(C.grade(yearQ, 1880, 1900).filled && C.grade(yearQ, 1880, 1900).pts < 70, 'a 20-year range on 1889 is not tight');
ok(C.grade(yearQ, 1890, 1900).pts === 0, 'year miss');
const pct = P[0][4];
ok(C.grade(pct, 70, 72).pts === 83, 'pct payout');
const abs0 = P[7][4];
ok(C.grade(abs0, -280, -270).filled, 'negative answers work');
// payout preview must not depend on the answer (no leaks)
const fake = Object.assign({}, yearQ, { a: 1500 });
ok(C.rawScore(fake, 1700, 1750) === C.rawScore(yearQ, 1700, 1750), 'payout ignores the answer');

// ---------- formatting / parsing ----------
ok(C.fmtNum(384400) === '384,400', 'fmtNum thousands');
ok(C.fmtNum(86e9) === '86 billion', 'fmtNum billions');
ok(C.fmtNum(4.3252e19) === '43.3 quintillion', 'fmtNum quintillion');
ok(C.fmtNum(42.195) === '42.195', 'fmtNum decimals');
ok(C.fmtYear(79) === 'AD 79' && C.fmtYear(-499) === '500 BC' && C.fmtYear(1889) === '1889', 'fmtYear');
const logQ = { k: 'log', u: ' km' };
ok(C.parseInput('86 billion', logQ) === 86e9, 'parse words');
ok(C.parseInput('1,500', logQ) === 1500, 'parse commas');
ok(C.parseInput('4.3e19', logQ) === 4.3e19, 'parse e notation');
ok(C.parseInput('250k', logQ) === 250000, 'parse k');
ok(C.parseInput('42 km', logQ) === 42, 'parse with unit');
ok(C.parseInput('8849m', { k: 'log', u: ' m' }) === 8849, 'm means meters when the unit is meters');
ok(C.parseInput('abc', logQ) === null, 'parse junk');
ok(C.parseInput('500 BC', { k: 'year' }) === -499, 'parse BC');
ok(C.parseInput('AD 79', { k: 'year' }) === 79, 'parse AD');
ok(C.parseInput('−40', { k: 'lin', u: '°' }) === -40, 'parse unicode minus');
for (const v of [206, 384400, 86e9, 4.3e19, 42.195, 2.5]) {
  ok(near(C.parseInput(C.fmtInput(logQ, v), logQ) / v, 1, 0.01), 'format then parse round-trips ' + v);
}

ok(C.compact(10000) === '10K' && C.compact(384400) === '384K' && C.compact(1500) === '1,500', 'compact K');
ok(C.compact(4.3e19) === '4.3×10¹⁹' && C.compact(1e18) === '10¹⁸', 'compact powers of ten');

// ---------- axis ----------
const view = { min: 1, max: 10000 };
ok(near(C.toPos(100, view, true), 0.5), 'log position');
ok(near(C.fromPos(0.5, view, true), 100, 1e-6), 'log inverse');
ok(C.snap(206.7, { k: 'log', min: 1, max: 1e4 }, view) === 210, 'snap 2 sig figs when zoomed out');
const z = C.zoomView(bones, 200, 250);
ok(z.min >= bones.min && z.max <= bones.max && z.min < 200 && z.max > 250, 'zoom frames the range');

// ---------- dates ----------
ok(C.dayNumber(new Date(2026, 11, 12), '2026-12-12') === 1, 'launch day is #1');
ok(C.dayNumber(new Date(2027, 2, 15, 23, 30), '2026-12-12') === 94, 'day count across DST');
ok(C.dateOf(94, '2026-12-12').getDate() === 15, 'dateOf inverse');
ok(C.puzzleFor(P, P.length + 1) === P[0], 'puzzles loop after the last day');

// ---------- every puzzle ----------
const seen = new Set();
const KINDS = ['log', 'year', 'pct', 'lin'];
P.forEach((day, d) => {
  const tag = `#${d + 1}`;
  ok(day.length === 5, `${tag} has 5 questions`);
  ok(day.some(q => q.k === 'year'), `${tag} has a year question`);
  const cats = {};
  day.forEach((q, i) => {
    const t = `${tag} q${i + 1} (${q.q.slice(0, 40)})`;
    cats[q.c] = (cats[q.c] || 0) + 1;
    ok(KINDS.includes(q.k), `${t} kind`);
    ok(typeof q.q === 'string' && q.q.endsWith('?'), `${t} question ends with ?`);
    ok(q.f && q.f.length > 10, `${t} has a fact`);
    ok(q.c && q.c.length, `${t} has a category`);
    ok(!seen.has(q.q), `${t} is not a duplicate`); seen.add(q.q);
    ok(isFinite(q.min) && isFinite(q.max) && q.min < q.max, `${t} axis`);
    if (q.k === 'log') ok(q.min > 0, `${t} log axis must be above 0`);
    if (q.k === 'year') ok(Number.isInteger(q.a), `${t} year is whole`);
    if (q.k === 'lin') ok(q.s > 0, `${t} lin needs s`);
    const [a, b] = C.accepted(q);
    ok(a <= q.a && q.a <= b, `${t} answer inside its ok range`);
    ok(a >= q.min && b <= q.max, `${t} answers inside the axis`);
    const p = C.toPos(q.a, { min: q.min, max: q.max }, q.k === 'log');
    if (q.k !== 'pct') ok(p >= 0.08 && p <= 0.92, `${t} answer sits at ${(p * 100).toFixed(0)}% of the line (keep 8-92%)`);
    ok(C.grade(q, q.a, q.a).pts === 100, `${t} exact answer scores 100`);
  });
  Object.entries(cats).forEach(([c, n]) => ok(n <= 2, `${tag} has ${n} ${c} questions (max 2)`));
});

console.log(`${checks - fails}/${checks} checks passed. ${P.length} days of puzzles (${P.length * 5} questions).`);
process.exit(fails ? 1 : 0);
