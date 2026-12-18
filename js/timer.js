/* Таймеры: интервалы (велотренажёр, круговые, EMOM), AMRAP, секундомер, отдых между подходами.
   Звук через WebAudio, вибрация, экран не гаснет (Wake Lock), если браузер умеет. */
(function (global) {
  'use strict';

  var ac = null, wake = null;
  function soundOn() { return !global.Store || Store.data.settings.sound !== false; }
  function beep(freq, dur, vol) {
    if (!soundOn()) return;
    try {
      ac = ac || new (global.AudioContext || global.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = freq || 880;
      g.gain.setValueAtTime(vol || 0.25, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + (dur || 0.15));
      o.connect(g); g.connect(ac.destination);
      o.start(); o.stop(ac.currentTime + (dur || 0.15) + 0.02);
    } catch (e) { /* без звука */ }
  }
  function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* ignore */ } }
  function lockScreen() {
    try { if (navigator.wakeLock && !wake) navigator.wakeLock.request('screen').then(function (w) { wake = w; w.addEventListener('release', function () { wake = null; }); }).catch(function () {}); } catch (e) { /* ignore */ }
  }
  function unlockScreen() { try { if (wake) wake.release(); } catch (e) { /* ignore */ } wake = null; }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && overlay) lockScreen(); });

  function fmt(sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ---------- полноэкранный таймер ----------
  var overlay = null, state = null;

  function close(result) {
    if (!overlay) return;
    clearInterval(state.iv);
    unlockScreen();
    overlay.remove();
    overlay = null;
    var cb = state.onClose; var st = state;
    state = null;
    if (cb) cb(result, st);
  }

  function open(cfg) {
    if (overlay) close();
    lockScreen();
    beep(660, 0.05, 0.01); // «разбудить» звук на мобильном по нажатию
    overlay = document.createElement('div');
    overlay.className = 'tm';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', 'Таймер');
    document.body.appendChild(overlay);
    state = cfg;
    state.paused = false;
    state.t0 = Date.now();
    state.pausedAt = 0;
    state.pausedTotal = 0;
    state.lastBeep = -1;
    state.rounds = 0;
    state.idx = -1;
    render();
    state.iv = setInterval(tick, 200);
    overlay.addEventListener('click', onClick);
  }

  function elapsed() {
    var now = state.paused ? state.pausedAt : Date.now();
    return (now - state.t0 - state.pausedTotal) / 1000;
  }

  function onClick(e) {
    var b = e.target.closest('[data-t]');
    if (!b) return;
    var a = b.getAttribute('data-t');
    if (a === 'pause') {
      if (state.paused) { state.pausedTotal += Date.now() - state.pausedAt; state.paused = false; }
      else { state.pausedAt = Date.now(); state.paused = true; }
      render();
    } else if (a === 'stop') {
      if (state.mode === 'stopwatch') close({ seconds: Math.round(elapsed()), finished: true });
      else if (state.mode === 'amrap') close({ rounds: state.rounds, finished: false });
      else close({ finished: false, done: state.idx });
    } else if (a === 'skip' && state.mode === 'phases') {
      var t = elapsed(), acc = 0;
      for (var i = 0; i < state.phases.length; i++) { acc += state.phases[i].sec; if (acc > t) break; }
      state.t0 -= (acc - t) * 1000;
    } else if (a === 'round') {
      state.rounds++;
      buzz(40);
      render();
    } else if (a === 'minus') {
      state.rounds = Math.max(0, state.rounds - 1);
      render();
    }
  }

  function tick() {
    if (!state || state.paused) return;
    var t = elapsed();
    if (state.mode === 'stopwatch') { draw(t); return; }
    if (state.mode === 'amrap') {
      var left = state.total - t;
      var whole = Math.ceil(left);
      if (whole <= 3 && whole > 0 && whole !== state.lastBeep) { state.lastBeep = whole; beep(880, 0.12); }
      if (left <= 0) { beep(440, 0.6); buzz([300, 100, 300]); close({ rounds: state.rounds, finished: true }); return; }
      draw(t);
      return;
    }
    // фазы
    var acc = 0, i;
    for (i = 0; i < state.phases.length; i++) { if (t < acc + state.phases[i].sec) break; acc += state.phases[i].sec; }
    if (i >= state.phases.length) {
      beep(440, 0.6); buzz([300, 100, 300, 100, 300]);
      close({ finished: true, done: state.phases.length });
      return;
    }
    if (i !== state.idx) {
      if (state.idx >= 0) {
        var ph = state.phases[i];
        if (ph.kind === 'work') { beep(1046, 0.25, 0.3); buzz([200, 80, 200]); }
        else { beep(523, 0.3, 0.25); buzz(400); }
      }
      state.idx = i;
      state.lastBeep = -1;
    }
    var remain = acc + state.phases[i].sec - t;
    var w = Math.ceil(remain);
    if (w <= 3 && w > 0 && w !== state.lastBeep && state.phases[i].sec > 5) { state.lastBeep = w; beep(784, 0.08, 0.18); }
    draw(t, i, remain);
  }

  function render() {
    var m = state.mode;
    var ctr = '<div class="tm-ctrl">' +
      '<button class="btn ghost" data-t="stop">' + (m === 'stopwatch' ? 'Финиш' : 'Стоп') + '</button>' +
      '<button class="btn" data-t="pause">' + (state.paused ? 'Продолжить' : 'Пауза') + '</button>' +
      (m === 'phases' ? '<button class="btn ghost" data-t="skip">Дальше ›</button>' : '') +
      '</div>';
    var extra = '';
    if (m === 'amrap') extra = '<div class="tm-rounds"><button class="btn ghost sq" data-t="minus" aria-label="Минус круг">−</button><button class="btn big" data-t="round">+1 круг</button><span class="tm-rn">' + state.rounds + '</span></div>';
    overlay.innerHTML = '<div class="tm-in">' +
      '<div class="tm-title">' + esc(state.title || 'Таймер') + '</div>' +
      '<div class="tm-label" id="tmLabel"></div>' +
      '<div class="tm-time" id="tmTime">0:00</div>' +
      '<div class="tm-sub" id="tmSub"></div>' +
      '<div class="tm-bar"><i id="tmBar"></i></div>' +
      '<div class="tm-next" id="tmNext"></div>' +
      extra + ctr + '</div>';
    tick();
    if (state.mode === 'stopwatch' || state.paused) draw(elapsed(), state.idx, null);
  }

  function draw(t, i, remain) {
    var L = overlay.querySelector('#tmLabel'), T = overlay.querySelector('#tmTime'), S = overlay.querySelector('#tmSub'), B = overlay.querySelector('#tmBar'), N = overlay.querySelector('#tmNext');
    if (!L) return;
    if (state.mode === 'stopwatch') {
      overlay.className = 'tm work';
      L.textContent = state.paused ? 'Пауза' : 'Идёт время';
      T.textContent = fmt(t);
      S.textContent = state.sub || '';
      B.style.width = '0';
      N.textContent = 'Нажми «Финиш», когда закончишь — время запишется.';
      return;
    }
    if (state.mode === 'amrap') {
      overlay.className = 'tm work';
      L.textContent = state.paused ? 'Пауза' : 'Работай';
      T.textContent = fmt(state.total - t);
      S.textContent = 'Кругов: ' + state.rounds;
      B.style.width = Math.min(100, t / state.total * 100) + '%';
      N.textContent = state.sub || '';
      var rn = overlay.querySelector('.tm-rn'); if (rn) rn.textContent = state.rounds;
      return;
    }
    if (i == null || i < 0) i = 0;
    var ph = state.phases[i];
    if (remain == null) { var acc = 0; for (var j = 0; j < i; j++) acc += state.phases[j].sec; remain = acc + ph.sec - t; }
    overlay.className = 'tm ' + (ph.kind === 'work' ? 'work' : 'rest');
    L.textContent = state.paused ? 'Пауза' : ph.label;
    T.textContent = fmt(remain);
    var works = state.phases.filter(function (p) { return p.kind === 'work'; }).length;
    var wn = state.phases.slice(0, i + 1).filter(function (p) { return p.kind === 'work'; }).length;
    S.textContent = (ph.sub ? ph.sub + ' · ' : '') + 'Интервал ' + Math.max(1, wn) + ' из ' + works;
    B.style.width = Math.min(100, (1 - remain / ph.sec) * 100) + '%';
    var nx = state.phases[i + 1];
    N.textContent = nx ? 'Дальше: ' + nx.label + (nx.sub ? ' — ' + nx.sub : '') + ' · ' + fmt(nx.sec) : 'Последний интервал';
  }

  // ---------- маленький таймер отдыха ----------
  var rest = null;
  function restStart(sec, label) {
    restStop();
    var bar = document.createElement('div');
    bar.className = 'rest';
    bar.innerHTML = '<span class="rest-l">Отдых</span><b class="rest-t"></b><button class="btn ghost sm" data-r="-15">−15</button><button class="btn ghost sm" data-r="15">+15</button><button class="btn ghost sm" data-r="x" aria-label="Закрыть">✕</button>';
    document.body.appendChild(bar);
    rest = { el: bar, end: Date.now() + sec * 1000, label: label, beeped: -1 };
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-r]'); if (!b) return;
      var v = b.getAttribute('data-r');
      if (v === 'x') restStop(); else rest.end += (+v) * 1000;
      restTick();
    });
    rest.iv = setInterval(restTick, 250);
    restTick();
  }
  function restTick() {
    if (!rest) return;
    var left = (rest.end - Date.now()) / 1000;
    var w = Math.ceil(left);
    rest.el.querySelector('.rest-t').textContent = fmt(left);
    rest.el.classList.toggle('soon', left <= 10);
    if (w <= 3 && w > 0 && w !== rest.beeped) { rest.beeped = w; beep(784, 0.07, 0.15); }
    if (left <= 0) { beep(1046, 0.35, 0.3); buzz([250, 100, 250]); restStop(); }
  }
  function restStop() { if (rest) { clearInterval(rest.iv); rest.el.remove(); rest = null; } }

  global.Timer = {
    phases: function (title, phases, onClose) { open({ mode: 'phases', title: title, phases: phases, onClose: onClose }); },
    amrap: function (title, minutes, sub, onClose) { open({ mode: 'amrap', title: title, total: minutes * 60, sub: sub, onClose: onClose }); },
    stopwatch: function (title, sub, onClose) { open({ mode: 'stopwatch', title: title, sub: sub, onClose: onClose }); },
    rest: restStart, restStop: restStop, fmt: fmt, beep: beep
  };
})(window);
