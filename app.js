/* MIRAGE demo, stage 1. Plain JS, no libraries, nothing sent anywhere.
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

  /* Lesson 6 chart (stage 1: the static Chart 1 image; created only when lesson 6 renders) */
  var CHART_ALT = 'Chart 1, three panels (Noiseless, H2, Forte): each run’s f-hat plotted against lambda, with the true F line and the dashed line tau = 0.8487. Noiseless runs sit on the true F; H2 runs fall below it in bands; Forte runs fall further.';
  function chartFig(focus) {
    var key =
      '<div class="ckey">' +
      '<span><svg viewBox="0 0 18 12" aria-hidden="true"><circle cx="9" cy="6" r="4.5" fill="#2a76d2"/></svg>Noiseless</span>' +
      '<span><svg viewBox="0 0 18 12" aria-hidden="true"><rect x="4.5" y="1.5" width="9" height="9" fill="#e0632e"/></svg>H2</span>' +
      '<span><svg viewBox="0 0 18 12" aria-hidden="true"><path d="M9 1 L14 11 L4 11 Z" fill="#13a37a"/></svg>Forte</span></div>' +
      '<div class="ckey">' +
      '<span><svg viewBox="0 0 18 12" aria-hidden="true"><line x1="1" y1="6" x2="17" y2="6" stroke="currentColor" stroke-width="2.5"/></svg>true <i>F</i></span>' +
      '<span><svg viewBox="0 0 18 12" aria-hidden="true"><line x1="1" y1="6" x2="17" y2="6" stroke="currentColor" stroke-width="1.6" stroke-dasharray="4 3"/></svg>τ = 0.8487</span></div>';
    return '<figure class="vis chart">' +
      '<span class="tag sim">Simulation</span>' +
      '<button class="chart-btn" type="button" aria-label="Open Chart 1 full size">' +
      '<span class="chart-box" style="display:block"><img src="chart-1.png" width="2600" height="919" decoding="async" alt="' + esc(CHART_ALT) + '">' +
      '<span class="ph">Loading chart…</span>' +
      '<span class="pane p1"></span><span class="pane p2"></span><span class="pane p3"></span></span></button>' +
      key +
      '<p class="zoom-hint">Tap the chart to see it full size.</p>' +
      '</figure>';
  }
  function setupChart(el, focus) {
    var box = el.querySelector('.chart-box'), img = box.querySelector('img'), ph = box.querySelector('.ph');
    function ready() { box.classList.add('ready'); }
    if (img.complete && img.naturalWidth) ready();
    else {
      img.addEventListener('load', ready);
      img.addEventListener('error', function () { ph.textContent = 'The chart did not load. Check your connection and try again.'; });
    }
    var panes = box.querySelectorAll('.pane');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        for (var i = 0; i < panes.length; i++) panes[i].classList.toggle('dim', !!focus && i + 1 !== focus);
      });
    });
    el.querySelector('.chart-btn').addEventListener('click', openViewer);
  }
  function chartCard(t, h, focus) {
    return { t: t, h: h, vis: function () { return chartFig(focus); }, after: function (el) { setupChart(el, focus); } };
  }

  /* ---------------- Lessons ----------------
     Each lesson keeps one marked toy slot ({ toy: ... }) for stages 2-3.
     Toy slots are skipped by the player until the toy exists. */
  var LESSONS = [
    {
      title: 'Quantum computation and noise', time: 'about 2 min',
      cover: 'What a qubit is, how computing can be blind, and that real hardware makes errors.',
      cards: [
        { t: 'A qubit', vis: V.qubit,
          h: '<p>An ordinary bit is either 0 or 1. A <b>qubit</b> can be in a <b>superposition</b>: a mix of 0 and 1, with weights that set how likely each one is. When you measure it, you get a single 0 or 1.</p>' },
        { t: 'Gates change it', vis: V.gates,
          h: '<p>A quantum program is a chain of <b>gates</b>. Each gate turns the qubit’s state, a bit like rotating an arrow. A calculation uses many gates in a row.</p>' },
        { t: 'Computing blind', vis: V.blind,
          h: '<p><b>Blind computation</b> lets you run a calculation on someone else’s quantum computer without that computer seeing your data. It does the work, but cannot learn your data or the answer, only roughly how big the job is.</p>' },
        { t: 'Real hardware makes errors', vis: V.noise,
          h: '<p>On real machines, every gate has a small chance of going wrong. The chance at each gate is small, but over a long chain of gates the errors add up and blur the result.</p>' },
        { t: 'Two error rates', vis: V.rates,
          h: '<p>The study uses two published error rates for <b>two-qubit gates</b>: <b>H2</b> at ' + e3('1.84') + ' and <b>Forte</b> at ' + e3('4.64') + '. Forte’s rate is higher, so it is the noisier of the two.</p>' },
        { toy: 'noise-slider' } /* stage 3 toy slot */
      ],
      check: {
        q: 'More noise makes results:',
        opts: [{ t: 'More reliable' }, { t: 'Less reliable', ok: true }],
        hint: 'Think about what happens when more gates go wrong.',
        yes: 'More gate errors mean more chances to blur the result.'
      }
    },
    {
      title: 'Benford’s Law', time: 'about 2 min',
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
        { toy: 'lambda-bars' } /* stage 3 toy slot */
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
        { t: 'The overlap, F', vis: V.meter,
          h: '<p>The result is the overlap, <b><i>F</i></b>. <span class="nw"><i>F</i> = 1</span> means the two patterns are identical. The more the ledger differs from Benford, the lower <i>F</i> gets.</p>' },
        { t: 'Close to Benford, close to 1', vis: V.meter2,
          h: '<p>So a high-λ ledger, close to Benford, has <i>F</i> near 1, and a low-λ ledger has a lower <i>F</i>. One number now sums up the whole ledger.</p>' },
        { toy: 'overlap-meter' } /* stage 3 toy slot */
      ],
      check: {
        q: 'Two identical patterns overlap:',
        opts: [{ t: '0' }, { t: '0.5' }, { t: '1', ok: true }],
        hint: 'F measures how alike two patterns are. What would a perfect match score?',
        yes: 'Identical patterns give <span class="nw"><i>F</i> = 1</span>.'
      }
    },
    {
      title: 'IQAE', time: 'about 2 min',
      cover: 'How the audit estimates that overlap and decides: pass or flag.',
      cards: [
        { t: 'Estimating the overlap', vis: V.repeat,
          h: '<p>Measuring gives only a 0 or a 1 each time, never <i>F</i> itself. <b>Iterative Quantum Amplitude Estimation</b> (IQAE) runs the circuit many times, in rounds that add amplifying steps, and turns the counts into an estimate called ' + FH + ' (“f-hat”).</p>' },
        { t: 'Narrowing in', vis: V.narrow,
          h: '<p>Each round gives a <b>confidence interval</b>: a range that should contain the true value. Round by round, IQAE narrows that range.</p>' },
        { t: 'How narrow, how sure', vis: V.eps,
          h: '<p>Two settings control it. <span class="nw">ε = 0.01</span> is the precision it aims for. <span class="nw">α = 0.05</span> is the largest chance it accepts that its final interval misses the true value.</p>' },
        { t: 'The verdict', vis: V.decide,
          h: '<p>Then the audit decides. If ' + FH + ' is at least ' + TAU + ', the ledger <b>passes</b>. Below τ, it is <b>flagged</b> as not following Benford’s Law.</p>' },
        { toy: 'iqae-rounds' } /* stage 3 toy slot */
      ],
      check: {
        q: FH + ' is above τ. The ledger is:',
        opts: [{ t: 'Passed', ok: true }, { t: 'Flagged' }],
        hint: 'Above τ means close enough to Benford.',
        yes: 'At or above τ, the ledger passes.'
      }
    },
    {
      title: 'Tie back to noise', time: 'about 2 min',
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
        { toy: 'flag-rate' } /* stage 2 toy slot */
      ],
      check: {
        q: 'Noise makes the audit mostly:',
        opts: [{ t: 'Miss bad ledgers' }, { t: 'Accuse clean ones', ok: true }],
        hint: 'Look again at which ledgers noise pushed below τ.',
        yes: 'Noise flags clean ledgers, while bad ones are still caught.'
      }
    },
    {
      title: 'The findings', time: 'about 3 min',
      cover: 'Every simulated run on one chart, and what the study concludes.',
      cards: [
        chartCard('Every run on one chart',
          '<p>Each dot is one simulated run’s ' + FH + ': 720 per λ in each panel. The dark line is the true overlap <i>F</i>; the dashed line is ' + TAU + '. Above τ passes, below is flagged.</p>', 0),
        chartCard('Noiseless: on target',
          '<p>Without noise (<b class="k0">blue</b>), the runs sit right on the true value. Almost every run gets the right verdict.</p>', 1),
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
  var sheet = $('sheet'), viewer = $('viewer');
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
    var steps = L.cards.filter(function (c) { return !c.toy; });
    if (L.check) steps = steps.concat([{ check: L.check }]);
    P = { n: n, L: L, steps: steps, idx: 0, solved: false, fromRoad: fromRoad };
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
      el.innerHTML = (s.vis ? s.vis() : '') + '<h2 tabindex="-1">' + s.t + '</h2>' + s.h;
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

  /* ---------------- Chart viewer ---------------- */
  var viewerFrom = null;
  function openViewer(e) {
    viewerFrom = e && e.currentTarget;
    var sc = $('vscroll');
    if (!sc.firstChild) sc.innerHTML = '<img src="chart-1.png" width="2600" height="919" alt="' + esc(CHART_ALT) + '">';
    viewer.hidden = false;
    sc.scrollLeft = 0;
    $('vclose').focus();
  }
  function closeViewer() {
    if (viewer.hidden) return;
    viewer.hidden = true;
    if (viewerFrom && document.body.contains(viewerFrom)) viewerFrom.focus();
  }
  $('vclose').addEventListener('click', closeViewer);
  viewer.addEventListener('keydown', function (e) { if (e.key === 'Tab') { e.preventDefault(); $('vclose').focus(); } });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!viewer.hidden) closeViewer();
    else if (!sheet.hidden) closeSheet();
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
    if (!viewer.hidden) viewer.hidden = true;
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
