/* Схематичные фигурки для техники упражнений.
   Три вида: side (сбоку), front (спереди, можно повернуть), end (с торца скамьи).
   Поза описывается углами (градусы, 0 = вправо, 90 = вниз) или точками,
   кисти и стопы можно задавать целевой точкой — суставы считаются сами. */
(function (global) {
  'use strict';

  var LEN = { torso: 40, neck: 5, head: 8, ua: 21, fa: 19, th: 29, sn: 28, ft: 9 };
  var FLOOR = 140;
  var D2R = Math.PI / 180;

  function add(p, a, l) { return [p[0] + l * Math.cos(a * D2R), p[1] + l * Math.sin(a * D2R)]; }
  function ang(p, q) { return Math.atan2(q[1] - p[1], q[0] - p[0]) / D2R; }
  function ik(root, target, a, b, bend) {
    var dx = target[0] - root[0], dy = target[1] - root[1];
    var d = Math.hypot(dx, dy);
    d = Math.max(Math.abs(a - b) + 0.01, Math.min(a + b - 0.01, d));
    var th = Math.atan2(dy, dx);
    var c = (a * a + d * d - b * b) / (2 * a * d);
    var A = Math.acos(Math.max(-1, Math.min(1, c)));
    var j = [root[0] + a * Math.cos(th + bend * A), root[1] + a * Math.sin(th + bend * A)];
    return [j, add(j, ang(j, target), b)];
  }
  function n(v) { return Math.round(v * 10) / 10; }

  // ---------- решатели поз ----------
  function arm(sh, p, sfx, defBend) {
    var hand = p['hand' + sfx], rel = p['handRel' + sfx], el = p['el' + sfx];
    var ua = p['ua' + sfx], fa = p['fa' + sfx], eb = p['eb' + sfx];
    var uaS = p['uaS' + sfx] || 1;
    if (eb == null) eb = defBend;
    if (rel) hand = [sh[0] + rel[0], sh[1] + rel[1]];
    if (el) return [el, hand || add(el, fa, LEN.fa)];
    if (hand) return ik(sh, hand, LEN.ua, LEN.fa, eb);
    var e = add(sh, ua, LEN.ua * uaS);
    return [e, add(e, fa, LEN.fa)];
  }
  function leg(hip, p, sfx, defBend, thS, snS) {
    var ank = p['ank' + sfx], kn = p['kn' + sfx], kb = p['kb' + sfx];
    if (kb == null) kb = defBend;
    if (kn) return [kn, ank || add(kn, p['sn' + sfx], LEN.sn * snS)];
    if (ank) return ik(hip, ank, LEN.th * thS, LEN.sn * snS, kb);
    var k = add(hip, p['th' + sfx], LEN.th * thS);
    return [k, add(k, p['sn' + sfx], LEN.sn * snS)];
  }
  function has(p, sfx, keys) {
    for (var i = 0; i < keys.length; i++) if (p[keys[i] + sfx] != null) return true;
    return false;
  }

  function solveSide(p) {
    var hip = p.hip, t = p.t;
    var sh = add(hip, t, LEN.torso);
    var head = add(sh, p.h != null ? p.h : t, LEN.neck + LEN.head);
    var neck = add(sh, p.h != null ? p.h : t, LEN.neck);
    var a1 = arm(sh, p, '', 1);
    var farArm = has(p, '2', ['hand', 'handRel', 'el', 'ua']);
    var a2 = farArm ? arm(sh, p, '2', p.eb != null ? p.eb : 1) : a1;
    var l1 = leg(hip, p, '', -1, 1, 1);
    var farLeg = has(p, '2', ['ank', 'kn', 'th']);
    var l2 = farLeg ? leg(hip, p, '2', p.kb != null ? p.kb : -1, 1, 1) : l1;
    var ft = p.ft != null ? p.ft : ang(l1[0], l1[1]) - 90;
    var ft2 = p.ft2 != null ? p.ft2 : (farLeg ? ang(l2[0], l2[1]) - 90 : ft);
    return {
      hip: hip, sh: sh, head: head, neck: neck, t: t, curve: p.curve || 0,
      el: a1[0], ha: a1[1], el2: a2[0], ha2: a2[1],
      kn: l1[0], an: l1[1], kn2: l2[0], an2: l2[1],
      to: add(l1[1], ft, LEN.ft), to2: add(l2[1], ft2, LEN.ft),
      farArm: farArm, farLeg: farLeg, noFarArm: !!p.noFarArm
    };
  }

  function mirrorA(a) { return 180 - a; }
  function solveFront(p) {
    var thS = p.thS || 1, snS = p.snS || 1;
    var pel = [0, 0];
    var nb = add(pel, -90, LEN.torso);
    var shR = [13, nb[1]], shL = [-13, nb[1]];
    var hipR = [8, 0], hipL = [-8, 0];
    var head = [0, nb[1] - LEN.neck - LEN.head];
    // правая (для зрителя) рука; левая — зеркально, если не задана отдельно
    var q = {};
    for (var k in p) q[k] = p[k];
    var aR = arm(shR, q, 'R', 1);
    var hasL = has(p, 'L', ['hand', 'el', 'ua']);
    if (!hasL) {
      if (p.handR) q.handL = [-p.handR[0], p.handR[1]];
      if (p.elR) q.elL = [-p.elR[0], p.elR[1]];
      if (p.uaR != null) q.uaL = mirrorA(p.uaR);
      if (p.faR != null) q.faL = mirrorA(p.faR);
      q.ebL = -(p.ebR != null ? p.ebR : 1);
    }
    var aL = arm(shL, q, 'L', -1);
    if (q.thR == null && !q.ankR && !q.knR) { q.thR = 90; q.snR = 90; }
    var lR = leg(hipR, q, 'R', 1, thS, snS);
    var hasLL = has(p, 'L', ['ank', 'kn', 'th']);
    if (!hasLL) {
      if (q.ankR) q.ankL = [-q.ankR[0], q.ankR[1]];
      if (q.knR) q.knL = [-q.knR[0], q.knR[1]];
      if (q.thR != null) q.thL = mirrorA(q.thR);
      if (q.snR != null) q.snL = mirrorA(q.snR);
      q.kbL = -(p.kbR != null ? p.kbR : 1);
    }
    var lL = leg(hipL, q, 'L', -1, thS, snS);
    return {
      c: p.c, rot: p.rot || 0, nb: nb, pel: pel, head: head,
      shR: shR, shL: shL, hipR: hipR, hipL: hipL,
      elR: aR[0], haR: aR[1], elL: aL[0], haL: aL[1],
      knR: lR[0], anR: lR[1], knL: lL[0], anL: lL[1],
      toR: add(lR[1], 0, 5), toL: add(lL[1], 180, 5)
    };
  }

  function solveEnd(p) {
    var cx = 120, cy = p.cy || 100;
    var shR = [cx + 17, cy], shL = [cx - 17, cy];
    var q = {};
    for (var k in p) q[k] = p[k];
    var aR = arm(shR, q, 'R', p.ebR != null ? p.ebR : 1);
    if (p.handR) q.handL = [2 * cx - p.handR[0], p.handR[1]];
    if (p.uaR != null) q.uaL = mirrorA(p.uaR);
    if (p.faR != null) q.faL = mirrorA(p.faR);
    var aL = arm(shL, q, 'L', -(p.ebR != null ? p.ebR : 1));
    return { cx: cx, cy: cy, shR: shR, shL: shL, elR: aR[0], haR: aR[1], elL: aL[0], haL: aL[1], prone: !!p.prone };
  }

  // ---------- рисование ----------
  function L(a, b, cls) {
    return '<line x1="' + n(a[0]) + '" y1="' + n(a[1]) + '" x2="' + n(b[0]) + '" y2="' + n(b[1]) + '" class="' + (cls || 'fl') + '"/>';
  }
  function PL(pts, cls) {
    return '<polyline points="' + pts.map(function (p) { return n(p[0]) + ',' + n(p[1]); }).join(' ') + '" class="' + (cls || 'fl') + '"/>';
  }
  function C(p, r, cls) { return '<circle cx="' + n(p[0]) + '" cy="' + n(p[1]) + '" r="' + r + '" class="' + cls + '"/>'; }
  function R(x, y, w, h, cls, rx) {
    return '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + '" rx="' + (rx || 1.5) + '" class="' + (cls || 'fp') + '"/>';
  }

  function drawProps(props, phase) {
    var s = '';
    (props || []).forEach(function (pr) {
      switch (pr.k) {
        case 'bench': {
          var x = pr.x, w = pr.w, y = pr.y || 110;
          s += R(x, y, w, 6, 'fp');
          s += R(x + 6, y + 6, 4, FLOOR - y - 6, 'fp2', 0.5) + R(x + w - 10, y + 6, 4, FLOOR - y - 6, 'fp2', 0.5);
          break;
        }
        case 'benchEnd': {
          s += R(103, 108, 34, 6, 'fp') + R(117, 114, 6, FLOOR - 114, 'fp2', 0.5) + R(108, FLOOR - 3, 24, 3, 'fp2', 0.5);
          break;
        }
        case 'wall': s += R(pr.x - 4, 8, 4, FLOOR - 8, 'fp2', 0); break;
        case 'door': s += R(pr.x, 10, 5, FLOOR - 10, 'fp2', 0); break;
        case 'bar': s += L([pr.x1, pr.y], [pr.x2, pr.y], 'fbar') + L([pr.x1, 0], [pr.x1, pr.y], 'fp3') + L([pr.x2, 0], [pr.x2, pr.y], 'fp3'); break;
        case 'step': s += R(pr.x, FLOOR - (pr.h || 6), pr.w, pr.h || 6, 'fp', 1); break;
        case 'mat': s += R(pr.x, pr.y, pr.w, pr.h, 'fmat', 4); break;
        case 'rack': {
          s += R(pr.x - 2, 52, 4, FLOOR - 52, 'fp3', 0) + R(pr.x - 7, 64, 9, 3, 'fp3', 0.5) + R(pr.x - 9, 92, 12, 3, 'fp3', 0.5);
          break;
        }
        case 'bike': {
          s += R(68, FLOOR - 4, 104, 4, 'fp2', 2);
          s += L([102, FLOOR - 3], [96, 80], 'fpost');
          s += R(84, 76, 22, 5, 'fp', 2.5);
          s += L([133, FLOOR - 3], [141, 64], 'fpost');
          s += L([135, 64], [149, 62], 'fpost');
          s += C([136, 116], 17, 'fwheel');
          s += L([112, 114], [136, 116], 'fp3');
          break;
        }
      }
    });
    return s;
  }

  function drawAttach(att, P, pfx) {
    var s = '';
    (att || []).forEach(function (a) {
      var pt = P[a.at];
      if (!pt) return;
      if (a.dx || a.dy) pt = [pt[0] + (a.dx || 0), pt[1] + (a.dy || 0)];
      if (a.k === 'db') s += C(pt, a.r || 5, 'fdb') + C(pt, 1.6, 'fdbc');
      else if (a.k === 'kb') s += C(pt, 6, 'fdb');
      else if (a.k === 'bb') s += C(pt, a.r || 12, 'fbb') + C(pt, 2.2, 'fdbc');
      else if (a.k === 'towel') { var q = P[a.to]; if (q) s += L(pt, q, 'ftowel'); }
    });
    return s;
  }

  function torsoPath(a, b, curve) {
    var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    var cx = mx + (-dy / len) * curve, cy = my + (dx / len) * curve;
    return '<path d="M' + n(a[0]) + ' ' + n(a[1]) + ' Q' + n(cx) + ' ' + n(cy) + ' ' + n(b[0]) + ' ' + n(b[1]) + '" class="fl ftorso"/>';
  }

  function drawSide(P, fig) {
    var s = '';
    if (P.farLeg) s += PL([P.hip, P.kn2, P.an2, P.to2], 'fl ffar');
    if (P.farArm && !P.noFarArm) s += PL([P.sh, P.el2, P.ha2], 'fl ffar');
    s += drawAttach((fig.att || []).filter(function (a) { return /2$/.test(a.at); }), P);
    s += torsoPath(P.hip, P.sh, P.curve);
    s += L(P.sh, P.neck, 'fl');
    s += C(P.head, LEN.head, 'fhead');
    s += PL([P.hip, P.kn, P.an, P.to], 'fl');
    s += PL([P.sh, P.el, P.ha], 'fl');
    s += drawAttach((fig.att || []).filter(function (a) { return !/2$/.test(a.at); }), P);
    return s;
  }

  function drawFront(P, fig) {
    var s = '<g transform="translate(' + n(P.c[0]) + ' ' + n(P.c[1]) + ') rotate(' + n(P.rot) + ')">';
    s += L(P.pel, P.nb, 'fl ftorso');
    s += L(P.shL, P.shR, 'fl') + L(P.hipL, P.hipR, 'fl');
    s += C(P.head, LEN.head, 'fhead');
    s += PL([P.hipL, P.knL, P.anL, P.toL], 'fl') + PL([P.hipR, P.knR, P.anR, P.toR], 'fl');
    s += PL([P.shL, P.elL, P.haL], 'fl') + PL([P.shR, P.elR, P.haR], 'fl');
    s += drawAttach(fig.att, P);
    s += '</g>';
    return s;
  }

  function drawEnd(P, fig) {
    var s = '';
    if (!P.prone) s += C([P.cx, P.cy - 9], 7.5, 'fhead');
    s += '<ellipse cx="' + P.cx + '" cy="' + P.cy + '" rx="21" ry="8" class="fbody"/>';
    s += PL([P.shL, P.elL, P.haL], 'fl') + PL([P.shR, P.elR, P.haR], 'fl');
    if (P.prone) s += C([P.cx, P.cy - 4], 7.5, 'fhead');
    s += drawAttach(fig.att, P);
    return s;
  }

  function drawFoot(u) {
    // Профиль голени и стопы. u: 0 — свод опущен, 1 — свод подтянут («короткая стопа»)
    var a = 2 + 11 * u, F = FLOOR, toe = 176 - 6 * u;
    var s = '<path d="M66 28 L62 98 C57 116 58 ' + (F - 2) + ' 74 ' + F +
      ' L90 ' + F + ' C102 ' + (F - a) + ' 122 ' + (F - a) + ' 136 ' + F +
      ' L' + (toe - 10) + ' ' + F + ' C' + (toe + 2) + ' ' + F + ' ' + (toe + 4) + ' ' + (F - 8) + ' ' + (toe - 4) + ' ' + (F - 11) +
      ' C150 ' + (F - 20) + ' 120 104 100 95 L96 28 Z" class="ffoot"/>';
    s += '<path d="M' + (toe - 26) + ' ' + (F + 6) + ' L 100 ' + (F + 6) + '" class="farrow"/>';
    s += '<path d="M106 ' + (F + 2) + ' l -6 4 l 6 4" class="farrow"/>';
    return s;
  }

  // ---------- автоматическая рамка: приближаем фигурку ----------
  function rotPt(p, c, rot) {
    var r = rot * D2R, cs = Math.cos(r), sn = Math.sin(r);
    return [c[0] + p[0] * cs - p[1] * sn, c[1] + p[0] * sn + p[1] * cs];
  }
  function bounds(fig) {
    if (fig.mode === 'foot') return [40, 22, 160, 128];
    var xs = [], ys = [];
    function push(p, r) { r = r || 0; xs.push(p[0] - r, p[0] + r); ys.push(p[1] - r, p[1] + r); }
    for (var i = 0; i < 8; i++) {
      var pose = poseAt(fig, i / 8), P;
      if (fig.mode === 'front') {
        P = solveFront(pose);
        ['nb', 'pel', 'shR', 'shL', 'elR', 'haR', 'elL', 'haL', 'knR', 'anR', 'knL', 'anL', 'toR', 'toL'].forEach(function (k) { push(rotPt(P[k], P.c, P.rot), 4); });
        push(rotPt(P.head, P.c, P.rot), 9);
      } else if (fig.mode === 'end') {
        P = solveEnd(pose);
        ['shR', 'shL', 'elR', 'haR', 'elL', 'haL'].forEach(function (k) { push(P[k], 6); });
        push([P.cx - 22, P.cy - 18]); push([P.cx + 22, P.cy + 9]);
      } else {
        P = solveSide(pose);
        ['hip', 'sh', 'el', 'ha', 'el2', 'ha2', 'kn', 'an', 'kn2', 'an2', 'to', 'to2'].forEach(function (k) { push(P[k], 4); });
        push(P.head, 9);
        (fig.att || []).forEach(function (a) {
          var q = P[a.at]; if (q && a.k !== 'towel') push([q[0] + (a.dx || 0), q[1] + (a.dy || 0)], (a.r || (a.k === 'bb' ? 12 : 5)) + 2);
        });
      }
    }
    (fig.props || []).forEach(function (pr) {
      if (pr.k === 'bench') { push([pr.x, pr.y || 110]); push([pr.x + pr.w, FLOOR]); }
      else if (pr.k === 'benchEnd') { push([103, 108]); push([137, FLOOR]); }
      else if (pr.k === 'bike') { push([68, 60]); push([172, FLOOR]); }
      else if (pr.k === 'step') { push([pr.x, FLOOR - 6]); push([pr.x + pr.w, FLOOR]); }
      else if (pr.k === 'mat') { push([pr.x, pr.y]); push([pr.x + pr.w, pr.y + pr.h]); }
      else if (pr.k === 'bar') { push([pr.x1, pr.y - 4]); push([pr.x2, pr.y]); }
      else if (pr.k === 'rack') { push([pr.x - 9, 60]); }
      else if (pr.k === 'wall' || pr.k === 'door') { push([pr.x - 4, FLOOR]); push([pr.x + 5, FLOOR]); }
    });
    if (!fig.noFloor) ys.push(FLOOR + 2);
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
    var y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var pad = 10;
    x0 -= pad; x1 += pad; y0 -= pad; y1 += fig.noFloor ? pad : 4;
    var w = x1 - x0, h = y1 - y0, AR = 1.6;
    if (w < 130) { x0 -= (130 - w) / 2; w = 130; }
    if (w / h < AR) { var nw = h * AR; x0 -= (nw - w) / 2; w = nw; }
    else { var nh = w / AR; y0 -= (nh - h); h = nh; }
    return [x0, y0, w, h].map(n);
  }
  function viewBox(fig) {
    if (fig.vb) return fig.vb;
    if (!fig._vb) fig._vb = bounds(fig).join(' ');
    return fig._vb;
  }

  // ---------- позы во времени ----------
  function merge(base, over) {
    var o = {}, k;
    for (k in base) o[k] = base[k];
    for (k in over) o[k] = over[k];
    return o;
  }
  function lerp(a, b, u) {
    var o = {}, k, keys = {};
    for (k in a) keys[k] = 1;
    for (k in b) keys[k] = 1;
    for (k in keys) {
      var va = a[k], vb = b[k];
      if (va === undefined) o[k] = vb;
      else if (vb === undefined) o[k] = va;
      else if (typeof va === 'number' && typeof vb === 'number') o[k] = va + (vb - va) * u;
      else if (Array.isArray(va) && Array.isArray(vb)) o[k] = va.map(function (x, i) { return x + (vb[i] - x) * u; });
      else o[k] = u < 0.5 ? va : vb;
    }
    return o;
  }
  var FN = {
    bike: function (ph, fig) {
      var phi = ph * 360 * (fig.turns || 2);
      var cc = [112, 114], r = 12;
      var p1 = add(cc, phi, r), p2 = add(cc, phi + 180, r);
      return merge(fig.base, { ank: [p1[0] - 2, p1[1] - 3], ank2: [p2[0] - 2, p2[1] - 3], ft: 12, ft2: 12 });
    },
    foot: function (ph) { return { u: 0.5 - 0.5 * Math.cos(ph * 2 * Math.PI) }; }
  };
  function poseAt(fig, ph) {
    if (fig.fn) return FN[fig.fn](ph, fig);
    var ks = (fig.k || [{}]).map(function (k) { return merge(fig.base || {}, k); });
    if (ks.length === 1) return ks[0];
    var segs = ks.length, x = ph * segs, i = Math.floor(x) % segs, f = x - Math.floor(x);
    var move = 0.62; // доля сегмента на движение, остальное — пауза
    var u = f < move ? (0.5 - 0.5 * Math.cos(Math.PI * f / move)) : 1;
    return lerp(ks[i], ks[(i + 1) % segs], u);
  }

  function render(fig, ph) {
    var pose = poseAt(fig, ph);
    var body;
    if (fig.mode === 'foot') body = drawFoot(pose.u);
    else if (fig.mode === 'front') body = drawFront(solveFront(pose), fig);
    else if (fig.mode === 'end') body = drawEnd(solveEnd(pose), fig);
    else body = drawSide(solveSide(pose), fig);
    var floor = (fig.noFloor || fig.mode === 'foot') ? '' : L([4, FLOOR + 1.5], [236, FLOOR + 1.5], 'ffloor');
    return floor + drawProps(fig.props, ph) + body;
  }

  function svg(fig, opts) {
    opts = opts || {};
    var ph = opts.phase != null ? opts.phase : (fig.k && fig.k.length > 1 ? (fig.thumb != null ? fig.thumb : 1) / fig.k.length : 0.1);
    return '<svg class="fig ' + (opts.cls || '') + '" viewBox="' + viewBox(fig) + '" role="img" aria-label="' + (opts.label || 'Схема упражнения') + '">' + render(fig, ph) + '</svg>';
  }

  function animate(el, fig) {
    var period = (fig.period || 2.6) * Math.max(1, fig.k ? fig.k.length / 2 : 1);
    if (fig.fn === 'bike') period = fig.period || 2.4;
    var t0 = null, raf = 0, svgEl;
    el.innerHTML = '<svg class="fig fig-anim" viewBox="' + viewBox(fig) + '" role="img" aria-label="Анимация техники"></svg>';
    svgEl = el.firstChild;
    var reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function frame(ts) {
      if (!svgEl.isConnected) return;
      if (t0 == null) t0 = ts;
      var ph = ((ts - t0) / 1000 / period) % 1;
      svgEl.innerHTML = render(fig, ph);
      raf = requestAnimationFrame(frame);
    }
    if (reduce) { svgEl.innerHTML = render(fig, 0.5 / (fig.k ? fig.k.length : 1)); return function () {}; }
    raf = requestAnimationFrame(frame);
    return function () { cancelAnimationFrame(raf); };
  }

  global.Figures = { svg: svg, animate: animate, render: render, FLOOR: FLOOR };
})(window);
