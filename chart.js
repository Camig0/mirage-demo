/* MIRAGE demo, lesson 6: interactive Chart 1 (f-hat per run vs lambda, three noise layers).
   Plain JS, canvas, no libraries, no external requests. Fetches chart1.json relative to the page.
   API: window.MirageChart.mount(container, opts) -> { step(k), redraw(), destroy() }
     opts.step: initial walkthrough step 0..3 (default 0); opts.src: data URL (default 'chart1.json').
   window.MirageChart.load(src) -> Promise of the validated data (shared, fetched once; reset on failure). */
(function () {
  'use strict';
  if (window.MirageChart) return;

  var TAU = 0.848663;
  var TAU_LABEL = 'τ = 0.8487';
  /* Table 4, True F column (MIRAGE Tables.md), one per lambda in data order */
  var TRUE_F = [0.7892, 0.8294, 0.8456, 0.8519, 0.8683, 0.9334, 0.9798];
  var Y0 = 0.62, Y1 = 1.0, TICKS = [0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95];
  var NAMES = ['Noiseless', 'H2', 'Forte'];
  var FALLBACK = { c: ['#2a76d2', '#e0632e', '#13a37a'], t: ['#1f62b5', '#b34716', '#0b7a5a'] };
  var DIM = 0.15, POINT_ALPHA = 0.3, FADE_IN = 500, FADE_OUT = 220;
  var ALT = 'Chart 1: each simulated run’s f-hat plotted against lambda, with the three noise levels (Noiseless, H2, Forte) as layers that can be shown or hidden, the true F line and the dashed line tau = 0.8487. Noiseless runs sit on the true F; H2 runs fall below it in bands; Forte runs fall further.';
  var MSG_LOAD = 'Loading chart…';
  var MSG_ERR = 'The chart did not load. Check your connection and try again.';

  var CSS =
    '.mc{position:relative;width:100%;min-width:0}' +
    '.vis.mc-fig{padding-top:10px}' +
    '.mc-top{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:22px;margin:0 2px 2px}' +
    '.mc-tag{font-size:.68rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--accent,#1f66c2)}' +
    '.mc-key{display:inline-flex;align-items:center;gap:6px;font-size:.82rem;color:var(--muted,#575c66)}' +
    '.mc-key svg{width:22px;height:12px;flex:none}' +
    '.mc-yt{margin:2px 2px 0;font-size:.82rem;color:var(--muted,#575c66);line-height:1.2}' +
    '.mc-fh{font-family:"Times New Roman",Times,serif;padding-right:.1em}' +
    '.mc-plot{position:relative;width:100%;aspect-ratio:4/3}' +
    '.mc-plot.mc-wide{aspect-ratio:16/9}' +
    '.mc-plot canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block}' +
    '.mc-msg{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:0 16px;text-align:center;font-size:.9rem;color:var(--muted,#575c66)}' +
    '.mc-msg[hidden]{display:none}' +
    '.mc-retry{min-height:44px;min-width:96px;padding:0 18px;border-radius:12px;border:0;background:var(--accent,#1f66c2);color:var(--on-accent,#fff);font:inherit;font-weight:700;cursor:pointer}' +
    '.mc-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}' +
    '.mc-chip{flex:1 1 0;min-width:0;min-height:44px;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:0 8px;border-radius:12px;' +
      'border:1.5px solid var(--line,#e3e0da);background:transparent;color:var(--muted,#575c66);font:inherit;font-size:.82rem;font-weight:700;cursor:pointer;white-space:nowrap;' +
      'transition:border-color .2s ease,color .2s ease,background-color .2s ease}' +
    '.mc-chip svg{width:12px;height:12px;flex:none;overflow:visible}' +
    '.mc-chip .mk{fill:none;stroke:currentColor;stroke-width:1.6}' +
    '.mc-chip[aria-pressed="true"]{color:var(--text,#1b1d21);background:var(--surface,#fff)}' +
    '.mc-chip[aria-pressed="true"] .mk{stroke:none}' +
    '.mc-chip.mc-k0[aria-pressed="true"]{border-color:var(--t0,#1f62b5)}.mc-chip.mc-k0[aria-pressed="true"] .mk{fill:var(--c0,#2a76d2)}' +
    '.mc-chip.mc-k1[aria-pressed="true"]{border-color:var(--t1,#b34716)}.mc-chip.mc-k1[aria-pressed="true"] .mk{fill:var(--c1,#e0632e)}' +
    '.mc-chip.mc-k2[aria-pressed="true"]{border-color:var(--t2,#0b7a5a)}.mc-chip.mc-k2[aria-pressed="true"] .mk{fill:var(--c2,#13a37a)}' +
    '.mc-chip.mc-dim{border-style:dashed}.mc-chip.mc-dim .mk{opacity:.45}' +
    '.mc-chip:disabled{cursor:default;opacity:.55}' +
    '.mc-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}' +
    '@media (prefers-reduced-motion:reduce){.mc-chip{transition:none}}';

  var MARK = [
    '<circle class="mk" cx="6" cy="6" r="4.6"/>',
    '<rect class="mk" x="1.8" y="1.8" width="8.4" height="8.4"/>',
    '<path class="mk" d="M6 1 L11 10.6 L1 10.6 Z"/>'
  ];

  function injectCss() {
    if (document.getElementById('mc-style')) return;
    var s = document.createElement('style');
    s.id = 'mc-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ---------- data (fetched once, shared by every mount) ---------- */
  var cache = null;
  function validate(d) {
    if (!d || !d.f || !d.lambda || !d.scale || d.f.length !== 3 || d.lambda.length !== 7) throw new Error('bad data');
    for (var n = 0; n < 3; n++) {
      if (d.f[n].length !== 7) throw new Error('bad data');
      for (var l = 0; l < 7; l++) if (!d.f[n][l] || !d.f[n][l].length) throw new Error('bad data');
    }
    return d;
  }
  function load(src) {
    if (cache) return cache;
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 30000) : 0;
    cache = fetch(src || 'chart1.json', ctl ? { signal: ctl.signal } : undefined)
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(validate)
      .then(function (d) { clearTimeout(timer); return d; },
        function (e) { clearTimeout(timer); cache = null; throw e; });
    return cache;
  }

  /* deterministic jitter in [-0.3, 0.3] of a category's width */
  function mulberry32(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function prepare(d) {
    if (d._mc) return d._mc;
    var layers = [];
    for (var n = 0; n < 3; n++) {
      var total = 0, l;
      for (l = 0; l < 7; l++) total += d.f[n][l].length;
      var cat = new Uint8Array(total), jit = new Float32Array(total), val = new Float32Array(total), i = 0;
      for (l = 0; l < 7; l++) {
        var rnd = mulberry32(20261202 + n * 101 + l * 7), cell = d.f[n][l];
        for (var r = 0; r < cell.length; r++, i++) {
          cat[i] = l; jit[i] = (rnd() - 0.5) * 0.6; val[i] = cell[r] / d.scale;
        }
      }
      layers.push({ cat: cat, jit: jit, val: val, n: total });
    }
    d._mc = { layers: layers, lambda: d.lambda.slice() };
    return d._mc;
  }

  /* ---------- helpers ---------- */
  function cssVar(el, name, fb) {
    var v = getComputedStyle(el).getPropertyValue(name);
    return v && v.trim() ? v.trim() : fb;
  }
  function bgOf(el) {
    for (var e = el; e && e.nodeType === 1; e = e.parentElement) {
      var c = getComputedStyle(e).backgroundColor;
      if (c && c !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(c)) return c;
    }
    return cssVar(el, '--surface', '#ffffff');
  }
  function mql(q) { return window.matchMedia ? window.matchMedia(q) : null; }
  function onMql(m, fn) { if (!m) return; if (m.addEventListener) m.addEventListener('change', fn); else if (m.addListener) m.addListener(fn); }
  function offMql(m, fn) { if (!m) return; if (m.removeEventListener) m.removeEventListener('change', fn); else if (m.removeListener) m.removeListener(fn); }
  function fmtLambda(x) { return String(+x); }

  function sprite(shape, color, r, dpr) {
    var s = Math.ceil((2 * r + 2) * dpr), c = document.createElement('canvas');
    c.width = c.height = s;
    var g = c.getContext('2d'), m = s / 2, R = r * dpr;
    g.fillStyle = color;
    g.beginPath();
    if (shape === 0) g.arc(m, m, R, 0, Math.PI * 2);
    else if (shape === 1) { var h = R * 0.88; g.rect(m - h, m - h, 2 * h, 2 * h); }
    else { var t = R * 1.22; g.moveTo(m, m - t); g.lineTo(m + t * 0.866, m + t * 0.5); g.lineTo(m - t * 0.866, m + t * 0.5); g.closePath(); }
    g.fill();
    return c;
  }

  /* ---------- mount ---------- */
  function mount(container, opts) {
    opts = opts || {};
    injectCss();
    var src = opts.src || 'chart1.json';
    var dead = false;
    var mqDark = mql('(prefers-color-scheme: dark)'), mqRM = mql('(prefers-reduced-motion: reduce)');

    /* layer state: target alpha (0 hidden, DIM, 1) and current alpha */
    var target = [0, 0, 0], alpha = [0, 0, 0], from = [0, 0, 0], animStart = 0, animDur = 0, raf = 0;
    var data = null, geo = null, layerCv = [null, null, null], col = null;

    var root = document.createElement('div');
    root.className = 'mc';
    var chipsHtml = '';
    for (var k = 0; k < 3; k++) {
      chipsHtml += '<button class="mc-chip mc-k' + k + '" type="button" aria-pressed="false" data-k="' + k + '" disabled>' +
        '<svg viewBox="0 0 12 12" aria-hidden="true">' + MARK[k] + '</svg>' + NAMES[k] + '<span class="mc-sr mc-dimtxt"></span></button>';
    }
    root.innerHTML =
      '<div class="mc-top"><span class="mc-tag">Simulation</span>' +
      '<span class="mc-key" aria-hidden="true"><svg viewBox="0 0 22 12"><line x1="1" y1="6" x2="21" y2="6" stroke="currentColor" stroke-width="2"/>' +
      '<path d="M11 2 L15 6 L11 10 L7 6 Z" fill="currentColor"/></svg>true <i>F</i></span></div>' +
      '<div class="mc-yt" aria-hidden="true"><i class="mc-fh">f̂</i> per run</div>' +
      '<div class="mc-plot"><canvas role="img" aria-label="' + ALT + '"></canvas>' +
      '<div class="mc-msg" role="status" aria-live="polite"><span class="mc-msgtxt">' + MSG_LOAD + '</span></div></div>' +
      '<div class="mc-chips" role="group" aria-label="Noise levels shown">' + chipsHtml + '</div>';
    container.innerHTML = '';
    container.appendChild(root);

    var plot = root.querySelector('.mc-plot'), cv = root.querySelector('canvas'), ctx = cv.getContext('2d');
    var msg = root.querySelector('.mc-msg'), msgTxt = root.querySelector('.mc-msgtxt');
    var chips = root.querySelectorAll('.mc-chip');

    function reduced() { return !!(mqRM && mqRM.matches); }

    function syncChips() {
      for (var k = 0; k < 3; k++) {
        var on = target[k] > 0, dim = target[k] > 0 && target[k] < 1;
        chips[k].setAttribute('aria-pressed', on ? 'true' : 'false');
        chips[k].classList.toggle('mc-dim', dim);
        chips[k].querySelector('.mc-dimtxt').textContent = dim ? ' (dimmed)' : '';
      }
    }

    function setTargets(t, fadeMs) {
      for (var k = 0; k < 3; k++) { from[k] = alpha[k]; target[k] = t[k]; }
      syncChips();
      if (!data) { for (k = 0; k < 3; k++) alpha[k] = target[k]; return; }
      if (reduced() || !fadeMs) {
        for (k = 0; k < 3; k++) alpha[k] = target[k];
        cancelAnimationFrame(raf); raf = 0;
        compose();
        return;
      }
      animStart = 0; animDur = fadeMs;
      if (!raf) raf = requestAnimationFrame(tick);
    }
    function tick(ts) {
      raf = 0;
      if (dead) return;
      if (!animStart) animStart = ts;
      var p = Math.min(1, (ts - animStart) / animDur), e = 1 - Math.pow(1 - p, 3);
      for (var k = 0; k < 3; k++) alpha[k] = from[k] + (target[k] - from[k]) * e;
      compose();
      if (p < 1) raf = requestAnimationFrame(tick);
    }

    /* walkthrough (a)-(d); the layer a step introduces fades in */
    var STEPS = [[0, 0, 0], [1, 0, 0], [DIM, 1, 0], [DIM, DIM, 1]];
    var stepNow = 0;
    function step(k) {
      k = Math.max(0, Math.min(3, Math.round(+k) || 0));
      stepNow = k;
      setTargets(STEPS[k], FADE_IN);
    }

    root.querySelector('.mc-chips').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.mc-chip') : null;
      if (!b || b.disabled) return;
      var k = +b.getAttribute('data-k'), t = target.slice();
      t[k] = t[k] > 0 ? 0 : 1;
      setTargets(t, t[k] ? FADE_IN : FADE_OUT);
    });

    /* ---------- drawing ---------- */
    function layout() {
      var w = plot.clientWidth;
      if (!w) return null;
      var wide = w >= 480;
      plot.classList.toggle('mc-wide', wide);
      var h = Math.round(w / (wide ? 16 / 9 : 4 / 3));
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var fs = wide ? 12 : 11;
      var m = { l: wide ? 38 : 34, r: 8, t: 8, b: wide ? 40 : 36 };
      return { w: w, h: h, dpr: dpr, fs: fs, wide: wide, m: m,
        pw: w - m.l - m.r, ph: h - m.t - m.b, r: wide ? 2.6 : 2.4 };
    }
    function xOf(g, cat, j) { var cw = g.pw / 7; return g.m.l + cw * (cat + 0.5 + j); }
    function yOf(g, v) { return g.m.t + (Y1 - v) / (Y1 - Y0) * g.ph; }

    function readColours() {
      var c = [], t = [];
      for (var k = 0; k < 3; k++) { c.push(cssVar(root, '--c' + k, FALLBACK.c[k])); t.push(cssVar(root, '--t' + k, FALLBACK.t[k])); }
      return { c: c, t: t, text: cssVar(root, '--text', '#1b1d21'), muted: cssVar(root, '--muted', '#575c66'),
        line: cssVar(root, '--line', '#e3e0da'), bg: bgOf(root), font: getComputedStyle(root).fontFamily || 'system-ui, sans-serif' };
    }

    /* Points are stamped into a per-layer coverage buffer (alpha "over" blending, like
       15,120 translucent marks) and written once with putImageData: no per-point canvas calls. */
    var rgbCv = document.createElement('canvas');
    rgbCv.width = rgbCv.height = 1;
    var rgbCtx = rgbCv.getContext('2d', { willReadFrequently: true });
    function rgbOf(c) {
      rgbCtx.clearRect(0, 0, 1, 1); rgbCtx.fillStyle = '#000'; rgbCtx.fillStyle = c; rgbCtx.fillRect(0, 0, 1, 1);
      return rgbCtx.getImageData(0, 0, 1, 1).data;
    }
    function maskOf(shape, r, dpr) {
      var sp = sprite(shape, '#000', r, dpr), S = sp.width;
      var px = sp.getContext('2d').getImageData(0, 0, S, S).data, m = new Float32Array(S * S);
      for (var i = 0; i < S * S; i++) m[i] = px[i * 4 + 3] / 255 * POINT_ALPHA;
      return { S: S, m: m };
    }
    function buildLayers() {
      var g = geo, md = data._mc, W = Math.round(g.w * g.dpr), H = Math.round(g.h * g.dpr);
      var cx0 = Math.floor(g.m.l * g.dpr), cy0 = Math.floor(g.m.t * g.dpr);
      var cx1 = Math.ceil((g.m.l + g.pw) * g.dpr), cy1 = Math.ceil((g.m.t + g.ph) * g.dpr);
      var A = new Float32Array(W * H);
      for (var k = 0; k < 3; k++) {
        var c = layerCv[k] || (layerCv[k] = document.createElement('canvas'));
        c.width = W; c.height = H;
        A.fill(0);
        var mk = maskOf(k, g.r, g.dpr), S = mk.S, m = mk.m, half = S / 2, L = md.layers[k];
        for (var i = 0; i < L.n; i++) {
          var x = Math.round(xOf(g, L.cat[i], L.jit[i]) * g.dpr - half), y = Math.round(yOf(g, L.val[i]) * g.dpr - half);
          for (var yy = 0; yy < S; yy++) {
            var py = y + yy;
            if (py < cy0 || py >= cy1) continue;
            var row = py * W, mrow = yy * S;
            for (var xx = 0; xx < S; xx++) {
              var a = m[mrow + xx], px = x + xx;
              if (a === 0 || px < cx0 || px >= cx1) continue;
              var j = row + px;
              A[j] += a * (1 - A[j]);
            }
          }
        }
        var rgb = rgbOf(col.c[k]), img = new ImageData(W, H), d = img.data, R = rgb[0], G = rgb[1], B = rgb[2];
        for (var p = 0, q = 0; p < A.length; p++, q += 4) {
          var v = A[p];
          if (v) { d[q] = R; d[q + 1] = G; d[q + 2] = B; d[q + 3] = v * 255 + 0.5; }
        }
        c.getContext('2d').putImageData(img, 0, 0);
      }
    }

    function compose() {
      if (!geo || !data) return;
      var g = geo, d = g.dpr;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      var x0 = g.m.l, x1 = g.m.l + g.pw, y0 = g.m.t, y1 = g.m.t + g.ph, cw = g.pw / 7, i;

      /* grid */
      ctx.lineWidth = 1;
      ctx.strokeStyle = col.line;
      ctx.beginPath();
      for (i = 0; i < TICKS.length; i++) { var gy = Math.round(yOf(g, TICKS[i])) + 0.5; ctx.moveTo(x0, gy); ctx.lineTo(x1, gy); }
      for (i = 0; i < 7; i++) { var gx = Math.round(x0 + cw * (i + 0.5)) + 0.5; ctx.moveTo(gx, y0); ctx.lineTo(gx, y1); }
      ctx.stroke();
      ctx.strokeStyle = col.muted;
      ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.moveTo(x0, Math.round(y1) + 0.5); ctx.lineTo(x1, Math.round(y1) + 0.5); ctx.stroke();
      ctx.globalAlpha = 1;

      /* tick labels */
      ctx.fillStyle = col.muted;
      ctx.font = g.fs + 'px ' + col.font;
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (i = 0; i < TICKS.length; i++) ctx.fillText(TICKS[i].toFixed(2), x0 - 5, yOf(g, TICKS[i]));
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (i = 0; i < 7; i++) ctx.fillText(fmtLambda(data._mc.lambda[i]), x0 + cw * (i + 0.5), y1 + 5);
      ctx.font = (g.fs + 2) + 'px ' + col.font;
      ctx.fillText('λ', x0 + g.pw / 2, y1 + 6 + g.fs + 3);

      /* layers: dimmed first, then full */
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      var order = [0, 1, 2].sort(function (a, b) { return (target[a] >= 1) - (target[b] >= 1) || a - b; });
      for (i = 0; i < 3; i++) {
        var k = order[i];
        if (alpha[k] > 0.004 && layerCv[k]) { ctx.globalAlpha = alpha[k]; ctx.drawImage(layerCv[k], 0, 0); }
      }
      ctx.globalAlpha = 1;
      ctx.setTransform(d, 0, 0, d, 0, 0);

      /* tau */
      var ty = yOf(g, TAU);
      ctx.strokeStyle = col.muted; ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(x0, ty); ctx.lineTo(x1, ty); ctx.stroke();
      ctx.setLineDash([]);

      /* true F line with diamonds */
      ctx.strokeStyle = col.text; ctx.fillStyle = col.text; ctx.lineWidth = 2; ctx.lineJoin = 'round';
      ctx.beginPath();
      for (i = 0; i < 7; i++) { var px = x0 + cw * (i + 0.5), py = yOf(g, TRUE_F[i]); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.stroke();
      var s = g.wide ? 5 : 4.4;
      for (i = 0; i < 7; i++) {
        var dx = x0 + cw * (i + 0.5), dy = yOf(g, TRUE_F[i]);
        ctx.beginPath(); ctx.moveTo(dx, dy - s); ctx.lineTo(dx + s, dy); ctx.lineTo(dx, dy + s); ctx.lineTo(dx - s, dy); ctx.closePath(); ctx.fill();
      }

      /* tau label: top-left, above the dashed line (clear of points and the true F line there) */
      ctx.font = g.fs + 'px ' + col.font;
      ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.lineWidth = 3; ctx.strokeStyle = col.bg; ctx.lineJoin = 'round';
      ctx.strokeText(TAU_LABEL, x0 + 4, ty - 3);
      ctx.fillStyle = col.muted;
      ctx.fillText(TAU_LABEL, x0 + 4, ty - 3);
    }

    var lastDrawMs = 0;
    function redraw() {
      if (dead || !data) return 0;
      var t0 = performance.now();
      geo = layout();
      if (!geo) return 0;
      cv.width = Math.round(geo.w * geo.dpr); cv.height = Math.round(geo.h * geo.dpr);
      col = readColours();
      buildLayers();
      compose();
      lastDrawMs = performance.now() - t0;
      return lastDrawMs;
    }

    var pend = 0, lastW = 0;
    function schedule() {
      if (pend || dead) return;
      pend = requestAnimationFrame(function () { pend = 0; redraw(); });
    }
    var ro = null;
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(function () {
        var w = plot.clientWidth;
        if (w !== lastW) { lastW = w; schedule(); }
      });
      ro.observe(plot);
    } else window.addEventListener('resize', schedule);
    onMql(mqDark, schedule);
    function onDpr() { schedule(); }
    window.addEventListener('resize', onDpr);

    /* ---------- load ---------- */
    function showMsg(text, retry) {
      msg.hidden = false;
      msgTxt.textContent = text;
      var old = msg.querySelector('.mc-retry');
      if (old) old.parentNode.removeChild(old);
      if (retry) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'mc-retry'; b.textContent = 'Retry';
        b.addEventListener('click', start);
        msg.appendChild(b);
      }
    }
    function start() {
      showMsg(MSG_LOAD, false);
      load(src).then(function (d) {
        if (dead) return;
        data = d; prepare(d);
        msg.hidden = true;
        msgTxt.textContent = '';
        for (var k = 0; k < 3; k++) chips[k].disabled = false;
        /* the step's introduced layer fades in from the previous step's state */
        var cur = target.slice(), prev = STEPS[Math.max(0, stepNow - 1)];
        for (k = 0; k < 3; k++) alpha[k] = stepNow > 0 ? prev[k] : cur[k];
        redraw();
        setTargets(cur, FADE_IN);
      }, function () {
        if (dead) return;
        showMsg(MSG_ERR, true);
      });
    }

    step(opts.step || 0);
    start();

    var api = {
      step: step,
      redraw: redraw,
      destroy: function () {
        if (dead) return;
        dead = true;
        cancelAnimationFrame(raf); cancelAnimationFrame(pend);
        if (ro) ro.disconnect(); else window.removeEventListener('resize', schedule);
        window.removeEventListener('resize', onDpr);
        offMql(mqDark, schedule);
        layerCv = [null, null, null];
        if (root.parentNode) root.parentNode.removeChild(root);
      }
    };
    Object.defineProperty(api, 'lastDrawMs', { get: function () { return lastDrawMs; } });
    return api;
  }

  window.MirageChart = { mount: mount, load: load };
})();
