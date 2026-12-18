/* Хранение журнала на телефоне (localStorage) + экспорт/импорт в файл. */
(function (global) {
  'use strict';

  var KEY = 'workingout.v1';

  function today() { return isoDate(new Date()); }
  function isoDate(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }
  function parseDate(s) {
    if (!s) return null;
    var p = String(s).split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  function addDays(s, n) { var d = parseDate(s); d.setDate(d.getDate() + n); return isoDate(d); }
  function diffDays(a, b) { return Math.round((parseDate(b) - parseDate(a)) / 86400000); }

  function defaults() {
    return {
      v: 1,
      settings: {
        startDate: null,
        dbStep: 2, dbMax: 20, barMax: 60, rack: false,
        ortho: { visited: false, legs: false, hang: false },
        weightGoal: 5,
        examDate: '', semesterDate: '',
        defaultMode: 'full',
        theme: 'auto',
        sound: true,
        chocStage: 0, chocStageSince: null, barGrams: 100
      },
      weekModes: {},
      sessions: {},
      body: [],
      tests: [],
      choc: {},
      habits: {},
      meta: { created: today(), lastExport: null, dismissed: {} }
    };
  }

  function merge(def, val) {
    if (val === undefined || val === null) return def;
    if (def === null || typeof def !== 'object' || Array.isArray(def)) return val;
    if (typeof val !== 'object' || Array.isArray(val)) return def;
    var o = {};
    for (var k in def) o[k] = merge(def[k], val[k]);
    for (var k2 in val) if (!(k2 in o)) o[k2] = val[k2];
    return o;
  }

  var data;
  function load() {
    try {
      var raw = global.localStorage.getItem(KEY);
      data = raw ? merge(defaults(), JSON.parse(raw)) : defaults();
    } catch (e) {
      data = defaults();
    }
    return data;
  }
  var saveTimer = 0;
  function save(now) {
    clearTimeout(saveTimer);
    var write = function () {
      try { global.localStorage.setItem(KEY, JSON.stringify(data)); }
      catch (e) { if (global.App && App.toast) App.toast('Не удалось сохранить: память браузера переполнена. Сделай экспорт.'); }
    };
    if (now) write(); else saveTimer = setTimeout(write, 250);
  }
  function persist() {
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* ignore */ }
  }

  // ---------- сессии ----------
  function sessionKey(week, mode, code) { return week + '-' + mode + '-' + code; }
  function getSession(week, mode, code, create) {
    var k = sessionKey(week, mode, code);
    var s = data.sessions[k];
    if (!s && create) {
      s = data.sessions[k] = { key: k, week: week, mode: mode, code: code, date: today(), done: false, items: {}, swaps: {} };
    }
    return s || null;
  }
  function sessionsSorted() {
    return Object.keys(data.sessions).map(function (k) { return data.sessions[k]; })
      .filter(function (s) { return s && hasData(s); })
      .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.week - b.week; });
  }
  function hasData(s) {
    if (s.done) return true;
    for (var k in s.items) {
      var it = s.items[k];
      if ((it.sets && it.sets.some(function (x) { return x && x.done; })) || it.result || it.test != null) return true;
    }
    return false;
  }

  // ---------- метрики ----------
  function e1(w, r) { return w * (1 + Math.min(r, 20) / 30); }
  function w10(w, r) { return e1(w, r) / (1 + 10 / 30); }

  function exHistory(exId) {
    // все подходы упражнения по сессиям (кроме «суммы за N минут»)
    var out = [];
    sessionsSorted().forEach(function (s) {
      for (var k in s.items) {
        var id = k.split(':')[1], it = s.items[k];
        var real = (s.swaps && s.swaps[k.split(':')[0]]) || id;
        if (real !== exId || !it.sets) continue;
        var sets = it.sets.filter(function (x) { return x && x.done; });
        if (sets.length) out.push({ date: s.date, week: s.week, key: s.key, sets: sets, dens: !!it.dens });
      }
    });
    return out;
  }
  function strengthSeries(exId) {
    var by = {};
    exHistory(exId).forEach(function (h) {
      if (h.dens) return;
      h.sets.forEach(function (st) {
        var w = +st.w, r = +st.r;
        if (!(w > 0) || !(r > 0) || r > 20) return;
        var v = w10(w, r);
        if (!by[h.date] || v > by[h.date].v) by[h.date] = { date: h.date, v: Math.round(v * 10) / 10, raw: w + ' кг × ' + r };
      });
    });
    return Object.keys(by).sort().map(function (d) { return by[d]; });
  }
  function testSeries(metric) {
    var by = {};
    sessionsSorted().forEach(function (s) {
      for (var k in s.items) {
        var it = s.items[k];
        if (it.testId === metric && it.test != null && it.test !== '') {
          var v = +it.test;
          if (!isNaN(v) && (by[s.date] == null || v > by[s.date].v)) by[s.date] = { date: s.date, v: v };
        }
      }
    });
    data.tests.forEach(function (t) {
      if (t.metric === metric && (by[t.date] == null || t.v > by[t.date].v)) by[t.date] = { date: t.date, v: +t.v, manual: true, id: t.id };
    });
    return Object.keys(by).sort().map(function (d) { return by[d]; });
  }
  function bodySeries(field) {
    var by = {};
    data.body.forEach(function (b) { if (b[field] != null && b[field] !== '' && !isNaN(+b[field])) by[b.date] = { date: b.date, v: +b[field] }; });
    return Object.keys(by).sort().map(function (d) { return by[d]; });
  }
  function chocWeekly() {
    // среднее граммов в день по неделям программы (по датам)
    var start = data.settings.startDate || data.meta.created;
    var by = {};
    Object.keys(data.choc).forEach(function (d) {
      var g = +data.choc[d];
      if (isNaN(g)) return;
      var wk = Math.floor(diffDays(start, d) / 7) + 1;
      if (!by[wk]) by[wk] = { sum: 0, n: 0 };
      by[wk].sum += g; by[wk].n++;
    });
    return Object.keys(by).map(Number).sort(function (a, b) { return a - b; }).map(function (w) {
      return { date: addDays(start, (w - 1) * 7), week: w, v: Math.round(by[w].sum / by[w].n), n: by[w].n };
    });
  }
  function chocLast7() {
    var out = [];
    for (var i = 6; i >= 0; i--) {
      var d = addDays(today(), -i);
      out.push({ date: d, v: data.choc[d] != null ? +data.choc[d] : null });
    }
    return out;
  }
  function circuitHistory(cid) {
    var out = [];
    sessionsSorted().forEach(function (s) {
      for (var k in s.items) {
        if (k.split(':')[1] === cid && s.items[k].result) out.push({ date: s.date, week: s.week, v: s.items[k].result });
      }
    });
    return out;
  }
  function resultHistory(rid) { return circuitHistory(rid); }

  // ---------- экспорт / импорт ----------
  function exportJSON() {
    return JSON.stringify({ app: 'workingout', exportedAt: new Date().toISOString(), data: data }, null, 1);
  }
  function importJSON(text) {
    var obj = JSON.parse(text);
    var d = obj && obj.app === 'workingout' ? obj.data : obj;
    if (!d || typeof d !== 'object' || !d.settings || !d.sessions) throw new Error('Это не файл резервной копии этого приложения.');
    data = merge(defaults(), d);
    save(true);
    return data;
  }
  function reset() { data = defaults(); save(true); return data; }

  global.Store = {
    load: load, save: save, persist: persist, get data() { return data; },
    today: today, isoDate: isoDate, parseDate: parseDate, addDays: addDays, diffDays: diffDays,
    getSession: getSession, sessionKey: sessionKey, sessionsSorted: sessionsSorted, hasData: hasData,
    exHistory: exHistory, strengthSeries: strengthSeries, testSeries: testSeries, bodySeries: bodySeries,
    chocWeekly: chocWeekly, chocLast7: chocLast7, circuitHistory: circuitHistory, resultHistory: resultHistory,
    w10: w10, e1: e1,
    exportJSON: exportJSON, importJSON: importJSON, reset: reset
  };
})(window);
