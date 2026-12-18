/* Простые SVG-графики: линия с целевой отметкой и столбики. Без библиотек — работает офлайн. */
(function (global) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';

  function niceStep(range, n) {
    var raw = range / Math.max(1, n), mag = Math.pow(10, Math.floor(Math.log10(raw)));
    var f = raw / mag;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
  }
  function ticks(min, max, n) {
    if (min === max) { min -= 1; max += 1; }
    var st = niceStep(max - min, n || 4);
    var a = Math.floor(min / st) * st, b = Math.ceil(max / st) * st, out = [];
    for (var v = a; v <= b + st / 2; v += st) out.push(Math.round(v * 1000) / 1000);
    return out;
  }
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function txt(parent, x, y, s, cls, anchor) {
    var t = el('text', { x: x, y: y, class: cls || 'ch-t', 'text-anchor': anchor || 'start' }, parent);
    t.textContent = s;
    return t;
  }
  function dShort(iso) { var p = iso.split('-'); return p[2] + '.' + p[1]; }
  function dLong(iso) {
    var M = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
    var p = iso.split('-'); return (+p[2]) + ' ' + M[+p[1] - 1] + ' ' + p[0];
  }
  function tms(iso) { var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).getTime(); }

  function line(box, o) {
    box.innerHTML = '';
    box.classList.add('ch');
    var data = o.data || [];
    if (!data.length) {
      box.innerHTML = '<div class="ch-empty">' + (o.empty || 'Пока нет записей') + '</div>';
      return;
    }
    var W = Math.max(260, box.clientWidth || 320), H = o.height || 170;
    var m = { l: 38, r: 54, t: 16, b: 24 };
    var fmt = o.fmt || function (v) { return String(v); };
    var vals = data.map(function (d) { return d.v; });
    if (o.target && o.target.v != null) vals.push(o.target.v);
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
    var pad = (mx - mn) * 0.12 || Math.max(1, Math.abs(mx) * 0.05);
    var tk = ticks(mn - pad, mx + pad, 4);
    var y0 = tk[0], y1 = tk[tk.length - 1];
    var xs = data.map(function (d) { return tms(d.date); });
    var x0 = xs[0], x1 = xs[xs.length - 1];
    if (x0 === x1) { x0 -= 86400000 * 3; x1 += 86400000 * 3; }
    function X(t) { return m.l + (t - x0) / (x1 - x0) * (W - m.l - m.r); }
    function Y(v) { return m.t + (1 - (v - y0) / (y1 - y0)) * (H - m.t - m.b); }

    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', height: H, class: 'ch-svg', tabindex: '0', role: 'img', 'aria-label': (o.title || 'График') + ': последнее значение ' + fmt(data[data.length - 1].v) });
    box.appendChild(svg);
    // сетка и шкала
    tk.forEach(function (v) {
      el('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), class: 'ch-grid' }, svg);
      txt(svg, m.l - 6, Y(v) + 4, fmt(v), 'ch-ax', 'end');
    });
    el('line', { x1: m.l, x2: W - m.r, y1: H - m.b, y2: H - m.b, class: 'ch-base' }, svg);
    txt(svg, X(xs[0]), H - 6, dShort(data[0].date), 'ch-ax', data.length === 1 ? 'middle' : 'start');
    if (data.length > 1) txt(svg, X(xs[xs.length - 1]), H - 6, dShort(data[data.length - 1].date), 'ch-ax', 'end');

    // цель
    var lastY = Y(data[data.length - 1].v);
    if (o.target && o.target.v != null) {
      var ty = Y(o.target.v);
      el('line', { x1: m.l, x2: W - m.r, y1: ty, y2: ty, class: 'ch-target' }, svg);
      var below = Math.abs(ty - lastY) < 14 ? (ty > lastY ? 14 : -6) : -6;
      if (ty + below < m.t + 4) below = 14;
      txt(svg, W - m.r, ty + below, o.target.label + ': ' + fmt(o.target.v), 'ch-tl', 'end');
    }
    // линия
    if (data.length > 1) {
      var dpath = data.map(function (d, i) { return (i ? 'L' : 'M') + X(xs[i]).toFixed(1) + ' ' + Y(d.v).toFixed(1); }).join(' ');
      var area = dpath + ' L' + X(xs[xs.length - 1]).toFixed(1) + ' ' + (H - m.b) + ' L' + X(xs[0]).toFixed(1) + ' ' + (H - m.b) + ' Z';
      el('path', { d: area, class: 'ch-area' }, svg);
      el('path', { d: dpath, class: 'ch-line' }, svg);
    }
    var showDots = data.length <= 24;
    data.forEach(function (d, i) {
      if (showDots || i === data.length - 1) el('circle', { cx: X(xs[i]), cy: Y(d.v), r: 4, class: 'ch-dot' }, svg);
    });
    // подпись последнего значения
    txt(svg, X(xs[xs.length - 1]) + 8, lastY + 4, fmt(data[data.length - 1].v), 'ch-end');

    // наведение / касание
    var cross = el('line', { x1: 0, x2: 0, y1: m.t, y2: H - m.b, class: 'ch-cross', visibility: 'hidden' }, svg);
    var hot = el('circle', { cx: 0, cy: 0, r: 5.5, class: 'ch-hot', visibility: 'hidden' }, svg);
    var tip = document.createElement('div');
    tip.className = 'ch-tip';
    tip.hidden = true;
    box.appendChild(tip);
    var cur = -1;
    function show(i) {
      if (i < 0 || i >= data.length) return;
      cur = i;
      var x = X(xs[i]), y = Y(data[i].v);
      cross.setAttribute('x1', x); cross.setAttribute('x2', x); cross.setAttribute('visibility', 'visible');
      hot.setAttribute('cx', x); hot.setAttribute('cy', y); hot.setAttribute('visibility', 'visible');
      tip.hidden = false;
      tip.innerHTML = '';
      var b = document.createElement('b'); b.textContent = fmt(data[i].v) + (o.unit ? ' ' + o.unit : '');
      var s = document.createElement('span'); s.textContent = dLong(data[i].date) + (data[i].raw ? ' · ' + data[i].raw : '');
      tip.appendChild(b); tip.appendChild(s);
      var bw = box.clientWidth, sx = x / W * bw;
      tip.style.left = Math.max(4, Math.min(bw - 150, sx - 70)) + 'px';
    }
    function hide() { cross.setAttribute('visibility', 'hidden'); hot.setAttribute('visibility', 'hidden'); tip.hidden = true; cur = -1; }
    function nearest(ev) {
      var r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * W, best = 0, bd = 1e9;
      xs.forEach(function (t, i) { var d = Math.abs(X(t) - px); if (d < bd) { bd = d; best = i; } });
      return best;
    }
    svg.addEventListener('pointermove', function (e) { show(nearest(e)); });
    svg.addEventListener('pointerdown', function (e) { show(nearest(e)); });
    svg.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hide(); });
    svg.addEventListener('blur', hide);
    svg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { show(cur <= 0 ? data.length - 1 : cur - 1); e.preventDefault(); }
      if (e.key === 'ArrowRight') { show(cur < 0 || cur >= data.length - 1 ? 0 : cur + 1); e.preventDefault(); }
      if (e.key === 'Escape') hide();
    });
  }

  function bars(box, o) {
    box.innerHTML = '';
    box.classList.add('ch');
    var data = o.data || [];
    var W = Math.max(260, box.clientWidth || 320), H = o.height || 150;
    var m = { l: 34, r: 8, t: 18, b: 22 };
    var fmt = o.fmt || String;
    var vals = data.filter(function (d) { return d.v != null; }).map(function (d) { return d.v; });
    if (o.target != null) vals.push(o.target);
    var mx = Math.max.apply(null, vals.concat([10]));
    var tk = ticks(0, mx * 1.1, 3), y1 = tk[tk.length - 1];
    function Y(v) { return m.t + (1 - v / y1) * (H - m.t - m.b); }
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', height: H, class: 'ch-svg', role: 'img', 'aria-label': o.title || 'Столбики' });
    box.appendChild(svg);
    tk.forEach(function (v) {
      el('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), class: v === 0 ? 'ch-base' : 'ch-grid' }, svg);
      txt(svg, m.l - 6, Y(v) + 4, fmt(v), 'ch-ax', 'end');
    });
    var band = (W - m.l - m.r) / data.length, bw = Math.min(24, band * 0.6);
    data.forEach(function (d, i) {
      var cx = m.l + band * (i + 0.5);
      txt(svg, cx, H - 6, d.label, 'ch-ax', 'middle');
      if (d.v == null) { txt(svg, cx, Y(0) - 4, '—', 'ch-ax', 'middle'); return; }
      var y = Y(d.v), h = Y(0) - y;
      if (h > 0.5) {
        var r = Math.min(4, h, bw / 2);
        var x = cx - bw / 2;
        var p = 'M' + x + ' ' + Y(0) + ' V' + (y + r) + ' Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + ' H' + (x + bw - r) + ' Q' + (x + bw) + ' ' + y + ' ' + (x + bw) + ' ' + (y + r) + ' V' + Y(0) + ' Z';
        var b = el('path', { d: p, class: 'ch-bar' + (o.target != null && d.v > o.target ? ' over' : '') }, svg);
        var t = el('title', {}, b); t.textContent = d.label + ': ' + fmt(d.v) + (o.unit ? ' ' + o.unit : '');
      }
      txt(svg, cx, y - 5, fmt(d.v), 'ch-val', 'middle');
    });
    if (o.target != null) {
      var ty = Y(o.target);
      el('line', { x1: m.l, x2: W - m.r, y1: ty, y2: ty, class: 'ch-target' }, svg);
      txt(svg, W - m.r, ty - 5, (o.targetLabel || 'Норма') + ': ' + fmt(o.target), 'ch-tl', 'end');
    }
  }

  global.Charts = { line: line, bars: bars, dLong: dLong, dShort: dShort };
})(window);
