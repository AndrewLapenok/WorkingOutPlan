/* Экраны: план, прогресс (вехи, графики, журнал), питание, техника, настройки, данные, здоровье. */
(function (global) {
  'use strict';
  var App = global.App, P = PROGRAM, N = NUTRITION, EX = EXERCISES.by;
  var esc = App.esc, num = App.num, plural = App.plural, dateRu = App.dateRu, toNum = App.toNum;
  function S() { return App.S; }

  function tabs(list, cur) {
    return '<nav class="tabs" aria-label="Разделы">' + list.map(function (t) { return '<a href="' + t[0] + '" class="' + (t[1] === cur ? 'on' : '') + '">' + t[2] + '</a>'; }).join('') + '</nav>';
  }

  // ================= ПЛАН =================
  App.views.plan = function (parts, q, box) {
    var s = S(), cw = App.currentWeek(), h = '';
    var hasStart = !!s.settings.startDate;
    h += '<div class="card"><h1>План на 12 месяцев</h1>' +
      '<p>Тестовая неделя → 15 блоков по 2–3 недели с новыми упражнениями и форматами → разгрузочные недели → финальный тест. Контрольные упражнения (отжимания, жим гантелей, тяга, мост со штангой, планка, велотест) повторяются весь год — по ним видно прогресс.</p>' +
      '<div class="year" role="list">';
    for (var w = 1; w <= 52; w++) {
      var seg = P.segmentOf(w), ms = P.milestoneOf(w);
      h += '<a role="listitem" href="#/week/' + w + '" class="k-' + seg.kind + (hasStart && w < cw ? ' past' : '') + (hasStart && w === cw ? ' now' : '') + (ms ? ' ms' : '') + '" aria-label="Неделя ' + w + ': ' + esc(seg.name) + (ms ? ', веха ' + ms.label : '') + '" title="Неделя ' + w + '"></a>';
    }
    h += '</div><div class="legend"><span><i style="background:var(--series-1)"></i>тест</span><span><i style="background:var(--block)"></i>блок</span><span><i style="background:var(--prop-2)"></i>разгрузка</span><span>• веха</span><span>яркие — пройденные недели</span></div></div>';

    h += '<div class="card"><h2>Как устроена неделя</h2>' +
      '<p><b>Полная:</b> 5 тренировок по 60 минут, при желании до 90 (есть блок «если есть время»).<br>' + P.WEEK_ORDER_FULL + '</p>' +
      '<p><b>Минимальная</b> — на учёбу и экзамены: 3 тренировки по 30–40 минут. Контрольные упражнения сохраняются, поэтому прогресс не теряется. Переключатель — на экране «Сегодня», отдельно для каждой недели.</p>' +
      '<ul><li>A — верх: жимы · B — ягодицы и интервалы · C — тяги и осанка · D — круговая · E — всё тело и контроль.</li>' +
      '<li>В каждой тренировке: разминка, основная часть, кор и осанка, спокойная заминка.</li>' +
      '<li>Кардио — только интервалы на велотренажёре, без долгой ровной езды.</li>' +
      '<li>Веса растут медленно: сначала добиваешь верхнюю границу повторов во всех подходах, потом +2 кг.</li></ul></div>';

    h += '<div class="sec-title">Блоки</div>';
    P.SEGMENTS.forEach(function (seg) {
      var cur = hasStart && cw >= seg.weeks[0] && cw <= seg.weeks[1];
      var dates = hasStart ? dateRu(App.weekStart(seg.weeks[0])) + ' – ' + dateRu(Store.addDays(App.weekStart(seg.weeks[1]), 6)) : '';
      var wk = seg.weeks[0] === seg.weeks[1] ? 'неделя ' + seg.weeks[0] : 'недели ' + seg.weeks[0] + '–' + seg.weeks[1];
      var ms = P.MILESTONES.filter(function (m) { return m.week >= seg.weeks[0] && m.week <= seg.weeks[1]; })[0];
      h += '<div class="card seg-card' + (cur ? ' cur' : '') + '"><div class="row sb"><h3 style="margin:0">' + esc(seg.name) + '</h3>' + (cur ? '<span class="chip acc">сейчас</span>' : '') + '</div>' +
        '<p class="muted" style="font-size:14px;margin:2px 0 6px">' + wk + (dates ? ' · ' + dates : '') + (ms ? ' · <b>веха «' + ms.label + '»</b>' : '') + '</p>';
      if (seg.block) h += '<p>' + esc(seg.block.scheme) + '</p><p class="note">Новое: ' + esc(seg.block.novelty) + '</p>';
      else h += '<p>' + esc(seg.desc || '') + '</p>';
      h += '<div class="row" style="margin-top:6px">';
      for (var ww = seg.weeks[0]; ww <= seg.weeks[1]; ww++) h += '<a class="btn sm ghost" href="#/week/' + ww + '">Неделя ' + ww + '</a>';
      h += '</div></div>';
    });
    h += '<div class="card"><h2>Безопасность</h2><p>Программа собрана под сколиоз с ротацией и плоскостопие: без осевой нагрузки на позвоночник, без прыжков, кор — без скручиваний. Подробно — в разделе <a href="#/health">«Здоровье и допущения»</a>.</p></div>';
    box.innerHTML = h;
  };

  App.views.week = function (parts, q, box) {
    var w = Math.max(1, Math.min(52, +parts[0] || 1));
    var h = '<p><a href="#/plan">← План</a></p>';
    var seg = P.segmentOf(w);
    h += '<div class="card"><h1>Неделя ' + w + '</h1><p class="muted">' + esc(App.segLabel(w)) + (S().settings.startDate ? ' · ' + dateRu(App.weekStart(w)) + ' – ' + dateRu(Store.addDays(App.weekStart(w), 6)) : '') + '</p>' +
      (seg.block ? '<p>' + esc(seg.block.scheme) + '</p>' : '<p>' + esc(seg.desc || '') + '</p>') +
      '<div class="row"><a class="btn sm ghost" href="#/week/' + Math.max(1, w - 1) + '">‹ Неделя ' + Math.max(1, w - 1) + '</a><a class="btn sm ghost" href="#/week/' + Math.min(52, w + 1) + '">Неделя ' + Math.min(52, w + 1) + ' ›</a></div></div>';
    ['full', 'min'].forEach(function (mode) {
      var plan = App.weekPlan(w, mode);
      h += '<div class="sec-title">' + (mode === 'full' ? 'Полная неделя — 5 × 60 мин' : 'Минимальная неделя — 3 × 30–40 мин') + '</div>';
      plan.days.forEach(function (d) {
        h += '<div class="card"><div class="row sb"><h3 style="margin:0">' + d.code + ' · ' + esc(d.title) + '</h3><a class="btn sm" href="#/today?w=' + w + '&d=' + d.code + '" data-act="openday" data-w="' + w + '" data-m="' + mode + '">Открыть</a></div><p class="muted" style="font-size:14px">' + esc(d.focus) + '</p><ul>';
        d.items.forEach(function (it) {
          if (it.measure) h += '<li>Замеры: вес и талия</li>';
          else if (it.circuit) h += '<li><b>' + esc(it.circuit.title) + '</b>: ' + it.circuit.list.map(function (x) { return esc(EX[typeof x === 'string' ? x : x.ex].name); }).join(', ') + '</li>';
          else if (it.ex === 'bike_hiit' && it.proto) h += '<li>Велотренажёр: ' + esc(P.protoText(it.proto, it.n)) + '</li>';
          else if (EX[it.ex]) h += '<li>' + (it.ss ? '<span class="chip">' + it.ss + '</span> ' : '') + esc(EX[it.ex].name) + ' — ' + (it.test ? 'тест, ' + esc(it.reps) : (it.result ? esc(it.reps) : it.sets + ' × ' + esc(it.reps))) + '</li>';
        });
        h += '</ul></div>';
      });
    });
    box.innerHTML = h;
  };

  // ================= ПРОГРЕСС =================
  function pullSeries() {
    var by = {};
    Store.exHistory('pullup').forEach(function (h) { h.sets.forEach(function (s) { var r = +s.r; if (r > 0 && (!by[h.date] || r > by[h.date].v)) by[h.date] = { date: h.date, v: r }; }); });
    return Object.keys(by).sort().map(function (d) { return by[d]; });
  }
  function G() { return +S().settings.weightGoal || 5; }
  var METRICS = [
    { id: 'weight', name: 'Вес тела', unit: 'кг', dec: 1, lower: true, def: 82, est: true, series: function () { return Store.bodySeries('weight'); }, goals: [function (b) { return b - 0.3 * G(); }, function (b) { return b - 0.8 * G(); }, function (b) { return b - G(); }, function (b) { return b - G(); }], note: 'Цель — минус ' + '{G}' + ' кг за 3–5 месяцев, дальше держим вес и меняем состав тела.' },
    { id: 'waist', name: 'Талия', unit: 'см', dec: 1, lower: true, def: null, series: function () { return Store.bodySeries('waist'); }, goals: [function (b) { return b - 2; }, function (b) { return b - 4; }, function (b) { return b - 6; }, function (b) { return b - 7; }], note: 'Главный показатель для боков.' },
    { id: 'pushups', name: 'Отжимания подряд', unit: 'раз', dec: 0, def: 12, est: true, series: function () { return Store.testSeries('pushups'); }, goals: [function (b) { return b + 5; }, function (b) { return b + 10; }, function (b) { return b + 18; }, function (b) { return Math.max(b + 28, 40); }], note: 'К году — вернуть школьные 40+, но уже без крепатуры.' },
    { id: 'db_press', name: 'Жим гантелей лёжа', unit: 'кг на 10', dec: 1, def: 12, est: true, cap: 'db', series: function () { return Store.strengthSeries('db_press'); }, goals: [function (b) { return b + 2; }, function (b) { return b + 4; }, function (b) { return b + 7; }, function (b) { return b + 10; }] },
    { id: 'db_row', name: 'Тяга гантели с опорой', unit: 'кг на 10', dec: 1, def: 14, est: true, cap: 'db', series: function () { return Store.strengthSeries('db_row'); }, goals: [function (b) { return b + 2; }, function (b) { return b + 4; }, function (b) { return b + 7; }, function (b) { return b + 10; }] },
    { id: 'hip_thrust', name: 'Мост со штангой', unit: 'кг на 10', dec: 1, def: 40, est: true, cap: 'bar', series: function () { return Store.strengthSeries('hip_thrust'); }, goals: [function (b) { return b + 10; }, function (b) { return b + 15; }, function (b) { return b + 25; }, function (b) { return b + 35; }] },
    { id: 'plank', name: 'Планка', unit: 'с', dec: 0, def: 60, est: true, series: function () { return Store.testSeries('plank'); }, goals: [function (b) { return b + 15; }, function (b) { return Math.max(b + 30, 90); }, function (b) { return Math.max(b + 45, 120); }, function (b) { return Math.max(b + 60, 150); }] },
    { id: 'sideplank', name: 'Боковая планка (слабая сторона)', unit: 'с', dec: 0, def: 40, est: true, series: function () { return Store.testSeries('sideplank'); }, goals: [function (b) { return b + 10; }, function (b) { return Math.max(b + 20, 60); }, function (b) { return Math.max(b + 30, 75); }, function (b) { return Math.max(b + 40, 90); }] },
    { id: 'bike5', name: 'Велотест 5 минут', unit: 'км', dec: 2, def: null, series: function () { return Store.testSeries('bike5'); }, goals: [function (b) { return b * 1.05; }, function (b) { return b * 1.10; }, function (b) { return b * 1.18; }, function (b) { return b * 1.25; }], note: 'Каждый тест — на том же уровне сопротивления.' },
    { id: 'choc', name: 'Шоколад в день', unit: 'г', dec: 0, lower: true, fixedBase: 100, series: function () { return Store.chocWeekly(); }, goals: [function () { return 75; }, function () { return 50; }, function () { return 30; }, function () { return 25; }], note: 'Среднее за неделю.' },
    { id: 'pullups', hang: true, name: 'Подтягивания', unit: 'раз', dec: 0, def: 4, est: true, series: pullSeries, goals: [function (b) { return b; }, function (b) { return b + 2; }, function (b) { return b + 4; }, function (b) { return Math.max(b + 8, 12); }] }
  ];
  function metrics() { var hang = S().settings.ortho.hang; return METRICS.filter(function (m) { return !m.hang || hang; }); }
  function roundT(m, v) {
    if (m.unit === 'кг на 10' || m.id === 'weight') return Math.round(v * 2) / 2;
    if (m.dec === 2) return Math.round(v * 100) / 100;
    if (m.dec === 1) return Math.round(v * 10) / 10;
    return Math.round(v);
  }
  function mval(m, v, isTarget) {
    if (v == null) return '—';
    if (m.unit === 'кг на 10' && !isTarget) return num(Math.round(v * 2) / 2) + ' кг на 10';
    if (m.unit === 'кг на 10') {
      var cap = m.cap === 'bar' ? +S().settings.barMax || 60 : +S().settings.dbMax || 20;
      if (v > cap) { var reps = Math.round(30 * (v * (4 / 3) / cap - 1)); return '≈ ' + num(v) + ' кг на 10 — это ' + cap + ' кг × ' + reps; }
      return num(v) + ' кг на 10';
    }
    return num(v, m.dec) + ' ' + m.unit;
  }
  function goalInfo(m, mi, upTo) {
    var ser = m.series();
    var base = m.fixedBase != null ? m.fixedBase : (ser.length ? ser[0].v : m.def);
    var est = m.fixedBase == null && !ser.length;
    if (base == null) return { ser: ser, base: null };
    var tgt = roundT(m, m.goals[mi](base));
    var upd = upTo ? ser.filter(function (x) { return x.date <= upTo; }) : ser;
    var cur = upd.length ? upd[upd.length - 1].v : null;
    var pct = 0, ok = false;
    if (cur != null && tgt !== base) {
      pct = m.lower ? (base - cur) / (base - tgt) : (cur - base) / (tgt - base);
      ok = m.lower ? cur <= tgt : cur >= tgt;
    }
    return { ser: ser, base: base, est: est, tgt: tgt, cur: cur, pct: Math.max(0, Math.min(1, pct)), ok: ok };
  }
  App.goalInfo = goalInfo; App.METRICS = METRICS;

  App.views.progress = function (parts, q, box) {
    var sub = parts[0] || '';
    var h = tabs([['#/progress', '', 'Вехи'], ['#/progress/charts', 'charts', 'Графики'], ['#/progress/log', 'log', 'Журнал']], sub);
    if (sub === 'charts') return charts(box, h);
    if (sub === 'log') return logView(box, h);
    var s = S();
    if (!s.settings.startDate) { box.innerHTML = h + '<div class="empty">Сначала выбери дату старта на экране «Сегодня».</div>'; return; }
    h += '<p class="note" style="margin:0 2px 10px">Цели считаются от твоих стартовых цифр из тестовой недели. Пока их нет — от оценки (помечено «оценка»).</p>';
    var t = Store.today();
    P.MILESTONES.forEach(function (ms, mi) {
      var date = Store.addDays(s.settings.startDate, ms.days), left = Store.diffDays(t, date);
      var upTo = left < -7 ? Store.addDays(date, 7) : null;
      var gs = metrics().map(function (m) { return { m: m, g: goalInfo(m, mi, upTo) }; }).filter(function (x) { return x.g.base != null && !(x.m.id === 'pullups' && mi === 0); });
      var okN = gs.filter(function (x) { return x.g.ok; }).length;
      h += '<div class="card"><div class="row sb"><h2 style="margin:0">' + ms.label + '</h2><span class="chip ' + (left < 0 ? '' : 'acc') + '">' + (left > 0 ? 'через ' + left + ' ' + plural(left, 'день', 'дня', 'дней') : left === 0 ? 'сегодня' : 'прошла') + '</span></div>' +
        '<p class="muted" style="font-size:14px">' + dateRu(date, true) + ' · неделя ' + ms.week + ' · ' + (upTo ? 'итог: ' : 'выполнено ') + okN + ' из ' + gs.length + '</p>' + (upTo ? '<p class="note">Цифры «сейчас» — на момент вехи (до недели после неё).</p>' : '');
      gs.forEach(function (x) {
        var m = x.m, g = x.g;
        h += '<div class="goal"><div class="row sb"><b>' + esc(m.name) + '</b>' + (g.ok ? '<span class="chip good">✓ есть</span>' : '') + '</div>' +
          '<div class="vals">Цель: <b>' + esc(mval(m, g.tgt, true)) + '</b> · старт: ' + esc(mval(m, g.base)) + (g.est ? ' (оценка)' : '') + ' · сейчас: ' + esc(mval(m, g.cur)) + '</div>' +
          '<div class="prog' + (g.ok ? ' good' : '') + '" style="margin-top:6px" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(g.pct * 100) + '" aria-label="' + esc(m.name) + '"><i style="width:' + (g.pct * 100).toFixed(0) + '%"></i></div></div>';
      });
      h += '</div>';
    });
    box.innerHTML = h;
  };

  function charts(box, h) {
    var s = S(), nm = App.nextMilestone();
    var mi = nm ? P.MILESTONES.indexOf(nm.m) : 3;
    h += '<p class="note" style="margin:0 2px 10px">Пунктир — цель ближайшей вехи' + (nm ? ' «' + nm.m.label + '»' : '') + '. Коснись графика, чтобы увидеть значение.</p>';
    var list = metrics();
    list.forEach(function (m, i) {
      var g = goalInfo(m, mi);
      var last = g.ser.length ? g.ser[g.ser.length - 1] : null;
      h += '<div class="card"><div class="row sb"><h3 style="margin:0">' + esc(m.name) + '</h3><span class="muted" style="font-size:13px">' + esc(m.unit) + '</span></div>' +
        (last ? '<div class="stat" style="margin:6px 0">' + num(last.v, m.dec) + ' <small>' + esc(m.unit) + ' · ' + dateRu(last.date) + '</small></div>' : '') +
        '<div id="ch' + i + '"></div>' +
        (g.ser.length ? '<details><summary>Таблица</summary><table class="tbl"><tr><th>Дата</th><th>Значение</th></tr>' + g.ser.slice().reverse().map(function (x) { return '<tr><td>' + dateRu(x.date, true) + '</td><td>' + num(x.v, m.dec) + (x.raw ? ' <span class="muted">(' + esc(x.raw) + ')</span>' : '') + '</td></tr>'; }).join('') + '</table></details>' : '') +
        (m.unit === 'кг на 10' ? '<p class="note">Расчёт: какой вес ты поднял бы 10 раз по лучшему подходу дня. Так можно сравнивать 14 × 12 и 16 × 8.</p>' : '') + '</div>';
    });
    box.innerHTML = h;
    list.forEach(function (m, i) {
      var g = goalInfo(m, mi);
      Charts.line(document.getElementById('ch' + i), {
        data: g.ser, unit: m.unit === 'кг на 10' ? 'кг на 10' : m.unit, title: m.name,
        fmt: function (v) { return num(v, m.dec === 2 ? 2 : (Math.abs(v) < 100 && m.dec ? 1 : 0)); },
        target: g.tgt != null ? { v: g.tgt, label: 'Цель' } : null,
        empty: m.id === 'waist' || m.id === 'weight' ? 'Добавь замер на вкладке «Журнал» или в тренировке' : m.id === 'choc' ? 'Отмечай шоколад на вкладке «Питание»' : 'Появится после первого теста или тренировки'
      });
    });
  }

  function logView(box, h) {
    var s = S(), t = Store.today();
    h += '<div class="card"><h2>Добавить замер</h2><div class="two">' +
      '<label class="field"><span>Дата</span><input type="date" id="lbDate" value="' + t + '"></label>' +
      '<label class="field"><span>Вес, кг</span><input inputmode="decimal" id="lbW"></label>' +
      '<label class="field"><span>Талия, см</span><input inputmode="decimal" id="lbWaist"></label>' +
      '<label class="field"><span>Бёдра, см</span><input inputmode="decimal" id="lbHips"></label>' +
      '<label class="field"><span>Грудь, см</span><input inputmode="decimal" id="lbChest"></label>' +
      '<label class="field"><span>Рука, см</span><input inputmode="decimal" id="lbArm"></label></div>' +
      '<button class="btn" data-act="addBody">Сохранить замер</button></div>';
    h += '<div class="card"><h2>Добавить тест вручную</h2><div class="two">' +
      '<label class="field"><span>Тест</span><select id="ltM"><option value="pushups">Отжимания, раз</option><option value="plank">Планка, с</option><option value="sideplank">Боковая планка, с</option><option value="bike5">Велотест 5 мин, км</option></select></label>' +
      '<label class="field"><span>Результат</span><input inputmode="decimal" id="ltV"></label></div>' +
      '<label class="field"><span>Дата</span><input type="date" id="ltDate" value="' + t + '"></label>' +
      '<button class="btn" data-act="addTest">Сохранить тест</button></div>';
    // список
    var rows = [];
    s.body.forEach(function (b) { rows.push({ date: b.date, kind: 'body', b: b }); });
    s.tests.forEach(function (x) { rows.push({ date: x.date, kind: 'test', t: x }); });
    Store.sessionsSorted().forEach(function (x) { rows.push({ date: x.date, kind: 'sess', s: x }); });
    rows.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
    h += '<div class="sec-title">История</div>';
    if (!rows.length) h += '<div class="empty">Записей пока нет.</div>';
    var tn = { pushups: 'Отжимания', plank: 'Планка', sideplank: 'Боковая планка', bike5: 'Велотест' };
    h += '<div class="card"><ul class="lst">' + rows.slice(0, 200).map(function (r) {
      if (r.kind === 'body') {
        var b = r.b, parts = [];
        if (b.weight != null) parts.push('вес ' + num(b.weight) + ' кг');
        if (b.waist != null) parts.push('талия ' + num(b.waist) + ' см');
        if (b.hips != null) parts.push('бёдра ' + num(b.hips));
        if (b.chest != null) parts.push('грудь ' + num(b.chest));
        if (b.arm != null) parts.push('рука ' + num(b.arm));
        return '<li><div class="grow"><b>Замер</b><small class="muted">' + dateRu(b.date, true) + ' · ' + esc(parts.join(', ')) + '</small></div><button class="btn sm danger" data-act="delBody" data-id="' + esc(b.id) + '" aria-label="Удалить замер">✕</button></li>';
      }
      if (r.kind === 'test') return '<li><div class="grow"><b>' + esc(tn[r.t.metric] || r.t.metric) + ': ' + num(r.t.v, 2) + '</b><small class="muted">' + dateRu(r.t.date, true) + ' · вручную</small></div><button class="btn sm danger" data-act="delTest" data-id="' + esc(r.t.id) + '" aria-label="Удалить тест">✕</button></li>';
      var x = r.s, n = 0;
      for (var k in x.items) n += (x.items[k].sets || []).filter(function (z) { return z && z.done; }).length + (x.items[k].test != null && x.items[k].test !== '' ? 1 : 0) + (x.items[k].result ? 1 : 0);
      return '<li><div class="grow"><b>Неделя ' + x.week + ' · ' + esc(x.code) + (x.mode === 'min' ? ' (минимум)' : '') + '</b><small class="muted">' + dateRu(x.date, true) + ' · ' + (x.done ? 'сделана' : 'не завершена') + ' · записей: ' + n + '</small></div>' +
        '<a class="btn sm ghost" href="#/today?w=' + x.week + '&d=' + esc(x.code) + '" data-act="openday" data-w="' + x.week + '" data-m="' + x.mode + '">Открыть</a></li>';
    }).join('') + '</ul></div>';
    box.innerHTML = h;
  }

  // ================= ПИТАНИЕ =================
  function fracLabel(g, bar) {
    if (g == null) return '—';
    var f = g / bar;
    var map = [[0, '0'], [0.25, '¼'], [0.5, '½'], [0.75, '¾'], [1, '1 плитка']];
    for (var i = 0; i < map.length; i++) if (Math.abs(f - map[i][0]) < 0.01) return map[i][1] + (f > 0 && f < 1 ? ' плитки' : '');
    return Math.round(g) + ' г';
  }
  App.views.food = function (parts, q, box) {
    var sub = parts[0] || '';
    var h = tabs([['#/food', '', 'Шоколад'], ['#/food/targets', 'targets', 'Ориентиры'], ['#/food/days', 'days', 'Примеры дней'], ['#/food/veg', 'veg', 'Овощи'], ['#/food/tips', 'tips', 'Советы']], sub);
    if (sub === 'targets') return foodTargets(box, h);
    if (sub === 'days') return foodDays(box, h, q);
    if (sub === 'veg') return foodVeg(box, h);
    if (sub === 'tips') return foodTips(box, h);
    chocView(box, h, q);
  };

  function chocView(box, h, q) {
    var s = S(), st = s.settings, C = N.CHOC, bar = +st.barGrams || 100;
    var stage = C.stages[Math.min(st.chocStage || 0, C.stages.length - 1)];
    var t = Store.today(), d = q.date || t;
    var val = s.choc[d] != null ? +s.choc[d] : null;
    var last7 = Store.chocLast7();
    var inLimit = last7.filter(function (x) { return x.v != null && x.v <= stage.grams; }).length;
    var logged = last7.filter(function (x) { return x.v != null; }).length;
    var streak = 0;
    for (var i = last7.length - 1; i >= 0; i--) {
      var x = last7[i];
      if (x.v == null && i === last7.length - 1) continue;
      if (x.v != null && x.v <= stage.grams) streak++; else break;
    }
    var since = st.chocStageSince ? Store.diffDays(st.chocStageSince, t) : 0;
    var canNext = (st.chocStage || 0) < C.stages.length - 1 && inLimit >= 5 && since >= 7;
    h += '<div class="card"><div class="row sb"><h2 style="margin:0">Ступень ' + stage.n + ': ' + esc(stage.name) + '</h2><span class="chip acc">≤ ' + stage.grams + ' г</span></div>' +
      '<p style="margin-top:6px">' + esc(stage.text) + '</p>' +
      '<div class="kv"><span>В норме за 7 дней</span><span>' + inLimit + ' из 7</span><span>Серия в норме</span><span>' + streak + ' ' + plural(streak, 'день', 'дня', 'дней') + '</span><span>На ступени</span><span>' + since + ' ' + plural(since, 'день', 'дня', 'дней') + '</span></div>' +
      (canNext ? '<div class="banner" style="margin-top:10px">5 из 7 дней в норме — можно переходить на следующую ступень.<div class="row"><button class="btn sm" data-act="chocNext">Перейти на ступень ' + (stage.n + 1) + '</button></div></div>' : '') +
      '</div>';

    var days = [];
    for (var k = 0; k < 7; k++) days.push(Store.addDays(t, -k));
    h += '<div class="card"><h2>Сколько шоколада</h2>' +
      '<label class="field"><span>День</span><select id="chocDay">' + days.map(function (dd, j) { return '<option value="' + dd + '"' + (dd === d ? ' selected' : '') + '>' + (j === 0 ? 'Сегодня' : j === 1 ? 'Вчера' : dateRu(dd)) + '</option>'; }).join('') + '</select></label>' +
      '<div class="choc-btns" role="group" aria-label="Порция">' + [[0, '0'], [0.25, '¼'], [0.5, '½'], [0.75, '¾'], [1, '1'], [1.5, '1+']].map(function (f) {
        var g = Math.round(f[0] * bar);
        return '<button data-act="choc" data-g="' + g + '" data-d="' + d + '" class="' + (val === g ? 'on' : '') + '" aria-label="' + f[1] + ' плитки">' + f[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="row"><label class="grow"><input inputmode="numeric" id="chocG" placeholder="или граммы" value="' + (val != null ? val : '') + '" aria-label="Граммы"></label><button class="btn ghost" data-act="chocG" data-d="' + d + '">Записать</button></div>' +
      '<p class="note">Отмечено: <b>' + esc(fracLabel(val, bar)) + '</b>' + (val != null ? (val <= stage.grams ? ' — в норме ступени ✓' : ' — выше нормы, ничего страшного') : '') + '. Плитка = ' + bar + ' г ≈ ' + Math.round(bar * C.kcalPer100 / 100) + ' ккал.</p>' +
      '<div class="sec-title" style="margin-top:12px">Ещё сегодня</div>' +
      '<label class="check"><input type="checkbox" data-act="habit" data-h="fruit" data-d="' + d + '"' + ((s.habits[d] || {}).fruit ? ' checked' : '') + '> Фрукт или ягоды</label>' +
      '<label class="check"><input type="checkbox" data-act="habit" data-h="veg" data-d="' + d + '"' + ((s.habits[d] || {}).veg ? ' checked' : '') + '> Овощ в любой форме (суп, запеканка, котлеты)</label>' +
      '</div>';

    h += '<div class="card"><h2>Последние 7 дней</h2><div id="chocBars"></div><p class="note">Отмечено дней: ' + logged + ' из 7. Пунктир — норма твоей ступени.</p>' +
      '<details><summary>Таблица</summary><table class="tbl"><tr><th>День</th><th>Граммы</th></tr>' + last7.slice().reverse().map(function (x) { return '<tr><td>' + dateRu(x.date) + '</td><td>' + (x.v != null ? x.v : '—') + '</td></tr>'; }).join('') + '</table></details></div>';

    h += '<div class="card"><h2>Ступени</h2><ul class="lst">' + C.stages.map(function (x) {
      return '<li><div class="grow"><b>' + x.n + '. ' + esc(x.name) + '</b>' + (x.n === stage.n ? ' <span class="chip acc">сейчас</span>' : '') + '<small class="muted">' + esc(x.weeks) + ' · до ' + x.grams + ' г</small></div></li>';
    }).join('') + '</ul>' +
      ((st.chocStage || 0) > 0 ? '<button class="link" data-act="chocPrev">Вернуться на ступень назад</button>' : '') +
      '<h3 style="margin-top:12px">Правила</h3><ul>' + C.rules.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
      '<h3>Что помогает</h3><ul>' + C.tricks.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul></div>';
    box.innerHTML = h;
    var WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
    Charts.bars(document.getElementById('chocBars'), {
      data: last7.map(function (x) { return { label: WD[Store.parseDate(x.date).getDay()], v: x.v }; }),
      target: stage.grams, targetLabel: 'Норма', unit: 'г', title: 'Шоколад по дням, граммы'
    });
    var sel = document.getElementById('chocDay');
    sel.addEventListener('change', function () { App.go('#/food?date=' + sel.value, true); });
  }

  function foodTargets(box, h) {
    var T = N.TARGETS;
    h += '<div class="card"><h2>Ориентиры на день</h2>' +
      [[T.kcal, T.kcalNote], [T.protein, T.proteinNote], [T.fiber, T.fiberNote], [T.water, T.waterNote]].map(function (x) { return '<div class="goal"><b>' + esc(x[0]) + '</b><p class="note">' + esc(x[1]) + '</p></div>'; }).join('') + '</div>';
    h += '<div class="card"><h2>Без подсчёта калорий: правило ладони</h2><ul>' +
      '<li>Белок (мясо, рыба, творог) — порция с ладонь, 4 раза в день.</li>' +
      '<li>Гарнир (гречка, рис, паста, картошка) — с кулак, 2–3 раза в день. В день тренировки — побольше.</li>' +
      '<li>Фрукты, ягоды, морковь, брокколи — горсть, 3–4 раза в день.</li>' +
      '<li>Жиры (масло, сыр, орехи) — с большой палец к каждому приёму.</li></ul></div>';
    h += '<div class="card"><h2>Как подстроить</h2><ul>' + T.adjust.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    h += '<div class="card"><h2>Продукты — без запретов</h2>' + N.PRODUCTS.map(function (p) { return '<h3>' + esc(p.level) + '</h3><ul>' + p.items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; }).join('') + '</div>';
    box.innerHTML = h;
  }

  function foodDays(box, h, q) {
    var cur = q.d || N.DAYS[0].id;
    h += '<div class="seg" role="group" aria-label="Пример дня" style="margin-bottom:12px;flex-wrap:wrap">' + N.DAYS.map(function (d) { return '<button class="' + (d.id === cur ? 'on' : '') + '" data-act="nav" data-href="#/food/days?d=' + d.id + '">' + esc(d.name) + '</button>'; }).join('') + '</div>';
    var d = N.DAYS.filter(function (x) { return x.id === cur; })[0] || N.DAYS[0];
    h += '<div class="card"><h2>' + esc(d.name) + '</h2><p class="muted">' + esc(d.total) + '</p>' +
      d.meals.map(function (m) { return '<div class="meal"><span class="t">' + esc(m.t) + '</span><span class="k">' + m.kcal + ' ккал · ' + m.p + ' г белка</span><span class="f">' + esc(m.food) + '</span></div>'; }).join('') +
      (d.note ? '<p class="note" style="margin-top:8px">' + esc(d.note) + '</p>' : '') + '</div>';
    h += '<p class="note">Цифры примерные (±10%), по справочным данным для сырых продуктов. Это примеры, а не меню-обязаловка: меняй продукты на похожие.</p>';
    box.innerHTML = h;
  }

  function foodVeg(box, h) {
    var V = N.VEG, F = N.FIBER;
    h += '<div class="card"><h2>Овощи без насилия над вкусом</h2><p>' + esc(V.intro) + '</p><ul>' + V.ways.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    h += '<div class="sec-title">Простые рецепты</div>' + V.recipes.map(function (r) { return '<div class="card"><div class="row sb"><h3 style="margin:0">' + esc(r.name) + '</h3><span class="chip">' + esc(r.time) + '</span></div><p style="margin-top:6px">' + esc(r.text) + '</p></div>'; }).join('');
    h += '<div class="card"><h2>Клетчатка: где брать</h2><ul class="lst">' + F.sources.map(function (x) { return '<li><div class="grow"><b>' + esc(x.name) + '</b><small class="muted">' + esc(x.note) + '</small></div></li>'; }).join('') + '</ul><p class="note">' + esc(F.tip) + '</p></div>';
    box.innerHTML = h;
  }

  function foodTips(box, h) {
    h += '<div class="card"><h2>Мучное</h2><ul>' + N.FLOUR.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    h += '<div class="card"><h2>Фастфуд раз в неделю</h2><ul>' + N.FASTFOOD.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    h += '<div class="card"><h2>Сон: к полуночи</h2><ul>' + N.SLEEP.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    box.innerHTML = h;
  }

  // ================= ЕЩЁ =================
  App.views.more = function (parts, q, box) {
    var items = [
      ['#/ex', 'Техника упражнений', 'Описание, ошибки и анимация каждого упражнения'],
      ['#/settings', 'Настройки', 'Дата старта, гантели, разрешения ортопеда, даты учёбы'],
      ['#/data', 'Резервная копия', 'Экспорт и импорт журнала в файл'],
      ['#/health', 'Здоровье и допущения', 'Сколиоз, плоскостопие, вопросы ортопеду'],
      ['#/install', 'Установка и обновление', 'Как поставить на телефон и проверить без интернета']
    ];
    var h = '<div class="card"><ul class="lst">' + items.map(function (x) { return '<li><div class="grow"><a href="' + x[0] + '"><b>' + x[1] + '</b></a><small class="muted">' + x[2] + '</small></div><span aria-hidden="true">›</span></li>'; }).join('') + '</ul></div>';
    if (App.installPrompt) h += '<div class="card"><h2>Установить приложение</h2><p>Добавь на главный экран, чтобы открывать как обычное приложение и без интернета.</p><button class="btn" data-act="install">Установить</button></div>';
    h += '<p class="note" style="text-align:center">Версия ' + esc(App.VERSION) + '</p>';
    box.innerHTML = h;
  };

  App.views.ex = function (parts, q, box) {
    if (parts[0] && EX[parts[0]]) {
      box.innerHTML = '<p><a href="#/ex">← Все упражнения</a></p><div class="card"><h1>' + esc(EX[parts[0]].name) + '</h1>' + App.exDetailsHtml(parts[0]) + '</div>';
      Figures.animate(box.querySelector('#figAnim'), EX[parts[0]].fig);
      return;
    }
    var s = S(), fl = App.flags();
    var h = '<div class="card"><h1>Техника упражнений</h1><input type="search" id="exSearch" placeholder="Поиск: жим, мост, планка…" aria-label="Поиск упражнения"></div><div id="exList"></div>';
    box.innerHTML = h;
    function draw(f) {
      f = (f || '').toLowerCase();
      var out = '';
      Object.keys(EXERCISES.groups).forEach(function (g) {
        var list = EXERCISES.list.filter(function (e) { return e.group === g && (!f || e.name.toLowerCase().indexOf(f) >= 0 || e.muscles.toLowerCase().indexOf(f) >= 0); });
        if (!list.length) return;
        out += '<div class="sec-title">' + esc(EXERCISES.groups[g]) + '</div><div class="card"><ul class="lst">' + list.map(function (e) {
          var lock = (e.needs === 'legs' && !fl.legs) || (e.needs === 'hang' && !fl.hang) ? ' <span class="chip warn">после ортопеда</span>' : e.needs === 'rack' ? ' <span class="chip">нужна стойка</span>' : '';
          return '<li><button class="ex-thumb ic" data-act="ex" data-id="' + e.id + '" aria-label="Техника: ' + esc(e.name) + '">' + App.thumb(e.id) + '</button><div class="grow"><button class="ex-name" data-act="ex" data-id="' + e.id + '">' + esc(e.name) + '</button>' + lock + '<small class="muted">' + esc(e.muscles) + '</small></div></li>';
        }).join('') + '</ul></div>';
      });
      document.getElementById('exList').innerHTML = out || '<div class="empty">Ничего не нашлось.</div>';
    }
    draw('');
    document.getElementById('exSearch').addEventListener('input', function (e) { draw(e.target.value); });
  };

  App.views.settings = function (parts, q, box) {
    var st = S().settings, o = st.ortho;
    function inp(path, label, type, val, attrs) {
      return '<label class="field"><span>' + label + '</span><input type="' + type + '" data-set="' + path + '" value="' + esc(val == null ? '' : val) + '" ' + (attrs || '') + '></label>';
    }
    function chk(path, label, val, note) {
      return '<label class="check"><input type="checkbox" data-set="' + path + '"' + (val ? ' checked' : '') + '> <span>' + label + (note ? '<br><small class="muted">' + note + '</small>' : '') + '</span></label>';
    }
    var h = '<div class="card"><h1>Настройки</h1>' +
      inp('startDate', 'Дата старта (первый день тестовой недели)', 'date', st.startDate) +
      '<button class="btn sm ghost" data-act="shift">Пропустил неделю — сдвинуть план на 7 дней</button>' +
      '<p class="note">Болел или уезжал — сдвинь план, чтобы не перескакивать блоки. Записи не пропадут.</p></div>';
    h += '<div class="card"><h2>Ортопед</h2>' +
      chk('ortho.visited', 'Был у ортопеда', o.visited) +
      chk('ortho.legs', 'Разрешил выпады, сплит-приседания и гоблет-присед с лёгкими гантелями', o.legs, 'Добавит сплит-присед и заменит присед к скамье на гоблет-присед.') +
      chk('ortho.hang', 'Разрешил вис и подтягивания', o.hang, 'Добавит подтягивания в тренировку C и вис в заминку. Турник в дверной проём — купить.') +
      '<p class="note">Включай только то, что врач прямо разрешил. Не уверен — оставь выключенным.</p></div>';
    h += '<div class="card"><h2>Оборудование</h2><div class="two">' +
      inp('dbStep', 'Шаг гантелей, кг', 'number', st.dbStep, 'step="0.5" min="0.5" inputmode="decimal"') +
      inp('dbMax', 'Максимум гантели, кг', 'number', st.dbMax, 'step="0.5" min="2" inputmode="decimal"') +
      inp('barMax', 'Максимум штанги, кг', 'number', st.barMax, 'step="2.5" min="20" inputmode="decimal"') +
      inp('barGrams', 'Вес плитки шоколада, г', 'number', st.barGrams, 'step="5" min="20" inputmode="numeric"') + '</div>' +
      chk('rack', 'Есть стойка со страховочными упорами для жима штанги', st.rack, 'Тогда в силовых блоках появится вариант «жим штанги лёжа».') + '</div>';
    h += '<div class="card"><h2>Цели и даты</h2>' +
      inp('weightGoal', 'Сколько кг хочешь сбросить', 'number', st.weightGoal, 'step="0.5" min="0" max="15" inputmode="decimal"') +
      '<div class="two">' + inp('examDate', 'Дата экзамена', 'date', st.examDate) + inp('semesterDate', 'Начало семестра', 'date', st.semesterDate) + '</div>' +
      '<p class="note">За неделю до этих дат на экране «Сегодня» появится подсказка включить минимальную неделю.</p>' +
      '<label class="field"><span>Режим недели по умолчанию</span><select data-set="defaultMode"><option value="full"' + (st.defaultMode === 'full' ? ' selected' : '') + '>Полная: 5 × 60 мин</option><option value="min"' + (st.defaultMode === 'min' ? ' selected' : '') + '>Минимальная: 3 × 30–40 мин</option></select></label></div>';
    h += '<div class="card"><h2>Экран и звук</h2>' +
      '<label class="field"><span>Тема</span><select data-set="theme"><option value="auto"' + (st.theme === 'auto' ? ' selected' : '') + '>Как в телефоне</option><option value="light"' + (st.theme === 'light' ? ' selected' : '') + '>Светлая</option><option value="dark"' + (st.theme === 'dark' ? ' selected' : '') + '>Тёмная</option></select></label>' +
      chk('sound', 'Звуковые сигналы таймера', st.sound !== false) + '</div>';
    box.innerHTML = h;
  };

  App.views.data = function (parts, q, box) {
    var s = S(), n = Store.sessionsSorted().length;
    var size = 0; try { size = (localStorage.getItem('workingout.v1') || '').length; } catch (e) { /* ignore */ }
    var h = '<div class="card"><h1>Резервная копия</h1>' +
      '<p>Журнал хранится только на этом телефоне, в памяти браузера. Если очистить данные Chrome, удалить приложение или сменить телефон — записи пропадут. Поэтому раз в 1–2 недели сохраняй файл.</p>' +
      '<div class="kv"><span>Тренировок в журнале</span><span>' + n + '</span><span>Замеров</span><span>' + s.body.length + '</span><span>Последняя копия</span><span>' + (s.meta.lastExport ? dateRu(s.meta.lastExport, true) : 'не было') + '</span><span>Размер</span><span>' + Math.max(1, Math.round(size / 1024)) + ' КБ</span></div></div>';
    h += '<div class="card"><h2>Сохранить</h2><p class="note">Файл попадёт в «Загрузки». Лучше сразу отправить его себе в Telegram или на Google Диск.</p>' +
      '<div class="row"><button class="btn" data-act="export">Скачать файл</button><button class="btn ghost" data-act="share">Отправить…</button></div></div>';
    h += '<div class="card"><h2>Восстановить из файла</h2><p class="note">Текущие данные на этом телефоне заменятся данными из файла.</p>' +
      '<input type="file" id="impFile" accept="application/json,.json" aria-label="Файл резервной копии"></div>';
    h += '<div class="card"><h2>Сбросить всё</h2><p class="note">Удалит журнал и настройки с этого телефона. Сначала сохрани копию.</p><button class="btn danger" data-act="reset">Удалить все данные</button></div>';
    box.innerHTML = h;
    document.getElementById('impFile').addEventListener('change', function (e) {
      var f = e.target.files[0];
      if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        try {
          if (!confirm('Заменить данные на этом телефоне данными из файла «' + f.name + '»?')) return;
          Store.importJSON(String(r.result));
          App.reload();
          App.toast('Данные восстановлены');
          App.go('#/today', true);
        } catch (err) { alert('Не получилось прочитать файл: ' + err.message); }
      };
      r.readAsText(f);
    });
  };

  App.views.health = function (parts, q, box) {
    var st = S().settings;
    var h = '<div class="card"><h1>Здоровье и допущения</h1>' +
      '<div class="banner warn"><b>До старта покажись ортопеду</b>, желательно со свежим снимком позвоночника. Программа составлена осторожно, но это не медицинская консультация.</div>' +
      '<h2>Сколиоз с ротацией</h2><p>Позвонки развёрнуты вокруг оси, левая сторона корпуса чуть выдвинута вперёд. Источники сходятся: силовые обычно можно, но лёжа или с опорой грудью и спиной, без сжатия позвоночника по оси. Часть врачей строже — поэтому нужен осмотр.</p>' +
      '<h3>Исключено до разрешения врача</h3><ul><li>Приседания со штангой на плечах</li><li>Становая тяга</li><li>Жим стоя над головой</li><li>Тяги в наклоне без опоры</li><li>Скручивания и наклоны корпуса с весом</li><li>Махи гирей, рывковые движения</li></ul>' +
      '<h3>Можно</h3><ul><li>Жим лёжа (гантели; штанга — со стойкой и страховкой)</li><li>Тяга гантели с опорой на скамью, тяга лёжа на животе на скамье</li><li>Разводки, руки сидя и лёжа</li><li>Ягодичный мост, в том числе со штангой на тазу</li><li>Кор без скручиваний: планки, «мёртвый жук», «птица-собака»</li><li>Велотренажёр</li></ul>' +
      '<h3>После одобрения врача</h3><ul><li>Выпады и сплит-приседания с лёгкими гантелями</li><li>Гоблет-присед</li><li>Вис и подтягивания</li></ul>' +
      '<p class="note">Асимметричные корректирующие упражнения — только по назначению врача. В программе всё делается одинаково на обе стороны.</p>' +
      '<h2>Плоскостопие</h2><p>Минимум прыжков и ударов — в программе их нет. Тренируйся в обуви с поддержкой стопы. Есть упражнения для свода: «короткая стопа» и подъёмы на носки.</p></div>';
    h += '<div class="card"><h2>Что спросить у ортопеда</h2><ul>' +
      '<li>Какая степень сколиоза и есть ли прогрессирование?</li>' +
      '<li>Можно ли осевую нагрузку: гоблет-присед, выпады с гантелями? С каким весом?</li>' +
      '<li>Можно ли вис на турнике и подтягивания?</li>' +
      '<li>Можно ли жим лёжа со штангой и ягодичный мост со штангой?</li>' +
      '<li>Нужны ли корректирующие (асимметричные) упражнения или ЛФК? Какие?</li>' +
      '<li>Нужны ли стельки при плоскостопии?</li></ul>' +
      '<p class="note">Что разрешили — отметь в <a href="#/settings">настройках</a>, программа сама добавит упражнения.</p></div>';
    h += '<div class="card"><h2>Допущения программы</h2><ul>' +
      '<li>Ортопед: ' + (st.ortho.visited ? 'осмотр был' : 'ещё не был') + ' → осевая нагрузка ' + (st.ortho.legs ? 'с лёгкими гантелями разрешена' : 'исключена') + ', вис ' + (st.ortho.hang ? 'разрешён' : 'исключён') + '.</li>' +
      '<li>Гантели: пара регулируемых (подтверждено), от 2 до ' + st.dbMax + ' кг, шаг ' + st.dbStep + ' кг (шаг — допущение, поправь в настройках).</li>' +
      '<li>Скамьи только ровные (подтверждено): вместо тяги на наклонной — тяга лёжа на животе на ровной скамье и тяга одной рукой с опорой; жима на наклонной нет.</li>' +
      '<li>Штанга до ' + st.barMax + ' кг. Стойки со страховкой ' + (st.rack ? 'есть' : 'нет или неизвестно') + ' → жим штанги ' + (st.rack ? 'включён как вариант' : 'выключен, жмём гантели') + '.</li>' +
      '<li>Вес 80–85 кг и талия — оценки, весов не было. Стартовые цифры берутся из тестовой недели.</li>' +
      '<li>Калории — расчёт по формуле Миффлина — Сан Жеора для 20 лет, 180 см, ~82 кг и 5 тренировок в неделю, а не замер. Корректируй по весам.</li>' +
      '<li>Цель по весу — минус ' + st.weightGoal + ' кг за 3–5 месяцев (поправь в настройках), темп 0,3–0,5 кг в неделю.</li>' +
      '<li>Алкоголь и курение не учтены — данных нет.</li>' +
      '<li>Активность вне зала — студент, много сидит. 7–8 тысяч шагов в день — бонус, не обязаловка.</li>' +
      '<li>Готовишь сам, бюджет средний (подтверждено).</li>' +
      '<li>Даты экзамена и семестра ' + (st.examDate || st.semesterDate ? 'указаны в настройках' : 'не указаны — поставь их в настройках') + '.</li></ul></div>';
    box.innerHTML = h;
  };

  App.views.install = function (parts, q, box) {
    var standalone = global.matchMedia && matchMedia('(display-mode: standalone)').matches;
    var h = '<div class="card"><h1>Установка и обновление</h1>' +
      (standalone ? '<div class="banner">Приложение уже установлено и открыто как приложение ✓</div>' : '') +
      '<h2>Поставить на телефон</h2><ol><li>Открой ссылку на сайт в Chrome на Android.</li><li>Меню ⋮ → «Установить приложение» (или «Добавить на главный экран»).</li><li>Подтверди. Иконка появится на главном экране.</li></ol>' +
      (App.installPrompt ? '<button class="btn" data-act="install">Установить сейчас</button>' : '') +
      '<h2>Проверить без интернета</h2><ol><li>Открой приложение один раз с интернетом и подожди 5–10 секунд — файлы сохранятся.</li><li>Включи режим полёта.</li><li>Закрой приложение и открой снова с иконки — всё должно работать, включая журнал и таймеры.</li></ol>' +
      '<p class="note">Видео по ссылкам «YouTube» без интернета не откроются — это нормально, анимации и описания работают.</p>' +
      '<h2>Обновления</h2><p>Когда в репозиторий на GitHub загружены новые файлы, приложение при следующем запуске с интернетом покажет «Есть новая версия — Обновить». Журнал при обновлении сохраняется.</p></div>';
    box.innerHTML = h;
  };

  // ================= действия этих экранов =================
  function setPath(obj, path, val) {
    var p = path.split('.'), o = obj;
    for (var i = 0; i < p.length - 1; i++) o = o[p[i]] = o[p[i]] || {};
    o[p[p.length - 1]] = val;
  }
  document.addEventListener('change', function (e) {
    var el = e.target, path = el.getAttribute('data-set');
    if (path) {
      var v = el.type === 'checkbox' ? el.checked : el.type === 'number' ? (el.value === '' ? '' : toNum(el.value)) : el.value;
      if (path === 'startDate' && !v) return;
      setPath(S().settings, path, v);
      Store.save(true);
      if (path === 'theme') App.applyTheme();
      App.toast('Сохранено', 1200);
      return;
    }
    if (el.getAttribute('data-act') === 'habit') {
      var d = el.getAttribute('data-d'), hk = el.getAttribute('data-h');
      S().habits[d] = S().habits[d] || {};
      S().habits[d][hk] = el.checked;
      Store.save(true);
    }
  });

  App.onAct = function (a, b, e) {
    var s = S();
    switch (a) {
      case 'nav': App.closeSheet(true); history.replaceState(null, '', b.getAttribute('data-href')); App.route(); return false;
      case 'openday': App.setMode(+b.getAttribute('data-w'), b.getAttribute('data-m')); return true;
      case 'choc': case 'chocG': (function () {
        var d = b.getAttribute('data-d');
        var g = a === 'choc' ? +b.getAttribute('data-g') : toNum(document.getElementById('chocG').value);
        if (isNaN(g) || g < 0) { App.toast('Впиши граммы'); return; }
        s.choc[d] = Math.round(g);
        if (!s.settings.chocStageSince) s.settings.chocStageSince = Store.today();
        Store.save(true); Store.persist();
        App.go('#/food' + (d !== Store.today() ? '?date=' + d : ''), true);
      })(); return false;
      case 'chocNext': s.settings.chocStage = Math.min(4, (s.settings.chocStage || 0) + 1); s.settings.chocStageSince = Store.today(); Store.save(true); App.toast('Новая ступень. Ты справишься.'); App.route(); return false;
      case 'chocPrev': s.settings.chocStage = Math.max(0, (s.settings.chocStage || 0) - 1); s.settings.chocStageSince = Store.today(); Store.save(true); App.route(); return false;
      case 'addBody': (function () {
        var d = document.getElementById('lbDate').value || Store.today();
        var f = { weight: 'lbW', waist: 'lbWaist', hips: 'lbHips', chest: 'lbChest', arm: 'lbArm' }, rec = null, any = false;
        rec = s.body.filter(function (x) { return x.date === d; })[0];
        if (!rec) { rec = { id: 'b' + Date.now(), date: d }; }
        for (var k in f) { var v = toNum(document.getElementById(f[k]).value); if (!isNaN(v)) { rec[k] = v; any = true; } }
        if (!any) { App.toast('Впиши хотя бы одно значение'); return; }
        if (s.body.indexOf(rec) < 0) s.body.push(rec);
        Store.save(true); Store.persist(); App.toast('Замер сохранён'); App.route();
      })(); return false;
      case 'addTest': (function () {
        var v = toNum(document.getElementById('ltV').value);
        if (isNaN(v)) { App.toast('Впиши результат'); return; }
        s.tests.push({ id: 't' + Date.now(), date: document.getElementById('ltDate').value || Store.today(), metric: document.getElementById('ltM').value, v: v });
        Store.save(true); App.toast('Тест сохранён'); App.route();
      })(); return false;
      case 'delBody': if (confirm('Удалить этот замер?')) { s.body = s.body.filter(function (x) { return x.id !== b.getAttribute('data-id'); }); Store.save(true); App.route(); } return false;
      case 'delTest': if (confirm('Удалить этот тест?')) { s.tests = s.tests.filter(function (x) { return x.id !== b.getAttribute('data-id'); }); Store.save(true); App.route(); } return false;
      case 'shift': if (s.settings.startDate && confirm('Сдвинуть начало программы на 7 дней вперёд? Текущая неделя повторится.')) { s.settings.startDate = Store.addDays(s.settings.startDate, 7); Store.save(true); App.toast('План сдвинут на неделю'); App.route(); } return false;
      case 'reset': if (confirm('Точно удалить все данные? Это нельзя отменить.') && confirm('Последний шанс: копия сохранена?')) { Store.reset(); App.reload(); App.go('#/today', true); } return false;
      case 'install': if (App.installPrompt) { App.installPrompt.prompt(); App.installPrompt.userChoice.finally(function () { App.installPrompt = null; App.route(); }); } return false;
    }
    return true;
  };
})(window);
