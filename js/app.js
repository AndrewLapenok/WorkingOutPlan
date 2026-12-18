/* Ядро приложения: маршруты, экран «Сегодня», запись подходов, лист с техникой. */
(function (global) {
  'use strict';

  var EX = EXERCISES.by, P = PROGRAM;
  var App = global.App = { views: {}, VERSION: '1.0.0' };
  var S = null;
  var main, topTitle, topWk;

  // ---------- утилиты ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(v, d) {
    if (v == null || v === '' || isNaN(+v)) return '—';
    var k = Math.pow(10, d == null ? 1 : d);
    return String(Math.round(+v * k) / k).replace('.', ',');
  }
  function plural(n, a, b, c) { n = Math.abs(n) % 100; var n1 = n % 10; if (n > 10 && n < 20) return c; if (n1 > 1 && n1 < 5) return b; if (n1 === 1) return a; return c; }
  var MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  function dateRu(iso, withYear) {
    if (!iso) return '';
    var d = Store.parseDate(iso);
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + (withYear ? ' ' + d.getFullYear() : '');
  }
  function toNum(v) { if (v == null) return NaN; return parseFloat(String(v).replace(',', '.')); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  App.esc = esc; App.num = num; App.plural = plural; App.dateRu = dateRu; App.toNum = toNum;

  function toast(msg, ms) {
    var t = document.createElement('div');
    t.className = 'toast';
    t.setAttribute('role', 'status');
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, ms || 2600);
  }
  App.toast = toast;
  function save() { Store.save(); }
  App.save = save;

  // ---------- положение в программе ----------
  function cycle() { return S.settings.cycle || 1; }
  function currentWeek() {
    if (!S.settings.startDate) return 1;
    return Math.floor(Store.diffDays(S.settings.startDate, Store.today()) / 7) + 1;
  }
  function weekStart(w) { return Store.addDays(S.settings.startDate || Store.today(), (w - 1) * 7); }
  function modeFor(w) { return S.weekModes[(cycle() > 1 ? cycle() + ':' : '') + w] || S.settings.defaultMode || 'full'; }
  function setMode(w, m) { S.weekModes[(cycle() > 1 ? cycle() + ':' : '') + w] = m; save(); }
  function flags() { var o = S.settings.ortho || {}; return { legs: !!o.legs, hang: !!o.hang, rack: !!S.settings.rack }; }
  function weekPlan(w, mode) { return P.getWeek(w, mode || modeFor(w), flags()); }
  function sessKey(w, mode, code) { return (cycle() > 1 ? 'c' + cycle() + ':' : '') + Store.sessionKey(w, mode, code); }
  function getSess(w, mode, code, create) {
    var k = sessKey(w, mode, code);
    var s = S.sessions[k];
    if (!s && create) s = S.sessions[k] = { key: k, cycle: cycle(), week: w, mode: mode, code: code, date: Store.today(), done: false, items: {}, swaps: {} };
    return s || null;
  }
  function segLabel(w) {
    var seg = P.segmentOf(w);
    if (seg.kind === 'block') return seg.name + ' · ' + (w - seg.weeks[0] + 1) + '/' + (seg.weeks[1] - seg.weeks[0] + 1);
    return seg.name;
  }
  function nextMilestone() {
    var t = Store.today();
    for (var i = 0; i < P.MILESTONES.length; i++) {
      var m = P.MILESTONES[i], d = Store.addDays(S.settings.startDate || t, m.days);
      if (d >= t) return { m: m, date: d, left: Store.diffDays(t, d) };
    }
    return null;
  }
  App.currentWeek = currentWeek; App.weekStart = weekStart; App.modeFor = modeFor; App.setMode = setMode;
  App.weekPlan = weekPlan; App.getSess = getSess; App.segLabel = segLabel; App.nextMilestone = nextMilestone; App.flags = flags;

  // ---------- маршрутизация ----------
  var TAB_OF = { today: 'today', plan: 'plan', week: 'plan', progress: 'progress', food: 'food', more: 'more', ex: 'more', settings: 'more', data: 'more', health: 'more', install: 'more', about: 'more' };
  var lastView = '';
  function parseHash() {
    var h = location.hash.replace(/^#\/?/, '') || 'today';
    var qi = h.indexOf('?'), q = {};
    if (qi >= 0) {
      h.slice(qi + 1).split('&').forEach(function (p) { var kv = p.split('='); if (kv[0]) q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); });
      h = h.slice(0, qi);
    }
    return { parts: h.split('/'), q: q };
  }
  function go(hash, replace) {
    if (replace) history.replaceState(history.state, '', hash); else location.hash = hash;
    if (replace) route();
  }
  App.go = go;
  function route() {
    var r = parseHash(), v = r.parts[0];
    var tab = TAB_OF[v] || 'today';
    document.querySelectorAll('.nav a').forEach(function (a) {
      var on = a.getAttribute('data-tab') === tab;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var key = v + '/' + (r.parts[1] || '');
    if (key !== lastView) window.scrollTo(0, 0);
    lastView = key;
    updateTop();
    var fn = v === 'today' || !App.views[v] ? viewToday : App.views[v];
    main.innerHTML = '';
    fn(r.parts.slice(1), r.q, main);
  }
  App.route = route;
  function updateTop() {
    if (!S.settings.startDate) { topWk.textContent = ''; return; }
    var w = currentWeek();
    if (w < 1) topWk.textContent = 'Старт ' + dateRu(S.settings.startDate);
    else if (w > 52) topWk.textContent = 'Год пройден';
    else topWk.textContent = 'Нед. ' + w + '/52 · ' + segLabel(w);
  }

  // ---------- подсказки по весу ----------
  function repRange(reps, item) {
    if (!reps || (item && (item.pyramid || item.dens || item.result))) return null;
    var s = String(reps);
    if (/сумма|макс|дроп|%|тяжело|×/.test(s)) return null;
    var m = s.match(/(\d+)\s*[–-]\s*(\d+)/);
    if (m) return [+m[1], +m[2]];
    m = s.match(/\d+/);
    return m ? [+m[0], +m[0]] : null;
  }
  function stepFor(ex) {
    var bar = /Штанга/.test(ex.equip);
    return { step: bar ? 5 : (+S.settings.dbStep || 2), cap: bar ? (+S.settings.barMax || 60) : (+S.settings.dbMax || 20), bar: bar };
  }
  function lastFor(exId, curKey) {
    var h = Store.exHistory(exId).filter(function (x) { return x.key !== curKey; });
    return h.length ? h[h.length - 1] : null;
  }
  function fmtSets(sets, log) {
    return sets.map(function (s) {
      if (log === 'wr') return num(s.w) + '×' + (s.r || '—');
      if (log === 's') return (s.s || '—') + ' с';
      return s.r || '—';
    }).join(', ');
  }
  function suggest(ex, item, curKey) {
    var last = lastFor(ex.id, curKey);
    var rr = repRange(item.reps, item);
    var out = { w: '', r: rr ? rr[1] : '', s: '', text: '' };
    if (ex.log === 's') { var mm = String(item.reps || '').match(/\d+/); if (mm) out.s = +mm[0]; }
    if (!last) {
      if (ex.log === 'wr') out.text = 'Первый раз — подбери вес: повторы должны даваться с запасом 2–3.';
      return out;
    }
    var lastTxt = 'Прошлый раз (' + dateRu(last.date) + '): ' + fmtSets(last.sets, ex.log);
    if (ex.log === 'wr') {
      var ws = last.sets.map(function (s) { return toNum(s.w); }).filter(function (x) { return x > 0; });
      var lw = ws.length ? Math.max.apply(null, ws) : 0;
      var topW = last.sets.filter(function (s) { return toNum(s.w) === lw; });
      var allTop = rr && topW.length && topW.every(function (s) { return +s.r >= rr[1]; }) && last.sets.length >= Math.min(2, item.sets || 1);
      var st = stepFor(ex);
      out.w = lw || '';
      if (allTop) {
        if (lw + st.step <= st.cap) { out.w = lw + st.step; out.r = rr[0]; out.text = lastTxt + '. Все подходы на верхней границе — бери <b>' + num(out.w) + ' кг</b>.'; }
        else out.text = lastTxt + '. Вес на максимуме — добавляй повторы, паузу 2 с внизу или «полтора повтора».';
      } else if (rr) out.text = lastTxt + '. Держи <b>' + num(lw) + ' кг</b> и добей до ' + rr[1] + ' в каждом подходе.';
      else out.text = lastTxt + '.';
    } else {
      out.text = lastTxt + '.';
    }
    return out;
  }
  App.suggest = suggest; App.fmtSets = fmtSets;

  // ---------- фигурки ----------
  function thumb(exId, cls) {
    var e = EX[exId];
    if (!e) return '';
    return Figures.svg(e.fig, { cls: cls || '', label: e.name });
  }
  App.thumb = thumb;

  // ---------- экран «Сегодня» ----------
  function firstUndone(plan, w) {
    for (var i = 0; i < plan.days.length; i++) {
      var s = getSess(w, plan.mode, plan.days[i].code);
      if (!s || !s.done) return plan.days[i].code;
    }
    return null;
  }

  function viewWelcome(box) {
    box.innerHTML =
      '<div class="card"><h1>Привет! Это твоя программа на год</h1>' +
      '<p>Здесь план тренировок на 12 месяцев, техника каждого упражнения, журнал с графиками и раздел питания. Всё хранится на телефоне и работает без интернета.</p>' +
      '<ul><li>Каждые 2–3 недели — новые упражнения и форматы, чтобы не было скучно.</li><li>Контрольные упражнения не меняются — прогресс видно в цифрах.</li><li>Вехи на 1, 3, 6 и 12 месяцев с понятными целями.</li><li>Есть минимальная неделя — 3 тренировки по 30–40 минут на учёбу и экзамены.</li></ul></div>' +
      '<div class="banner warn"><b>Важно до старта.</b> Из-за сколиоза с ротацией в программе нет осевой нагрузки: никаких приседаний со штангой, становой и жимов стоя. Покажись ортопеду, желательно со свежим снимком, и спроси про осевые нагрузки, вис и подтягивания. <a href="#/health">Что спросить у врача</a></div>' +
      '<div class="card"><h2>Когда начинаешь?</h2>' +
      '<label class="field"><span>Первый день тестовой недели</span><input type="date" id="wStart" value="' + Store.today() + '"></label>' +
      '<label class="field"><span>Режим</span><select id="wMode"><option value="full">Полная неделя: 5 × 60–90 мин</option><option value="min">Минимальная: 3 × 30–40 мин</option></select></label>' +
      '<button class="btn block big" data-act="start">Начать</button>' +
      '<p class="note" style="margin-top:10px">Есть резервная копия? <a href="#/data">Восстановить из файла</a></p></div>';
  }

  function viewToday(parts, q, box) {
    if (!S.settings.startDate) return viewWelcome(box);
    var cw = currentWeek();
    if (cw > 52 && !q.w) return viewDoneYear(box);
    var w = q.w ? clamp(+q.w, 1, 52) : clamp(cw, 1, 52);
    var mode = modeFor(w);
    var plan = weekPlan(w, mode);
    var code = q.d || firstUndone(plan, w);
    var allDone = !code;
    if (!code) code = plan.days[plan.days.length - 1].code;
    var day = plan.days.filter(function (d) { return d.code === code; })[0] || plan.days[0];
    var h = '';

    h += banners(w, cw);

    // где я
    var nm = nextMilestone();
    h += '<div class="card"><div class="row sb"><div class="grow"><div class="muted" style="font-size:14px">' +
      (w === cw ? 'Эта неделя' : (w < cw ? 'Прошедшая неделя' : 'Будущая неделя')) + ' · ' + dateRu(weekStart(w)) + ' – ' + dateRu(Store.addDays(weekStart(w), 6)) + '</div>' +
      '<h2 style="margin:2px 0 0">Неделя ' + w + ' из 52</h2><div class="muted" style="font-size:14px">' + esc(segLabel(w)) + (plan.milestone ? ' · <b>веха «' + plan.milestone.label + '»</b>' : '') + '</div></div>' +
      '<div class="row"><a class="btn ghost sq" href="#/today?w=' + Math.max(1, w - 1) + '" aria-label="Предыдущая неделя">‹</a><a class="btn ghost sq" href="#/today?w=' + Math.min(52, w + 1) + '" aria-label="Следующая неделя">›</a></div></div>' +
      '<div class="prog" style="margin-top:10px" aria-hidden="true"><i style="width:' + (w / 52 * 100).toFixed(1) + '%"></i></div>' +
      (nm && w === cw ? '<p class="note" style="margin-top:8px">До вехи «' + nm.m.label + '» — ' + nm.left + ' ' + plural(nm.left, 'день', 'дня', 'дней') + ' (' + dateRu(nm.date) + '). <a href="#/progress">Цели</a></p>' : '') +
      (w !== cw && cw >= 1 && cw <= 52 ? '<p class="note"><a href="#/today">← к текущей неделе</a></p>' : '') +
      '</div>';

    // режим недели
    h += '<div class="seg" role="group" aria-label="Режим недели">' +
      '<button class="' + (mode === 'full' ? 'on' : '') + '" data-act="mode" data-m="full" data-w="' + w + '">Полная · 5 × 60</button>' +
      '<button class="' + (mode === 'min' ? 'on' : '') + '" data-act="mode" data-m="min" data-w="' + w + '">Минимум · 3 × 35</button></div>';

    // дни
    h += '<div class="days">';
    plan.days.forEach(function (d) {
      var s = getSess(w, mode, d.code);
      h += '<button class="' + (d.code === day.code ? 'on ' : '') + (s && s.done ? 'done' : '') + '" data-act="day" data-w="' + w + '" data-d="' + d.code + '" aria-label="Тренировка ' + d.code + (s && s.done ? ', сделана' : '') + '">' + d.code + (s && s.done ? '<small>✓</small>' : '<small>&nbsp;</small>') + '</button>';
    });
    h += '</div>';
    if (allDone && w === cw) h += '<div class="banner" style="margin-top:8px">Все тренировки недели сделаны. Отдыхай — следующая неделя начнётся ' + dateRu(weekStart(w + 1)) + '.</div>';
    h += '<p class="note" style="margin:4px 2px 12px">' + (mode === 'full' ? P.WEEK_ORDER_FULL : P.WEEK_ORDER_MIN) + '</p>';

    box.innerHTML = h + '<div id="wo"></div>';
    renderWorkout(box.querySelector('#wo'), plan, day, w, mode);
  }

  function viewDoneYear(box) {
    box.innerHTML = '<div class="card"><h1>Год пройден 🎉</h1><p>52 недели позади. Сравни цифры с тестовой неделей на вкладке «Прогресс».</p>' +
      '<div class="row"><a class="btn" href="#/progress">Смотреть прогресс</a><a class="btn ghost" href="#/today?w=52">Неделя 52</a></div></div>' +
      '<div class="card"><h2>Что дальше</h2><p>Можно пройти программу ещё раз: блоки те же, но веса будут уже твои новые. Журнал сохранится, новый цикл пойдёт с отдельными записями.</p>' +
      '<button class="btn" data-act="newcycle">Начать новый цикл с сегодняшнего дня</button></div>';
  }

  function banners(w, cw) {
    var h = '', t = Store.today(), st = S.settings;
    if (!st.ortho.visited) {
      h += '<div class="banner warn"><b>До старта покажись ортопеду.</b> Пока его нет — без осевой нагрузки: без штанги на плечах, становой и жимов стоя. ' +
        '<div class="row"><a class="btn sm ghost" href="#/health">Что спросить</a><button class="btn sm ghost" data-act="orthoDone">Уже был</button></div></div>';
    }
    var n = Store.sessionsSorted().length;
    var le = S.meta.lastExport;
    if (n >= 3 && (!le || Store.diffDays(le, t) >= 14)) {
      h += '<div class="banner"><b>Сохрани резервную копию журнала.</b> ' + (le ? 'Последняя — ' + dateRu(le) + '.' : 'Её ещё не было.') + ' Если очистить браузер или сменить телефон, записи пропадут без копии.' +
        '<div class="row"><button class="btn sm" data-act="export">Сохранить файл</button><a class="btn sm ghost" href="#/data">Подробнее</a></div></div>';
    }
    if (st.semesterDate && cw >= 1) {
      var ds = Store.diffDays(t, st.semesterDate);
      if (ds >= 0 && ds <= 7 && modeFor(w) === 'full') h += '<div class="banner">Учёба начинается ' + dateRu(st.semesterDate) + '. На загруженные недели переключайся на «Минимум» — 3 тренировки по 30–40 минут лучше, чем бросить.</div>';
    }
    if (st.examDate && cw >= 1) {
      var de = Store.diffDays(t, st.examDate);
      if (de >= 0 && de <= 10 && modeFor(w) === 'full') h += '<div class="banner">До экзамена ' + de + ' ' + plural(de, 'день', 'дня', 'дней') + '. Если времени мало — включи «Минимум» на эту неделю.</div>';
    }
    if (cw < 1) h += '<div class="banner">Старт программы — ' + dateRu(S.settings.startDate) + '. Пока можно посмотреть технику упражнений и план тестовой недели.</div>';
    if (App.updateReady) h += '<div class="banner"><b>Есть новая версия приложения.</b><div class="row"><button class="btn sm" data-act="update">Обновить</button></div></div>';
    return h;
  }

  // ---------- тренировка ----------
  function itemKey(i, it, pre) {
    var id = it.measure ? 'measure' : it.circuit ? it.circuit.id : it.ex;
    return (pre || '') + i + ':' + id;
  }

  function renderWorkout(box, plan, day, w, mode) {
    var sess = getSess(w, mode, day.code);
    var ctx = { w: w, mode: mode, code: day.code, day: day, plan: plan };
    var seg = plan.seg, blk = seg.block;
    var h = '<div class="card"><div class="row sb"><h2 style="margin:0">' + esc(day.code) + ' · ' + esc(day.title) + '</h2>' + (sess && sess.done ? '<span class="chip good">✓ сделано</span>' : '') + '</div>' +
      '<p class="muted" style="margin:4px 0 6px">' + esc(day.focus) + '</p>' +
      '<div class="row"><span class="chip">' + (mode === 'min' ? '30–40 мин' : day.code === 'D' ? '50–60 мин' : '60 мин, до 90 с доп.') + '</span>' +
      (seg.kind === 'deload' ? '<span class="chip warn">разгрузка</span>' : '') + (day.checkpoint ? '<span class="chip acc">контрольный день</span>' : '') + '</div>' +
      (blk ? '<details><summary>Как работать в блоке «' + esc(blk.name) + '»</summary><p>' + esc(blk.scheme) + '</p><p class="note">Новое: ' + esc(blk.novelty) + '</p></details>' : '') +
      (seg.kind !== 'block' && seg.desc ? '<p class="note">' + esc(seg.desc) + '</p>' : '') +
      (day.note ? '<p class="note">' + esc(day.note) + '</p>' : '') +
      '<p class="note">Самое интенсивное — в начале, в конце спокойная заминка: так легче уснуть к полуночи.</p></div>';

    // разминка
    var warm = P.WARM[day.warm] || P.WARM.full;
    h += '<div class="sec-title">Разминка · ~' + (day.warm === 'short' ? 4 : 8) + ' мин</div><div class="card"><ul class="lst">' + warm.map(function (x) { return liEx(x.ex, x.txt); }).join('') + '</ul></div>';

    // основная часть
    h += '<div class="sec-title">Основная часть</div>';
    h += renderItems(day.items, sess, ctx, '');

    if (day.extra && day.extra.length && mode === 'full') {
      h += '<details class="card"><summary>Если есть время до 90 минут</summary>' + renderItems(day.extra, sess, ctx, 'x') + '</details>';
    }

    // заминка
    var cool = (P.COOL[day.cool] || P.COOL.full).concat(day.coolExtra || []);
    h += '<div class="sec-title">Заминка · ~' + (day.cool === 'short' ? 3 : 6) + ' мин</div><div class="card"><ul class="lst">' + cool.map(function (x) { return liEx(x.ex, x.txt); }).join('') + '</ul></div>';

    h += '<div class="card"><label class="field"><span>Заметка к тренировке</span><textarea rows="2" data-f="note" data-k="__note" placeholder="Самочувствие, что было тяжело…">' + esc(sess && sess.note) + '</textarea></label>' +
      (sess && sess.done ? '<button class="btn ghost block" data-act="undone">Отметить как несделанную</button>' : '<button class="btn good block big" data-act="finish">Завершить тренировку</button>') + '</div>';

    box.innerHTML = h;
    box.dataset.w = w; box.dataset.mode = mode; box.dataset.code = day.code;
    App.ctx = ctx;
  }

  function liEx(exId, txt) {
    var e = EX[exId];
    if (!e) return '';
    return '<li><button class="ex-thumb ic" data-act="ex" data-id="' + exId + '" aria-label="Техника: ' + esc(e.name) + '">' + thumb(exId) + '</button><div class="grow"><button class="ex-name" data-act="ex" data-id="' + exId + '">' + esc(e.name) + '</button><small class="muted">' + esc(txt) + '</small></div></li>';
  }
  App.liEx = liEx;

  function renderItems(items, sess, ctx, pre) {
    var h = '', i = 0, coreShown = false;
    while (i < items.length) {
      var it = items[i];
      var restCore = items.slice(i).every(function (x) { return x.core; });
      if (!coreShown && it.core && restCore && !pre) { h += '<div class="sec-title">Кор и осанка</div>'; coreShown = true; }
      if (it.ss) {
        var j = i, grp = [];
        while (j < items.length && items[j].ss === it.ss) { grp.push(j); j++; }
        var emom = items[i].emom, dens = items[i].dens;
        var names = grp.map(function (k) { return EX[effEx(items[k], itemKey(k, items[k], pre), sess)].name; });
        var label = emom ? 'EMOM ' + emom + ' мин' : dens ? 'Плотность ' + dens + ' мин' : grp.length > 2 ? 'Гигантский сет ' + it.ss : 'Суперсет ' + it.ss;
        h += '<div class="group"><div class="group-h"><span>' + label + '</span>' +
          (emom || dens ? '<button class="btn sm" data-act="gtimer" data-kind="' + (emom ? 'emom' : 'dens') + '" data-min="' + (emom || dens) + '" data-names="' + esc(names.join('|')) + '">▶ Таймер</button>' : '') + '</div>' +
          (!emom && !dens ? '<p class="note" style="margin:-2px 0 8px">Подряд без отдыха, отдых после последнего.</p>' : '');
        grp.forEach(function (k) { h += renderItem(items[k], k, sess, ctx, pre, k !== grp[grp.length - 1]); });
        h += '</div>';
        i = j;
      } else {
        h += renderItem(it, i, sess, ctx, pre, false);
        i++;
      }
    }
    return h;
  }

  function effEx(it, key, sess) {
    var idx = key.split(':')[0];
    return (sess && sess.swaps && sess.swaps[idx]) || it.ex;
  }
  function sItem(sess, key) { return sess && sess.items[key]; }

  function renderItem(it, i, sess, ctx, pre, inGroupNotLast) {
    var key = itemKey(i, it, pre);
    if (it.measure) return renderMeasure(key);
    if (it.circuit) return renderCircuit(it.circuit, key, sess);
    if (it.ex === 'bike_hiit' && it.proto) return renderBike(it, key, sess);
    var exId = effEx(it, key, sess), ex = EX[exId];
    if (!ex) return '';
    var si = sItem(sess, key) || {};
    var nsets = Math.max(it.test || it.result ? 1 : (it.sets || 1), (si.sets || []).length);
    var sug = suggest(ex, it, sess && sess.key);
    var rest = inGroupNotLast ? 0 : (it.rest || 0);
    var plan = '<b>' + (it.test ? 'Тест: ' + esc(it.reps) : (it.result ? esc(it.reps) : (it.sets || 1) + ' × ' + esc(it.reps))) + '</b>' +
      (rest ? ' · отдых ' + rest + ' с' : '') + (ex.per && !/на (руку|ногу|сторону|стопу)/.test(it.reps) ? ' · ' + ex.per : '');
    var h = '<div class="ex' + (si.sets && si.sets.length >= nsets && si.sets.every(function (x) { return x && x.done; }) ? ' done-all' : '') + '" data-k="' + key + '" data-ex="' + exId + '" data-rest="' + rest + '" data-log="' + ex.log + '"' + (it.test ? ' data-test="' + it.test + '"' : '') + (it.result ? ' data-result="' + it.result.id + '"' : '') + (it.dens ? ' data-dens="1"' : '') + '>' +
      '<div class="ex-head"><button class="ex-thumb" data-act="ex" data-id="' + exId + '" aria-label="Техника: ' + esc(ex.name) + '">' + thumb(exId) + '</button><div class="grow">' +
      '<button class="ex-name" data-act="ex" data-id="' + exId + '">' + esc(ex.name) + '</button>' +
      '<div class="ex-plan">' + plan + '</div>' +
      (it.note ? '<p class="note">' + esc(it.note) + '</p>' : '') +
      (it.upgradedFrom ? '<p class="note">Вместо: ' + esc(EX[it.upgradedFrom].name) + '</p>' : '') +
      (exId !== it.ex ? '<p class="note">Замена для «' + esc(EX[it.ex].name) + '». <button class="link" data-act="unswap">Вернуть</button></p>' : '') +
      '</div></div>';

    if (it.test) {
      var tser = Store.testSeries(it.test).filter(function (x) { return !sess || x.date !== sess.date; });
      if (tser.length) {
        var best = Math.max.apply(null, tser.map(function (x) { return x.v; }));
        h += '<div class="hint">Старт: <b>' + num(tser[0].v) + '</b> · лучший: <b>' + num(best) + '</b> · прошлый: <b>' + num(tser[tser.length - 1].v) + '</b></div>';
      }
      var unit = ex.log === 's' ? 'с' : 'раз';
      h += '<div class="sets"><div class="set one" data-i="0"><span class="n">★</span><label><input inputmode="numeric" data-f="test" value="' + esc(si.test != null ? si.test : '') + '" aria-label="Результат теста"><span>' + unit + '</span></label>' +
        '<button class="ok' + (si.sets && si.sets[0] && si.sets[0].done ? ' on' : '') + '" data-act="set" aria-label="Готово">✓</button></div></div>';
      if (ex.log === 's') h += '<div class="mini-actions"><button class="btn sm ghost" data-act="stopwatch">▶ Секундомер</button></div>';
    } else if (it.result) {
      var rh = Store.resultHistory(it.result.id).filter(function (x) { return !sess || x.date !== sess.date; });
      if (rh.length) h += '<div class="hint">Рекорд: <b>' + esc(rh.map(function (x) { return x.v; }).sort(function (a, b) { return a - b; })[it.result.better === 'lower' ? 0 : rh.length - 1]) + '</b> ' + esc(it.result.label) + '</div>';
      h += '<div class="sets"><div class="set one"><span class="n">★</span><label><input inputmode="numeric" data-f="result" value="' + esc(si.result || '') + '" aria-label="Результат"><span>' + esc(it.result.label) + '</span></label>' +
        '<button class="ok' + (si.sets && si.sets[0] && si.sets[0].done ? ' on' : '') + '" data-act="set" data-i="0" aria-label="Готово">✓</button></div></div>';
    } else {
      if (sug.text) h += '<div class="hint">' + sug.text + '</div>';
      h += '<div class="sets">';
      for (var s = 0; s < nsets; s++) h += setRow(ex, s, (si.sets || [])[s], sug, it);
      h += '</div><div class="mini-actions">';
      var secs = ex.log === 's' ? (String(it.reps).match(/\d+/) || [0])[0] : 0;
      if (secs) h += '<button class="btn sm ghost" data-act="hold" data-sec="' + secs + '" data-side="' + (/на сторону/.test(it.reps) || ex.per === 'на сторону' ? 1 : 0) + '">▶ ' + secs + ' с</button>';
      h += '<button class="btn sm ghost" data-act="addset">+ подход</button>';
      if (ex.alt && EX[ex.alt] && exId === it.ex && !(EX[ex.alt].needs === 'legs' && !flags().legs) && !(EX[ex.alt].needs === 'hang' && !flags().hang) && !(EX[ex.alt].needs === 'rack' && !flags().rack)) h += '<button class="btn sm ghost" data-act="swap" data-to="' + ex.alt + '">Замена: ' + esc(EX[ex.alt].name) + '</button>';
      if (it.alt2 && flags().rack && exId === it.ex) h += '<button class="btn sm ghost" data-act="swap" data-to="' + it.alt2 + '">Жим штанги (стойка)</button>';
      h += '</div>';
    }
    return h + '</div>';
  }

  function setRow(ex, s, val, sug, it) {
    val = val || {};
    var on = val.done ? ' on' : '';
    var n = '<span class="n">' + (s + 1) + '</span>';
    var ok = '<button class="ok' + on + '" data-act="set" aria-label="Подход ' + (s + 1) + ' сделан">✓</button>';
    if (ex.log === 'wr') {
      return '<div class="set" data-i="' + s + '">' + n +
        '<label><input inputmode="decimal" data-f="w" value="' + esc(val.w != null ? val.w : '') + '" placeholder="' + esc(sug.w) + '" aria-label="Вес, кг"><span>кг</span></label>' +
        '<label><input inputmode="numeric" data-f="r" value="' + esc(val.r != null ? val.r : '') + '" placeholder="' + esc(it.dens ? '' : sug.r) + '" aria-label="Повторы"><span>' + (it.dens ? 'всего' : 'раз') + '</span></label>' + ok + '</div>';
    }
    if (ex.log === 's') {
      return '<div class="set one" data-i="' + s + '">' + n + '<label><input inputmode="numeric" data-f="s" value="' + esc(val.s != null ? val.s : '') + '" placeholder="' + esc(sug.s) + '" aria-label="Секунды"><span>сек</span></label>' + ok + '</div>';
    }
    if (ex.log === 'none') return '<div class="set one" data-i="' + s + '">' + n + '<span class="muted">' + esc(it.reps) + '</span>' + ok + '</div>';
    return '<div class="set one" data-i="' + s + '">' + n + '<label><input inputmode="numeric" data-f="r" value="' + esc(val.r != null ? val.r : '') + '" placeholder="' + esc(sug.r) + '" aria-label="Повторы"><span>раз</span></label>' + ok + '</div>';
  }

  function renderBike(it, key, sess) {
    var si = sItem(sess, key) || {};
    var v = (si.sets && si.sets[0]) || {};
    var ph = P.phases(it.proto, it.n), total = ph.reduce(function (a, p) { return a + p.sec; }, 0);
    var pr = P.PROTOCOLS[it.proto];
    var isTest = !!it.test;
    var prevT = isTest ? Store.testSeries('bike5').filter(function (x) { return !sess || x.date !== sess.date; }) : [];
    return '<div class="ex" data-k="' + key + '" data-ex="bike_hiit" data-log="bike" data-rest="0"' + (isTest ? ' data-test="' + it.test + '"' : '') + '>' +
      '<div class="ex-head"><button class="ex-thumb" data-act="ex" data-id="bike_hiit" aria-label="Техника: велотренажёр">' + thumb('bike_hiit') + '</button><div class="grow">' +
      '<button class="ex-name" data-act="ex" data-id="bike_hiit">' + (isTest ? 'Велотест: 5 минут' : 'Интервалы на велотренажёре') + '</button>' +
      '<div class="ex-plan"><b>' + esc(pr.name) + (pr.test ? '' : (pr.list || pr.series ? (it.n > 1 ? ' × ' + it.n : '') : ' × ' + it.n)) + '</b> · ≈ ' + Math.round(total / 60) + ' мин</div>' +
      '<p class="note">' + esc(P.protoText(it.proto, it.n)) + '</p>' + (it.note ? '<p class="note">' + esc(it.note) + '</p>' : '') + '</div></div>' +
      (prevT.length ? '<div class="hint">Старт: <b>' + num(prevT[0].v, 2) + ' км</b> · прошлый: <b>' + num(prevT[prevT.length - 1].v, 2) + ' км</b></div>' : '') +
      '<div class="mini-actions"><button class="btn" data-act="bike" data-proto="' + it.proto + '" data-n="' + (it.n || 1) + '">▶ Таймер интервалов</button></div>' +
      '<div class="sets"><div class="set" data-i="0"><span class="n">' + (isTest ? '★' : '') + '</span>' +
      '<label><input inputmode="numeric" data-f="lvl" value="' + esc(v.lvl || '') + '" aria-label="Уровень сопротивления"><span>ур.</span></label>' +
      '<label><input inputmode="decimal" data-f="' + (isTest ? 'test' : 'km') + '" value="' + esc(isTest ? (si.test != null ? si.test : '') : (v.km || '')) + '" aria-label="Километры"><span>км</span></label>' +
      '<button class="ok' + (v.done ? ' on' : '') + '" data-act="set" aria-label="Сделано">✓</button></div></div></div>';
  }

  function circuitDesc(c) {
    if (c.kind === 'interval') return c.rounds + ' ' + plural(c.rounds, 'круг', 'круга', 'кругов') + ' · ' + c.work + ' с работа / ' + c.rest + ' с переход · ' + Math.round(c.restRound / 60 * 10) / 10 + ' мин между кругами';
    if (c.kind === 'amrap') return 'Максимум кругов за ' + c.minutes + ' минут';
    if (c.kind === 'fortime') return (c.rounds ? c.rounds + ' ' + plural(c.rounds, 'круг', 'круга', 'кругов') + ' ' : '') + 'на время';
    return '';
  }
  function circuitList(c) {
    return c.list.map(function (x) { return typeof x === 'string' ? { ex: x, txt: c.kind === 'interval' ? c.work + ' с' : '' } : x; });
  }
  function renderCircuit(c, key, sess) {
    var si = sItem(sess, key) || {};
    var hist = Store.circuitHistory(c.id).filter(function (x) { return !sess || x.date !== sess.date; });
    var lbl = c.kind === 'fortime' ? 'мм:сс' : c.kind === 'amrap' ? 'кругов' : 'итог';
    return '<div class="ex" data-k="' + key + '" data-circuit="' + c.id + '" data-log="circuit" data-rest="0">' +
      '<div class="row sb"><b>' + esc(c.title) + '</b><span class="chip acc">' + (c.kind === 'fortime' ? 'на время' : c.kind === 'amrap' ? 'AMRAP' : 'интервалы') + '</span></div>' +
      '<p class="ex-plan">' + esc(circuitDesc(c)) + '</p>' +
      '<ul class="lst">' + circuitList(c).map(function (x) { return liEx(x.ex, x.txt); }).join('') + '</ul>' +
      (c.note ? '<p class="note">' + esc(c.note) + '</p>' : '') +
      (hist.length ? '<div class="hint">Прошлые результаты: ' + hist.slice(-3).map(function (x) { return '<b>' + esc(x.v) + '</b> (нед. ' + x.week + ')'; }).join(', ') + '</div>' : '') +
      '<div class="mini-actions"><button class="btn" data-act="circuit">▶ ' + (c.kind === 'fortime' ? 'Секундомер' : 'Таймер') + '</button></div>' +
      '<div class="sets"><div class="set one" data-i="0"><span class="n">★</span><label><input data-f="result" value="' + esc(si.result || '') + '" placeholder="' + (c.kind === 'interval' ? 'отжиманий в последнем круге' : '') + '" aria-label="Результат"><span>' + lbl + '</span></label>' +
      '<button class="ok' + (si.sets && si.sets[0] && si.sets[0].done ? ' on' : '') + '" data-act="set" aria-label="Сделано">✓</button></div></div></div>';
  }

  function renderMeasure(key) {
    var t = Store.today();
    var b = S.body.filter(function (x) { return x.date === t; })[0] || {};
    return '<div class="ex measure" data-k="' + key + '"><b>Замеры</b><p class="note">Лучше утром натощак после туалета. Талия — на уровне пупка, на спокойном выдохе, сантиметр не пережимает кожу. Весов нет — купи, это главный инструмент для цели «минус бока».</p>' +
      '<div class="two" style="margin-top:8px"><label class="field"><span>Вес, кг</span><input inputmode="decimal" id="mW" value="' + esc(b.weight || '') + '"></label>' +
      '<label class="field"><span>Талия, см</span><input inputmode="decimal" id="mWaist" value="' + esc(b.waist || '') + '"></label></div>' +
      '<button class="btn sm" data-act="measure">Сохранить замер</button></div>';
  }

  // ---------- обработка ввода в тренировке ----------
  function woCtx(el) {
    var wo = el.closest('#wo');
    if (!wo) return null;
    return { w: +wo.dataset.w, mode: wo.dataset.mode, code: wo.dataset.code };
  }
  function onInput(e) {
    var inp = e.target;
    var f = inp.getAttribute('data-f');
    if (!f) return;
    var c = woCtx(inp);
    if (!c) return;
    var sess = getSess(c.w, c.mode, c.code, true);
    if (f === 'note') { sess.note = inp.value; save(); return; }
    var card = inp.closest('[data-k]'), key = card.getAttribute('data-k');
    var it = sess.items[key] = sess.items[key] || { sets: [] };
    if (card.dataset.dens) it.dens = true;
    if (f === 'test') { it.test = inp.value === '' ? null : toNum(inp.value); it.testId = card.getAttribute('data-test'); }
    else if (f === 'result') { it.result = inp.value.trim(); }
    else {
      var i = +inp.closest('[data-i]').getAttribute('data-i');
      it.sets[i] = it.sets[i] || {};
      it.sets[i][f] = inp.value.replace(',', '.');
    }
    save();
  }

  function markSet(btn) {
    var c = woCtx(btn); if (!c) return;
    var sess = getSess(c.w, c.mode, c.code, true);
    var card = btn.closest('[data-k]'), key = card.getAttribute('data-k');
    var row = btn.closest('[data-i]') || btn.closest('.set');
    var i = row && row.getAttribute('data-i') != null ? +row.getAttribute('data-i') : 0;
    var it = sess.items[key] = sess.items[key] || { sets: [] };
    it.sets[i] = it.sets[i] || {};
    var on = !it.sets[i].done;
    if (on && row) {
      // пустые поля берём из подсказки
      row.querySelectorAll('input[data-f]').forEach(function (inp) {
        var f = inp.getAttribute('data-f');
        if (inp.value === '' && inp.placeholder && /^[\d.,]+$/.test(inp.placeholder)) {
          inp.value = inp.placeholder;
          if (f === 'test') { it.test = toNum(inp.value); it.testId = card.getAttribute('data-test'); }
          else if (f !== 'result') it.sets[i][f] = inp.value.replace(',', '.');
        }
      });
    }
    it.sets[i].done = on;
    if (card.getAttribute('data-test')) it.testId = card.getAttribute('data-test');
    btn.classList.toggle('on', on);
    var total = card.querySelectorAll('.set').length;
    var doneN = it.sets.filter(function (x) { return x && x.done; }).length;
    card.classList.toggle('done-all', doneN >= total);
    save();
    Store.persist();
    var rest = +card.getAttribute('data-rest');
    if (on && rest > 0) {
      var nextUndone = Array.prototype.some.call(card.querySelectorAll('.ok'), function (b) { return !b.classList.contains('on'); });
      if (nextUndone) Timer.rest(rest);
      else Timer.rest(Math.min(rest, 90));
    }
  }

  function finish() {
    var c = { w: +document.querySelector('#wo').dataset.w, mode: document.querySelector('#wo').dataset.mode, code: document.querySelector('#wo').dataset.code };
    var sess = getSess(c.w, c.mode, c.code, true);
    sess.done = true;
    sess.doneAt = new Date().toISOString();
    if (!Store.hasData(sess)) sess.date = Store.today();
    save();
    Store.persist();
    Timer.restStop();
    var recs = records(sess);
    showSummary(sess, recs, c);
  }

  function records(sess) {
    var out = [];
    var seen = {};
    for (var key in sess.items) {
      var it = sess.items[key];
      var idx = key.split(':')[0], id = key.split(':')[1];
      var exId = (sess.swaps && sess.swaps[idx]) || id;
      var ex = EX[exId];
      if (it.testId && it.test != null) {
        var prev = Store.testSeries(it.testId).filter(function (x) { return x.date < sess.date; });
        var best = prev.length ? Math.max.apply(null, prev.map(function (x) { return x.v; })) : null;
        var names = { pushups: 'Отжимания', plank: 'Планка', sideplank: 'Боковая планка', bike5: 'Велотест' };
        if (best == null) out.push(names[it.testId] + ': первый результат — ' + num(it.test, 2));
        else if (+it.test > best) out.push(names[it.testId] + ': новый рекорд ' + num(it.test, 2) + ' (было ' + num(best, 2) + ')');
        continue;
      }
      if (!ex || ex.log !== 'wr' || seen[exId] || it.dens) continue;
      seen[exId] = 1;
      var cur = 0, curRaw = '';
      (it.sets || []).forEach(function (s) { if (s && s.done && +s.w > 0 && +s.r > 0 && +s.r <= 20) { var v = Store.w10(+s.w, +s.r); if (v > cur) { cur = v; curRaw = num(s.w) + ' кг × ' + s.r; } } });
      if (!cur) continue;
      var prevS = Store.strengthSeries(exId).filter(function (x) { return x.date < sess.date; });
      var pb = prevS.length ? Math.max.apply(null, prevS.map(function (x) { return x.v; })) : 0;
      if (pb && cur > pb + 0.05) out.push(ex.name + ': рекорд ' + curRaw);
    }
    return out;
  }

  function showSummary(sess, recs, c) {
    var plan = weekPlan(c.w, c.mode);
    var next = firstUndone(plan, c.w);
    var doneN = plan.days.filter(function (d) { var s = getSess(c.w, c.mode, d.code); return s && s.done; }).length;
    openSheet('Тренировка сделана', '<p style="font-size:18px">Неделя ' + c.w + ': ' + doneN + ' из ' + plan.days.length + ' ✓</p>' +
      (recs.length ? '<h3>Рекорды</h3><ul>' + recs.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' : '<p class="muted">Записано. Регулярность — главное: цифры вырастут.</p>') +
      '<p class="note">Шоколад по ступени — после ужина. Отметь его на вкладке «Питание».</p>' +
      '<div class="row" style="margin-top:12px"><a class="btn" href="#/food" data-act="closeSheet">Отметить шоколад</a>' +
      (next ? '<a class="btn ghost" href="#/today?w=' + c.w + '&d=' + next + '" data-act="closeSheet">Следующая: ' + next + '</a>' : '') + '</div>');
    route();
  }

  // ---------- таймеры из тренировки ----------
  function startCircuit(card) {
    var c = woCtx(card); if (!c) return;
    var plan = weekPlan(c.w, c.mode), day = plan.days.filter(function (d) { return d.code === c.code; })[0];
    var key = card.getAttribute('data-k'), idx = key.split(':')[0];
    var src = idx[0] === 'x' ? day.extra[+idx.slice(1)] : day.items[+idx];
    var cc = src.circuit, list = circuitList(cc);
    var setResult = function (v) {
      var inp = card.querySelector('input[data-f="result"]');
      inp.value = v;
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    };
    if (cc.kind === 'fortime') {
      Timer.stopwatch(cc.title, list.map(function (x) { return EX[x.ex].name + (x.txt ? ' — ' + x.txt : ''); }).join(' · '), function (r) { if (r && r.seconds) setResult(Timer.fmt(r.seconds)); });
    } else if (cc.kind === 'amrap') {
      Timer.amrap(cc.title, cc.minutes, list.map(function (x) { return x.txt + ' ' + EX[x.ex].name.toLowerCase(); }).join(' · '), function (r) { if (r && r.rounds) setResult(String(r.rounds)); });
    } else {
      var ph = [];
      for (var r = 0; r < cc.rounds; r++) {
        list.forEach(function (x, k) {
          ph.push({ kind: 'work', sec: cc.work, label: EX[x.ex].name, sub: 'Круг ' + (r + 1) + ' из ' + cc.rounds });
          var nx = list[k + 1];
          if (nx) ph.push({ kind: 'rest', sec: cc.rest, label: 'Переход', sub: 'Дальше: ' + EX[nx.ex].name });
        });
        if (r < cc.rounds - 1) ph.push({ kind: 'rest', sec: cc.restRound, label: 'Отдых между кругами', sub: 'Следующий круг ' + (r + 2) });
      }
      Timer.phases(cc.title, ph, null);
    }
  }
  function startBike(btn) {
    var proto = btn.getAttribute('data-proto'), n = +btn.getAttribute('data-n');
    var pr = P.PROTOCOLS[proto];
    Timer.phases(pr.test ? 'Велотест 5 минут' : 'Интервалы ' + pr.name, P.phases(proto, n), null);
  }
  function startGroupTimer(btn) {
    var kind = btn.getAttribute('data-kind'), min = +btn.getAttribute('data-min'), names = btn.getAttribute('data-names').split('|');
    if (kind === 'emom') {
      var ph = [];
      for (var i = 0; i < min; i++) ph.push({ kind: i % 2 ? 'rest' : 'work', sec: 60, label: names[i % names.length], sub: 'Минута ' + (i + 1) + ' из ' + min });
      Timer.phases('EMOM ' + min + ' мин', ph, null);
    } else {
      Timer.phases('Плотность ' + min + ' мин', [{ kind: 'work', sec: min * 60, label: names.join(' + '), sub: 'Чередуй, считай повторы' }], null);
    }
  }
  function startHold(btn) {
    var sec = +btn.getAttribute('data-sec'), side = btn.getAttribute('data-side') === '1';
    var card = btn.closest('[data-k]'), name = EX[card.getAttribute('data-ex')].name;
    var ph = side ? [{ kind: 'work', sec: sec, label: 'Первая сторона' }, { kind: 'rest', sec: 10, label: 'Смена стороны' }, { kind: 'work', sec: sec, label: 'Вторая сторона' }] : [{ kind: 'work', sec: sec, label: name }];
    Timer.phases(name, ph, function (r) {
      if (!r || !r.finished) return;
      var btns = card.querySelectorAll('.set');
      for (var i = 0; i < btns.length; i++) {
        var ok = btns[i].querySelector('.ok');
        if (!ok.classList.contains('on')) {
          var inp = btns[i].querySelector('input[data-f="s"]');
          if (inp && !inp.value) { inp.value = sec; inp.dispatchEvent(new Event('input', { bubbles: true })); }
          markSet(ok);
          break;
        }
      }
    });
  }
  function startStopwatch(btn) {
    var card = btn.closest('[data-k]'), name = EX[card.getAttribute('data-ex')].name;
    Timer.stopwatch(name, 'Держи, пока сохраняешь технику', function (r) {
      if (!r || !r.seconds) return;
      var inp = card.querySelector('input[data-f="test"]');
      inp.value = r.seconds;
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }

  // ---------- лист с техникой ----------
  var sheetOpen = false, stopAnim = null;
  function openSheet(title, html, onOpen) {
    closeSheet(true);
    var bg = document.createElement('div');
    bg.className = 'sheet-bg';
    bg.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="sheet-top"><h2>' + esc(title) + '</h2><button class="btn ghost sq" data-act="closeSheet" aria-label="Закрыть">✕</button></div>' + html + '</div>';
    bg.addEventListener('click', function (e) { if (e.target === bg) closeSheet(); });
    document.body.appendChild(bg);
    document.body.style.overflow = 'hidden';
    if (!sheetOpen) history.pushState({ sheet: 1 }, '');
    sheetOpen = true;
    if (onOpen) onOpen(bg.querySelector('.sheet'));
    var btn = bg.querySelector('[data-act="closeSheet"]'); if (btn) btn.focus();
  }
  function closeSheet(silent) {
    var bg = document.querySelector('.sheet-bg');
    if (stopAnim) { stopAnim(); stopAnim = null; }
    if (bg) bg.remove();
    document.body.style.overflow = '';
    if (sheetOpen && !silent) { sheetOpen = false; if (history.state && history.state.sheet) history.back(); }
    if (!silent) sheetOpen = false;
  }
  App.openSheet = openSheet; App.closeSheet = closeSheet;
  global.addEventListener('popstate', function () {
    if (sheetOpen) { sheetOpen = false; var bg = document.querySelector('.sheet-bg'); if (bg) bg.remove(); document.body.style.overflow = ''; if (stopAnim) { stopAnim(); stopAnim = null; } }
  });

  function exDetailsHtml(id) {
    var e = EX[id], G = EXERCISES.groups;
    var lock = e.needs === 'legs' || e.needs === 'hang' ? '<div class="safety"><b>Только после разрешения ортопеда.</b> Включается в настройках, когда врач разрешит.</div>' : e.needs === 'rack' ? '<div class="safety"><b>Только со стойкой и страховочными упорами.</b></div>' : '';
    var hist = Store.exHistory(id).slice(-3).reverse();
    var ser = e.log === 'wr' ? Store.strengthSeries(id) : [];
    var best = ser.length ? ser.reduce(function (a, b) { return b.v > a.v ? b : a; }) : null;
    return '<div class="fig-box" id="figAnim"></div>' +
      '<div class="row" style="margin:10px 0 6px"><span class="chip">' + esc(G[e.group]) + '</span>' + (e.control ? '<span class="chip acc">контрольное</span>' : '') + '</div>' +
      '<p><b>Мышцы:</b> ' + esc(e.muscles) + '<br><b>Нужно:</b> ' + esc(e.equip) + '</p>' + lock +
      '<h3>Как делать</h3><ol>' + e.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
      '<h3>Частые ошибки</h3><ul>' + e.mistakes.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' +
      (e.safety ? '<div class="safety">' + esc(e.safety) + '</div>' : '') +
      (e.alt && EX[e.alt] ? '<p><b>Замена:</b> <button class="link" data-act="ex" data-id="' + e.alt + '">' + esc(EX[e.alt].name) + '</button></p>' : '') +
      '<p><a href="https://www.youtube.com/results?search_query=' + encodeURIComponent(e.yt || e.name) + '" target="_blank" rel="noopener">Видео на YouTube ↗</a> <span class="muted">— нужен интернет. Выбирай ролики тренеров и врачей ЛФК.</span></p>' +
      (best ? '<p><b>Лучший результат:</b> ' + esc(best.raw) + ' (≈ ' + num(best.v) + ' кг на 10 повторов)</p>' : '') +
      (hist.length ? '<h3>Мои последние подходы</h3><ul>' + hist.map(function (h) { return '<li>' + dateRu(h.date) + ': ' + esc(fmtSets(h.sets, e.log)) + '</li>'; }).join('') + '</ul>' : '');
  }
  function openEx(id) {
    var e = EX[id];
    if (!e) return;
    openSheet(e.name, exDetailsHtml(id), function (sh) {
      var fb = sh.querySelector('#figAnim');
      if (fb) stopAnim = Figures.animate(fb, e.fig);
    });
  }
  App.openEx = openEx; App.exDetailsHtml = exDetailsHtml;

  // ---------- экспорт ----------
  function doExport() {
    var json = Store.exportJSON();
    var name = 'trenirovki-' + Store.today() + '.json';
    var blob = new Blob([json], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    S.meta.lastExport = Store.today();
    Store.save(true);
    toast('Файл ' + name + ' сохранён в «Загрузки»');
  }
  function doShare() {
    var json = Store.exportJSON();
    var name = 'trenirovki-' + Store.today() + '.json';
    try {
      var file = new File([json], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: 'Резервная копия тренировок' }).then(function () {
          S.meta.lastExport = Store.today(); Store.save(true); toast('Отправлено');
        }).catch(function () {});
        return;
      }
    } catch (e) { /* нет поддержки */ }
    doExport();
  }
  App.doExport = doExport; App.doShare = doShare;

  // ---------- клики ----------
  function onClick(e) {
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var a = b.getAttribute('data-act');
    switch (a) {
      case 'ex': e.preventDefault(); openEx(b.getAttribute('data-id')); break;
      case 'closeSheet': closeSheet(); break;
      case 'set': markSet(b); break;
      case 'mode': setMode(+b.getAttribute('data-w'), b.getAttribute('data-m')); go('#/today?w=' + b.getAttribute('data-w'), true); break;
      case 'day': go('#/today?w=' + b.getAttribute('data-w') + '&d=' + b.getAttribute('data-d'), true); break;
      case 'finish': finish(); break;
      case 'undone': (function () { var wo = document.querySelector('#wo'); var s = getSess(+wo.dataset.w, wo.dataset.mode, wo.dataset.code); if (s) { s.done = false; save(); route(); } })(); break;
      case 'addset': (function () {
        var card = b.closest('[data-k]'), sets = card.querySelector('.sets'), ex = EX[card.getAttribute('data-ex')];
        var n = sets.querySelectorAll('.set').length;
        var tmp = document.createElement('div');
        tmp.innerHTML = setRow(ex, n, null, { w: (sets.querySelector('input[data-f="w"]') || {}).placeholder || '', r: (sets.querySelector('input[data-f="r"]') || {}).placeholder || '', s: '' }, { reps: '' });
        sets.appendChild(tmp.firstChild);
      })(); break;
      case 'swap': case 'unswap': (function () {
        var c = woCtx(b), card = b.closest('[data-k]'), idx = card.getAttribute('data-k').split(':')[0];
        var sess = getSess(c.w, c.mode, c.code, true);
        sess.swaps = sess.swaps || {};
        if (a === 'swap') sess.swaps[idx] = b.getAttribute('data-to'); else delete sess.swaps[idx];
        save(); route();
      })(); break;
      case 'bike': startBike(b); break;
      case 'circuit': startCircuit(b.closest('[data-k]')); break;
      case 'gtimer': startGroupTimer(b); break;
      case 'hold': startHold(b); break;
      case 'stopwatch': startStopwatch(b); break;
      case 'measure': (function () {
        var w = toNum(document.getElementById('mW').value), wa = toNum(document.getElementById('mWaist').value);
        if (isNaN(w) && isNaN(wa)) { toast('Впиши вес или талию'); return; }
        var t = Store.today(), ex = S.body.filter(function (x) { return x.date === t; })[0];
        if (!ex) { ex = { id: 'b' + Date.now(), date: t }; S.body.push(ex); }
        if (!isNaN(w)) ex.weight = w;
        if (!isNaN(wa)) ex.waist = wa;
        Store.save(true); Store.persist(); toast('Замер сохранён');
      })(); break;
      case 'start': (function () {
        S.settings.startDate = document.getElementById('wStart').value || Store.today();
        S.settings.defaultMode = document.getElementById('wMode').value;
        if (!S.settings.chocStageSince) S.settings.chocStageSince = S.settings.startDate;
        Store.save(true); Store.persist(); go('#/today', true);
      })(); break;
      case 'orthoDone': S.settings.ortho.visited = true; save(); toast('Отметил. Что разрешил врач — включи в настройках.'); go('#/settings'); break;
      case 'export': doExport(); route(); break;
      case 'share': doShare(); break;
      case 'update': if (App.swReg && App.swReg.waiting) App.swReg.waiting.postMessage('skipWaiting'); else location.reload(); break;
      case 'newcycle': if (confirm('Начать программу заново с сегодняшнего дня? Записи прошлого года сохранятся.')) { S.settings.cycle = cycle() + 1; S.settings.startDate = Store.today(); Store.save(true); go('#/today', true); } break;
      default:
        if (App.onAct && App.onAct(a, b, e) === false) e.preventDefault();
    }
  }

  // ---------- тема ----------
  function applyTheme() {
    var t = S.settings.theme;
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
    else document.documentElement.removeAttribute('data-theme');
    var meta = document.querySelector('meta[name="theme-color"]');
    var dark = t === 'dark' || (t !== 'light' && global.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    if (meta) meta.setAttribute('content', dark ? '#0b0b0b' : '#f4f5f7');
  }
  App.applyTheme = applyTheme;

  // ---------- запуск ----------
  function init() {
    S = Store.load();
    App.S = S;
    main = document.getElementById('main');
    topTitle = document.getElementById('topTitle');
    topWk = document.getElementById('topWk');
    applyTheme();
    document.addEventListener('click', onClick);
    document.addEventListener('input', onInput);
    global.addEventListener('hashchange', route);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sheetOpen) closeSheet(); });
    route();
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.register('sw.js').then(function (reg) {
        App.swReg = reg;
        function ready() { App.updateReady = true; if ((location.hash || '#/today').indexOf('#/today') === 0 || location.hash === '') route(); }
        if (reg.waiting && navigator.serviceWorker.controller) ready();
        reg.addEventListener('updatefound', function () {
          var nw = reg.installing;
          if (nw) nw.addEventListener('statechange', function () { if (nw.state === 'installed' && navigator.serviceWorker.controller) ready(); });
        });
      }).catch(function () {});
      var reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', function () { if (reloaded) return; reloaded = true; location.reload(); });
    }
    global.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); App.installPrompt = e; });
  }
  App.init = init;
  App.reload = function () { S = Store.data; App.S = S; applyTheme(); };
  App.S = null;
  document.addEventListener('DOMContentLoaded', init);
})(window);
