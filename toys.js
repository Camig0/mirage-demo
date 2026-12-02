/* MIRAGE demo, stage 3: toys for lessons 1-4 (Illustrations, not study results). Plain JS + inline SVG.
   API: window.MirageToys[slot](container) -> { destroy() }; slots noise-slider (L1), lambda-bars (L2),
   overlap-meter (L3), iqae-rounds (L4). Each renders its instruction and tag; the "Try it" title is the caller's.
   Injects <style id="mt-style"> (mt- classes), removed when the last toy is destroyed. */
(function () {
  'use strict';
  if (window.MirageToys) return;

  /* Study maths (test_analysis.py _tf): B(d) = log10(1 + 1/d), R(d) = B(10 - d);
     m = sqrt(l)sqrt(B) + sqrt(1-l)sqrt(R), normalised; shares m^2; F(l) = (sum sqrt(B) m)^2. */
  var BEN = [];
  for (var d = 1; d <= 9; d++) BEN.push(Math.log(1 + 1 / d) / Math.LN10);
  var REV = BEN.slice().reverse();
  function amp(l) {
    var m = BEN.map(function (b, i) { return Math.sqrt(l) * Math.sqrt(b) + Math.sqrt(1 - l) * Math.sqrt(REV[i]); });
    var s = Math.sqrt(m.reduce(function (t, x) { return t + x * x; }, 0));
    return m.map(function (x) { return x / s; });
  }
  function dist(l) { return amp(l).map(function (x) { return x * x; }); }
  function trueF(l) {
    var m = amp(l), s = 0;
    for (var i = 0; i < 9; i++) s += Math.sqrt(BEN[i]) * m[i];
    return s * s;
  }
  var LAMS = [0.05, 0.125, 0.17, 0.19, 0.25, 0.6, 0.9]; /* the study's seven ledgers (slider ticks only) */
  var TAU = 0.848663;

  var CSS =
    '.mt-how{margin:0 0 12px;font-size:1rem;line-height:1.5}.mt-vis{position:relative;padding:30px 12px 14px;background:var(--surface);border:1px solid var(--line);border-radius:18px;box-shadow:var(--shadow)}' +
    '.mt-tag{position:absolute;top:9px;left:12px;right:12px;font-size:.68rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);line-height:1.3}' +
    '.mt-svg{display:block;width:100%;height:auto;max-height:250px;overflow:visible}.mt-svg text{font-family:inherit;font-size:12px;fill:var(--text)}.mt-svg .m{fill:var(--muted)}.mt-svg .b{font-weight:700}' +
    '.mt-svg .fa{fill:var(--accent)}.mt-svg .fs{fill:var(--surface)}.mt-svg .ft{fill:var(--track)}.mt-svg .tok{fill:var(--ok)}.mt-svg .tfl{fill:var(--flag)}.mt-svg .zok{fill:var(--ok-soft)}.mt-svg .zfl{fill:var(--flag-soft)}' +
    '.mt-svg .ln{stroke:var(--muted);fill:none;stroke-width:1.5}.mt-svg .ln2{stroke:var(--line);fill:none;stroke-width:1.5}.mt-svg .sa{stroke:var(--accent);fill:none;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}' +
    '.mt-svg .sf{stroke:var(--flag);fill:none;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}.mt-svg .ol{fill:none;stroke:var(--text);stroke-width:1.5;stroke-dasharray:3 2.5;opacity:.6}' +
    '.mt-svg .dash{stroke:var(--text);stroke-width:1.5;stroke-dasharray:5 4;fill:none}.mt-svg .iv{fill:var(--accent-soft);stroke:var(--accent);stroke-width:1.5}.mt-svg .fh{font-family:"Times New Roman",Times,serif;font-style:italic}' +
    '.mt-svg .old{opacity:.35}.mt-new{transform-box:fill-box;transform-origin:center;animation:mt-grow .35s cubic-bezier(.2,.8,.2,1) both}@keyframes mt-grow{from{transform:scaleX(0);opacity:0}}' +
    '.mt-key{display:flex;flex-wrap:wrap;gap:4px 16px;margin:6px 2px 0;font-size:.82rem;color:var(--muted)}.mt-key span{display:inline-flex;align-items:center;gap:6px}' +
    '.mt-sw{width:14px;height:12px;border-radius:3px;background:var(--accent)}.mt-sw.o{background:none;border:1.5px dashed var(--text);opacity:.7}.mt-ctl{margin-top:12px}' +
    '.mt-lab{display:block;font-weight:700;font-size:.95rem;line-height:1.3}.mt-sl{position:relative;margin-top:4px}' +
    '.mt-range{-webkit-appearance:none;appearance:none;position:relative;display:block;width:100%;height:44px;margin:0;padding:0;background:transparent;cursor:pointer}' +
    '.mt-range:focus-visible{outline:3px solid var(--accent);outline-offset:0;border-radius:10px}' +
    '.mt-range::-webkit-slider-runnable-track{height:8px;border-radius:4px;background:linear-gradient(to right,var(--accent) calc(14px + (100% - 28px) * var(--f,0)),var(--track) 0)}' +
    '.mt-range::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:28px;height:28px;margin-top:-10px;border-radius:50%;background:var(--accent);border:4px solid var(--surface);box-shadow:0 1px 4px rgba(0,0,0,.35)}' +
    '.mt-range::-moz-range-track{height:8px;border-radius:4px;background:var(--track)}.mt-range::-moz-range-progress{height:8px;border-radius:4px;background:var(--accent)}' +
    '.mt-range::-moz-range-thumb{width:20px;height:20px;border-radius:50%;background:var(--accent);border:4px solid var(--surface);box-shadow:0 1px 4px rgba(0,0,0,.35)}' +
    '.mt-tk{position:absolute;top:34px;width:2px;height:7px;margin-left:-1px;border-radius:1px;background:var(--muted);pointer-events:none}' +
    '.mt-ends{position:relative;display:flex;justify-content:space-between;min-height:20px;font-size:.82rem;color:var(--muted);line-height:1.4}' +
    '.mt-ends .p{position:absolute;top:0;transform:translateX(-50%);font-weight:700;white-space:nowrap}.mt-k1{color:var(--t1)}.mt-k2{color:var(--t2)}.mt-read{margin:6px 0 0;font-size:1rem;line-height:1.45}' +
    '.mt-read b{font-variant-numeric:tabular-nums}.mt-note{margin:12px 0 0;font-size:.88rem;line-height:1.45;color:var(--muted)}.mt-row{display:flex;gap:10px;margin-top:12px}' +
    '.mt-btn{flex:1;min-height:48px;padding:10px 14px;border-radius:14px;border:0;font:inherit;font-weight:700;font-size:1rem;cursor:pointer}.mt-btn:active{transform:translateY(1px)}' +
    '.mt-pri{background:var(--accent);color:var(--on-accent)}.mt-gh{flex:none;background:transparent;color:var(--text);border:2px solid var(--line)}.mt-btn:disabled{opacity:.45;cursor:default;transform:none}' +
    '.mt-seg{display:flex;gap:4px;margin:0 0 8px;padding:4px;background:var(--track);border-radius:14px}' +
    '.mt-seg button{flex:1;min-width:0;min-height:44px;padding:4px 8px;border:0;border-radius:10px;background:transparent;font:inherit;font-weight:650;font-size:.92rem;line-height:1.2;color:var(--muted);cursor:pointer}' +
    '.mt-seg button[aria-pressed="true"]{background:var(--surface);color:var(--text);box-shadow:0 1px 3px rgba(0,0,0,.18)}.mt-fh{font-family:"Times New Roman",Times,serif;padding-right:.1em}' +
    '.mt-verdict{margin:8px 0 0;font-weight:800;font-size:1.05rem}.mt-verdict.ok{color:var(--ok)}.mt-verdict.fl{color:var(--flag)}.mt-nw{white-space:nowrap}' +
    '@media (prefers-reduced-motion:reduce){.mt *{animation:none!important;transition:none!important}}';

  var uid = 0, live = 0;
  function addStyle() {
    live++;
    if (document.getElementById('mt-style')) return;
    var s = document.createElement('style');
    s.id = 'mt-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  function dropStyle() {
    live = Math.max(0, live - 1);
    var s = document.getElementById('mt-style');
    if (!live && s) s.parentNode.removeChild(s);
  }
  function reduced() {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  }
  function f1(n) { return (Math.round(n * 10) / 10).toString(); }
  function T(x, y, s, cls, anchor) {
    return '<text x="' + x + '" y="' + y + '"' + (cls ? ' class="' + cls + '"' : '') + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + s + '</text>';
  }
  function svg(w, h, body) {
    return '<svg class="mt-svg" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true" focusable="false">' + body + '</svg>';
  }
  function pos(v) { return 'calc(14px + (100% - 28px) * ' + v + ')'; } /* thumb-centre position on the slider */

  /* Card shell: instruction, framed box with tag, body; returns the root and a query helper. */
  function shell(container, slot, how, tag, body) {
    addStyle();
    var root = document.createElement('div');
    root.className = 'mt mt-' + slot;
    root.innerHTML = '<p class="mt-how">' + how + '</p><div class="mt-vis"><span class="mt-tag">' + tag + '</span>' + body + '</div>';
    container.appendChild(root);
    var st = { raf: 0, dead: false };
    return {
      root: root, st: st,
      q: function (s) { return root.querySelector(s); },
      destroy: function () {
        if (st.dead) return;
        st.dead = true;
        cancelAnimationFrame(st.raf);
        if (st.off) st.off();
        if (root.parentNode) root.parentNode.removeChild(root);
        dropStyle();
      }
    };
  }

  /* Native range slider with label, tick marks, end labels and a readout line. */
  function slider(id, o) {
    var h = '<div class="mt-ctl"><label class="mt-lab" for="' + id + '">' + o.label + '</label><div class="mt-sl">';
    (o.ticks || []).forEach(function (v) { h += '<span class="mt-tk" style="left:' + pos(v) + '" aria-hidden="true"></span>'; });
    h += '<input class="mt-range" type="range" id="' + id + '" min="' + o.min + '" max="' + o.max + '" step="' + o.step + '" value="' + o.value + '"></div>';
    h += '<div class="mt-ends" aria-hidden="true"><span>' + o.ends[0] + '</span>';
    (o.marks || []).forEach(function (m) { h += '<span class="p ' + m[2] + '" style="left:' + pos(m[0]) + '">' + m[1] + '</span>'; });
    h += '<span>' + o.ends[1] + '</span></div><p class="mt-read"></p></div>';
    return h;
  }
  function bindSlider(t, update) {
    var inp = t.q('.mt-range');
    function on() {
      var f = (inp.value - inp.min) / (inp.max - inp.min);
      inp.style.setProperty('--f', f);
      update(+inp.value, inp);
    }
    inp.addEventListener('input', on);
    on();
    return inp;
  }

  /* Ease an array of numbers from the current values to `to` (<= ms), calling draw each frame. */
  function tween(st, to, ms, draw) {
    cancelAnimationFrame(st.raf);
    var from = st.cur;
    if (!from || reduced()) { st.cur = to.slice(); draw(st.cur); return; }
    var t0 = null;
    function frame(ts) {
      if (st.dead) return;
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      st.cur = from.map(function (a, i) { return a + (to[i] - a) * e; });
      draw(st.cur);
      st.raf = k < 1 ? requestAnimationFrame(frame) : 0;
    }
    st.raf = requestAnimationFrame(frame);
  }

  function lamWord(l) {
    return l === 0 ? 'pure reverse' : l === 1 ? 'pure Benford' : l < 0.5 ? 'closer to reverse' : l > 0.5 ? 'closer to Benford' : 'an even mix';
  }
  function lamSlider(id) {
    return slider(id, { label: 'Ledger mix λ', min: 0, max: 1, step: 0.01, value: 0.5, ticks: LAMS, ends: ['0 · reverse', 'Benford · 1'] });
  }

  /* Nine bars, baseline y, from x over width w, height h for value 0.32; returns markup with class cls. */
  function barRects(x, y, w, h, vals, cls, fill) {
    var slot = w / 9, bw = slot * (fill || 0.66), s = '';
    for (var i = 0; i < 9; i++) {
      var bh = Math.max(1.5, vals[i] / 0.32 * h), bx = x + i * slot + (slot - bw) / 2;
      s += '<rect class="' + cls + '" x="' + f1(bx) + '" y="' + f1(y - bh) + '" width="' + f1(bw) + '" height="' + f1(bh) + '" rx="' + f1(Math.min(3, bw / 3)) + '"/>';
    }
    return s;
  }
  function setBars(rects, y, h, vals) {
    for (var i = 0; i < 9; i++) {
      var bh = Math.max(1.5, vals[i] / 0.32 * h);
      rects[i].setAttribute('y', f1(y - bh));
      rects[i].setAttribute('height', f1(bh));
    }
  }

  /* ---------- Lesson 2: lambda-bars ---------- */
  function lambdaBars(container) {
    var id = 'mt-' + (++uid), Y = 128, H = 108, s = '';
    s += '<line class="ln2" x1="22" y1="' + Y + '" x2="298" y2="' + Y + '"/>';
    s += barRects(22, Y, 276, H, dist(0.5), 'fa mt-bar');
    s += barRects(22, Y, 276, H, BEN, 'ol');
    for (var i = 0; i < 9; i++) s += T(f1(22 + i * 30.67 + 15.33), Y + 17, String(i + 1), 'm', 'middle');
    s += T(160, Y + 34, 'first digit', 'm', 'middle');
    var t = shell(container, 'lambda-bars',
      'Drag λ. The filled bars are how often each first digit leads in the ledger; the outlines are pure Benford.',
      'Illustration',
      svg(320, 166, s) +
      '<div class="mt-key" aria-hidden="true"><span><i class="mt-sw"></i>this ledger</span><span><i class="mt-sw o"></i>Benford, for comparison</span></div>' +
      lamSlider(id) + '<p class="mt-note">Ticks mark the seven ledgers the study tested.</p>');
    var rects = t.root.querySelectorAll('.mt-bar'), read = t.q('.mt-read');
    bindSlider(t, function (l, inp) {
      var w = lamWord(l), v = l.toFixed(2);
      read.innerHTML = '<b>λ = ' + v + '</b> · ' + w;
      inp.setAttribute('aria-valuetext', v + ', ' + w);
      tween(t.st, dist(l), 180, function (c) { setBars(rects, Y, H, c); });
    });
    return { destroy: t.destroy };
  }

  /* ---------- Lesson 3: overlap-meter ---------- */
  function overlapMeter(container) {
    var id = 'mt-' + (++uid), Y = 82, H = 62, s = '';
    s += T(80, 12, 'This ledger', 'b', 'middle') + T(240, 12, 'Benford', 'b', 'middle');
    s += '<line class="ln2" x1="14" y1="' + Y + '" x2="146" y2="' + Y + '"/><line class="ln2" x1="174" y1="' + Y + '" x2="306" y2="' + Y + '"/>';
    s += barRects(14, Y, 132, H, dist(0.5), 'fa mt-bar', 0.7);
    s += barRects(174, Y, 132, H, BEN, 'fa', 0.7).replace(/class="fa"/g, 'class="fa" opacity="0.45"');
    s += '<path class="ln" d="M80 90 V98 H240 V90 M160 98 V108"/>';
    s += T(16, 126, 'overlap <tspan class="fh">F</tspan>', 'b') + '<text x="304" y="128" text-anchor="end" class="b fa mt-fv" style="font-size:20px">0.00</text>';
    s += '<rect x="16" y="136" width="288" height="10" rx="5" class="ft"/>';
    s += '<rect class="fa mt-fill" x="16" y="136" width="0" height="10" rx="5" opacity="0.55"/>';
    s += '<g class="mt-knob"><circle cx="16" cy="141" r="9" class="fa"/><circle cx="16" cy="141" r="3.5" class="fs"/></g>';
    s += T(16, 164, '0', 'm') + T(304, 164, '1 = identical', 'm', 'end');
    var t = shell(container, 'overlap-meter',
      'Drag λ and watch the meter. The closer the ledger’s bars are to Benford’s, the closer the overlap gets to 1.',
      'Illustration',
      svg(320, 168, s) + lamSlider(id) +
      '<p class="mt-note"><i>F</i> never reaches 0 here: Benford and its reverse share some shape.</p>');
    var rects = t.root.querySelectorAll('.mt-bar'), fill = t.q('.mt-fill'), knob = t.q('.mt-knob'), fv = t.q('.mt-fv'), read = t.q('.mt-read');
    bindSlider(t, function (l, inp) {
      var F = trueF(l), v = l.toFixed(2), w = lamWord(l);
      read.innerHTML = '<b>λ = ' + v + '</b> · ' + w;
      fv.textContent = F.toFixed(2);
      inp.setAttribute('aria-valuetext', v + ', ' + w + ', overlap F ' + F.toFixed(2));
      tween(t.st, dist(l).concat([F]), 180, function (c) {
        setBars(rects, Y, H, c);
        var x = 288 * c[9];
        fill.setAttribute('width', f1(x));
        knob.setAttribute('transform', 'translate(' + f1(x) + ' 0)');
      });
    });
    return { destroy: t.destroy };
  }

  /* ---------- Lesson 4: iqae-rounds ---------- */
  /* Made-up example values (not study results): a hidden true value and five rounds of
     estimate +/- half-width that close in on it. Every interval contains the true value. */
  var LEDGERS = [
    { name: 'Clean ledger', v: 0.93, c: [0.88, 0.955, 0.915, 0.935, 0.93] },
    { name: 'Suspicious ledger', v: 0.79, c: [0.84, 0.76, 0.805, 0.785, 0.79] }
  ];
  var HW = [0.12, 0.06, 0.03, 0.015, 0.01];
  function nx(v) { return 16 + 288 * (Math.min(1, Math.max(0.7, v)) - 0.7) / 0.3; }
  function num(v) { return String(+v.toFixed(3)); }
  var FHH = '<i class="mt-fh">f̂</i>';
  function iqaeRounds(container) {
    var tx = f1(nx(TAU)), s = '';
    s += '<rect x="16" y="22" width="' + f1(nx(TAU) - 16) + '" height="124" class="zfl"/><rect x="' + tx + '" y="22" width="' + f1(304 - nx(TAU)) + '" height="124" class="zok"/>';
    s += T(22, 38, 'flagged', 'b tfl') + T(298, 38, 'passes', 'b tok', 'end');
    s += '<line x1="' + tx + '" y1="20" x2="' + tx + '" y2="150" class="dash"/>' + T(tx, 13, 'τ = 0.8487', 'b', 'middle');
    s += '<g class="mt-rows"></g>';
    s += '<line x1="16" y1="156" x2="304" y2="156" class="ln"/>';
    for (var k = 0; k <= 6; k++) {
      var x = f1(16 + k * 48);
      s += '<line x1="' + x + '" y1="156" x2="' + x + '" y2="161" class="ln"/>' + T(x, 175, (0.7 + k * 0.05).toFixed(2), 'm', 'middle');
    }
    s += '<text x="160" y="193" text-anchor="middle" class="m"><tspan class="fh">f̂</tspan>, the estimate</text>';
    var seg = '<div class="mt-seg" role="group" aria-label="Example ledger">' +
      LEDGERS.map(function (L, i) { return '<button type="button" data-i="' + i + '" aria-pressed="' + (i ? 'false' : 'true') + '">' + L.name + '</button>'; }).join('') + '</div>';
    var t = shell(container, 'iqae-rounds',
      'Pick a ledger, then tap Next round. Each round narrows the interval around the estimate ' + FHH + '.',
      'Illustration · made-up example values',
      seg + svg(320, 198, s) +
      '<p class="mt-read" aria-live="polite"></p><p class="mt-verdict" aria-live="polite"></p>' +
      '<div class="mt-row"><button type="button" class="mt-btn mt-pri mt-next">Next round</button><button type="button" class="mt-btn mt-gh mt-reset">Start over</button></div>' +
      '<p class="mt-note">The two ledgers and their rounds are made-up examples, not study results.</p>');
    var rows = t.q('.mt-rows'), read = t.q('.mt-read'), verdict = t.q('.mt-verdict'),
      next = t.q('.mt-next'), reset = t.q('.mt-reset'), btns = t.root.querySelectorAll('.mt-seg button');
    var L = LEDGERS[0], r = 0;
    function row(k, isNew) {
      var c = L.c[k], y = 56 + k * 19, a = f1(nx(c - HW[k])), b = f1(nx(c + HW[k])), last = k === 4;
      var dot = last ? (c >= TAU ? 'tok' : 'tfl') : 'fa';
      return '<g class="' + (k < r - 1 ? 'old' : '') + '"><g' + (isNew && !reduced() ? ' class="mt-new"' : '') + '>' +
        '<rect class="iv" x="' + a + '" y="' + (y - 5) + '" width="' + f1(b - a) + '" height="10" rx="3"/>' +
        '<circle cx="' + f1(nx(c)) + '" cy="' + y + '" r="4.5" class="' + dot + '"/></g></g>';
    }
    function render(grew) {
      var h = '';
      for (var k = 0; k < r; k++) h += row(k, grew && k === r - 1);
      rows.innerHTML = h;
      if (!r) read.innerHTML = 'Round 0 of 5. Tap <b>Next round</b> to start.';
      else read.innerHTML = 'Round ' + r + ' of 5 · <span class="mt-nw">' + FHH + ' = ' + num(L.c[r - 1]) + ' ± ' + num(HW[r - 1]) + '</span>';
      if (r === 5) {
        var pass = L.v >= TAU;
        verdict.className = 'mt-verdict ' + (pass ? 'ok' : 'fl');
        verdict.innerHTML = '<span class="mt-nw">' + FHH + ' = ' + num(L.v) + (pass ? ' ≥' : ' &lt;') + ' τ</span> → ' + (pass ? 'passes' : 'flagged');
      } else { verdict.className = 'mt-verdict'; verdict.innerHTML = ''; }
      if (r === 5 && document.activeElement === next) reset.focus();
      next.disabled = r === 5;
      reset.disabled = r === 0;
    }
    next.addEventListener('click', function () { if (r < 5) { r++; render(true); } });
    reset.addEventListener('click', function () { r = 0; render(false); next.focus(); });
    [].forEach.call(btns, function (b) {
      b.addEventListener('click', function () {
        L = LEDGERS[+b.getAttribute('data-i')];
        [].forEach.call(btns, function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        r = 0; render(false);
      });
    });
    render(false);
    return { destroy: t.destroy };
  }

  /* ---------- Lesson 1: noise-slider ---------- */
  /* Slider 0 = none, 1 = "high". H2 and Forte sit at 1.84 and 4.64 on a scale whose top is 6 (same units),
     so their positions keep the ratio of their two-qubit gate error rates. No numbers are shown. */
  var TOP = 6, PH2 = 1.84 / TOP, PFO = 4.64 / TOP;
  function noiseSlider(container) {
    var id = 'mt-' + (++uid), fid = 'mt-blur-' + uid, X0 = 16, X1 = 304, YC = 120, A = 16, PER = 72;
    var seed = 11, jit = [], ideal = '', x;
    for (x = X0; x <= X1; x += 3) {
      seed = (seed * 16807) % 2147483647;
      jit.push((seed - 1) / 2147483646 - 0.5);
      ideal += (x === X0 ? 'M' : 'L') + x + ' ' + f1(46 - A * Math.sin((x - X0) / PER * 2 * Math.PI)) + ' ';
    }
    var s = '<defs><filter id="' + fid + '" x="-5%" y="-40%" width="110%" height="180%"><feGaussianBlur class="mt-gb" stdDeviation="0"/></filter></defs>';
    s += T(16, 14, 'Ideal', 'b') + '<path class="sa" d="' + ideal + '"/>';
    s += T(16, 84, 'With noise', 'b') + '<path class="sf mt-wave" filter="url(#' + fid + ')"/>';
    s += '<path class="ln" d="M16 166 H300 M293 160 L300 166 L293 172"/>' + T(16, 184, 'gate after gate: errors add up', 'm');
    var t = shell(container, 'noise-slider',
      'Drag the noise slider. The same signal gets more jagged and blurred as gate errors pile up.',
      'Illustration',
      svg(320, 188, s) +
      slider(id, { label: 'Noise', min: 0, max: 100, step: 1, value: 0, ticks: [PH2, PFO], ends: ['none', 'high'],
        marks: [[PH2, 'H2', 'mt-k1'], [PFO, 'Forte', 'mt-k2']] }));
    var wave = t.q('.mt-wave'), gb = t.q('.mt-gb'), read = t.q('.mt-read');
    function word(n) {
      if (n === 0) return 'none';
      if (Math.abs(n - PH2) < 0.02) return 'about H2’s level';
      if (Math.abs(n - PFO) < 0.02) return 'about Forte’s level';
      return n < PH2 ? 'between none and H2' : (n < PFO ? 'between H2 and Forte' : 'above Forte');
    }
    bindSlider(t, function (v, inp) {
      var n = v / 100, p = '', i = 0, w = word(n);
      for (x = X0; x <= X1; x += 3, i++) {
        var tt = (x - X0) / (X1 - X0);
        var y = YC - A * (1 - 0.4 * n) * Math.sin((x - X0) / PER * 2 * Math.PI) + jit[i] * 2 * 14 * n * (0.25 + tt);
        p += (i ? 'L' : 'M') + x + ' ' + f1(y) + ' ';
      }
      wave.setAttribute('d', p);
      gb.setAttribute('stdDeviation', f1(1.8 * n));
      read.innerHTML = 'Noise: <b>' + w + '</b>';
      inp.setAttribute('aria-valuetext', w);
    });
    return { destroy: t.destroy };
  }

  window.MirageToys = {
    'lambda-bars': lambdaBars,
    'overlap-meter': overlapMeter,
    'iqae-rounds': iqaeRounds,
    'noise-slider': noiseSlider
  };
  /* not enumerable, for tests only */
  Object.defineProperty(window.MirageToys, '_math', { value: { dist: dist, trueF: trueF } });
})();
