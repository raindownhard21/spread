// Spread: screens and interaction. Game rules live in core.js, puzzles in puzzles.js.
{
  const C = window.SpreadCore;
  const CFG = window.SPREAD_CONFIG;
  const PZ = window.SPREAD_PUZZLES;
  const KEY = 'spread.v1';
  const SECS = CFG.secondsPerQuestion || 30;
  const MAXQ = C.MAX_PER_Q;

  const app = document.getElementById('app');
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Saved progress. games[n] = { r: [rounds], daily, cur?, done?, total? }
  // round = { lo, hi, pts, f (1 = answer inside), to (1 = time ran out) }
  let data = { v: 1, games: {} };
  const today = Math.max(1, C.dayNumber(new Date(), CFG.launchDate));
  let num = today, qs = [], game = null, line = null, clockTimer = 0, cdTimer = 0, adMode = '';

  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* private mode etc. */ } }
  function loadLocal() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  const totalOf = g => g.r.reduce((s, r) => s + r.pts, 0);
  const tierOfRound = r => C.tierFor(!!r.f, r.pts);
  const money = n => '$' + n.toLocaleString('en-US');
  const dateText = (n, opts) => C.dateOf(n, CFG.launchDate).toLocaleDateString('en-US', opts || { month: 'short', day: 'numeric' });

  // ---------------- days ----------------
  function openDay(n, archive) {
    stopTimers();
    num = n;
    qs = C.puzzleFor(PZ, n);
    if (!data.games[n]) data.games[n] = { r: [], daily: !archive };
    game = data.games[n];
    $('#meta').textContent = `#${n}` + (n === today ? '' : ' · ' + dateText(n));
    render();
  }

  function render() {
    if (game.done) return showDone(false);
    if (game.cur) return showPlay();
    if (!game.r.length) return showIntro();
    return showReveal(game.r.length - 1, false);
  }

  function stopTimers() { clearInterval(clockTimer); clearInterval(cdTimer); clockTimer = cdTimer = 0; }

  // ---------------- intro ----------------
  const HOW = [
    { t: 'Tight range, answer inside', r: '300 to 350', pts: 86, tier: 'tight' },
    { t: 'Wide range, answer inside', r: '100 to 1,000', pts: 10, tier: 'wide' },
    { t: 'Answer outside your range', r: '400 to 500', pts: 0, tier: 'miss' },
  ];

  function demoSVG() {
    // Example: Eiffel Tower height on a 100 to 1,000 line, range 250-400, answer 330
    const x = v => 20 + 320 * Math.log10(v / 100);
    const t = [100, 200, 500, 1000].map(v => {
      const X = x(v);
      const anchor = v === 100 ? 'start' : v === 1000 ? 'end' : 'middle';
      return `<line x1="${X}" y1="118" x2="${X}" y2="130" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>` +
        `<text x="${X}" y="152" text-anchor="${anchor}" font-size="13" fill="#fff" fill-opacity=".75">${v.toLocaleString('en-US')}</text>`;
    }).join('');
    const a = x(250), b = x(400), p = x(330);
    return `<svg viewBox="0 0 360 210" role="img" aria-label="Example: a range of 250 to 400 around the answer 330 pays $63">
      <text x="20" y="24" font-size="16" font-weight="600" fill="#fff">How tall is the Eiffel Tower, in meters?</text>
      <rect x="${a}" y="96" width="${b - a}" height="56" fill="#fff" fill-opacity=".16"/>
      <line x1="20" y1="124" x2="340" y2="124" stroke="#fff" stroke-opacity=".45" stroke-width="4" stroke-linecap="round"/>
      ${t}
      <path d="M${a + 12} 98H${a}V150H${a + 12}M${b - 12} 98H${b}V150H${b - 12}" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>
      <text x="${a}" y="88" text-anchor="middle" font-size="17" font-weight="800" fill="#fff">250</text>
      <text x="${b}" y="88" text-anchor="middle" font-size="17" font-weight="800" fill="#fff">400</text>
      <line x1="${p}" y1="50" x2="${p}" y2="150" stroke="#ffcf33" stroke-width="3"/>
      <circle cx="${p}" cy="124" r="7" fill="#ffcf33"/>
      <rect x="${p - 32}" y="36" width="64" height="26" rx="7" fill="#ffcf33"/>
      <text x="${p}" y="55" text-anchor="middle" font-size="16" font-weight="800" fill="#10131a">330 m</text>
      <text x="20" y="194" font-size="15" fill="#fff" fill-opacity=".85">Inside your range: 250 ÷ 400 × $100</text>
      <text x="340" y="196" text-anchor="end" font-size="30" font-weight="800" fill="#ffcf33">+$63</text>
    </svg>`;
  }

  function howHTML() {
    return `<div class="how">${HOW.map(h => `
      <div class="how-row t-${h.tier}">
        <b>${h.t}</b><span class="amt">${h.pts ? '+$' + h.pts : '$0'}</span>
        <span class="r">Range ${h.r}, answer 330</span>
        <div class="meter"><i style="width:${Math.max(h.pts, 0)}%"></i></div>
      </div>`).join('')}</div>`;
  }

  function legendHTML() {
    return `<ul class="legend">${C.TIER_ORDER.map(id => {
      const t = C.TIERS[id];
      const rule = id === 'miss' ? 'answer outside your range, $0' : `inside, pays $${t.min}${id === 'locked' ? '–100' : '+'}`;
      return `<li class="t-${id}"><span class="chip"></span><span><b>${t.name}</b> (${rule}). ${esc(t.blurb)}</span></li>`;
    }).join('')}</ul>`;
  }

  function showIntro() {
    const archive = num !== today;
    app.innerHTML = `
      <section class="band hero intro"><div class="col">
        <div>
          <p class="kick">${archive ? 'Past game' : "Today's game"} #${num} · ${esc(dateText(num, { weekday: 'long', month: 'long', day: 'numeric' }))}</p>
          <h1>Bracket the answer.</h1>
          <p class="lede">Five trivia questions, and every answer is a number. Drag two brackets around where you think it is. The tighter your range, the more you make. Miss, and you make nothing.</p>
          <button class="go light" id="start" type="button">Start game #${num}</button>
          <p class="small">${SECS} seconds per question. Up to $${MAXQ * qs.length} to win.</p>
        </div>
        <figure class="demo">${demoSVG()}<figcaption>Example question</figcaption></figure>
      </div></section>
      <section class="band"><div class="col">
        <h2>How you score</h2>
        ${howHTML()}
        <p class="small">Your payout is your low number divided by your high number, times $100. Year and percentage questions pay by how many years or points your range covers.</p>
        ${legendHTML()}
      </div></section>`;
    $('#start').onclick = () => { if (num === today) game.daily = true; showPlay(); };
  }

  // ---------------- play ----------------
  function progressHTML(upto) {
    const segs = qs.map((_, k) => {
      const r = game.r[k];
      return `<i class="${r ? 't-' + tierOfRound(r).id : k === upto ? 'now' : ''}"></i>`;
    }).join('');
    return `<div class="prog" aria-label="Progress"><div class="segs">${segs}</div><b title="Today's P&L">${money(totalOf(game))}</b></div>`;
  }

  function qHead(i) {
    const q = qs[i];
    return `<div><p class="cat">${esc(q.c)} · Question ${i + 1} of ${qs.length}</p><h1 class="qtext" id="qtext">${esc(q.q)}</h1></div>`;
  }

  function showPlay() {
    stopTimers();
    const i = game.r.length, q = qs[i];
    if (!game.cur) { game.cur = { t0: Date.now(), lo: q.min, hi: q.max }; save(); }
    const tag = C.unitTag(q);
    const unitLbl = tag ? ` (${esc(tag)})` : q.k === 'year' ? ' (year)' : '';
    const mode = q.k === 'year' || q.min < 0 || q.max >= 1e8 ? 'text' : 'decimal';
    app.innerHTML = `
      <section class="band play"><div class="col">
        ${progressHTML(i)}
        ${qHead(i)}
        <div class="clock" id="clock"><div class="track"><i></i></div><span>0:${String(SECS).padStart(2, '0')}</span></div>
        <div class="line" id="line" aria-describedby="qtext"></div>
        <div class="tools">
          <span class="small">Drag the brackets, drag between them to slide, or type below.</span>
          <button class="zoom" id="zoom" type="button">Zoom in</button>
        </div>
        <div class="quote">
          <label for="lo">Low${unitLbl}<input id="lo" inputmode="${mode}" autocomplete="off" enterkeyhint="next"></label>
          <span class="to">to</span>
          <label for="hi">High${unitLbl}<input id="hi" inputmode="${mode}" autocomplete="off" enterkeyhint="done"></label>
        </div>
        <p class="payout" id="payout"></p>
        <button class="go" id="lock" type="button">Lock in my range</button>
      </div></section>`;

    const cur = game.cur;
    let saveT = 0;
    line = makeLine($('#line'), q, cur, (quote, final) => {
      showQuote();
      clearTimeout(saveT);
      if (final) save(); else saveT = setTimeout(save, 400);
    });

    const zoomBtn = $('#zoom');
    let zoomed = false;
    zoomBtn.onclick = () => {
      zoomed = !zoomed;
      line.setView(zoomed ? C.zoomView(q, cur.lo, cur.hi) : null);
      zoomBtn.textContent = zoomed ? 'Zoom out' : 'Zoom in';
      showQuote();
    };

    const lo = $('#lo'), hi = $('#hi');
    function showQuote() {
      if (document.activeElement !== lo) lo.value = C.fmtInput(q, cur.lo);
      if (document.activeElement !== hi) hi.value = C.fmtInput(q, cur.hi);
      const pts = C.payout(q, cur.lo, cur.hi);
      $('#payout').innerHTML = `If the answer is inside: <b>+$${pts}</b><span>${esc(C.widthText(q, cur.lo, cur.hi))}</span>`;
      zoomBtn.disabled = !zoomed && !C.canZoom(q, cur.lo, cur.hi);
    }
    function apply(which) {
      const el = which === 'lo' ? lo : hi;
      const v = C.parseInput(el.value, q);
      if (v === null) {
        el.classList.add('bad');
        setTimeout(() => el.classList.remove('bad'), 900);
        el.value = C.fmtInput(q, cur[which]);
        return;
      }
      if (v < q.min || v > q.max) {
        el.classList.add('bad');
        setTimeout(() => el.classList.remove('bad'), 900);
        toast(`Pick a number from ${C.fmtInput(q, q.min)} to ${C.fmtInput(q, q.max)}`);
        el.value = C.fmtInput(q, cur[which]);
        return;
      }
      let a = which === 'lo' ? v : cur.lo, b = which === 'hi' ? v : cur.hi;
      if (a > b) [a, b] = [b, a];
      line.setQuote(a, b);
      el.value = C.fmtInput(q, cur[which]);
    }
    for (const [el, which] of [[lo, 'lo'], [hi, 'hi']]) {
      // select the old number on focus so typing replaces it (the mouseup would otherwise undo the selection)
      let fresh = false;
      el.addEventListener('focus', () => { el.select(); fresh = true; setTimeout(() => { fresh = false; }, 300); });
      el.addEventListener('mouseup', e => { if (fresh) { e.preventDefault(); el.select(); } });
      el.addEventListener('change', () => apply(which));
      el.addEventListener('keydown', e => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        apply(which);
        if (which === 'lo') hi.focus(); else { hi.blur(); $('#lock').focus(); }
      });
    }
    $('#lock').onclick = () => lock(false);
    showQuote();
    startClock();
  }

  function startClock() {
    const box = $('#clock'), bar = $('.track i', box), txt = $('span', box);
    const step = () => {
      if (!game.cur) return;
      const left = SECS - (Date.now() - game.cur.t0) / 1000;
      if (left <= 0) { bar.style.transform = 'scaleX(0)'; txt.textContent = '0:00'; lock(true); return; }
      bar.style.transform = `scaleX(${left / SECS})`;
      const s = Math.ceil(left);
      txt.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      box.classList.toggle('low', left <= 5);
    };
    step();
    clockTimer = setInterval(step, 200);
  }

  function lock(timedOut) {
    if (!game.cur) return;
    stopTimers();
    // take anything typed but not yet confirmed
    for (const id of ['lo', 'hi']) {
      const el = document.getElementById(id);
      if (el && document.activeElement === el) el.dispatchEvent(new Event('change'));
    }
    const i = game.r.length, q = qs[i];
    const { lo, hi } = game.cur;
    const g = C.grade(q, lo, hi);
    game.r.push({ lo, hi, pts: g.pts, f: g.filled ? 1 : 0, to: timedOut ? 1 : 0 });
    delete game.cur;
    if (game.r.length === qs.length) { game.done = 1; game.total = totalOf(game); game.at = Date.now(); }
    save();
    showReveal(i, true);
  }

  // ---------------- reveal ----------------
  function showReveal(i, animate) {
    stopTimers();
    const q = qs[i], r = game.r[i], t = tierOfRound(r);
    const last = i + 1 >= qs.length;
    app.innerHTML = `
      <section class="band play"><div class="col">
        ${progressHTML(i)}
        ${qHead(i)}
        <div class="line locked" id="line"></div>
        <div class="result t-${t.id}">
          <div class="res-top"><span class="chip"></span><b class="tname">${t.name}</b><span class="pnl">${r.pts ? '+$' + r.pts : '$0'}</span></div>
          <p class="ans">Answer: <b>${esc(C.answerLabel(q))}</b></p>
          <p class="you">Your range: ${esc(C.fmtVal(q, r.lo))} to ${esc(C.fmtVal(q, r.hi))}${r.to ? ' (time ran out)' : ''}</p>
          ${r.f ? '' : `<p class="miss">${esc(C.missText(q, r.lo, r.hi))}</p>`}
          <p class="tdesc">${esc(t.blurb)}</p>
          <p class="fact">${esc(q.f)}</p>
        </div>
        <button class="go" id="next" type="button">${last ? "See today's results" : 'Next question'}</button>
      </div></section>`;
    line = makeLine($('#line'), q, { lo: r.lo, hi: r.hi }, null);
    line.reveal(!!r.f, animate && !calm);
    $('#next').onclick = () => (game.done ? showDone(true) : showPlay());
    if (animate) $('#next').focus({ preventScroll: true });
  }

  // ---------------- number line ----------------
  function makeLine(el, q, quote, onChange) {
    const log = q.k === 'log';
    const full = { min: q.min, max: q.max };
    let view = full;
    el.innerHTML = `<div class="axis"></div><div class="ticks"></div><div class="okz" hidden></div><div class="band"></div>
      <div class="h lo" role="slider" aria-label="Low end of your range"></div>
      <div class="h hi" role="slider" aria-label="High end of your range"></div>
      <div class="vals" aria-hidden="true"></div><div class="pin"><b></b></div>`;
    const ticksEl = $('.ticks', el), band = $('.band', el), hLo = $('.h.lo', el), hHi = $('.h.hi', el);
    const vals = $('.vals', el), pin = $('.pin', el), okz = $('.okz', el);
    const pos = v => C.toPos(v, view, log);
    const clamp01 = p => Math.min(1, Math.max(0, p));
    const edge = p => (p < 0.07 ? 'l' : p > 0.93 ? 'r' : '');

    function drawTicks() {
      ticksEl.innerHTML = C.ticks(q, view).map(v => {
        const p = pos(v);
        if (p < -0.001 || p > 1.001) return '';
        return `<i style="left:${p * 100}%"></i><span class="${edge(p)}" style="left:${p * 100}%">${esc(C.tickLabel(q, v))}</span>`;
      }).join('');
    }
    function draw() {
      const a = clamp01(pos(quote.lo)), b = clamp01(pos(quote.hi));
      band.style.left = a * 100 + '%';
      band.style.width = (b - a) * 100 + '%';
      hLo.style.left = a * 100 + '%';
      hHi.style.left = b * 100 + '%';
      hLo.setAttribute('aria-valuetext', C.fmtVal(q, quote.lo));
      hHi.setAttribute('aria-valuetext', C.fmtVal(q, quote.hi));
      const sl = C.shortVal(q, quote.lo), sh = C.shortVal(q, quote.hi);
      const close = (b - a) * el.clientWidth < Math.max(70, (sl.length + sh.length) * 6 + 30);
      vals.innerHTML = close
        ? `<span class="${edge((a + b) / 2)}" style="left:${(a + b) * 50}%">${esc(sl === sh ? sl : sl + ' – ' + sh)}</span>`
        : `<span class="${edge(a)}" style="left:${a * 100}%">${esc(sl)}</span><span class="${edge(b)}" style="left:${b * 100}%">${esc(sh)}</span>`;
    }
    function setView(v) { view = v || full; drawTicks(); draw(); }

    function set(lo, hi, exact) {
      if (!exact) { lo = C.snap(lo, q, view); hi = C.snap(hi, q, view); }
      if (lo > hi) [lo, hi] = [hi, lo];
      quote.lo = lo; quote.hi = hi;
      draw();
      if (onChange) onChange(quote, false);
    }

    if (onChange) {
      hLo.tabIndex = 0; hHi.tabIndex = 0;
      el.addEventListener('pointerdown', down);
      hLo.addEventListener('keydown', key);
      hHi.addEventListener('keydown', key);
    }

    function down(e) {
      if (e.button > 0) return;
      e.preventDefault();
      const W = el.clientWidth;
      const xAt = ev => ev.clientX - el.getBoundingClientRect().left;
      const x0 = xAt(e);
      const pl = clamp01(pos(quote.lo)) * W, ph = clamp01(pos(quote.hi)) * W;
      let mode;
      if (Math.abs(ph - pl) < 6 && Math.abs(x0 - pl) < 26) mode = 'pick';
      else if (Math.abs(x0 - pl) < 22) mode = 'lo';
      else if (Math.abs(x0 - ph) < 22) mode = 'hi';
      else if (x0 < pl) mode = 'lo';
      else if (x0 > ph) mode = 'hi';
      else if (ph - pl < W * 0.75) mode = 'band';
      else mode = x0 - pl < ph - x0 ? 'lo' : 'hi';
      const lo0 = clamp01(pos(quote.lo)), hi0 = clamp01(pos(quote.hi));
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      el.classList.add('drag');
      (mode === 'lo' ? hLo : mode === 'hi' ? hHi : el).focus?.({ preventScroll: true });

      const move = ev => {
        const x = xAt(ev);
        if (mode === 'pick') { if (Math.abs(x - x0) < 3) return; mode = x < x0 ? 'lo' : 'hi'; }
        if (mode === 'band') {
          const d = Math.max(-lo0, Math.min(1 - hi0, (x - x0) / W));
          set(C.fromPos(lo0 + d, view, log), C.fromPos(hi0 + d, view, log));
          return;
        }
        const v = C.fromPos(x / W, view, log);
        if (mode === 'lo') { if (v > quote.hi) { mode = 'hi'; set(quote.hi, v); } else set(v, quote.hi); }
        else if (v < quote.lo) { mode = 'lo'; set(v, quote.lo); } else set(quote.lo, v);
      };
      const up = () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
        el.removeEventListener('pointercancel', up);
        el.classList.remove('drag');
        if (onChange) onChange(quote, true);
      };
      // a tap away from a bracket jumps that bracket to the tap
      if ((mode === 'lo' && Math.abs(x0 - pl) > 4) || (mode === 'hi' && Math.abs(x0 - ph) > 4)) move(e);
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
    }

    function key(e) {
      const which = e.currentTarget === hLo ? 'lo' : 'hi';
      const big = e.shiftKey || e.key === 'PageUp' || e.key === 'PageDown';
      const dir = { ArrowLeft: -1, ArrowDown: -1, PageDown: -1, ArrowRight: 1, ArrowUp: 1, PageUp: 1 }[e.key];
      if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        const v = e.key === 'Home' ? view.min : view.max;
        if (which === 'lo') set(Math.min(v, quote.hi), quote.hi); else set(quote.lo, Math.max(v, quote.lo));
      } else if (dir) {
        e.preventDefault();
        let p = pos(quote[which]), v = quote[which];
        for (let k = 0; k < 20 && v === quote[which]; k++) { // keep stepping until the snapped value moves
          p += dir * (big ? 0.05 : 0.01);
          v = C.snap(C.fromPos(p, view, log), q, view);
        }
        if (which === 'lo') set(Math.min(v, quote.hi), quote.hi); else set(quote.lo, Math.max(v, quote.lo));
      } else return;
      onChange(quote, true);
    }

    function reveal(filled, animate) {
      if (pos(q.a) < 0 || pos(q.a) > 1) setView(null);
      el.classList.add('shown', filled ? 'filled' : 'missed');
      const p = clamp01(pos(q.a));
      pin.style.left = p * 100 + '%';
      pin.className = 'pin ' + edge(p);
      $('b', pin).textContent = C.answerLabel(q);
      const [a, b] = C.accepted(q);
      if (b > a) {
        const pa = clamp01(pos(a)), pb = clamp01(pos(b));
        okz.hidden = false;
        okz.style.left = pa * 100 + '%';
        okz.style.width = Math.max(0.6, (pb - pa) * 100) + '%';
      }
      if (animate) requestAnimationFrame(() => requestAnimationFrame(() => pin.classList.add('in')));
      else pin.classList.add('in');
    }

    const ro = new ResizeObserver(() => draw());
    ro.observe(el);
    drawTicks();
    draw();
    return { setView, setQuote: (lo, hi) => { if (pos(lo) < 0 || pos(hi) > 1) view = full; drawTicks(); set(lo, hi, true); onChange(quote, true); }, reveal };
  }

  // ---------------- done ----------------
  function showDone(animate) {
    stopTimers();
    const tot = totalOf(game);
    const isToday = num === today;
    const rows = qs.map((q, i) => {
      const r = game.r[i], t = tierOfRound(r);
      return `<div class="row t-${t.id}">
        <span class="chip" title="${t.name}"></span>
        <div><p class="qq">${esc(q.q)}</p><p class="d">You: ${esc(C.fmtVal(q, r.lo))} to ${esc(C.fmtVal(q, r.hi))} · Answer: ${esc(C.answerLabel(q))}</p></div>
        <span class="p">${r.pts ? '+$' + r.pts : '$0'}</span>
        <div class="meter"><i style="width:${r.pts}%"></i></div>
      </div>`;
    }).join('');
    app.innerHTML = `
      <section class="band hero done"><div class="col">
        <p class="kick">Spread #${num} · final P&amp;L</p>
        <div class="big" id="big">${money(animate && !calm ? 0 : tot)}</div>
        <p class="of">out of ${money(MAXQ * qs.length)} · <b>${C.rankOf(tot)}</b></p>
        <div class="squares" aria-hidden="true">${game.r.map(r => `<i class="t-${tierOfRound(r).id}"></i>`).join('')}</div>
        <div class="btns">
          <button class="go light" id="share" type="button">Share result</button>
          <button class="go line-light" id="stats2" type="button">Stats</button>
        </div>
      </div></section>
      <section class="band"><div class="col">
        <h2>Your trades</h2>
        <div class="rows">${rows}</div>
        <div class="ad ad-res" data-slot="results"></div>
        ${isToday
          ? `<div class="nextgame"><span>Next game in</span><b id="cd">--:--:--</b></div>`
          : `<div class="after"><button class="go" id="back" type="button">Play today's game</button></div>`}
        <div class="after"><button class="go ghost" id="arch2" type="button">Play past games</button></div>
      </div></section>`;
    $('#share').onclick = share;
    $('#stats2').onclick = openStats;
    $('#arch2').onclick = openArchive;
    if ($('#back')) $('#back').onclick = () => openDay(today, false);
    fillAds();
    if (isToday) startCountdown();
    if (animate && !calm) countUp($('#big'), tot);
    window.scrollTo({ top: 0 });
  }

  function countUp(el, to) {
    const t0 = performance.now(), dur = 900;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - (1 - k) ** 3;
      el.textContent = money(Math.round(to * e));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function startCountdown() {
    const el = $('#cd');
    const tick = () => {
      const now = new Date();
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      const s = Math.max(0, Math.round((next - now) / 1000));
      if (s === 0 || C.dayNumber(now, CFG.launchDate) !== today) { location.reload(); return; }
      el.textContent = [s / 3600, (s % 3600) / 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':');
    };
    tick();
    cdTimer = setInterval(tick, 1000);
  }

  async function share() {
    const url = CFG.siteUrl || (/^https?:/.test(location.protocol) && !/claude/.test(location.hostname) ? location.origin + location.pathname : '');
    const text = C.shareText(CFG.name, num, game.r, url);
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ text }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); toast('Result copied. Paste it anywhere.'); }
    catch (e) { showText(text); }
  }

  function showText(text) {
    openDialog(`<h2 id="dlg-title">Copy your result</h2><p class="small" style="margin-bottom:10px">Select the text and copy it.</p>
      <textarea readonly rows="5" style="width:100%;font:16px/1.4 var(--body);padding:10px;border-radius:12px;border:2px solid var(--rule);background:var(--panel);color:var(--ink)">${esc(text)}</textarea>`);
    const ta = $('#dlg textarea'); ta.focus(); ta.select();
  }

  // ---------------- dialogs ----------------
  const dlg = $('#dlg');
  function openDialog(html) {
    $('#dlg-body').innerHTML = html;
    if (dlg.open) return;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  function closeDialog() { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
  $('#dlg-x').onclick = closeDialog;
  dlg.addEventListener('click', e => { if (e.target === dlg) closeDialog(); });

  function openHelp() {
    openDialog(`<h2 id="dlg-title">How to play</h2>
      <p>Every day there are ${qs.length} trivia questions, and every answer is a number: a year, a height, a count.</p>
      <p>Instead of one guess, you give a <b>range</b>. Drag the two brackets on the number line (or type a low and a high), then lock it in. You have ${SECS} seconds.</p>
      <p>If the answer is inside your range, you get paid. The tighter the range, the bigger the payout, up to $${MAXQ}. If it is outside, you get $0. So: how sure are you?</p>
      <h3>Payouts</h3>
      <p class="small">Most questions pay your low number divided by your high number, times $100: a range of 300 to 400 pays $75. Year and percentage questions pay by how many years or points your range covers.</p>
      ${legendHTML()}
      <h3>Why the trading words?</h3>
      <p class="small">On a trading desk, a market maker quotes a <b>bid</b> (the low price they will buy at) and an <b>ask</b> (the high price they will sell at). The gap is the <b>spread</b>. A tight spread wins more business but is riskier, which is exactly the choice you make on every question.</p>
      <p class="small">A new game appears at midnight your time. Your scores and streak are saved in this browser.</p>`);
  }

  function statsOf() {
    const days = Object.keys(data.games).map(Number).filter(n => data.games[n].daily && data.games[n].done);
    const totals = days.map(n => totalOf(data.games[n]));
    const rounds = days.flatMap(n => data.games[n].r);
    const set = new Set(days);
    let streak = 0;
    for (let n = set.has(today) ? today : today - 1; set.has(n); n--) streak++;
    let best = 0, run = 0;
    for (let n = 1; n <= today; n++) { run = set.has(n) ? run + 1 : 0; best = Math.max(best, run); }
    return {
      played: days.length,
      avg: totals.length ? Math.round(totals.reduce((a, b) => a + b, 0) / totals.length) : 0,
      top: totals.length ? Math.max(...totals) : 0,
      fill: rounds.length ? Math.round((100 * rounds.filter(r => r.f).length) / rounds.length) : 0,
      streak, bestStreak: best, totals,
    };
  }

  function openStats() {
    const s = statsOf();
    const buckets = [0, 100, 200, 300, 400].map(lo => ({ lo, n: s.totals.filter(t => (lo === 400 ? t >= 400 : t >= lo && t < lo + 100)).length }));
    const maxN = Math.max(1, ...buckets.map(b => b.n));
    const mine = data.games[today] && data.games[today].done ? totalOf(data.games[today]) : -1;
    openDialog(`<h2 id="dlg-title">Your stats</h2>
      <div class="stats">
        ${[[s.played, 'Played'], [money(s.avg), 'Avg P&L'], [money(s.top), 'Best'], [s.fill + '%', 'In range'], [s.streak, 'Streak'], [s.bestStreak, 'Best streak']]
          .map(([v, l]) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`).join('')}
      </div>
      <h3>Daily P&amp;L</h3>
      <div class="hist">${buckets.map(b => {
        const me = mine >= 0 && (b.lo === 400 ? mine >= 400 : mine >= b.lo && mine < b.lo + 100);
        return `<div class="${me ? 'me' : ''}"><span>$${b.lo}–${b.lo === 400 ? 500 : b.lo + 99}</span><i style="width:${(b.n / maxN) * 100}%">${b.n}</i></div>`;
      }).join('')}</div>
      <p class="small" style="margin-top:14px">"In range" is how often the answer landed inside your brackets. Only games played on their own day count toward stats.</p>`);
  }

  function openArchive() {
    const items = [];
    for (let n = today; n >= Math.max(1, today - 89); n--) {
      const g = data.games[n];
      const status = g && g.done ? money(totalOf(g)) : g && (g.r.length || g.cur) ? 'In progress' : 'Not played';
      items.push(`<button type="button" data-n="${n}"><b>#${n}${n === today ? ' · Today' : ''}</b><span>${esc(dateText(n, { weekday: 'short', month: 'short', day: 'numeric' }))} · ${status}</span></button>`);
    }
    openDialog(`<h2 id="dlg-title">Past games</h2>
      ${today === 1 ? '<p class="small" style="margin-bottom:12px">This is day one, so there are no past games yet. Check back tomorrow.</p>' : ''}
      <div class="arch">${items.join('')}</div>`);
    for (const b of document.querySelectorAll('.arch button')) {
      b.onclick = () => { closeDialog(); const n = +b.dataset.n; openDay(n, n !== today); window.scrollTo({ top: 0 }); };
    }
  }

  let toastT = 0;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('on'), 2200);
  }

  // ---------------- ads ----------------
  // Off until config.js says otherwise. Add #adpreview (or ?adpreview) to the address to see where ads would go.
  function initAds() {
    const a = CFG.ads || {};
    if (a.enabled && a.client && !/X{6}/.test(a.client)) {
      adMode = 'live';
      document.body.classList.add('ads-on');
      const s = document.createElement('script');
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(a.client);
      document.head.appendChild(s);
    } else if (/adpreview/.test(location.search + location.hash)) {
      adMode = 'preview';
      document.body.classList.add('ads-preview');
    }
    fillAds();
  }

  function fillAds() {
    if (!adMode) return;
    for (const el of document.querySelectorAll('.ad[data-slot]:not([data-done])')) {
      el.dataset.done = '1';
      if (adMode === 'preview') { el.dataset.label = 'Ad space: ' + el.dataset.slot; continue; }
      const slot = (CFG.ads.slots || {})[el.dataset.slot];
      if (!slot) { el.style.display = 'none'; continue; }
      const ins = document.createElement('ins');
      ins.className = 'adsbygoogle';
      ins.style.display = 'block';
      ins.dataset.adClient = CFG.ads.client;
      ins.dataset.adSlot = slot;
      ins.dataset.adFormat = 'auto';
      ins.dataset.fullWidthResponsive = 'true';
      el.appendChild(ins);
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { /* ad blockers */ }
    }
  }

  // ---------------- start ----------------
  function boot(hotData) {
    const d = hotData && hotData.games ? hotData : loadLocal();
    if (d && d.games) data = d;
    data.games = data.games || {};
    $('#b-help').onclick = openHelp;
    $('#f-help').onclick = openHelp;
    $('#b-stats').onclick = openStats;
    $('#b-archive').onclick = openArchive;
    initAds();
    openDay(today, false);
  }

  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => data);
  if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
}
