// Spread game rules: scoring, number formatting, axis maths, dates.
// Pure functions only (no page access), so the tests can run them in Node.
(function (root) {
  'use strict';

  const MAX_PER_Q = 100;
  const REF_YEAR = 2026; // used to judge how precise a year range is

  // ---------- tiers (how good one answer was) ----------
  const TIERS = {
    locked: { id: 'locked', name: 'Locked', emoji: '💎', min: 95,
      blurb: 'A locked market is when the bid equals the ask. You basically knew it.' },
    tight: { id: 'tight', name: 'Tight', emoji: '🟩', min: 70,
      blurb: 'A tight spread: narrow range, answer inside. Traders love this.' },
    fair: { id: 'fair', name: 'Fair', emoji: '🟨', min: 40,
      blurb: 'You caught it, with some room to spare.' },
    wide: { id: 'wide', name: 'Wide', emoji: '🟧', min: 1,
      blurb: 'Safe, but a wide range pays very little.' },
    miss: { id: 'miss', name: 'Picked off', emoji: '🟥', min: 0,
      blurb: 'Getting picked off is when someone who knows more trades against your price. The answer was outside your range.' },
  };
  const TIER_ORDER = ['locked', 'tight', 'fair', 'wide', 'miss'];

  const RANKS = [
    [450, 'Market Wizard'],
    [375, 'Head Trader'],
    [300, 'Senior Trader'],
    [200, 'Junior Trader'],
    [100, 'Summer Intern'],
    [0, 'Margin Call'],
  ];

  // ---------- small helpers ----------
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const isLog = q => q.k === 'log';
  const accepted = q => q.ok || [q.a, q.a];

  function niceStep(x) {
    if (!(x > 0)) return 1;
    const p = 10 ** Math.floor(Math.log10(x));
    const m = x / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
  }
  const tidy = v => Number(v.toPrecision(12));

  // ---------- scoring ----------
  // For "year" questions the allowed slack grows with age: a 10-year range is
  // great for the 1400s but loose for the 2000s. Based on YOUR range (not the
  // answer) so the payout preview never leaks the answer.
  function scaleOf(q, lo, hi) {
    if (q.k === 'year') return Math.max(3, 0.1 * (REF_YEAR - (lo + hi) / 2));
    if (q.k === 'pct') return 10;
    return q.s || (q.max - q.min) / 40;
  }

  function isFilled(q, lo, hi) {
    const [a, b] = accepted(q);
    const eps = 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
    return lo <= b + eps && hi >= a - eps;
  }

  // What the range pays if the answer is inside it (0..100, before rounding).
  function rawScore(q, lo, hi) {
    if (isLog(q)) return hi > 0 ? (100 * lo) / hi : 0;
    const s = scaleOf(q, lo, hi);
    return (100 * s) / (s + (hi - lo));
  }

  function payout(q, lo, hi) {
    return Math.max(1, Math.round(rawScore(q, lo, hi)));
  }

  function tierFor(filled, pts) {
    if (!filled) return TIERS.miss;
    for (const id of TIER_ORDER) if (pts >= TIERS[id].min) return TIERS[id];
    return TIERS.wide;
  }

  function grade(q, lo, hi) {
    const filled = isFilled(q, lo, hi);
    const pts = filled ? payout(q, lo, hi) : 0;
    return { filled, pts, tier: tierFor(filled, pts) };
  }

  function rankOf(total) {
    for (const [min, name] of RANKS) if (total >= min) return name;
    return RANKS[RANKS.length - 1][1];
  }

  // ---------- number formatting ----------
  const BIG = [
    [1e24, 'septillion'], [1e21, 'sextillion'], [1e18, 'quintillion'], [1e15, 'quadrillion'],
    [1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'],
  ];
  const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
  const sup = n => String(n).split('').map(c => SUP[c] || c).join('');

  function fmtNum(v) {
    if (!isFinite(v)) return '–';
    const a = Math.abs(v);
    for (const [n, w] of BIG) {
      if (a >= n * 0.9995) {
        const x = Number((v / n).toPrecision(3));
        return x.toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' ' + w;
      }
    }
    return v.toLocaleString('en-US', { maximumFractionDigits: a >= 1000 ? 0 : 3 });
  }

  function fmtYear(y) {
    y = Math.round(y);
    if (y >= 1000) return String(y);
    if (y >= 1) return 'AD ' + y;
    return (1 - y) + ' BC';
  }

  // Short form for labels on the number line: 384K, 4.3B, 4.3×10¹⁹
  function compact(v) {
    const a = Math.abs(v);
    if (a >= 1e15) {
      const e = Math.floor(Math.log10(a));
      const m = Number((v / 10 ** e).toPrecision(2));
      return (m === 1 ? '' : m + '×') + '10' + sup(e);
    }
    const units = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']];
    for (const [n, s] of units) if (a >= n) return Number((v / n).toPrecision(3)) + s;
    if (a >= 1e4) return Number((v / 1e3).toPrecision(3)) + 'K';
    if (a >= 1000) return Math.round(v).toLocaleString('en-US');
    return String(Number(v.toPrecision(3)));
  }

  function unitTag(q) {
    if (q.k === 'pct') return '%';
    if (q.p) return q.p;
    const u = (q.u || '').trim();
    return u && u.length <= 4 ? u : '';
  }

  // Full value with unit: "384,400 km", "$1,500", "71%", "1889", "−273.15°C"
  function fmtVal(q, v) {
    if (q.k === 'year') return fmtYear(v);
    if (q.k === 'pct') return fmtNum(v) + '%';
    return (q.p || '') + fmtNum(v) + (q.u || '');
  }

  function answerLabel(q) { return q.al || fmtVal(q, q.a); }

  // Label for the brackets and tick marks
  function shortVal(q, v) {
    if (q.k === 'year') return fmtYear(v);
    if (q.k === 'pct') return fmtNum(v) + '%';
    return (q.p || '') + compact(v);
  }

  function tickLabel(q, v) {
    if (q.k === 'year') return fmtYear(v);
    if (q.k === 'pct') return compact(v) + '%';
    return compact(v);
  }

  // What goes in the Low / High boxes
  function fmtInput(q, v) {
    if (q.k === 'year') return fmtYear(v);
    return fmtNum(v);
  }

  const MULT = {
    k: 1e3, thousand: 1e3, m: 1e6, mm: 1e6, mil: 1e6, mill: 1e6, million: 1e6,
    b: 1e9, bn: 1e9, bil: 1e9, billion: 1e9, t: 1e12, tn: 1e12, tril: 1e12, trillion: 1e12,
    quadrillion: 1e15, quintillion: 1e18, sextillion: 1e21, septillion: 1e24,
  };

  // Reads what a player typed: "86 billion", "4.3e19", "1,500", "500 BC", "-40"
  function parseInput(str, q) {
    let s = String(str).toLowerCase().replace(/[−–]/g, '-').replace(/[,\s$%]/g, '');
    s = s.replace(/×10\^?/, 'e').replace(/x10\^/, 'e');
    if (!s) return null;
    if (q.k === 'year') {
      const m = s.match(/^(ad|ce)?(-?\d+)(bc|bce|ad|ce)?$/);
      if (!m) return null;
      let y = parseInt(m[2], 10);
      if (m[3] === 'bc' || m[3] === 'bce') y = 1 - y;
      else if (y < 0) y = 1 + y;
      return y;
    }
    const u = (q.u || '').trim().toLowerCase().replace(/\s/g, '');
    if (u && s.endsWith(u) && s.length > u.length) s = s.slice(0, -u.length);
    s = s.replace(/°[cf]?$/, '');
    const m = s.match(/^(-?\d*\.?\d+(?:e[+-]?\d+)?)([a-z]*)$/);
    if (!m) return null;
    let v = parseFloat(m[1]);
    if (m[2]) {
      const mult = MULT[m[2]];
      if (!mult) return null;
      v *= mult;
    }
    return isFinite(v) ? v : null;
  }

  // ---------- the number line ----------
  function toPos(v, view, log) {
    if (log) return (Math.log10(v) - Math.log10(view.min)) / (Math.log10(view.max) - Math.log10(view.min));
    return (v - view.min) / (view.max - view.min);
  }

  function fromPos(p, view, log) {
    p = clamp(p, 0, 1);
    if (log) return 10 ** (Math.log10(view.min) + p * (Math.log10(view.max) - Math.log10(view.min)));
    return view.min + p * (view.max - view.min);
  }

  // Rounds a dragged value to something tidy; finer when zoomed in.
  function snap(v, q, view) {
    let r;
    if (isLog(q)) {
      const dec = Math.log10(view.max / view.min);
      const sig = dec > 2.2 ? 2 : dec > 0.5 ? 3 : 4;
      r = Number(v.toPrecision(sig));
    } else {
      const span = view.max - view.min;
      let step;
      if (q.k === 'year') step = Math.max(1, niceStep(span / 400));
      else if (q.k === 'pct') step = Math.max(0.1, niceStep(span / 150));
      else step = Math.max(q.step || 0.01, niceStep(span / 200));
      r = tidy(Math.round(v / step) * step);
    }
    return clamp(r, q.min, q.max);
  }

  function ticks(q, view) {
    const out = [];
    if (isLog(q)) {
      const a = Math.log10(view.min), b = Math.log10(view.max);
      if (b - a >= 1.5) {
        const lo = Math.ceil(a - 1e-9), hi = Math.floor(b + 1e-9);
        const every = Math.ceil((hi - lo + 1) / 7);
        for (let e = lo; e <= hi; e++) if ((e - lo) % every === 0) out.push(10 ** e);
        return out;
      }
    }
    const step = niceStep((view.max - view.min) / 4.5);
    for (let v = Math.ceil(view.min / step - 1e-9) * step; v <= view.max + step * 1e-6; v += step) out.push(tidy(v));
    return out;
  }

  // A view that frames the player's range, for fine-tuning.
  function zoomView(q, lo, hi) {
    const log = isLog(q);
    const f = v => (log ? Math.log10(v) : v);
    const g = v => (log ? 10 ** v : v);
    const A = f(q.min), B = f(q.max), full = B - A;
    const minSpan = log ? 0.02 : Math.max(full / 300, q.k === 'year' ? 6 : 0);
    let span = Math.max((f(hi) - f(lo)) * 1.6, minSpan);
    if (span >= full * 0.9) return { min: q.min, max: q.max };
    let c = (f(lo) + f(hi)) / 2, a = c - span / 2, b = c + span / 2;
    if (a < A) { b += A - a; a = A; }
    if (b > B) { a -= b - B; b = B; }
    return { min: g(a), max: g(b) };
  }

  function canZoom(q, lo, hi) {
    const full = { min: q.min, max: q.max };
    return toPos(hi, full, isLog(q)) - toPos(lo, full, isLog(q)) < 0.6;
  }

  // ---------- words for the result card ----------
  function fmtRatio(r) {
    if (r < 2) return r.toFixed(2);
    if (r < 10) return r.toFixed(1);
    return fmtNum(Math.round(r));
  }

  function widthText(q, lo, hi) {
    if (isLog(q)) {
      const r = hi / lo;
      return r < 1.0005 ? 'an exact number' : `high is ${fmtRatio(r)}× low`;
    }
    const w = tidy(hi - lo);
    if (w === 0) return 'an exact number';
    if (q.k === 'year') return `a ${fmtNum(w)}-year range`;
    if (q.k === 'pct') return `a ${fmtNum(w)}-point range`;
    return `${fmtNum(w)}${q.u || ''} wide`;
  }

  function missText(q, lo, hi) {
    const [a, b] = accepted(q);
    const high = b < lo; // your range sat above the answer
    if (isLog(q)) {
      const r = high ? lo / b : a / hi;
      return `Your range was ${fmtRatio(r)}× too ${high ? 'high' : 'low'}.`;
    }
    const d = tidy(high ? lo - b : a - hi);
    if (q.k === 'year') return `You were ${fmtNum(d)} year${d === 1 ? '' : 's'} too ${high ? 'late' : 'early'}.`;
    if (q.k === 'pct') return `You missed by ${fmtNum(d)} percentage point${d === 1 ? '' : 's'}.`;
    return `You were ${fmtNum(d)}${q.u || ''} too ${high ? 'high' : 'low'}.`;
  }

  // ---------- days ----------
  function parseDate(s) {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  // Puzzle number for a local date (launch day = 1). Uses calendar days, so
  // daylight-saving changes can't shift it.
  function dayNumber(date, launch) {
    const L = parseDate(launch);
    const a = Date.UTC(L.getFullYear(), L.getMonth(), L.getDate());
    const b = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    return Math.round((b - a) / 864e5) + 1;
  }

  function dateOf(n, launch) {
    const L = parseDate(launch);
    return new Date(L.getFullYear(), L.getMonth(), L.getDate() + n - 1);
  }

  function puzzleFor(list, n) {
    const i = (((n - 1) % list.length) + list.length) % list.length;
    return list[i];
  }

  // ---------- sharing ----------
  function shareText(name, n, rounds, url) {
    const total = rounds.reduce((s, r) => s + r.pts, 0);
    const squares = rounds.map(r => tierFor(!!r.f, r.pts).emoji).join('');
    const lines = [`${name} #${n} · $${total} P&L`, squares, rankOf(total)];
    if (url) lines.push(url);
    return lines.join('\n');
  }

  const api = {
    MAX_PER_Q, TIERS, TIER_ORDER, RANKS, clamp, accepted, niceStep,
    scaleOf, isFilled, rawScore, payout, tierFor, grade, rankOf,
    fmtNum, fmtYear, compact, unitTag, fmtVal, answerLabel, shortVal, tickLabel, fmtInput, parseInput,
    toPos, fromPos, snap, ticks, zoomView, canZoom, fmtRatio, widthText, missText,
    parseDate, dayNumber, dateOf, puzzleFor, shareText,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SpreadCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
