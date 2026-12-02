/* MIRAGE demo, stages 1-2. Plain JS, no libraries, nothing sent anywhere.
   Lesson 6 adds chart.js (which fetches chart1.json) only when it opens.
   Progress lives only in this browser (localStorage, key mirage-progress-v1). */
(function () {
  'use strict';

  /* ---------------- Progress ---------------- */
  var KEY = 'mirage-progress-v1';
  var done = [];
  function loadProgress() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (raw) {
        var a = JSON.parse(raw);
        if (Array.isArray(a)) {
          done = a.filter(function (n) { return n === Math.floor(n) && n >= 1 && n <= 6; });
        }
      }
    } catch (e) { /* storage blocked: keep in-memory progress */ }
  }
  function saveProgress() {
    try { window.localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) { /* ignore */ }
  }
  function isDone(n) { return done.indexOf(n) >= 0; }
  function isOpen(n) { return n === 1 || isDone(n) || isDone(n - 1); }
  var justDone = 0;
  function markDone(n) {
    if (!isDone(n)) {
      done.push(n);
      done.sort(function (a, b) { return a - b; });
      saveProgress();
      justDone = n;
    }
  }

  /* ---------------- Text helpers ---------------- */
  var FH = '<i class="fh">f̂</i>';
  function e3(a) { return '<span class="nw">' + a + ' × 10<sup>−3</sup></span>'; }
  var TAU = '<span class="nw">τ = 0.8487</span>';
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }

  /* ---------------- Study maths (from the study code) ----------------
     Benford B(d) = log10(1 + 1/d); reversed R(d) = B(10 - d).
     Ledger amplitudes m(d) = sqrt(l)*sqrt(B) + sqrt(1-l)*sqrt(R), normalised.
     True overlap F(l) = (sum sqrt(B)*m)^2.  Used only to draw illustrations. */
  var BEN = [];
  for (var d = 1; d <= 9; d++) BEN.push(Math.log(1 + 1 / d) / Math.LN10);
  var REV = BEN.slice().reverse();
  function amp(l) {
    var m = BEN.map(function (b, i) { return Math.sqrt(l) * Math.sqrt(b) + Math.sqrt(1 - l) * Math.sqrt(REV[i]); });
    var s = Math.sqrt(m.reduce(function (t, x) { return t + x * x; }, 0));
    return m.map(function (x) { return x / s; });
  }
  function mixDist(l) { return amp(l).map(function (x) { return x * x; }); }
  function trueF(l) {
    var m = amp(l), s = 0;
    for (var i = 0; i < 9; i++) s += Math.sqrt(BEN[i]) * m[i];
    return s * s;
  }

  /* ---------------- SVG helpers ---------------- */
  function svg(w, h, body) {
    return '<svg class="sv" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true" focusable="false">' + body + '</svg>';
  }
  function T(x, y, s, cls, extra) {
    return '<text x="' + x + '" y="' + y + '"' + (cls ? ' class="' + cls + '"' : '') + (extra ? ' ' + extra : '') + '>' + s + '</text>';
  }
  var MID = 'text-anchor="middle"', END = 'text-anchor="end"';
  function B_(i, inner, cls) { return '<g class="' + (cls || 'b') + '" style="--i:' + i + '">' + inner + '</g>'; }
  function f1(n) { return n.toFixed(1); }
  /* nine bars on baseline y, from x over width w, max height h for value `max` */
  function bars(x, y, w, h, dist, o) {
    o = o || {};
    var max = o.max || 0.32, slot = w / 9, bw = slot * (o.fill || 0.66), s = '';
    for (var i = 0; i < 9; i++) {
      var bh = Math.max(1.5, dist[i] / max * h);
      var bx = x + i * slot + (slot - bw) / 2;
      var cls = typeof o.cls === 'function' ? o.cls(i) : (o.cls || 'fA');
      var r = Math.min(3, bw / 3);
      s += '<rect class="g ' + cls + '" style="--i:' + ((o.i0 || 0) + i) + '" x="' + f1(bx) + '" y="' + f1(y - bh) + '" width="' + f1(bw) + '" height="' + f1(bh) + '" rx="' + r + '"/>';
      if (o.labels) s += T(f1(bx + bw / 2), y + 16, String(i + 1), 'mut', MID);
    }
    if (o.base !== false) s = '<line class="ln2" x1="' + x + '" y1="' + y + '" x2="' + (x + w) + '" y2="' + y + '"/>' + s;
    return s;
  }
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function wave(x0, x1, yc, a, per, jit, seed) {
    var r = rng(seed || 7), p = '';
    for (var x = x0; x <= x1; x += 3) {
      var t = (x - x0) / (x1 - x0);
      var y = yc - a * Math.sin((x - x0) / per * 2 * Math.PI) + (jit ? (r() - 0.5) * 2 * jit * (0.25 + t) : 0);
      p += (x === x0 ? 'M' : 'L') + x + ' ' + f1(y) + ' ';
    }
    return p;
  }
  function arrowR(x0, x1, y, cls) {
    return '<path class="' + cls + '" d="M' + x0 + ' ' + y + ' H' + x1 + ' M' + (x1 - 7) + ' ' + (y - 6) + ' L' + x1 + ' ' + y + ' L' + (x1 - 7) + ' ' + (y + 6) + '" stroke-linejoin="round"/>';
  }
  var ICON = {
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    tick: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>'
  };

  /* figure wrapper: tag is "Illustration" or "Simulation" */
  function fig(tag, label, inner) {
    return '<figure class="vis" role="img" aria-label="' + esc(tag + ': ' + label) + '">' +
      '<span class="tag' + (tag === 'Simulation' ? ' sim' : '') + '" aria-hidden="true">' + tag + '</span>' + inner + '</figure>';
  }
  /* horizontal html bars: rows = [[labelHTML, valueText, percent, colourIndex]] */
  function hbars(rows, cap, i0) {
    var s = '<div class="hb">';
    rows.forEach(function (r, k) {
      s += '<div class="hb-row"><span class="k">' + r[0] + '</span><span class="v">' + r[1] + '</span>' +
        '<div class="hb-track"><div class="hb-fill gx c' + r[3] + '" style="width:' + r[2] + '%;--i:' + ((i0 || 0) + k) + '"></div></div></div>';
    });
    return s + (cap ? '<p class="hb-cap">' + cap + '</p>' : '') + '</div>';
  }

  /* ---------------- Visuals ---------------- */
  var V = {};

  V.qubit = function () {
    var cx = 235, cy = 100, r = 46, a = 50 * Math.PI / 180;
    var tx = f1(cx + r * Math.sin(a)), ty = f1(cy - r * Math.cos(a));
    var s = '';
    s += B_(0, T(76, 24, 'Bit', 'bold', MID));
    s += B_(1, '<rect x="22" y="78" width="40" height="44" rx="10" class="fA"/>' + T(42, 106, '0', 'bold onA', MID + ' style="font-size:18px"'));
    s += B_(2, T(76, 105, 'or', 'mut', MID));
    s += B_(2, '<rect x="90" y="78" width="40" height="44" rx="10" class="fT"/>' + T(110, 106, '1', 'bold mut', MID + ' style="font-size:18px"'));
    s += B_(3, T(cx, 24, 'Qubit', 'bold', MID));
    s += B_(3, '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" class="ln"/><ellipse cx="' + cx + '" cy="' + cy + '" rx="' + r + '" ry="12" class="ln2"/>');
    s += B_(4, T(cx, 47, '0', 'mut', MID) + T(cx, 163, '1', 'mut', MID) +
      '<circle cx="' + cx + '" cy="' + (cy - r) + '" r="3" class="fM"/><circle cx="' + cx + '" cy="' + (cy + r) + '" r="3" class="fM"/>');
    s += B_(5, '<g class="spin" style="transform-origin:' + cx + 'px ' + cy + 'px;--r0:-50deg"><line x1="' + cx + '" y1="' + cy + '" x2="' + tx + '" y2="' + ty + '" class="stA"/><circle cx="' + tx + '" cy="' + ty + '" r="5.5" class="fA"/></g><circle cx="' + cx + '" cy="' + cy + '" r="3" class="fA"/>');
    return fig('Illustration', 'A bit is 0 or 1. A qubit is drawn as an arrow on a sphere; pointing between 0 and 1 means a superposition.', svg(320, 172, s));
  };

  V.gates = function () {
    var s = B_(0, '<line x1="16" y1="128" x2="304" y2="128" class="ln"/>');
    var xs = [80, 160, 240], ang = [0, 55, 110];
    xs.forEach(function (x, k) {
      var a = ang[k] * Math.PI / 180, ex = f1(x + 19 * Math.sin(a)), ey = f1(52 - 19 * Math.cos(a));
      s += B_(1 + 2 * k, '<rect x="' + (x - 20) + '" y="110" width="40" height="36" rx="9" class="fAs"/>' +
        '<line x1="' + x + '" y1="76" x2="' + x + '" y2="108" class="ln2" stroke-dasharray="3 3"/>');
      s += B_(2 + 2 * k, '<circle cx="' + x + '" cy="52" r="22" class="ln"/>' +
        '<g class="spin" style="transform-origin:' + x + 'px 52px;--r0:' + (k ? -55 : 0) + 'deg"><line x1="' + x + '" y1="52" x2="' + ex + '" y2="' + ey + '" class="stA"/><circle cx="' + ex + '" cy="' + ey + '" r="4" class="fA"/></g>');
    });
    s += B_(6, T(304, 166, 'gate by gate →', 'mut', END));
    return fig('Illustration', 'Three gates in a row on one qubit. After each gate the qubit’s arrow points in a new direction.', svg(320, 172, s));
  };

  V.blind = function () {
    var s = '';
    s += B_(0, '<rect x="20" y="40" width="72" height="88" rx="12" class="fAs"/>' +
      '<rect x="36" y="88" width="8" height="24" rx="2" class="fA"/><rect x="50" y="98" width="8" height="14" rx="2" class="fA"/><rect x="64" y="104" width="8" height="8" rx="2" class="fA"/>' +
      T(56, 72, 'data', 'mut', MID) + T(56, 156, 'You', 'bold', MID));
    s += B_(1, '<rect x="220" y="34" width="84" height="100" rx="12" class="fT"/>' + T(262, 156, 'Quantum computer', 'bold', MID));
    s += B_(2, arrowR(100, 212, 66, 'stA'));
    s += B_(3, '<circle cx="156" cy="66" r="17" class="fS"/><rect x="146" y="64" width="20" height="16" rx="3" class="fA"/><path d="M150 64v-5a6 6 0 0 1 12 0v5" class="stA" stroke-width="2.5"/>');
    s += B_(4, '<path class="ln" stroke-dasharray="4 4" d="M212 106 H100 M107 100 L100 106 L107 112"/>' + T(156, 124, 'result', 'mut', MID));
    s += B_(5, T(262, 92, '? ? ?', 'big mut', MID));
    return fig('Illustration', 'You send locked data to a quantum computer. It does the work and sends back a result, but sees only question marks.', svg(320, 172, s));
  };

  V.noise = function () {
    var s = '';
    s += B_(0, T(16, 20, 'Ideal', 'bold'));
    s += '<path class="draw stA" pathLength="1" style="--i:1" d="' + wave(16, 304, 54, 16, 72, 0) + '"/>';
    s += B_(3, T(16, 104, 'Real hardware', 'bold'));
    s += '<path class="draw sFl" pathLength="1" style="--i:4" stroke-linejoin="round" d="' + wave(16, 304, 140, 16, 72, 11, 11) + '"/>';
    return fig('Illustration', 'An ideal smooth wave, and the same wave on real hardware, getting more jagged as errors add up.', svg(320, 170, s));
  };

  V.rates = function () {
    var w = (1.84 / 4.64 * 100).toFixed(1);
    return fig('Illustration', 'Two-qubit gate error rate: noiseless none, H2 1.84 times 10 to the minus 3, Forte 4.64 times 10 to the minus 3. Forte’s bar is longest.',
      hbars([
        ['<span class="k0">Noiseless</span>', 'no gate errors', 0, 0],
        ['<span class="k1">H2</span>', e3('1.84'), w, 1],
        ['<span class="k2">Forte</span>', e3('4.64'), 100, 2]
      ], 'Published two-qubit gate error rate. Bars drawn to scale.'));
  };

  V.digits = function () {
    var cols = [['4', ',082'], ['1', '7'], ['1', ',250'], ['9', '03'], ['2', ',716'], ['1', '18']];
    var s = '';
    cols.forEach(function (c, k) {
      var x = k < 3 ? 46 : 186, y = 52 + (k % 3) * 46;
      s += B_(k, '<text x="' + x + '" y="' + y + '" style="font-size:28px" font-weight="700"><tspan class="acc">' + c[0] + '</tspan><tspan class="mut" font-weight="500">' + c[1] + '</tspan></text>');
    });
    return fig('Illustration', 'Six example amounts with their first digit highlighted: 4,082, 17, 1,250, 903, 2,716 and 118.', svg(320, 160, s));
  };

  V.benford = function (note) {
    var s = bars(22, 140, 276, 112, BEN, {
      labels: true,
      cls: note ? function (i) { return (i === 0 || i === 8) ? 'fA' : 'fA soft'; } : 'fA'
    });
    if (note) {
      s += B_(7, T(22, 22, 'about 30%', 'bold acc'));
      s += B_(7, T(298, 112, 'under 5%', 'bold acc', END));
    }
    return fig('Illustration', note ?
      'Benford’s Law bars for first digits 1 to 9. Digit 1 is about 30%; digit 9 is under 5%.' :
      'Nine bars, one per first digit 1 to 9, falling from tall at 1 to short at 9.', svg(320, 172, s));
  };

  V.screen = function () {
    var odd = [0.08, 0.1, 0.17, 0.06, 0.14, 0.13, 0.07, 0.15, 0.1];
    var s = '';
    s += bars(14, 112, 128, 80, BEN, { cls: 'fA' });
    s += bars(178, 112, 128, 80, odd, { cls: 'fFl', i0: 2 });
    s += B_(5, T(78, 138, 'Close to Benford', 'bold', MID) + T(78, 156, 'looks natural', 'mut', MID));
    s += B_(6, T(242, 138, 'Far from Benford', 'bold', MID) + T(242, 156, 'worth a closer look', 'mut', MID));
    s += B_(7, '<circle cx="132" cy="22" r="11" class="fOk"/><path d="M127 22.5l3.5 3.5 6-7" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="292" cy="19" r="7" class="sFl"/><line x1="297" y1="24" x2="303" y2="30" class="sFl" stroke-width="2.6" stroke-linecap="round"/>');
    return fig('Illustration', 'Two ledgers. One follows the Benford pattern and looks natural. The other has an uneven pattern and is worth a closer look.', svg(320, 166, s));
  };

  V.mix = function () {
    var dists = [REV, mixDist(0.5), BEN], names = ['Reverse', 'Mix', 'Benford'];
    var s = '';
    dists.forEach(function (dd, k) {
      var x = 14 + k * 104;
      s += bars(x, 104, 84, 76, dd, { cls: k === 2 ? 'fA' : (k === 1 ? 'fA soft2' : 'fM'), i0: k * 2, fill: 0.7 });
      s += B_(k * 2 + 1, T(x + 42, 124, names[k], 'bold', MID));
    });
    s += B_(6, '<path class="ln" d="M30 140 H290 M283 134 L290 140 L283 146" stroke-linejoin="round"/>' +
      T(30, 160, 'low λ', 'mut', 'text-anchor="start"') + T(290, 160, 'high λ', 'mut', END));
    return fig('Illustration', 'Three ledgers: the reverse pattern, a mix, and Benford. Moving from low λ to high λ, the bars shift from 9 leading to 1 leading.', svg(320, 168, s));
  };

  V.encode = function () {
    var s = bars(12, 116, 100, 76, mixDist(0.6), { cls: 'fA' });
    s += B_(5, T(62, 140, '9 digit shares', 'mut', MID));
    s += '<path class="draw stA" pathLength="1" style="--i:5" d="M126 78 H170 M163 72 L170 78 L163 84" stroke-linejoin="round"/>';
    [42, 66, 90, 114].forEach(function (y, k) {
      s += B_(4 + k * 0.7, '<line x1="194" y1="' + y + '" x2="304" y2="' + y + '" class="ln"/><circle cx="194" cy="' + y + '" r="6" class="fA"/>');
    });
    s += B_(7, T(249, 140, '4 qubits', 'bold', MID));
    return fig('Illustration', 'Nine bars, the ledger’s digit shares, are encoded into four qubit lines.', svg(320, 152, s));
  };

  function reg(x, y) {
    return '<rect x="' + x + '" y="' + (y - 13) + '" width="30" height="26" rx="6" class="fS" stroke="var(--line)" stroke-width="1.5"/>' +
      '<rect x="' + (x + 6) + '" y="' + (y - 5) + '" width="4" height="12" rx="1" class="fA"/><rect x="' + (x + 13) + '" y="' + (y - 1) + '" width="4" height="8" rx="1" class="fA"/><rect x="' + (x + 20) + '" y="' + (y + 2) + '" width="4" height="5" rx="1" class="fA"/>';
  }
  V.cswap = function () {
    var yc = 30, yl = 92, yb = 150, sx = 214;
    function X(y) { return '<path class="stA" d="M' + (sx - 8) + ' ' + (y - 8) + ' L' + (sx + 8) + ' ' + (y + 8) + ' M' + (sx + 8) + ' ' + (y - 8) + ' L' + (sx - 8) + ' ' + (y + 8) + '"/>'; }
    var s = '';
    s += B_(0, T(78, yc + 4, 'Control', 'bold', END) + T(78, yl + 4, 'Ledger', 'bold', END) + T(78, yb + 4, 'Benford', 'bold', END));
    s += B_(1, '<line x1="90" y1="' + yc + '" x2="268" y2="' + yc + '" class="ln"/><line x1="90" y1="' + yl + '" x2="304" y2="' + yl + '" class="ln"/><line x1="90" y1="' + yb + '" x2="304" y2="' + yb + '" class="ln"/>');
    s += B_(2, reg(110, yl) + reg(110, yb));
    s += B_(3, '<line x1="' + sx + '" y1="' + yc + '" x2="' + sx + '" y2="' + yb + '" class="stA" stroke-width="2"/><circle cx="' + sx + '" cy="' + yc + '" r="6.5" class="fA"/>');
    s += B_(4, X(yl) + X(yb));
    s += B_(6, '<rect x="268" y="' + (yc - 14) + '" width="36" height="28" rx="6" class="fS" stroke="var(--muted)" stroke-width="1.5"/>' +
      '<path class="ln" d="M275 ' + (yc + 7) + ' a11 11 0 0 1 22 0 M286 ' + (yc + 7) + ' L294 ' + (yc - 6) + '"/>');
    return fig('Illustration', 'A controlled-SWAP circuit: a control line above a ledger line and a Benford line, with swap marks linking the two, and a measurement on the control line.', svg(320, 168, s));
  };

  function meterRow(y, label, F, i, x0, x1) {
    x0 = x0 || 16; x1 = x1 || 304;
    var x = x0 + (x1 - x0) * F, dx = f1(x0 - x);
    var s = '';
    if (label) s += B_(i, T(x0, y - 16, label, 'bold'));
    s += B_(i, '<rect x="' + x0 + '" y="' + (y - 5) + '" width="' + (x1 - x0) + '" height="10" rx="5" class="fT"/>');
    s += '<rect class="gx fA soft2" style="--i:' + (i + 1) + '" x="' + x0 + '" y="' + (y - 5) + '" width="' + f1(x - x0) + '" height="10" rx="5"/>';
    s += B_(i + 1, '<g class="slide" style="--dx:' + dx + 'px;--i:' + (i + 1) + '"><circle cx="' + f1(x) + '" cy="' + y + '" r="9" class="fA"/><circle cx="' + f1(x) + '" cy="' + y + '" r="3.5" class="fS"/></g>');
    return s;
  }
  V.meter = function () {
    var s = '';
    s += meterRow(52, 'Benford vs Benford', 1, 0);
    s += meterRow(122, 'Reverse vs Benford', trueF(0), 2);
    s += B_(5, T(16, 152, '0', 'mut') + T(304, 152, '1 = identical', 'mut', END) + T(160, 152, 'overlap F', 'mut', MID));
    return fig('Illustration', 'Overlap meters from 0 to 1. Benford compared with itself reaches 1. The reverse pattern compared with Benford stops lower.', svg(320, 160, s));
  };

  V.meter2 = function () {
    var s = '';
    [[0.1, 'low λ', 44], [0.9, 'high λ', 114]].forEach(function (r, k) {
      var y = r[2];
      s += bars(12, y + 18, 74, 40, mixDist(r[0]), { cls: 'fA', i0: k * 2, fill: 0.7 });
      s += B_(k * 2 + 1, T(49, y + 36, r[1], 'mut', MID));
      s += meterRow(y, '', trueF(r[0]), k * 2 + 1, 106, 304);
      s += B_(k * 2 + 2, T(106, y + 24, '0', 'mut') + T(304, y + 24, '1', 'mut', END));
    });
    return fig('Illustration', 'A low-λ ledger has a lower overlap with Benford. A high-λ ledger, close to Benford, has an overlap near 1.', svg(320, 164, s));
  };

  V.repeat = function () {
    var out = ['1', '0', '1', '1', '0'], s = '';
    out.forEach(function (o, k) {
      var x = 14 + k * 42;
      s += B_(k, '<rect x="' + x + '" y="24" width="34" height="34" rx="8" class="fAs"/><line x1="' + (x + 6) + '" y1="41" x2="' + (x + 28) + '" y2="41" class="ln"/><rect x="' + (x + 12) + '" y="34" width="10" height="14" rx="2" class="fA"/>');
      s += B_(k + 1, '<line x1="' + (x + 17) + '" y1="62" x2="' + (x + 17) + '" y2="84" class="ln2"/><circle cx="' + (x + 17) + '" cy="100" r="12" class="fT"/>' + T(x + 17, 105, o, 'bold', MID));
    });
    s += B_(6, arrowR(228, 256, 66, 'stA'));
    s += B_(7, '<text x="284" y="80" style="font-size:40px" class="fh acc" text-anchor="middle">f̂</text>');
    s += B_(6, T(111, 146, 'the circuit, run again and again', 'mut', MID) + T(284, 146, 'estimate', 'mut', MID));
    return fig('Illustration', 'The circuit runs again and again; each run gives a 0 or a 1. Together they give an estimate, f-hat.', svg(320, 158, s));
  };

  V.narrow = function () {
    var rows = [[84, 300, 188], [130, 262, 199], [166, 226, 194], [184, 208, 196]], s = '';
    s += B_(0, '<line x1="196" y1="18" x2="196" y2="150" class="dash"/>' + T(196, 168, 'true value', 'mut', MID));
    rows.forEach(function (r, k) {
      var y = 34 + k * 32;
      s += B_(k, T(16, y + 4, 'Round ' + (k + 1), 'mut'));
      s += '<g class="gc" style="--i:' + k + '"><path class="stA" d="M' + r[0] + ' ' + y + ' H' + r[1] + ' M' + r[0] + ' ' + (y - 7) + ' V' + (y + 7) + ' M' + r[1] + ' ' + (y - 7) + ' V' + (y + 7) + '"/><circle cx="' + r[2] + '" cy="' + y + '" r="4.5" class="fA"/></g>';
    });
    return fig('Illustration', 'Four rounds. Each round’s interval is narrower than the last and closes in on the true value.', svg(320, 176, s));
  };

  V.eps = function () {
    var s = '';
    s += B_(0, '<line x1="172" y1="40" x2="172" y2="118" class="dash"/>' + T(172, 136, 'true value', 'mut', MID));
    s += '<g class="gc" style="--i:1"><path class="stA" d="M90 80 H230 M90 72 V88 M230 72 V88"/></g>';
    s += B_(2, '<circle cx="160" cy="80" r="6" class="fA"/>' + '<text x="160" y="106" style="font-size:18px" class="fh acc" text-anchor="middle">f̂</text>');
    s += B_(4, '<path class="ln" d="M92 58 V52 H158 V58 M162 58 V52 H228 V58"/>' +
      '<text x="125" y="44" style="font-size:16px" class="it" text-anchor="middle">ε</text><text x="195" y="44" style="font-size:16px" class="it" text-anchor="middle">ε</text>');
    return fig('Illustration', 'An interval around the estimate f-hat, reaching epsilon on each side. It contains the true value.', svg(320, 146, s));
  };

  V.decide = function () {
    var s = '';
    s += B_(0, '<rect x="16" y="40" width="180" height="84" rx="10" class="zFl"/><rect x="196" y="40" width="108" height="84" rx="10" class="zOk"/>');
    s += B_(1, '<line x1="196" y1="30" x2="196" y2="134" class="dash"/>' + T(196, 20, 'τ = 0.8487', 'bold', MID));
    s += B_(2, T(106, 64, 'Flagged', 'bold tFl', MID) + T(250, 64, 'Passes', 'bold tOk', MID));
    s += B_(3, '<text x="106" y="84" class="mut" text-anchor="middle"><tspan class="fh">f̂</tspan>  below τ</text><text x="250" y="84" class="mut" text-anchor="middle"><tspan class="fh">f̂</tspan>  ≥ τ</text>');
    s += B_(4, '<circle cx="118" cy="106" r="7" class="fFl"/><circle cx="252" cy="106" r="7" class="fOk"/>');
    s += B_(5, '<path class="ln" d="M16 152 H300 M293 146 L300 152 L293 158" stroke-linejoin="round"/><text x="16" y="170" class="mut">lower</text><text x="300" y="170" class="mut" text-anchor="end">higher <tspan class="fh">f̂</tspan></text>');
    return fig('Illustration', 'A line at tau equals 0.8487. Estimates below it are flagged; estimates at or above it pass.', svg(320, 176, s));
  };

  var LAMS = ['0.05', '0.125', '0.17', '0.19', '0.25', '0.6', '0.9'];
  V.grid = function () {
    var s = '', x0 = 82, cw = 32.6;
    s += B_(0, '<text x="72" y="24" class="mut it" text-anchor="end" style="font-size:14px">λ</text>');
    LAMS.forEach(function (l, c) { s += B_(c * 0.5, T(f1(x0 + c * cw + cw / 2), 24, l, 'mut', MID + ' style="font-size:10.5px"')); });
    ['Noiseless', 'H2', 'Forte'].forEach(function (nm, r) {
      var y = 36 + r * 42;
      s += B_(r * 1.5, T(72, y + 22, nm, 'bold t' + r, END));
      for (var c = 0; c < 7; c++) {
        s += '<rect class="b f' + r + '" style="--i:' + (r * 1.5 + c * 0.55).toFixed(2) + '" fill-opacity="0.24" x="' + f1(x0 + c * cw + 2) + '" y="' + y + '" width="' + f1(cw - 4) + '" height="36" rx="6"/>';
      }
    });
    s += B_(7, T(195, 176, 'each cell: 720 runs', 'mut', MID));
    return fig('Simulation', 'A grid of 7 lambda values by 3 noise levels: Noiseless, H2 and Forte. Each cell is 720 runs, 15,120 in all.', svg(320, 184, s));
  };

  V.lambda = function () {
    var s = '';
    s += B_(0, '<path d="M24 58 V50 H124 V58" fill="none" stroke="var(--flag)" stroke-width="2"/>' + T(74, 40, 'should be flagged', 'bold tFl', MID));
    s += B_(1, '<path d="M150 58 V50 H298 V58" fill="none" stroke="var(--ok)" stroke-width="2"/>' + T(224, 40, 'should pass', 'bold tOk', MID));
    LAMS.forEach(function (l, k) {
      var x = f1(32 + k * 43);
      s += B_(1 + k * 0.8, '<circle cx="' + x + '" cy="82" r="9" class="' + (k < 3 ? 'fFl' : 'fOk') + '"/>' + T(x, 112, l, '', MID));
    });
    s += B_(7, T(160, 138, 'λ (spaced evenly, not to scale)', 'mut', MID));
    return fig('Simulation', 'Seven lambda values. 0.05, 0.125 and 0.17 should be flagged. 0.19, 0.25, 0.6 and 0.9 should pass.', svg(320, 146, s));
  };

  V.drop = function () {
    var s = '';
    s += B_(0, '<rect x="64" y="100" width="240" height="60" rx="8" class="zFl"/>' + T(72, 154, 'flagged', 'tFl bold'));
    s += B_(0, '<line x1="64" y1="100" x2="304" y2="100" class="dash"/>' + T(16, 104, 'τ', 'it', 'style="font-size:15px"'));
    s += B_(1, '<line x1="64" y1="62" x2="304" y2="62" class="ink" stroke-width="2.5"/>' + T(16, 66, 'true F', 'mut'));
    s += B_(2, '<circle cx="110" cy="62" r="8" class="f0"/>');
    s += B_(3, '<g class="slide" style="--dy:-50px;--i:3"><rect x="183" y="105" width="14" height="14" rx="2" class="f1"/></g>');
    s += B_(4, '<g class="slide" style="--dy:-82px;--i:4"><path d="M270 136 L278 150 L262 150 Z" class="f2"/></g>');
    s += B_(1, T(110, 178, 'Noiseless', 'bold t0', MID) + T(190, 178, 'H2', 'bold t1', MID) + T(270, 178, 'Forte', 'bold t2', MID));
    return fig('Illustration', 'A clean ledger above tau. Without noise its estimate sits on the true value. At H2 it falls below tau; at Forte it falls further.', svg(320, 186, s));
  };

  V.fp = function () {
    return fig('Simulation', 'Share of 720 runs wrongly flagged: H2 at lambda 0.19, 97.8%; H2 at lambda 0.25, 90.0%; Forte at lambda 0.9, 41.0%.',
      hbars([
        ['<span class="k1">H2</span> · λ 0.19', '97.8%', 97.8, 1],
        ['<span class="k1">H2</span> · λ 0.25', '90.0%', 90.0, 1],
        ['<span class="k2">Forte</span> · λ 0.9', '41.0%', 41.0, 2]
      ], 'Clean ledgers: share of 720 runs wrongly flagged. Ideal: 0%.'));
  };

  V.tp = function () {
    return fig('Simulation', 'At Forte, lambda 0.05, 0.125 and 0.17 were each flagged in 100.0% of 720 runs.',
      hbars([
        ['<span class="k2">Forte</span> · λ 0.05', '100.0%', 100, 2],
        ['<span class="k2">Forte</span> · λ 0.125', '100.0%', 100, 2],
        ['<span class="k2">Forte</span> · λ 0.17', '100.0%', 100, 2]
      ], 'Non-conforming ledgers: share of 720 runs correctly flagged.'));
  };

  V.pr = function () {
    var rows = function (v) {
      return [['<span class="k0">Noiseless</span>', v[0] + '%', +v[0], 0], ['<span class="k1">H2</span>', v[1] + '%', +v[1], 1], ['<span class="k2">Forte</span>', v[2] + '%', +v[2], 2]];
    };
    var inner = '<div class="hb-group"><p class="hb-head">Precision</p>' + hbars(rows(['99.2', '61.3', '47.0'])) + '</div>' +
      '<div class="hb-group"><p class="hb-head">Recall</p>' + hbars(rows(['99.4', '99.6', '100.0']), 'All 7 λ pooled: 5,040 runs per noise level.', 3) + '</div>';
    return fig('Simulation', 'Precision: noiseless 99.2%, H2 61.3%, Forte 47.0%. Recall: noiseless 99.4%, H2 99.6%, Forte 100.0%.', inner);
  };

  /* Lesson 6 chart (stage 2): chart.js (canvas Chart 1, which fetches chart1.json) is added to the
     page only when lesson 6 opens. One chart is mounted at a time; it is destroyed whenever the card
     changes or the lesson closes. Until chart.js is in, the host shows "Loading chart…". */
  var CHART_ERR = 'The chart did not load. Check your connection and try again.';
  var chart = null, chartWait = null; /* chartWait = { host, focus } while chart.js loads */
  function chartScript() {
    if (window.MirageChart || document.getElementById('mc-js')) return;
    var sc = document.createElement('script');
    sc.id = 'mc-js';
    sc.src = 'chart.js';
    sc.onload = function () { if (window.MirageChart) mountWaiting(); else chartFailed(sc); };
    sc.onerror = function () { chartFailed(sc); };
    document.head.appendChild(sc);
  }
  function mountWaiting() {
    var w = chartWait;
    chartWait = null;
    if (w && document.body.contains(w.host)) chart = window.MirageChart.mount(w.host, { step: w.focus });
  }
  function chartFailed(sc) {
    if (sc.parentNode) sc.parentNode.removeChild(sc); /* so Retry can add it again */
    var w = chartWait;
    if (!w || !document.body.contains(w.host)) return;
    var box = w.host.querySelector('.mc-box');
    box.innerHTML = '<span>' + CHART_ERR + '</span><button class="btn primary" type="button">Retry</button>';
    box.querySelector('button').addEventListener('click', function () {
      box.textContent = 'Loading chart…';
      chartScript();
    });
  }
  function dropChart() {
    chartWait = null;
    if (chart) { chart.destroy(); chart = null; }
  }
  function chartFig() {
    return '<figure class="vis chart mc-fig"><div class="mc-host">' +
      '<div class="mc-wait"><span class="tag sim">Simulation</span><div class="mc-box" role="status">Loading chart…</div></div>' +
      '</div></figure>';
  }
  function setupChart(el, focus) {
    var host = el.querySelector('.mc-host');
    dropChart(); dropToy();
    if (window.MirageChart) { chart = window.MirageChart.mount(host, { step: focus }); return; }
    chartWait = { host: host, focus: focus };
    chartScript();
  }
  function chartCard(t, h, focus) {
    return { t: t, h: h, vis: function () { return chartFig(focus); }, after: function (el) { setupChart(el, focus); } };
  }

  /* ---------------- Toys ----------------
     A toy fills its lesson's { toy: name } slot once it exists in TOYS; other slots stay skipped. */
  var TOYS = {};

  /* Toys from toys.js (window.MirageToys, loaded before this file). Each renders its own instruction and tag;
     one is mounted at a time and destroyed whenever the card changes or the lesson closes, like the chart.
     Lessons 2 and 3 use their own cards instead of toys.js's lambda-bars and overlap-meter. */
  var mtoy = null;
  function dropToy() { if (mtoy) { mtoy.destroy(); mtoy = null; } }
  if (window.MirageToys) ['noise-slider', 'iqae-rounds'].forEach(function (name) {
    if (!window.MirageToys[name]) return;
    TOYS[name] = {
      t: 'Try it', h: '', top: true, /* heading above: the toy brings its own instruction */
      vis: function () { return '<div class="mt-host"></div>'; },
      after: function (el) { dropToy(); mtoy = window.MirageToys[name](el.querySelector('.mt-host')); }
    };
  });

  /* Lesson 4, card 3: Grover steps vs interval width (Illustration). θ drawn small (3.5°) for clarity at Miguel's request (2026-12-02);
     the study's θ = asin(√((1 − F)/2)) is about 11° for λ = 0.5.
     Each Grover step turns the state by 2θ; each run is repeated 1024 times (shots = 1024 in the study code), so the
     oracle-query count is 1024 × k. Interval half-width drawn ∝ 1/(2k + 1): the textbook amplitude-estimation scaling, not a study number.
     The ε bracket is scaled so the interval first fits at k = 3 (3,072 queries, the study's smallest schedule); illustration only. */
  var GR = { cx: 150, cy: 128, R: 104 };
  function grP(a, r) { r = r || GR.R; return [GR.cx + r * Math.cos(a), GR.cy - r * Math.sin(a)]; }
  V.grover = function () {
    var g = grP(Math.PI / 2), b = grP(0);
    return '<figure class="vis toy qb grx"><span class="tag">Illustration</span>' +
      '<svg class="grs" viewBox="0 6 300 244" role="img" aria-label="Grover steps turn the state arrow around a circle by 2 theta each step">' +
      '<circle class="gr-c" cx="' + GR.cx + '" cy="' + GR.cy + '" r="' + GR.R + '"/>' +
      '<line class="gr-ax" x1="' + (GR.cx - GR.R) + '" y1="' + GR.cy + '" x2="' + (GR.cx + GR.R) + '" y2="' + GR.cy + '"/>' +
      '<line class="gr-ax" x1="' + GR.cx + '" y1="' + (GR.cy - GR.R) + '" x2="' + GR.cx + '" y2="' + (GR.cy + GR.R) + '"/>' +
      '<text class="gr-l" x="' + g[0] + '" y="' + (g[1] - 7) + '">|good⟩</text>' +
      '<text class="gr-l" x="' + (b[0] + 4) + '" y="' + (b[1] + 18) + '" text-anchor="end">|bad⟩</text>' +
      '<text class="gr-n" x="4" y="22"></text>' +
      '<g class="gr-th"></g><g class="gr-blur"></g><g class="gr-arr"></g>' +
      '<circle class="gr-o" cx="' + GR.cx + '" cy="' + GR.cy + '" r="3"/>' +
      '<text class="gr-cap" x="4" y="242">θ drawn small for clarity</text></svg>' +
      '<p class="ket grk" aria-live="polite"></p>' +
      '<label class="ql" for="gk">Grover steps per round <span class="lw"></span></label>' +
      '<input id="gk" type="range" min="1" max="8" step="1" value="1">' +
      '<div class="gri">' +
      '<div class="grrow"><span>Target ε</span><div class="grtrack"><div class="grbr eps"></div></div></div>' +
      '<div class="grrow"><span>Interval</span><div class="grtrack"><div class="grbr ci"></div></div></div>' +
      '<p class="grv" aria-live="polite"></p></div>' +
      '<button class="btn gr-run" type="button">Run again</button></figure>';
  };
  function groverToy(el) {
    var th = 3.5 * Math.PI / 180, r = el.querySelector('#gk'), raf = 0;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var EPS_W = 0.16, W0 = 1.0; /* ε bracket width and k = 0 interval width, in track fractions (illustration) */
    var q = grP(th, 70);
    el.querySelector('.gr-th').innerHTML = '<path d="M' + (GR.cx + 70) + ' ' + GR.cy + ' A70 70 0 0 0 ' + f1(q[0]) + ' ' + f1(q[1]) + '"/>' +
      '<text x="' + f1(GR.cx + 76) + '" y="' + f1(GR.cy + 14) + '">θ</text>';
    /* arrow from the centre with an arrowhead, at angle a */
    function arw(a, op) {
      var t = grP(a), b = grP(a, GR.R - 11), nx = -Math.sin(a) * 5.5, ny = -Math.cos(a) * 5.5;
      return '<g style="opacity:' + op + '"><line x1="' + GR.cx + '" y1="' + GR.cy + '" x2="' + f1(b[0]) + '" y2="' + f1(b[1]) + '"/>' +
        '<polygon points="' + f1(t[0]) + ',' + f1(t[1]) + ' ' + f1(b[0] + nx) + ',' + f1(b[1] + ny) + ' ' + f1(b[0] - nx) + ',' + f1(b[1] - ny) + '"/></g>';
    }
    /* the state flips across the |bad> axis and back on every Grover step (oracle, then diffusion): too fast to see,
       so it is drawn as a motion-blurred wedge from −φ to +φ with an arrowhead at each edge (3Blue1Brown style) */
    function draw(phi, wiggling) {
      var s = '';
      if (wiggling) for (var i = 0; i <= 16; i++) { var a = -phi + 2 * phi * i / 16, w = grP(a, GR.R - 4); s += '<line x1="' + GR.cx + '" y1="' + GR.cy + '" x2="' + f1(w[0]) + '" y2="' + f1(w[1]) + '"/>'; }
      el.querySelector('.gr-blur').innerHTML = s;
      el.querySelector('.gr-arr').innerHTML = (wiggling ? arw(-phi, 0.6) : '') + arw(phi, 1);
    }
    function interval(k) {
      var w = W0 / (2 * k + 1), ok = w <= EPS_W + 1e-9, ci = el.querySelector('.grbr.ci');
      ci.style.width = (w * 100) + '%'; ci.classList.toggle('ok', ok);
      el.querySelector('.grbr.eps').style.width = (EPS_W * 100) + '%';
      el.querySelector('.grv').textContent = ok ? 'Narrow enough: the interval fits inside ε.' : 'Still wider than ε: IQAE would add more steps.';
    }
    function count(n) { el.querySelector('.gr-n').textContent = '#Queries = ' + n.toLocaleString('en-US'); }
    function run() {
      if (raf) cancelAnimationFrame(raf); raf = 0;
      var k = +r.value, total = 1024 * k, end = (2 * k + 1) * th;
      el.querySelector('.grk').innerHTML = 'oracle queries = 1024 × ' + k + ' = <span class="qa">' + total.toLocaleString('en-US') + '</span>';
      el.querySelector('.lw').textContent = '· k = ' + k;
      r.setAttribute('aria-valuetext', k + ' Grover steps per round, ' + total + ' oracle queries');
      if (reduce) { draw(end, false); count(total); interval(k); return; }
      interval(0); el.querySelector('.grv').textContent = 'Running ' + k + ' Grover step' + (k > 1 ? 's' : '') + ' per round…';
      var t0 = 0, dur = 900 + 380 * k;
      (function frame(now) {
        if (!el.isConnected) { raf = 0; return; }
        if (!t0) t0 = now;
        var u = Math.min(1, (now - t0) / dur);
        draw(th + (end - th) * u, u < 1); count(Math.round(total * u));
        if (u < 1) raf = requestAnimationFrame(frame); else { raf = 0; interval(k); }
      })(performance.now());
    }
    r.addEventListener('input', run);
    el.querySelector('.gr-run').addEventListener('click', run);
    interval(0); run();
  }

  /* Lesson 3, card 3: overlap as a dot product (Illustration). |B> and |psi(λ)> drawn in the plane they span,
     at their true angle: cos θ = <B|psi> = sqrt(F(λ)). */
  var DP = { cx: 70, cy: 150, R: 132 };
  V.dot = function () {
    var thR = Math.acos(Math.sqrt(trueF(0))), rx = DP.cx + DP.R * Math.cos(thR), ry = DP.cy - DP.R * Math.sin(thR);
    var svgs = '<svg class="dps" viewBox="0 46 300 128" role="img" aria-label="Two arrows: Benford and the ledger. The shadow of the ledger arrow on the Benford arrow is their dot product.">' +
      '<path class="dp-c" d="M' + (DP.cx + DP.R) + ' ' + DP.cy + ' A' + DP.R + ' ' + DP.R + ' 0 0 0 ' + f1(DP.cx + DP.R * Math.SQRT1_2) + ' ' + f1(DP.cy - DP.R * Math.SQRT1_2) + '"/>' +
      '<line class="dp-r" x1="' + DP.cx + '" y1="' + DP.cy + '" x2="' + f1(rx) + '" y2="' + f1(ry) + '"/>' +
      '<text class="dp-rl" x="' + f1(rx - 10) + '" y="' + f1(ry - 10) + '">|R⟩ reverse</text>' +
      '<line class="dp-drop" x1="0" y1="0" x2="0" y2="0"/>' +
      '<line class="dp-b" x1="' + DP.cx + '" y1="' + DP.cy + '" x2="' + (DP.cx + DP.R) + '" y2="' + DP.cy + '"/>' +
      '<line class="dp-sh" x1="' + DP.cx + '" y1="' + DP.cy + '" x2="0" y2="' + DP.cy + '"/>' +
      '<path class="dp-arc" d=""/><text class="dp-th" x="0" y="0">θ</text>' +
      '<line class="dp-v" x1="' + DP.cx + '" y1="' + DP.cy + '" x2="0" y2="0"/><circle class="dp-tip" r="5"/>' +
      '<circle class="dp-tipb" cx="' + (DP.cx + DP.R) + '" cy="' + DP.cy + '" r="5"/><circle class="dp-o" cx="' + DP.cx + '" cy="' + DP.cy + '" r="3"/>' +
      '<text class="dp-bl" x="' + (DP.cx + DP.R + 8) + '" y="' + (DP.cy + 5) + '">|B⟩</text>' +
      '<text class="dp-vl" x="0" y="0">|ψ⟩</text>' +
      '<text class="dp-shl" x="0" y="' + (DP.cy + 18) + '">⟨B|ψ⟩</text></svg>';
    function chart(cls, title) {
      var x0 = 4, w = 132, slot = w / 9, bw = slot * 0.64, base = 70, s = '';
      for (var i = 0; i < 9; i++) {
        var bx = x0 + i * slot + (slot - bw) / 2;
        s += '<rect class="' + cls + '" x="' + f1(bx) + '" width="' + f1(bw) + '" y="' + base + '" height="0" rx="2"/>' +
          '<text class="lb-d sm" x="' + f1(bx + bw / 2) + '" y="' + (base + 13) + '">' + (i + 1) + '</text>';
      }
      return '<div class="dpc"><p class="dpt">' + title + '</p><svg viewBox="0 0 140 86" aria-hidden="true">' +
        '<line class="ln2" x1="' + x0 + '" y1="' + base + '" x2="' + (x0 + w) + '" y2="' + base + '"/>' + s + '</svg></div>';
    }
    return '<figure class="vis toy qb lbx dpx"><span class="tag">Illustration</span>' + svgs +
      '<p class="ket dk" aria-live="polite"></p>' +
      '<label class="ql" for="dl">Slide to set the ledger’s λ <span class="lw"></span></label>' +
      '<input id="dl" type="range" min="0" max="100" step="1" value="50">' +
      '<div class="lends"><span>reverse</span><span>Benford</span></div>' +
      '<div class="dpcs">' + chart('lb dl-b', 'This ledger') + chart('lb dl-ben', 'Benford') + '</div></figure>';
  };
  function dotToy(el) {
    var r = el.querySelector('#dl'), max = 0.34, H = 62, base = 70;
    function setBars(rects, d) {
      for (var i = 0; i < 9; i++) { var h = Math.max(1, d[i] / max * H); rects[i].setAttribute('y', f1(base - h)); rects[i].setAttribute('height', f1(h)); }
    }
    setBars(el.querySelectorAll('.dl-ben'), BEN);
    function show() {
      var l = r.value / 100, F = trueF(l), c = Math.sqrt(F), th = Math.acos(Math.min(1, c));
      var tx = DP.cx + DP.R * Math.cos(th), ty = DP.cy - DP.R * Math.sin(th), foot = DP.cx + DP.R * c;
      var v = el.querySelector('.dp-v'), tip = el.querySelector('.dp-tip'), dr = el.querySelector('.dp-drop'), sh = el.querySelector('.dp-sh');
      v.setAttribute('x2', f1(tx)); v.setAttribute('y2', f1(ty)); tip.setAttribute('cx', f1(tx)); tip.setAttribute('cy', f1(ty));
      dr.setAttribute('x1', f1(tx)); dr.setAttribute('y1', f1(ty)); dr.setAttribute('x2', f1(tx)); dr.setAttribute('y2', DP.cy);
      sh.setAttribute('x2', f1(foot));
      var ra = 46, arc = el.querySelector('.dp-arc'), thl = el.querySelector('.dp-th');
      arc.setAttribute('d', th < 0.02 ? '' : 'M' + (DP.cx + ra) + ' ' + DP.cy + ' A' + ra + ' ' + ra + ' 0 0 0 ' + f1(DP.cx + ra * Math.cos(th)) + ' ' + f1(DP.cy - ra * Math.sin(th)));
      thl.setAttribute('x', f1(DP.cx + (ra + 10) * Math.cos(th / 2))); thl.setAttribute('y', f1(DP.cy - (ra + 10) * Math.sin(th / 2) + 5));
      thl.style.display = th < 0.08 ? 'none' : '';
      var vl = el.querySelector('.dp-vl'); vl.setAttribute('x', f1(tx + 9)); vl.setAttribute('y', f1(ty + 5));
      el.querySelector('.dp-shl').setAttribute('x', f1(DP.cx + (foot - DP.cx) / 2));
      setBars(el.querySelectorAll('.dl-b'), mixDist(l));
      el.querySelector('.dk').innerHTML = '⟨B|ψ⟩ = <span class="qa">' + c.toFixed(2) + '</span> &nbsp;·&nbsp; <i>F</i> = ⟨B|ψ⟩<sup>2</sup> = <span class="qa">' + F.toFixed(2) + '</span>';
      el.querySelector('.lw').textContent = '· λ = ' + l.toFixed(2);
      r.setAttribute('aria-valuetext', 'lambda ' + l.toFixed(2) + ', overlap F ' + F.toFixed(2));
    }
    r.addEventListener('input', show);
    show();
  }

  /* Lesson 2 toy slot: the ledger as a quantum state (Illustration). Bars are m(d)^2 from amp(λ), the study's mix. */
  TOYS['lambda-bars'] = {
    t: 'A ledger as a quantum state',
    h: '<p>In the circuit, a ledger is a <b>quantum state</b>. Each first digit <i>d</i> gets its own state |<i>d</i>⟩, and the chance of measuring <i>d</i> is that bar’s height. λ mixes the Benford state |B⟩ with the reverse state |R⟩; <i>N</i> rescales the mix so the chances add up to 1. Slide λ and watch the pattern move.</p>',
    vis: function () {
      var x0 = 18, w = 288, slot = w / 9, bw = slot * 0.62, base = 136, s = '';
      for (var i = 0; i < 9; i++) {
        var bx = x0 + i * slot + (slot - bw) / 2;
        s += '<rect class="lb-o" x="' + f1(bx - 2) + '" width="' + f1(bw + 4) + '" y="0" height="0" rx="3"/>' +
          '<rect class="lb" x="' + f1(bx) + '" width="' + f1(bw) + '" y="' + base + '" height="0" rx="3"/>' +
          '<text class="lb-v" x="' + f1(bx + bw / 2) + '" y="0"></text>' +
          '<text class="lb-d" x="' + f1(bx + bw / 2) + '" y="' + (base + 17) + '">' + (i + 1) + '</text>';
      }
      s += '<line class="ln2" x1="' + x0 + '" y1="' + base + '" x2="' + (x0 + w) + '" y2="' + base + '"/>' +
        '<text class="lb-d" x="' + (x0 + w / 2) + '" y="' + (base + 34) + '">first digit <tspan font-style="italic">d</tspan></text>';
      return '<figure class="vis toy qb lbx"><span class="tag">Illustration</span>' +
        '<p class="ket lk" aria-live="polite"></p>' +
        '<p class="bs-cap">|B⟩ = Benford, |R⟩ = reverse. Dashed outlines: pure Benford.</p>' +
        '<svg class="lbs" viewBox="0 0 324 176" role="img" aria-label="Chance of measuring each first digit, 1 to 9">' + s + '</svg>' +
        '<label class="ql" for="lp">Slide to set λ <span class="lw"></span></label>' +
        '<input id="lp" type="range" min="0" max="100" step="1" value="50">' +
        '<div class="lends"><span>reverse</span><span>Benford</span></div></figure>';
    },
    after: function (el) {
      var r = el.querySelector('#lp'), base = 136, H = 104, max = 0.34;
      var bars = el.querySelectorAll('.lb'), outs = el.querySelectorAll('.lb-o'), vals = el.querySelectorAll('.lb-v');
      for (var i = 0; i < 9; i++) {
        var oh = BEN[i] / max * H;
        outs[i].setAttribute('y', f1(base - oh)); outs[i].setAttribute('height', f1(oh));
      }
      function show() {
        var l = r.value / 100, d = mixDist(l);
        for (var i = 0; i < 9; i++) {
          var h = Math.max(1, d[i] / max * H);
          bars[i].setAttribute('y', f1(base - h)); bars[i].setAttribute('height', f1(h));
          vals[i].setAttribute('y', f1(base - h - 5));
          vals[i].textContent = Math.round(d[i] * 100) + '%';
        }
        el.querySelector('.lk').innerHTML = '|ψ⟩ = ( <span class="qa">√' + l.toFixed(2) + '</span>&thinsp;|B⟩ + <span class="qa">√' + (1 - l).toFixed(2) + '</span>&thinsp;|R⟩ ) / <i>N</i>';
        el.querySelector('.lw').textContent = '· λ = ' + l.toFixed(2);
        r.setAttribute('aria-valuetext', 'lambda ' + l.toFixed(2) + '; digit 1: ' + Math.round(d[0] * 100) + '%, digit 9: ' + Math.round(d[8] * 100) + '%');
      }
      r.addEventListener('input', show);
      show();
    }
  };

  /* Lesson 1, card 4: gates on the Bloch sphere (Illustration). State kept as amplitudes a|0> + b|1>;
     each gate is its 2x2 matrix, and the arrow is animated as the matching rotation of the Bloch vector. */
  var GATES = {
    X: { m: [[[0, 0], [1, 0]], [[1, 0], [0, 0]]], ax: [1, 0, 0], ang: Math.PI, d: 'X: a half-turn around the x-axis (through |+⟩). It swaps |0⟩ and |1⟩.' },
    Y: { m: [[[0, 0], [0, -1]], [[0, 1], [0, 0]]], ax: [0, 1, 0], ang: Math.PI, d: 'Y: a half-turn around the y-axis (through |+i⟩).' },
    Z: { m: [[[1, 0], [0, 0]], [[0, 0], [-1, 0]]], ax: [0, 0, 1], ang: Math.PI, d: 'Z: a half-turn around the vertical axis. It flips the phase, not the chances.' },
    H: { m: [[[Math.SQRT1_2, 0], [Math.SQRT1_2, 0]], [[Math.SQRT1_2, 0], [-Math.SQRT1_2, 0]]], ax: [Math.SQRT1_2, 0, Math.SQRT1_2], ang: Math.PI, d: 'H (Hadamard): a half-turn around the diagonal between x and the top. It turns |0⟩ into |+⟩, an even mix.' },
    S: { m: [[[1, 0], [0, 0]], [[0, 0], [0, 1]]], ax: [0, 0, 1], ang: Math.PI / 2, d: 'S: a quarter-turn around the vertical axis. It adds π/2 to the phase.' },
    T: { m: [[[1, 0], [0, 0]], [[0, 0], [Math.SQRT1_2, Math.SQRT1_2]]], ax: [0, 0, 1], ang: Math.PI / 4, d: 'T: an eighth-turn around the vertical axis. It adds π/4 to the phase.' }
  };
  var GS = { cx: 120, cy: 104, R: 72, ca: Math.cos(0.61), sa: Math.sin(0.61), ce: Math.cos(0.31), se: Math.sin(0.31) };
  function gsP(v) {
    var depth = GS.ca * v[0] + GS.sa * v[1];
    return [GS.cx + GS.R * (-GS.sa * v[0] + GS.ca * v[1]), GS.cy - GS.R * (GS.ce * v[2] - GS.se * depth), depth];
  }
  V.gsphere = function () {
    var al = Math.atan2(GS.sa, GS.ca), eq = [[], []];
    for (var i = 0; i <= 72; i++) {
      var t = al - Math.PI / 2 + i / 72 * 2 * Math.PI, q = gsP([Math.cos(t), Math.sin(t), 0]);
      eq[i <= 36 ? 0 : 1].push(q[0].toFixed(1) + ' ' + q[1].toFixed(1));
    }
    eq[1].unshift(eq[0][36]);
    function seg(pts, cls) { return pts.length ? '<path class="' + cls + '" d="M' + pts.join(' L') + '"/>' : ''; }
    function ax(v, cls) { var a = gsP(v), b = gsP([-v[0], -v[1], -v[2]]); return '<line class="' + cls + '" x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '"/>'; }
    function lab(v, t) { var q = gsP(v); return '<text class="bs-l sm" x="' + q[0].toFixed(1) + '" y="' + (q[1] + 5).toFixed(1) + '">' + t + '</text>'; }
    var svgs = '<svg class="bs gs" viewBox="0 0 240 216" role="img" aria-label="Bloch sphere with an arrow showing the qubit state">' +
      '<defs><radialGradient id="gsg" cx="38%" cy="32%" r="75%"><stop offset="0" style="stop-color:var(--surface)"/><stop offset="1" style="stop-color:var(--accent-soft)"/></radialGradient></defs>' +
      '<circle class="bs-o" cx="' + GS.cx + '" cy="' + GS.cy + '" r="' + GS.R + '" style="fill:url(#gsg)"/>' +
      seg(eq[1], 'bs-eb') + ax([1, 0, 0], 'bs-ax') + ax([0, 1, 0], 'bs-ax') + ax([0, 0, 1], 'bs-ax') + seg(eq[0], 'bs-ef') +
      lab([0, 0, 1.2], '|0⟩') + lab([0, 0, -1.25], '|1⟩') + lab([1.32, 0, 0], '|+⟩') + lab([-1.3, 0, 0], '|−⟩') + lab([0, 1.42, 0], '|+i⟩') +
      '<line class="bs-drop" x1="0" y1="0" x2="0" y2="0"/>' +
      '<line class="bs-v" x1="' + GS.cx + '" y1="' + GS.cy + '" x2="0" y2="0"/><circle class="bs-tip" r="5.5"/><circle class="bs-c" cx="' + GS.cx + '" cy="' + GS.cy + '" r="3"/></svg>';
    function gb(g, cls) { return '<button class="tb gb ' + cls + '" type="button" data-g="' + g + '">' + g + '</button>'; }
    return '<figure class="vis toy qb"><span class="tag">Illustration</span>' + svgs +
      '<p class="ket gk" aria-live="polite"></p>' +
      '<div class="pr"><span>Chance of 0</span><div class="qbar"><div class="pf p0"></div></div><b class="pv0"></b></div>' +
      '<div class="pr"><span>Chance of 1</span><div class="qbar"><div class="pf p1"></div></div><b class="pv1"></b></div>' +
      '<p class="tg-h gh">Start from</p><div class="trow n2">' +
      '<button class="tb gb gr" type="button" data-s="0">|0⟩</button><button class="tb gb gr" type="button" data-s="1">|1⟩</button></div>' +
      '<p class="tg-h gh">Apply a gate</p><div class="trow n3">' +
      gb('X', 'gp') + gb('Y', 'gp') + gb('Z', 'gp') + gb('H', 'gh2') + gb('S', 'gph') + gb('T', 'gph') + '</div>' +
      '<p class="gd" aria-live="polite">Tap a gate to see how it turns the arrow.</p>' +
      '<p class="gnote">Overall phase is left out: it changes nothing you can measure.</p></figure>';
  };
  function gateToy(el) {
    var st = [[1, 0], [0, 0]], shown = [0, 0, 1], target = [0, 0, 1], raf = 0;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function mul(m, v) {
      function c(x, y) { return [x[0] * y[0] - x[1] * y[1], x[0] * y[1] + x[1] * y[0]]; }
      function add(x, y) { return [x[0] + y[0], x[1] + y[1]]; }
      return [add(c(m[0][0], v[0]), c(m[0][1], v[1])), add(c(m[1][0], v[0]), c(m[1][1], v[1]))];
    }
    function bloch(v) {
      var a = v[0], b = v[1], re = a[0] * b[0] + a[1] * b[1], im = a[0] * b[1] - a[1] * b[0];
      return [2 * re, 2 * im, a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1]];
    }
    function rot(v, k, t) {
      var c = Math.cos(t), s = Math.sin(t), d = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
      var x = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
      return [0, 1, 2].map(function (i) { return v[i] * c + x[i] * s + k[i] * d * (1 - c); });
    }
    function phaseText(ph) {
      var k = ph / (Math.PI / 4), n = Math.round(k);
      if (Math.abs(k - n) < 1e-6) return ['0', 'π/4', 'π/2', '3π/4', 'π', '5π/4', '3π/2', '7π/4'][((n % 8) + 8) % 8];
      return (ph / Math.PI).toFixed(2) + 'π';
    }
    function drawArrow(v) {
      var q = gsP(v), f = gsP([v[0], v[1], 0]), back = q[2] < -0.02;
      var ln = el.querySelector('.bs-v'), tip = el.querySelector('.bs-tip'), dr = el.querySelector('.bs-drop');
      ln.setAttribute('x2', q[0].toFixed(1)); ln.setAttribute('y2', q[1].toFixed(1));
      tip.setAttribute('cx', q[0].toFixed(1)); tip.setAttribute('cy', q[1].toFixed(1));
      ln.style.opacity = tip.style.opacity = back ? 0.45 : 1;
      dr.setAttribute('x1', q[0].toFixed(1)); dr.setAttribute('y1', q[1].toFixed(1));
      dr.setAttribute('x2', f[0].toFixed(1)); dr.setAttribute('y2', f[1].toFixed(1));
      dr.style.display = Math.abs(v[2]) > 0.97 ? 'none' : '';
    }
    function showText() {
      var a = st[0], b = st[1], p0 = a[0] * a[0] + a[1] * a[1], p1 = Math.max(0, 1 - p0), ph = 0;
      if (p0 > 1e-9 && p1 > 1e-9) { ph = Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]); ph = ((ph % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); if (2 * Math.PI - ph < 1e-9) ph = 0; }
      el.querySelector('.gk').innerHTML = '|ψ⟩ = <span class="qa">√' + p0.toFixed(2) + '</span>&thinsp;|0⟩ + <span class="qa">√' + p1.toFixed(2) + '</span>&thinsp;<i>e</i><sup><i>i</i>' + phaseText(ph) + '</sup>&thinsp;|1⟩';
      el.querySelector('.p0').style.width = (p0 * 100) + '%';
      el.querySelector('.p1').style.width = (p1 * 100) + '%';
      el.querySelector('.pv0').textContent = Math.round(p0 * 100) + '%';
      el.querySelector('.pv1').textContent = Math.round(p1 * 100) + '%';
    }
    function animate(axis, ang) {
      if (raf) { cancelAnimationFrame(raf); raf = 0; shown = target; }
      var from = shown; target = bloch(st);
      if (reduce || !axis) { shown = target; drawArrow(shown); return; }
      var t0 = performance.now(), dur = 280 + 220 * ang / Math.PI;
      (function frame(now) {
        if (!el.isConnected) { raf = 0; return; }
        var u = Math.min(1, (now - t0) / dur), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        shown = u < 1 ? rot(from, axis, ang * e) : target;
        drawArrow(shown);
        raf = u < 1 ? requestAnimationFrame(frame) : 0;
      })(t0);
    }
    el.querySelector('.vis').addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      if (btn.dataset.s) {
        st = btn.dataset.s === '0' ? [[1, 0], [0, 0]] : [[0, 0], [1, 0]];
        el.querySelector('.gd').textContent = 'Starting again from |' + btn.dataset.s + '⟩.';
        showText(); animate(null, 0); return;
      }
      var g = GATES[btn.dataset.g];
      st = mul(g.m, st);
      el.querySelector('.gd').textContent = g.d;
      showText(); animate(g.ax, g.ang);
    });
    showText(); animate(null, 0);
  }

  /* Lesson 1, card 2: Dirac notation with a slider for the chance of measuring 1 (Illustration) */
  V.ket = function () {
    return '<figure class="vis toy qb"><span class="tag">Illustration</span>' +
      '<svg class="bs" viewBox="0 0 220 186" role="img" aria-label="Bloch sphere: an arrow from the centre, pointing up for 0 and down for 1">' +
      '<circle class="bs-o" cx="110" cy="92" r="66"/>' +
      '<path class="bs-eb" d="M44 92 A66 17 0 0 1 176 92"/><path class="bs-ef" d="M44 92 A66 17 0 0 0 176 92"/>' +
      '<line class="bs-ax" x1="110" y1="22" x2="110" y2="162"/>' +
      '<path class="bs-arc" d=""/><text class="bs-th" x="0" y="0">θ</text>' +
      '<line class="bs-v" x1="110" y1="92" x2="110" y2="26"/><circle class="bs-tip" cx="110" cy="26" r="5.5"/><circle class="bs-c" cx="110" cy="92" r="3"/>' +
      '<text class="bs-l" x="110" y="14">|0⟩</text><text class="bs-l" x="110" y="182">|1⟩</text></svg>' +
      '<p class="bs-cap">Bloch sphere: up is |0⟩, down is |1⟩. Without phase, the arrow only swings along this circle.</p>' +
      '<p class="ket" aria-live="polite">|ψ⟩ = <span class="qa"></span>&thinsp;|0⟩ + <span class="qa1"></span>&thinsp;|1⟩</p>' +
      '<div class="pr"><span>Chance of 0</span><div class="qbar"><div class="pf p0"></div></div><b class="pv0"></b></div>' +
      '<div class="pr"><span>Chance of 1</span><div class="qbar"><div class="pf p1"></div></div><b class="pv1"></b></div>' +
      '<label class="ql" for="qp">Slide to set the chance of measuring 1</label>' +
      '<input id="qp" type="range" min="0" max="100" step="1" value="50">' +
      '</figure>';
  };
  function ketToy(el) {
    var r = el.querySelector('#qp');
    function show() {
      var p = r.value / 100, q = 1 - p;
      el.querySelector('.qa').textContent = '√' + q.toFixed(2);
      el.querySelector('.qa1').textContent = '√' + p.toFixed(2);
      el.querySelector('.p0').style.width = (q * 100) + '%';
      el.querySelector('.p1').style.width = (p * 100) + '%';
      el.querySelector('.pv0').textContent = Math.round(q * 100) + '%';
      el.querySelector('.pv1').textContent = Math.round(p * 100) + '%';
      var th = 2 * Math.asin(Math.sqrt(p)), cx = 110, cy = 92, R = 66, ra = 24;
      var tx = cx + R * Math.sin(th), ty = cy - R * Math.cos(th);
      var v = el.querySelector('.bs-v'), tip = el.querySelector('.bs-tip');
      v.setAttribute('x2', tx.toFixed(1)); v.setAttribute('y2', ty.toFixed(1));
      tip.setAttribute('cx', tx.toFixed(1)); tip.setAttribute('cy', ty.toFixed(1));
      el.querySelector('.bs-arc').setAttribute('d', th < 0.05 ? '' : 'M' + cx + ' ' + (cy - ra) + ' A' + ra + ' ' + ra + ' 0 0 1 ' + (cx + ra * Math.sin(th)).toFixed(1) + ' ' + (cy - ra * Math.cos(th)).toFixed(1));
      var thl = el.querySelector('.bs-th'), lr = ra + 12;
      thl.setAttribute('x', (cx + lr * Math.sin(th / 2)).toFixed(1)); thl.setAttribute('y', (cy - lr * Math.cos(th / 2) + 5).toFixed(1));
      thl.style.display = th < 0.25 ? 'none' : '';
      r.setAttribute('aria-valuetext', 'chance of 1: ' + Math.round(p * 100) + '%, chance of 0: ' + Math.round(q * 100) + '%');
    }
    r.addEventListener('input', show);
    show();
  }

  /* Lesson 5 toy: share of 720 runs flagged, with its Wilson 95% interval, typed by hand from
     SAGA/attachments/Output/MIRAGE Tables.md (not computed here).
     λ 0.05, 0.125, 0.17 (non-conforming): Table 1 accuracy and interval (accuracy = share flagged).
     λ 0.19, 0.25, 0.6, 0.9 (conforming): Table 3 FP rate and interval (= share flagged = 100% − Table 1 accuracy).
     Rows follow LAMS; columns Noiseless, H2, Forte; each cell [rate, low, high] in %. */
  var FLAGGED = [
    [['100.0', '99.5', '100.0'], ['100.0', '99.5', '100.0'], ['100.0', '99.5', '100.0']], /* 0.05  T1 */
    [['99.9', '99.2', '100.0'], ['99.9', '99.2', '100.0'], ['100.0', '99.5', '100.0']],   /* 0.125 T1 */
    [['98.2', '96.9', '98.9'], ['98.9', '97.8', '99.4'], ['100.0', '99.5', '100.0']],     /* 0.17  T1 */
    [['2.4', '1.5', '3.7'], ['97.8', '96.4', '98.6'], ['100.0', '99.5', '100.0']],        /* 0.19  T3 */
    [['0.0', '0.0', '0.5'], ['90.0', '87.6', '92.0'], ['100.0', '99.5', '100.0']],        /* 0.25  T3 */
    [['0.0', '0.0', '0.5'], ['0.6', '0.2', '1.4'], ['97.1', '95.6', '98.1']],             /* 0.6   T3 */
    [['0.0', '0.0', '0.5'], ['0.0', '0.0', '0.5'], ['41.0', '37.4', '44.6']]              /* 0.9   T3 */
  ];
  var NOISE = ['Noiseless', 'H2', 'Forte'];
  var MARKS = ['<circle class="mk" cx="6" cy="6" r="4.6"/>', '<rect class="mk" x="1.8" y="1.8" width="8.4" height="8.4"/>', '<path class="mk" d="M6 1 L11 10.6 L1 10.6 Z"/>'];
  TOYS['flag-rate'] = {
    t: 'Try it',
    h: '<p>Pick a ledger (λ) and a noise level. The bar shows how often the audit flagged that ledger in its 720 simulated runs.</p>',
    vis: function () {
      function lb(i) { return '<button class="tb" type="button" data-l="' + i + '" aria-pressed="false">' + LAMS[i] + '</button>'; }
      function nb(k) {
        return '<button class="tb tn n' + k + '" type="button" data-n="' + k + '" aria-pressed="false">' +
          '<svg viewBox="0 0 12 12" aria-hidden="true">' + MARKS[k] + '</svg>' + NOISE[k] + '</button>';
      }
      return '<figure class="vis toy"><span class="tag sim">Simulation</span>' +
        '<p class="tg-h" id="tg-bad"><i>λ</i> · <span class="tFl">should be flagged</span></p>' +
        '<div class="trow" role="group" aria-labelledby="tg-bad">' + lb(0) + lb(1) + lb(2) + '</div>' +
        '<p class="tg-h" id="tg-ok"><i>λ</i> · <span class="tOk">should pass</span></p>' +
        '<div class="trow" role="group" aria-labelledby="tg-ok">' + lb(3) + lb(4) + lb(5) + lb(6) + '</div>' +
        '<p class="tg-h" id="tg-n">Noise</p>' +
        '<div class="trow n3" role="group" aria-labelledby="tg-n">' + nb(0) + nb(1) + nb(2) + '</div>' +
        '<div class="tout" aria-live="polite">' +
        '<p class="tr">Flagged in <b class="tv-rate"></b> of 720 runs</p>' +
        '<div class="tbar" aria-hidden="true"><div class="tfill"></div><div class="tci"></div></div>' +
        '<p class="tci-t"></p><p class="tvd"></p></div></figure>';
    },
    after: function (el) {
      var sel = { l: 3, n: 1 }; /* λ 0.19 at H2 */
      var lbs = el.querySelectorAll('.tb[data-l]'), nbs = el.querySelectorAll('.tb[data-n]');
      function show() {
        var c = FLAGGED[sel.l][sel.n], bad = sel.l < 3, i;
        for (i = 0; i < lbs.length; i++) lbs[i].setAttribute('aria-pressed', String(i === sel.l));
        for (i = 0; i < nbs.length; i++) nbs[i].setAttribute('aria-pressed', String(i === sel.n));
        el.querySelector('.tv-rate').textContent = c[0] + '%';
        var fill = el.querySelector('.tfill'), ci = el.querySelector('.tci');
        fill.style.width = c[0] + '%';
        fill.style.background = 'var(--c' + sel.n + ')';
        ci.style.left = c[1] + '%';
        ci.style.right = (100 - parseFloat(c[2])).toFixed(1) + '%';
        el.querySelector('.tci-t').innerHTML = 'Wilson 95%: <span class="nw">' + c[1] + '%–' + c[2] + '%</span>';
        var v = el.querySelector('.tvd');
        v.className = 'tvd ' + (bad ? 'ok' : 'fl');
        v.textContent = bad ? '✓ Correct: this ledger should be flagged.' : 'Clean ledger: each flag is a false accusation.';
      }
      el.querySelector('.toy').addEventListener('click', function (e) {
        var b = e.target.closest('.tb');
        if (!b) return;
        if (b.hasAttribute('data-l')) sel.l = +b.getAttribute('data-l');
        else sel.n = +b.getAttribute('data-n');
        show();
      });
      show();
    }
  };

  /* ---------------- Lessons ----------------
     Each lesson keeps one marked toy slot ({ toy: ... }) for stages 2-3.
     Toy slots are skipped by the player until the toy exists. */
  var LESSONS = [
    {
      title: 'Quantum computation and noise', time: 'about 5 min',
      cover: 'What a qubit is, how computing can be blind, and that real hardware makes errors.',
      cards: [
        { t: 'A qubit', vis: V.qubit,
          h: '<p>An ordinary bit is either 0 or 1. A <b>qubit</b> can be in a <b>superposition</b>: a mix of 0 and 1, with weights that set how likely each one is. When you measure it, you get a single 0 or 1.</p>' },
        { t: 'Writing a qubit down', vis: V.ket, after: ketToy,
          h: '<p>Physicists write a qubit’s state in <b>Dirac notation</b>: <span class="nw ketx">|ψ⟩ = <i>a</i>|0⟩ + <i>b</i>|1⟩</span>. |0⟩ and |1⟩ are the two possible results; <i>a</i> and <i>b</i> are <b>amplitudes</b>. The squared size of an amplitude, |<i>a</i>|², gives the chance of that result, so the two chances add up to 1. Slide to change the mix.</p>' +
            '<p>Lesson 2 mixes Benford’s digit pattern with its reverse in a similar way, using a number called λ.</p>' },
        { t: 'Gates change it', vis: V.gates,
          h: '<p>A quantum program is a chain of <b>gates</b>. Each gate turns the qubit’s state, a bit like rotating an arrow. A calculation uses many gates in a row.</p>' },
        { t: 'Gates on the Bloch sphere', vis: V.gsphere, after: gateToy, top: true,
          h: '<p>Each gate turns the arrow. X, Y and Z are half-turns around their axes, and H turns |0⟩ into |+⟩, an even mix. Now the <b>phase</b> <i>φ</i> in <span class="nw ketx"><i>e</i><sup><i>iφ</i></sup></span> matters: it sets which way the arrow points around the vertical axis. The phase gates S and T turn it around the vertical axis, changing the phase but not the chances.</p>' },
        { t: 'Computing blind', vis: V.blind,
          h: '<p><b>Blind computation</b> lets you run a calculation on someone else’s quantum computer without that computer seeing your data. It does the work, but cannot learn your data or the answer, only roughly how big the job is.</p>' },
        { t: 'Real hardware makes errors', vis: V.noise,
          h: '<p>On real machines, every gate has a small chance of going wrong. The chance at each gate is small, but over a long chain of gates the errors add up and blur the result.</p>' },
        { t: 'Two error rates', vis: V.rates,
          h: '<p>The study uses two published error rates for <b>two-qubit gates</b>: <b>H2</b> at ' + e3('1.84') + ' and <b>Forte</b> at ' + e3('4.64') + '. Forte’s rate is higher, so it is the noisier of the two.</p>' },
        { toy: 'noise-slider' }
      ],
      check: {
        q: 'More noise makes results:',
        opts: [{ t: 'More reliable' }, { t: 'Less reliable', ok: true }],
        hint: 'Think about what happens when more gates go wrong.',
        yes: 'More gate errors mean more chances to blur the result.'
      }
    },
    {
      title: 'Benford’s Law', time: 'about 3 min',
      cover: 'The first-digit pattern that auditors use as a screen for manipulated figures.',
      cards: [
        { t: 'First digits', vis: V.digits,
          h: '<p>Take a set of financial records and look at the first digit of each amount: 4,082 starts with 4, 17 starts with 1. Which first digit would you expect most often?</p>' },
        { t: 'Small digits lead', vis: function () { return V.benford(false); },
          h: '<p>In natural financial data, small first digits are far more common than large ones. <b>Benford’s Law</b> gives the chance that digit <i>d</i> comes first: <span class="nw">log<sub>10</sub>(1 + 1/<i>d</i>)</span>.</p>' },
        { t: '1 leads about 30% of the time', vis: function () { return V.benford(true); },
          h: '<p>By that formula, 1 is the first digit about 30% of the time, and 9 is first less than 5% of the time.</p>' },
        { t: 'A screen for auditors', vis: V.screen,
          h: '<p>Auditors use Benford’s Law as a screen for manipulated figures: a ledger whose first digits stray far from the pattern is worth a closer look.</p>' },
        { t: 'Mixing with λ', vis: V.mix,
          h: '<p>To test the audit, the study builds ledgers that mix Benford with its reverse, where 9 leads most often. The mix is set by <b>λ</b>: the higher λ, the closer to Benford.</p>' },
        { toy: 'lambda-bars' }
      ],
      check: {
        q: 'Which ledger looks natural?',
        opts: [
          { t: 'Ledger A', mini: REV, aria: 'Ledger A: bars rise from digit 1 to digit 9' },
          { t: 'Ledger B', mini: BEN, aria: 'Ledger B: bars fall from digit 1 to digit 9', ok: true }
        ],
        hint: 'In natural data, small first digits like 1 are the most common.',
        yes: 'Ledger B follows Benford: 1 leads most often, 9 least.'
      }
    },
    {
      title: 'CSWAP', time: 'about 2 min',
      cover: 'How a quantum test measures how much two digit patterns overlap.',
      cards: [
        { t: 'Into qubits', vis: V.encode,
          h: '<p>First, the ledger’s digit pattern, the shares of first digits 1 to 9, is encoded in <b>4 qubits</b>.</p>' },
        { t: 'A side-by-side test', vis: V.cswap,
          h: '<p>A <b>controlled-SWAP test</b> (CSWAP) puts the ledger’s pattern beside the Benford pattern and checks how much the two overlap.</p>' },
        { t: 'Overlap as a dot product', vis: V.dot, after: dotToy,
          h: '<p>Think of each digit pattern as an arrow: a quantum state. The test asks how well the ledger’s arrow |ψ⟩ lines up with Benford’s arrow |B⟩. Their <b>dot product</b> ⟨B|ψ⟩ is the length of one arrow’s shadow on the other, and the overlap is its square, <span class="nw"><i>F</i> = ⟨B|ψ⟩<sup>2</sup></span>. Slide λ toward Benford and the arrows close up.</p>' },
        { t: 'The overlap, F', vis: V.meter,
          h: '<p>The result is the overlap, <b><i>F</i></b>. <span class="nw"><i>F</i> = 1</span> means the two patterns are identical. The more the ledger differs from Benford, the lower <i>F</i> gets.</p>' },
        { t: 'Close to Benford, close to 1', vis: V.meter2,
          h: '<p>So a high-λ ledger, close to Benford, has <i>F</i> near 1, and a low-λ ledger has a lower <i>F</i>. One number now sums up the whole ledger.</p>' }
      ],
      check: {
        q: 'Two identical patterns overlap:',
        opts: [{ t: '0' }, { t: '0.5' }, { t: '1', ok: true }],
        hint: 'F measures how alike two patterns are. What would a perfect match score?',
        yes: 'Identical patterns give <span class="nw"><i>F</i> = 1</span>.'
      }
    },
    {
      title: 'IQAE', time: 'about 3 min',
      cover: 'How the audit estimates that overlap and decides: pass or flag.',
      cards: [
        { t: 'Estimating the overlap', vis: V.repeat,
          h: '<p>Measuring gives only a 0 or a 1 each time, never <i>F</i> itself. <b>Iterative Quantum Amplitude Estimation</b> (IQAE) runs the circuit many times, in rounds that add amplifying steps, and turns the counts into an estimate called ' + FH + ' (“f-hat”).</p>' },
        { t: 'Narrowing in', vis: V.narrow,
          h: '<p>Each round gives a <b>confidence interval</b>: a range that should contain the true value. Round by round, IQAE narrows that range.</p>' },
        { t: 'Grover steps and ε', vis: V.grover, after: groverToy,
          h: '<p>In each round, IQAE applies <b>Grover steps</b>. Each step turns the state by 2θ, where θ is set by the overlap, so after <i>k</i> steps a small difference in θ has grown <span class="nw">2<i>k</i> + 1</span> times. Each round’s circuit is measured 1,024 times, so a round with <i>k</i> steps costs <span class="nw">1,024 × <i>k</i></span> oracle queries. More steps give a narrower interval, until it fits inside ε.</p>' },
        { t: 'How narrow, how sure', vis: V.eps,
          h: '<p>Two settings control it. <span class="nw">ε = 0.01</span> is the precision it aims for. <span class="nw">α = 0.05</span> is the largest chance it accepts that its final interval misses the true value.</p>' },
        { t: 'The verdict', vis: V.decide,
          h: '<p>Then the audit decides. If ' + FH + ' is at least ' + TAU + ', the ledger <b>passes</b>. Below τ, it is <b>flagged</b> as not following Benford’s Law.</p>' },
        { toy: 'iqae-rounds' }
      ],
      check: {
        q: FH + ' is above τ. The ledger is:',
        opts: [{ t: 'Passed', ok: true }, { t: 'Flagged' }],
        hint: 'Above τ means close enough to Benford.',
        yes: 'At or above τ, the ledger passes.'
      }
    },
    {
      title: 'Tie back to noise', time: 'about 3 min',
      cover: 'What happens to the audit’s verdicts when noise is added.',
      cards: [
        { t: 'The experiment', vis: V.grid,
          h: '<p>The study tried 7 values of λ at three noise levels: Noiseless, H2 and Forte. Every case was run 720 times, for <b>15,120 simulated runs</b>.</p>' },
        { t: 'Which should pass', vis: V.lambda,
          h: '<p>Three ledgers are non-conforming and should be flagged: λ 0.05, 0.125 and 0.17. Four are conforming and should pass: λ 0.19, 0.25, 0.6 and 0.9.</p>' },
        { t: 'Noise pulls ' + FH + ' down', vis: V.drop,
          h: '<p>Noise drags ' + FH + ' below the true overlap, further at Forte than at H2. When a clean ledger’s ' + FH + ' falls under τ, it gets flagged: a <b>false accusation</b>.</p>' },
        { t: 'Clean ledgers get flagged', vis: V.fp,
          h: '<p>At H2, the clean ledger λ 0.19 was flagged in 97.8% of its 720 runs, and λ 0.25 in 90.0%. At Forte, even λ 0.9, the closest to Benford, was flagged in 41.0%.</p>' },
        { t: 'Bad ledgers are still caught', vis: V.tp,
          h: '<p>The non-conforming ledgers were already below τ. Noise only pushes them lower, so they are still caught: at Forte, all three were flagged in 100.0% of runs.</p>' },
        { toy: 'flag-rate' }
      ],
      check: {
        q: 'Noise makes the audit mostly:',
        opts: [{ t: 'Miss bad ledgers' }, { t: 'Accuse clean ones', ok: true }],
        hint: 'Look again at which ledgers noise pushed below τ.',
        yes: 'Noise flags clean ledgers, while bad ones are still caught.'
      }
    },
    {
      title: 'The findings', time: 'about 4 min',
      cover: 'Every simulated run on one chart, and what the study concludes.',
      cards: [
        chartCard('Every run on one chart',
          '<p>The line with diamonds is the true overlap <i>F</i> at each λ; the dashed line is ' + TAU + '. Above τ passes, below is flagged. Next come the runs: one dot per run’s ' + FH + ', 720 per λ at each noise level.</p>', 0),
        chartCard('Noiseless: on target',
          '<p>Without noise (<b class="k0">blue</b>), the runs sit right on the true value. Almost every run gets the right verdict. Tap Noiseless, H2 or Forte to show or hide a layer.</p>', 1),
        chartCard('H2: falling into bands',
          '<p>At H2 (<b class="k1">orange</b>), the runs fall below the true value and cluster into bands. The two clean ledgers nearest τ, λ 0.19 and 0.25, mostly drop beneath it.</p>', 2),
        chartCard('Forte: further still',
          '<p>At Forte (<b class="k2">green</b>), the runs fall further. Clean ledgers at λ 0.19, 0.25 and 0.6 land almost entirely below τ, and even λ 0.9 is flagged in 41.0% of runs.</p>', 3),
        { t: 'All runs pooled', vis: V.pr,
          h: '<p>Pooling all 7 λ: <b>precision</b>, the share of flags that were right, falls from 99.2% to 61.3% to 47.0%. <b>Recall</b>, the share of bad ledgers caught, stays high: 99.4%, 99.6%, 100.0%.</p>' },
        { t: 'What it means',
          h: '<p>Three conclusions from the simulation:</p><ol class="conc">' +
            '<li>Noise makes the audit fail by accusing clean records, not by missing bad ones.</li>' +
            '<li>The noise level decides how far it fails: at H2 only the conforming cases nearest τ break; at Forte all four do.</li>' +
            '<li>A blind audit and a correct audit are different things: the security proof guarantees only the first.</li></ol>' +
            '<div class="limits"><b>Limits</b>Simulation only (Qiskit), depolarizing gate noise plus readout error, synthetic data. No real hardware runs.</div>' }
      ]
    }
  ];

  /* ---------------- DOM ---------------- */
  var $ = function (id) { return document.getElementById(id); };
  var roadEl = $('roadmap'), lessonEl = $('lesson'), lbody = $('lbody'), lnext = $('lnext'), lback = $('lback');
  var sheet = $('sheet');
  var navFlag = false, skipGranted = false, savedY = 0;

  function nextUp() {
    for (var n = 1; n <= 6; n++) if (isOpen(n) && !isDone(n)) return n;
    return 0;
  }

  function renderRoad() {
    var nx = nextUp();
    for (var n = 1; n <= 6; n++) {
      var L = LESSONS[n - 1];
      var stop = document.querySelector('.stop[data-n="' + n + '"]');
      var node = stop.querySelector('.node');
      var st = isDone(n) ? 'done' : (isOpen(n) ? 'open' : 'locked');
      node.className = 'node ' + st + (n === nx ? ' next' : '');
      node.querySelector('.badge').innerHTML = st === 'done' ? ICON.tick : (st === 'locked' ? ICON.lock : '');
      node.setAttribute('aria-label', 'Lesson ' + n + ', ' + L.title + ', ' +
        (st === 'done' ? 'completed' : st === 'locked' ? 'locked' : (n === nx ? 'up next' : 'open')));
      stop.classList.toggle('locked', st === 'locked');
      stop.querySelector('.m').innerHTML = (n === nx ? '<span class="up">Up next</span> · ' : '') + L.time;
    }
    var segs = document.querySelectorAll('.road-path .seg');
    for (var i = 0; i < segs.length; i++) segs[i].classList.toggle('on', isDone(i + 1));
  }

  function showRoadmap() {
    var wasLesson = !lessonEl.hidden;
    dropChart(); dropToy();
    lessonEl.hidden = true;
    roadEl.hidden = false;
    document.title = 'MIRAGE';
    renderRoad();
    if (wasLesson) window.scrollTo(0, savedY);
    if (justDone) {
      var n = justDone < 6 ? justDone + 1 : 6;
      justDone = 0;
      var node = document.querySelector('.node[data-n="' + n + '"]');
      if (node) {
        node.classList.add('pop');
        setTimeout(function () { node.classList.remove('pop'); }, 700);
        var r = node.getBoundingClientRect();
        if (r.top < 60 || r.bottom > window.innerHeight - 40) {
          window.scrollTo(0, Math.max(0, window.scrollY + r.top - window.innerHeight / 2 + 34));
        }
        try { node.focus({ preventScroll: true }); } catch (e) { node.focus(); }
      }
    }
  }

  /* ---------------- Node sheet ---------------- */
  var sheetTimer = 0, sheetFrom = null;
  function openSheet(n) {
    var L = LESSONS[n - 1];
    clearTimeout(sheetTimer);
    sheetFrom = document.querySelector('.node[data-n="' + n + '"]');
    $('snum').textContent = 'Lesson ' + n;
    $('stitle').textContent = L.title;
    $('scover').textContent = L.cover;
    $('stime').textContent = L.time;
    var act = $('sact');
    if (isOpen(n)) {
      act.innerHTML = '<button class="btn primary wide" type="button" data-start="' + n + '">' + (isDone(n) ? 'Review' : 'Start') + ' ' + ICON.arrow + '</button>';
    } else {
      act.innerHTML = '<p class="locked-note">' + ICON.lock + 'Finish lesson ' + (n - 1) + ' to unlock.</p>' +
        (n === 6 ? '<div class="stack"><p class="or">or</p><button class="btn soft wide" type="button" data-skip>Skip to findings ' + ICON.arrow + '</button></div>' : '');
    }
    sheet.hidden = false;
    void sheet.offsetWidth;
    sheet.classList.add('open');
    var first = act.querySelector('button') || sheet.querySelector('.sclose');
    try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); }
  }
  function closeSheet(instant) {
    if (sheet.hidden) return;
    sheet.classList.remove('open');
    clearTimeout(sheetTimer);
    if (instant) sheet.hidden = true;
    else sheetTimer = setTimeout(function () { sheet.hidden = true; }, 260);
    if (!instant && sheetFrom && !roadEl.hidden) {
      try { sheetFrom.focus({ preventScroll: true }); } catch (e) { sheetFrom.focus(); }
    }
  }
  sheet.addEventListener('click', function (e) {
    var t = e.target.closest('[data-close],[data-start],[data-skip]');
    if (!t) return;
    if (t.hasAttribute('data-close')) closeSheet();
    else if (t.hasAttribute('data-start')) go(+t.getAttribute('data-start'));
    else skip();
  });
  sheet.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    var f = sheet.querySelectorAll('button');
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  $('road').addEventListener('click', function (e) {
    var node = e.target.closest('.node');
    if (node) openSheet(+node.getAttribute('data-n'));
  });

  function go(n) {
    closeSheet(true);
    savedY = window.scrollY;
    navFlag = true;
    location.hash = '#/lesson/' + n;
  }
  function skip() { skipGranted = true; go(6); }
  $('skip').addEventListener('click', skip);

  /* ---------------- Lesson player ---------------- */
  var P = null;
  function openLesson(n, fromRoad) {
    var L = LESSONS[n - 1];
    var steps = L.cards
      .filter(function (c) { return !c.toy || TOYS[c.toy]; })
      .map(function (c) { return c.toy ? TOYS[c.toy] : c; });
    if (L.check) steps = steps.concat([{ check: L.check }]);
    P = { n: n, L: L, steps: steps, idx: 0, solved: false, fromRoad: fromRoad };
    if (n === 6) chartScript();
    roadEl.hidden = true;
    lessonEl.hidden = false;
    document.title = L.title.replace(/’/g, '\'') + ' · MIRAGE';
    $('ltitle').innerHTML = '<span class="lnum" aria-hidden="true">' + n + '</span>' + L.title + '<span class="sr"> (lesson ' + n + ')</span>';
    var pb = '';
    for (var i = 0; i < steps.length; i++) pb += '<span></span>';
    $('pbar').innerHTML = pb;
    renderStep('fwd');
  }

  function renderStep(dir) {
    var s = P.steps[P.idx], el = document.createElement('article');
    dropChart(); dropToy();
    el.className = 'card ' + dir;
    if (s.check) {
      var c = s.check;
      var h = '<p class="eyebrow">Quick check</p><h2 tabindex="-1">' + c.q + '</h2><div class="answers" role="group" aria-label="Answers">';
      c.opts.forEach(function (o, k) {
        var inner = o.mini ? '<svg class="sv mini" viewBox="0 0 120 64" aria-hidden="true">' + bars(6, 58, 108, 50, o.mini, { cls: 'fA', base: true }) + '</svg>' : '';
        h += '<button class="ans" type="button" data-k="' + k + '"' + (o.aria ? ' aria-label="' + esc(o.aria) + '"' : '') + '>' +
          '<span class="mk" aria-hidden="true">' + String.fromCharCode(65 + k) + '</span>' + inner + '<span class="albl">' + o.t + '</span></button>';
      });
      h += '</div><p class="fb" aria-live="polite"></p>';
      el.innerHTML = h;
      el.querySelector('.answers').addEventListener('click', function (e) {
        var b = e.target.closest('.ans');
        if (!b || b.disabled) return;
        answer(el, c, b);
      });
    } else {
      var hd = '<h2 tabindex="-1">' + s.t + '</h2>', vis = s.vis ? s.vis() : '';
      el.innerHTML = s.top ? hd + vis + s.h : vis + hd + s.h;
    }
    lbody.innerHTML = '';
    lbody.appendChild(el);
    if (s.after) s.after(el);
    updateNav();
    window.scrollTo(0, 0);
    var h2 = el.querySelector('h2');
    try { h2.focus({ preventScroll: true }); } catch (e) { h2.focus(); }
  }

  function updateNav() {
    var s = P.steps[P.idx], N = P.steps.length;
    $('lcount').textContent = (P.idx + 1) + '/' + N;
    $('lcount').setAttribute('aria-label', 'Step ' + (P.idx + 1) + ' of ' + N);
    var segs = $('pbar').children;
    for (var i = 0; i < segs.length; i++) segs[i].classList.toggle('on', i <= P.idx);
    lback.classList.toggle('gone', P.idx === 0);
    lback.disabled = P.idx === 0;
    var last = P.idx === N - 1;
    if (s.check) {
      lnext.classList.toggle('gone', !P.solved);
      lnext.disabled = !P.solved;
      lnext.textContent = 'Back to the roadmap';
    } else {
      lnext.classList.remove('gone');
      lnext.disabled = false;
      lnext.textContent = (last && P.n === 6) ? 'Back to the roadmap' : 'Continue';
    }
  }

  function answer(el, c, b) {
    var o = c.opts[+b.getAttribute('data-k')], fb = el.querySelector('.fb');
    fb.classList.remove('show'); void fb.offsetWidth; fb.classList.add('show');
    if (o.ok) {
      b.classList.add('right');
      b.querySelector('.mk').innerHTML = '✓';
      var all = el.querySelectorAll('.ans');
      for (var i = 0; i < all.length; i++) all[i].disabled = true;
      fb.innerHTML = '<span class="yes">✓ Correct.</span> ' + c.yes;
      P.solved = true;
      markDone(P.n);
      updateNav();
      try { lnext.focus({ preventScroll: true }); } catch (e) { lnext.focus(); }
    } else {
      b.classList.remove('wrong'); void b.offsetWidth;
      b.classList.add('wrong');
      b.disabled = true;
      fb.innerHTML = '<span class="hint">Not quite.</span> ' + c.hint + ' Try again.';
    }
  }

  lnext.addEventListener('click', function () {
    if (!P) return;
    var s = P.steps[P.idx];
    if (s.check) { if (P.solved) closeLesson(); return; }
    if (P.idx === P.steps.length - 1) { if (P.n === 6) markDone(6); closeLesson(); return; }
    P.idx++;
    renderStep('fwd');
  });
  lback.addEventListener('click', function () {
    if (!P || P.idx === 0) return;
    P.idx--;
    P.solved = false;
    renderStep('bwd');
  });
  $('lclose').addEventListener('click', closeLesson);

  function closeLesson() {
    var from = P && P.fromRoad;
    P = null;
    if (from) history.back();
    else location.replace('#/');
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !sheet.hidden) closeSheet();
  });

  /* ---------------- Router ---------------- */
  function setHashQuiet(h) {
    try { history.replaceState(null, '', h); } catch (e) { /* ignore */ }
  }
  function route() {
    var m = /^#\/lesson\/([1-6])$/.exec(location.hash);
    var from = navFlag;
    navFlag = false;
    closeSheet(true);
    if (m) {
      var n = +m[1];
      if (isOpen(n) || (n === 6 && skipGranted)) { openLesson(n, from); return; }
      setHashQuiet('#/');
      P = null;
      showRoadmap();
      openSheet(n);
      return;
    }
    if (location.hash && location.hash !== '#/') setHashQuiet('#/');
    P = null;
    showRoadmap();
  }

  loadProgress();
  window.addEventListener('hashchange', route);
  route();
})();
