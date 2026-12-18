/* Программа на 52 недели.
   Значение вида W(a, b, c) — разное по неделям блока (1-я, 2-я, 3-я неделя). */
(function (global) {
  'use strict';

  function W() { return { __wk: Array.prototype.slice.call(arguments) }; }
  function X(ex, sets, reps, o) {
    var it = { ex: ex, sets: sets, reps: reps };
    if (o) for (var k in o) it[k] = o[k];
    return it;
  }
  function BK(proto, n, o) {
    var it = { ex: 'bike_hiit', proto: proto, n: n };
    if (o) for (var k in o) it[k] = o[k];
    return it;
  }
  function CIR(o) { return { circuit: o }; }
  function MEASURE() { return { measure: true }; }

  // ---------- интервалы на велотренажёре ----------
  var PROTOCOLS = {
    i30_60: { name: '30/60', desc: '30 с быстро / 60 с легко', work: 30, rest: 60 },
    i30_30: { name: '30/30', desc: '30 с быстро / 30 с легко', work: 30, rest: 30 },
    i40_20: { name: '40/20', desc: '40 с быстро / 20 с легко', work: 40, rest: 20 },
    i20_40: { name: '20/40', desc: '20 с очень быстро / 40 с легко', work: 20, rest: 40 },
    i30_15: { name: '30/15', desc: '30 с быстро / 15 с легко', work: 30, rest: 15 },
    spr10: { name: 'Спринты 10/50', desc: '10 с на максимум / 50 с легко', work: 10, rest: 50 },
    hills: { name: 'Горки 60/60', desc: '60 с тяжёлое сопротивление, темп средний / 60 с легко', work: 60, rest: 60 },
    min1: { name: 'Минутные 1/1', desc: '1 мин тяжело (8 из 10) / 1 мин легко', work: 60, rest: 60 },
    tabata: { name: 'Табата 20/10', desc: '8 × (20 с максимум / 10 с отдых) = 4 мин; между сериями 2 мин легко', work: 20, rest: 10, series: true },
    pyr: { name: 'Пирамида', desc: 'Работа 20-30-40-50-40-30-20 с, отдых равен работе', list: [20, 30, 40, 50, 40, 30, 20] },
    ladder: { name: 'Лесенка', desc: 'Работа 15-30-45-60-45-30-15 с, отдых равен работе', list: [15, 30, 45, 60, 45, 30, 15] },
    test5: { name: 'Тест 5 минут', desc: '5 минут на максимум при одном и том же уровне сопротивления. Запиши км и уровень.', test: 300 }
  };

  function phases(protoId, n) {
    var p = PROTOCOLS[protoId], out = [], i, s;
    if (!p) return out;
    if (p.test) return [{ kind: 'work', sec: p.test, label: 'Тест: максимум' }];
    if (p.list) {
      var reps = n || 1;
      for (s = 0; s < reps; s++) {
        p.list.forEach(function (sec) {
          out.push({ kind: 'work', sec: sec, label: 'Быстро' });
          out.push({ kind: 'rest', sec: sec, label: 'Легко' });
        });
        if (s < reps - 1) out.push({ kind: 'rest', sec: 120, label: 'Отдых между сериями' });
      }
      return out;
    }
    if (p.series) {
      for (s = 0; s < (n || 1); s++) {
        for (i = 0; i < 8; i++) {
          out.push({ kind: 'work', sec: p.work, label: 'Максимум' });
          out.push({ kind: 'rest', sec: p.rest, label: 'Отдых' });
        }
        if (s < n - 1) out.push({ kind: 'rest', sec: 120, label: 'Легко между сериями' });
      }
      return out;
    }
    for (i = 0; i < (n || 1); i++) {
      out.push({ kind: 'work', sec: p.work, label: 'Быстро' });
      out.push({ kind: 'rest', sec: p.rest, label: 'Легко' });
    }
    return out;
  }
  function protoText(protoId, n) {
    var p = PROTOCOLS[protoId];
    if (!p) return '';
    if (p.test) return p.desc;
    if (p.list) return p.desc + (n > 1 ? ' — ' + n + ' серии' : '');
    if (p.series) return p.desc.replace('8 × ', (n || 1) + ' × серия: 8 × ');
    return p.desc + ' × ' + n;
  }

  // ---------- разминка и заминка ----------
  var WARM = {
    upper: [{ ex: 'bike_warm', txt: '3 мин с ускорениями' }, { ex: 'shoulder_circles', txt: '10 + 10' }, { ex: 'cat_cow', txt: '8 раз' }, { ex: 'floor_angels', txt: '8 раз' }, { ex: 'bird_dog', txt: '5 на сторону' }],
    lower: [{ ex: 'bike_warm', txt: '3 мин с ускорениями' }, { ex: 'cat_cow', txt: '8 раз' }, { ex: 'glute_bridge', txt: '12 без веса' }, { ex: 'short_foot', txt: '6 на стопу' }, { ex: 'bird_dog', txt: '5 на сторону' }],
    full: [{ ex: 'bike_warm', txt: '3 мин с ускорениями' }, { ex: 'cat_cow', txt: '8 раз' }, { ex: 'floor_angels', txt: '8 раз' }, { ex: 'glute_bridge', txt: '10 без веса' }],
    short: [{ ex: 'bike_warm', txt: '2 мин с ускорениями' }, { ex: 'cat_cow', txt: '6 раз' }, { ex: 'bird_dog', txt: '4 на сторону' }]
  };
  var COOL = {
    upper: [{ ex: 'pec_stretch', txt: '30 с на сторону' }, { ex: 'child_pose', txt: '45 с' }, { ex: 'breathing_9090', txt: '6 циклов' }],
    lower: [{ ex: 'ham_stretch', txt: '30 с на ногу' }, { ex: 'hip_flexor_stretch', txt: '30 с на сторону' }, { ex: 'breathing_9090', txt: '6 циклов' }],
    full: [{ ex: 'hip_flexor_stretch', txt: '30 с на сторону' }, { ex: 'child_pose', txt: '45 с' }, { ex: 'breathing_9090', txt: '6 циклов' }],
    short: [{ ex: 'child_pose', txt: '30 с' }, { ex: 'breathing_9090', txt: '4 цикла' }]
  };

  function D(code, title, focus, warm, cool, items, extra, o) {
    var d = { code: code, title: title, focus: focus, warm: warm, cool: cool, items: items, extra: extra || [] };
    if (o) for (var k in o) d[k] = o[k];
    return d;
  }

  // ---------- тестовые дни ----------
  var TEST_DAYS = [
    D('A', 'Замеры и жимы', 'Стартовые цифры: вес, талия, отжимания, рабочий вес в жиме', 'upper', 'upper', [
      MEASURE(),
      X('pushup_incline', 2, '8', { rest: 60, note: 'Разучи технику, не до усталости.' }),
      X('pushup', 1, 'макс', { test: 'pushups', rest: 180, note: 'Тест: максимум чистых повторов. Провис таза или неполная амплитуда — стоп.' }),
      X('db_press', 4, '10', { rest: 120, note: 'Подбор веса: начни с 6–8 кг. Если 10 повторов легко — следующий подход +2 кг. Цель — вес, с которым 10 повторов даются с запасом 2–3.' }),
      X('db_fly', 2, '12', { rest: 60, note: 'Лёгкие 4–6 кг.' }),
      X('db_lateral', 2, '12', { rest: 60, note: '2–4 кг.' }),
      X('dead_bug', 2, '6 на сторону', { rest: 45 })
    ]),
    D('B', 'Велотест и ягодицы', 'Тест на велотренажёре и подбор веса в мосту', 'lower', 'lower', [
      BK('test5', 1, { test: 'bike5', note: 'Сразу после разминки. Выбери уровень сопротивления, на котором тяжело, но можно держать темп, и запомни его: в каждом следующем тесте будет тот же уровень.' }),
      X('glute_bridge', 2, '12', { rest: 60 }),
      X('hip_thrust', 4, '10', { rest: 120, note: 'Подбор веса: начни с пустого грифа или гантели на тазу. Цель — 10 повторов с запасом 2–3.' }),
      X('db_leg_curl', 2, '12', { rest: 60, note: 'Лёгкая гантель 4–6 кг.' }),
      X('box_squat_bw', 2, '12', { rest: 60 }),
      X('plank', 1, 'макс', { test: 'plank', note: 'Тест: держи, пока тело ровное. Запиши секунды.' })
    ]),
    D('C', 'Тяги и осанка', 'Подбор веса в тяге, тест боковой планки', 'upper', 'upper', [
      X('db_row', 4, '10 на руку', { rest: 90, note: 'Подбор веса, каждой рукой. Начни с 8–10 кг.' }),
      X('prone_row', 2, '12', { rest: 60 }),
      X('prone_rev_fly', 2, '12', { rest: 60, note: '2–4 кг.' }),
      X('ytw', 2, '6 каждой буквы', { rest: 60 }),
      X('db_curl', 2, '12', { rest: 60 }),
      X('side_plank', 1, 'макс', { test: 'sideplank', note: 'Тест на каждую сторону. Запиши меньшее из двух.' })
    ]),
    D('D', 'Пробная круговая', 'Знакомство с форматом: темп умеренный', 'full', 'full', [
      CIR({ id: 'c_test', kind: 'interval', title: 'Лёгкий круг 40/20', rounds: 3, work: 40, rest: 20, restRound: 120, list: ['bike_hiit', 'pushup_incline', 'glute_bridge', 'prone_row', 'dead_bug'], note: 'Это знакомство с форматом, а не тест. Темп — можно говорить короткими фразами.' }),
      X('bird_dog', 2, '6 на сторону', { rest: 30 }),
      X('side_hip_abd', 2, '12 на сторону', { rest: 30 })
    ]),
    D('E', 'Закрепление техники', 'Все контрольные упражнения с подобранным весом', 'full', 'full', [
      X('db_press', 3, '10', { rest: 90, note: 'Вес из подбора. Если было легко — +2 кг.' }),
      X('db_row', 3, '10 на руку', { rest: 90 }),
      X('hip_thrust', 3, '10', { rest: 90 }),
      X('db_skull', 2, '12', { rest: 60 }),
      X('hammer_curl', 2, '12', { rest: 60 }),
      X('bird_dog', 2, '6 на сторону', { rest: 30 })
    ], [], { note: 'Этими весами начнётся блок «Фундамент». Стартовые цифры для вех берутся из этой недели.' })
  ];
  var TEST_MIN = [
    D('M1', 'Замеры и жим', 'Короткий вариант тестов', 'short', 'short', [MEASURE(), TEST_DAYS[0].items[2], TEST_DAYS[0].items[3], X('dead_bug', 2, '6 на сторону')]),
    D('M2', 'Велотест и мост', 'Короткий вариант тестов', 'short', 'short', [TEST_DAYS[1].items[0], TEST_DAYS[1].items[2], TEST_DAYS[1].items[5]]),
    D('M3', 'Тяга и боковая планка', 'Короткий вариант тестов', 'short', 'short', [TEST_DAYS[2].items[0], TEST_DAYS[2].items[2], TEST_DAYS[2].items[5]])
  ];

  function checkpointDay(label) {
    return D('E', 'Контрольный день: ' + label, 'Тесты и замеры — сравни со стартом', 'full', 'full', [
      MEASURE(),
      X('pushup', 1, 'макс', { test: 'pushups', rest: 180, note: 'Только чистые повторы.' }),
      X('db_press', 2, '1 разминочный + 1 на максимум', { rest: 150, note: 'Рабочим весом сделай максимум повторов, оставив 1 в запасе. Из этого подхода считается сила.' }),
      X('db_row', 2, '1 разминочный + 1 на максимум', { rest: 120, note: 'Так же, каждой рукой.' }),
      X('hip_thrust', 2, '1 разминочный + 1 на максимум', { rest: 150 }),
      X('plank', 1, 'макс', { test: 'plank', rest: 90 }),
      X('side_plank', 1, 'макс', { test: 'sideplank' })
    ], [], { checkpoint: true, note: 'Велотест в эту неделю — в начале тренировки B.' });
  }

  // ---------- блоки ----------
  var BLOCKS = [
    {
      id: 'b1', name: 'Фундамент', scheme: 'Прямые подходы по 10–12 повторов. Оставляй 2–3 повтора в запасе, опускай вес 2 секунды.',
      novelty: 'Базовая техника, первые интервалы 30/60, круговая 40/20.',
      days: {
        A: D('A', 'Верх: жимы', 'Грудь, плечи, трицепс + кор', 'upper', 'upper', [
          X('db_press', W(3, 3, 4), '10–12', { rest: 90 }),
          X('pushup', 3, '8–12', { rest: 75, note: 'Останавливайся за 2 повтора до отказа.' }),
          X('db_fly', 3, '12', { rest: 60 }),
          X('db_lateral', 3, '12–15', { rest: 60 }),
          X('db_skull', W(2, 3, 3), '12', { rest: 60 }),
          X('dead_bug', 3, '8 на сторону', { rest: 45, core: true }),
          X('plank', 3, '30–45 с', { rest: 45, core: true })
        ], [X('pushup_close', 2, '8–10'), X('db_lateral_lying', 2, '12 на сторону')]),
        B: D('B', 'Ягодицы + интервалы', 'Велотренажёр, ягодицы, задняя поверхность бедра', 'lower', 'lower', [
          BK('i30_60', W(6, 7, 8)),
          X('hip_thrust', W(3, 3, 4), '10–12', { rest: 90 }),
          X('box_squat_bw', 3, '12–15', { rest: 60 }),
          X('db_leg_curl', 3, '12', { rest: 60 }),
          X('sl_bridge', 2, '10 на ногу', { rest: 45 }),
          X('calf_raise', 3, '15', { rest: 45 }),
          X('side_plank', 2, '30 с на сторону', { rest: 30, core: true })
        ], [X('side_hip_abd', 2, '15 на сторону'), X('short_foot', 2, '8 на стопу')]),
        C: D('C', 'Верх: тяги + осанка', 'Спина, задняя дельта, бицепс, осанка', 'upper', 'upper', [
          X('db_row', W(3, 3, 4), '10–12 на руку', { rest: 75 }),
          X('prone_row', 3, '12', { rest: 60 }),
          X('prone_rev_fly', 3, '12–15', { rest: 60 }),
          X('db_curl', 3, '10–12', { rest: 60 }),
          X('hammer_curl', 2, '12', { rest: 60 }),
          X('ytw', 2, '6 каждой буквы', { rest: 45, core: true }),
          X('bird_dog', 3, '8 на сторону', { rest: 30, core: true }),
          X('prone_ext', 2, '10', { rest: 30, core: true })
        ], [X('db_pullover', 2, '12'), X('conc_curl', 2, '10 на руку')]),
        D: D('D', 'Круговая', 'Интенсивно, без прыжков', 'full', 'full', [
          CIR({ id: 'b1_circ', kind: 'interval', title: 'Круг 40/20', rounds: W(3, 3, 4), work: 40, rest: 20, restRound: 120, list: ['bike_hiit', 'pushup_incline', 'glute_bridge', 'prone_row', 'dead_bug', 'wall_sit'], note: '40 с работы, 20 с на переход. Темп — тяжело, но техника чистая. Запиши, сколько отжиманий сделал в последнем круге.' }),
          X('plank', 2, '45 с', { rest: 45, core: true })
        ], [BK('i30_30', 6)]),
        E: D('E', 'Всё тело + контроль', 'Контрольные упражнения и короткие интервалы', 'full', 'full', [
          X('db_press', 3, '10', { rest: 90 }),
          X('db_row', 3, '10 на руку', { rest: 75 }),
          X('hip_thrust', 3, '10', { rest: 90 }),
          BK('i30_30', 6),
          X('side_plank', 2, '30 с на сторону', { rest: 30, core: true })
        ], [X('db_lateral', 2, '15'), X('db_curl', 2, '12')])
      }
    },
    {
      id: 'b2', name: 'Суперсеты', scheme: 'Пары упражнений на противоположные мышцы подряд, без отдыха между ними. Отдых 60–90 с после пары. Запас 2 повтора.',
      novelty: 'Нейтральный жим, пуловер, узкие отжимания, Y-подъём, концентрированные сгибания, медвежья планка, касания плеч. Интервалы 30/30, круги на время.',
      days: {
        A: D('A', 'Верх: жимы — суперсеты', 'Грудь и спина в парах', 'upper', 'upper', [
          X('db_press', 4, '8–10', { ss: 'A' }), X('prone_row', 4, '10–12', { ss: 'A', rest: 90 }),
          X('db_press_neutral', 3, '10–12', { ss: 'B' }), X('prone_rev_fly', 3, '12–15', { ss: 'B', rest: 75 }),
          X('db_pullover', 3, '12', { ss: 'C' }), X('pushup_close', 3, '8–12', { ss: 'C', rest: 75 }),
          X('shoulder_taps', 3, '20 касаний', { rest: 45, core: true }),
          X('bear_plank', 3, '30 с', { rest: 45, core: true })
        ], [X('db_lateral', 3, '12–15')]),
        B: D('B', 'Ягодицы + интервалы 30/30', 'Велотренажёр, ягодицы, кор', 'lower', 'lower', [
          BK('i30_30', W(8, 9, 10)),
          X('hip_thrust', 4, '8–10', { ss: 'A' }), X('dead_bug', 4, '8 на сторону', { ss: 'A', rest: 90, core: true }),
          X('box_squat_bw', 3, '15, вниз 3 с', { ss: 'B' }), X('db_leg_curl', 3, '12', { ss: 'B', rest: 60 }),
          X('sl_bridge', 3, '10 на ногу', { ss: 'C' }), X('calf_raise', 3, '15', { ss: 'C', rest: 45 }),
          X('side_hip_abd', 2, '15 на сторону', { rest: 30 })
        ], [X('short_foot', 2, '8 на стопу')]),
        C: D('C', 'Верх: тяги — суперсеты', 'Спина и грудь в парах + осанка', 'upper', 'upper', [
          X('db_row', 4, '8–10 на руку', { ss: 'A' }), X('pushup', 4, '10–15', { ss: 'A', rest: 90, note: 'За 2 повтора до отказа.' }),
          X('prone_y', 3, '10', { ss: 'B' }), X('conc_curl', 3, '10 на руку', { ss: 'B', rest: 60 }),
          X('ytw', 2, '6 каждой буквы', { ss: 'C', core: true }), X('hammer_curl', 3, '12', { ss: 'C', rest: 60 }),
          X('bird_dog', 3, '8 на сторону', { rest: 30, core: true }),
          X('prone_ext', 2, '10', { rest: 30, core: true })
        ], [X('db_curl', 2, '12')]),
        D: D('D', '4 круга на время', 'Сделай быстрее, чем на прошлой неделе', 'full', 'full', [
          CIR({ id: 'b2_fortime', kind: 'fortime', title: '4 круга на время', rounds: 4, list: [{ ex: 'bike_hiit', txt: '1 мин быстро' }, { ex: 'pushup', txt: '10' }, { ex: 'glute_bridge', txt: '15 с гантелью' }, { ex: 'prone_row', txt: '10' }, { ex: 'dead_bug', txt: '8 на сторону' }], note: 'Запиши время. Каждую неделю блока старайся его побить, но без потери техники.' }),
          X('side_plank', 2, '40 с на сторону', { rest: 30, core: true })
        ]),
        E: D('E', 'Всё тело + контроль', 'Контрольные упражнения в парах', 'full', 'full', [
          X('db_press', 3, '8–10', { ss: 'A' }), X('db_row', 3, '8–10 на руку', { ss: 'A', rest: 90 }),
          X('hip_thrust', 3, '8–10', { ss: 'B' }), X('plank', 3, '40 с', { ss: 'B', rest: 75, core: true }),
          BK('i40_20', 6)
        ])
      }
    },
    {
      id: 'b3', name: 'Пирамиды', scheme: 'Повторы 12-10-8-8: каждый подход вес растёт, повторов меньше. Последний подход — тем же весом.',
      novelty: 'Жим с пола, махи лёжа на боку, мост с шагами, стульчик у стены, интервалы-пирамида, лестница на время.',
      days: {
        A: D('A', 'Верх: жимы — пирамида', 'Грудь, плечи, трицепс', 'upper', 'upper', [
          X('db_press', 4, '12-10-8-8', { rest: 90, pyramid: true, note: 'Каждый подход +2 кг, последний — тем же весом.' }),
          X('db_floor_press', 3, '10', { rest: 75, note: 'Пауза 1 с локтями на полу.' }),
          X('db_fly', 3, '12', { rest: 60 }),
          X('db_lateral_lying', 3, '12 на сторону', { rest: 45 }),
          X('db_skull', 3, '12-10-8', { rest: 60, pyramid: true }),
          X('dead_bug', 3, '8 на сторону', { rest: 30, core: true }),
          X('side_plank', 2, '40 с на сторону', { rest: 30, core: true })
        ], [X('pushup', 2, '10–15')]),
        B: D('B', 'Ягодицы + пирамида на велике', 'Интервалы-пирамида, ягодицы', 'lower', 'lower', [
          BK('pyr', 1, { note: 'На 2-й неделе — на ступень сопротивления выше.' }),
          X('hip_thrust', 4, '12-10-8-8', { rest: 90, pyramid: true }),
          X('glute_bridge_march', 3, '10 на ногу', { rest: 45, core: true }),
          X('db_leg_curl', 3, '12-10-8', { rest: 60, pyramid: true }),
          X('wall_sit', 3, '45 с', { rest: 45 }),
          X('calf_raise', 3, '15–20', { rest: 45 })
        ], [X('side_hip_abd', 2, '15 на сторону')]),
        C: D('C', 'Верх: тяги — пирамида', 'Спина, бицепс, осанка', 'upper', 'upper', [
          X('db_row', 4, '12-10-8-8 на руку', { rest: 75, pyramid: true }),
          X('prone_row', 3, '10', { rest: 60, note: 'Пауза 1 с наверху.' }),
          X('prone_rev_fly', 3, '15', { rest: 45 }),
          X('db_curl', 3, '12-10-8', { rest: 60, pyramid: true }),
          X('ytw', 2, '6 каждой буквы', { rest: 30, core: true }),
          X('bird_dog', 3, '8 на сторону', { rest: 30, core: true })
        ], [X('hammer_curl', 2, '12')]),
        D: D('D', 'Лестница на время', 'Ступени 2-4-6-8-10-8-6-4-2', 'full', 'full', [
          CIR({ id: 'ladder', kind: 'fortime', title: 'Лестница 2→10→2', list: [{ ex: 'pushup', txt: 'N' }, { ex: 'glute_bridge', txt: '2 × N' }, { ex: 'prone_row', txt: 'N' }, { ex: 'bike_hiit', txt: '30 с быстро между ступенями' }], note: 'Ступень N = 2, 4, 6, 8, 10, затем 8, 6, 4, 2. Запиши общее время. Отжимания можно от скамьи, если техника ломается.' }),
          X('plank', 2, '45–60 с', { rest: 45, core: true })
        ]),
        E: D('E', 'Всё тело + контроль', 'Контрольные упражнения + интервалы 20/40', 'full', 'full', [
          X('db_press', 3, '8–10', { rest: 90 }),
          X('db_row', 3, '8–10 на руку', { rest: 75 }),
          X('hip_thrust', 3, '8–10', { rest: 90 }),
          BK('i20_40', 8),
          X('side_plank', 2, '40 с на сторону', { rest: 30, core: true })
        ])
      }
    },
    {
      id: 'b4', name: 'Сила 1', scheme: 'Основные упражнения 4 × 6–8, отдых 2 минуты, запас 2 повтора. Вспомогательные — 3 × 10–12.',
      novelty: 'Отжимания с ногами на скамье, «горки» на велотренажёре, спринты 10/50, круг 30/30. Если есть стойка со страховкой — можно жим штанги.',
      days: {
        A: D('A', 'Верх: жимы — сила', 'Тяжелее и меньше повторов', 'upper', 'upper', [
          X('db_press', 4, '6–8', { rest: 120, alt2: 'bb_press' }),
          X('pushup_decline', 3, '8–10', { rest: 90 }),
          X('db_fly', 3, '10–12', { rest: 60 }),
          X('db_lateral', 3, '12', { rest: 60 }),
          X('db_skull', 3, '10', { rest: 60 }),
          X('plank', 3, '45–60 с', { rest: 45, core: true }),
          X('dead_bug', 2, '10 на сторону', { rest: 30, core: true })
        ], [X('db_close_press', 2, '10')]),
        B: D('B', 'Ягодицы — сила + горки', 'Тяжёлый мост и горки на велике', 'lower', 'lower', [
          BK('hills', W(5, 6, 6)),
          X('hip_thrust', 4, '6–8', { rest: 120 }),
          X('sl_bridge', 3, '8–10 на ногу', { rest: 60, note: 'Гантель на тазу.' }),
          X('db_leg_curl', 3, '10', { rest: 60 }),
          X('box_squat_bw', 3, '15', { rest: 60, note: '3 с вниз, пауза 1 с у скамьи.' }),
          X('calf_raise', 3, '12 на одной ноге', { rest: 45 }),
          X('side_plank', 2, '45 с на сторону', { rest: 30, core: true })
        ], [X('side_hip_abd', 2, '15 на сторону')]),
        C: D('C', 'Верх: тяги — сила', 'Спина и бицепс', 'upper', 'upper', [
          X('db_row', 4, '6–8 на руку', { rest: 90 }),
          X('prone_row', 3, '8–10', { rest: 75, note: 'Пауза 1 с наверху.' }),
          X('prone_rev_fly', 3, '12', { rest: 60 }),
          X('db_curl', 3, '8–10', { rest: 60 }),
          X('hammer_curl', 2, '10', { rest: 60 }),
          X('ytw', 2, '8 каждой буквы', { rest: 30, core: true }),
          X('prone_ext', 3, '10', { rest: 30, core: true })
        ], [X('db_pullover', 2, '12')]),
        D: D('D', 'Круг 30/30', 'Шесть станций, четыре круга', 'full', 'full', [
          CIR({ id: 'b4_circ', kind: 'interval', title: 'Круг 30/30', rounds: 4, work: 30, rest: 30, restRound: 90, list: ['bike_hiit', 'pushup', 'glute_bridge', 'shoulder_taps', 'prone_row', 'wall_sit'] }),
          X('bird_dog', 2, '8 на сторону', { rest: 30, core: true })
        ]),
        E: D('E', 'Всё тело + спринты', 'Контрольные упражнения и спринты', 'full', 'full', [
          X('db_press', 3, '8', { rest: 120 }),
          X('db_row', 3, '8 на руку', { rest: 90 }),
          X('hip_thrust', 3, '8', { rest: 120 }),
          BK('spr10', 8),
          X('plank', 2, '60 с', { rest: 45, core: true })
        ])
      }
    },
    {
      id: 'b5', name: 'Объём и памп', scheme: '3–4 подхода по 12–15, отдых 45–60 с. В последнем подходе — дроп-сет: сразу снизь вес на 30–40% и продолжи.',
      novelty: 'Сведённый жим, гигантский сет на руки, лодочка на спине, интервалы 40/20, табата.',
      days: {
        A: D('A', 'Верх: жимы — объём', 'Много повторов, короткий отдых', 'upper', 'upper', [
          X('db_press', 4, '12–15', { rest: 60, note: 'Последний подход — дроп-сет: −4 кг и ещё 8–10.' }),
          X('db_close_press', 3, '12', { rest: 60 }),
          X('db_fly', 3, '15', { rest: 45 }),
          X('db_lateral', 3, '15', { rest: 45, note: 'Последний подход — дроп-сет.' }),
          X('db_skull', 3, '12–15', { ss: 'A' }), X('pushup_close', 3, 'макс − 2', { ss: 'A', rest: 60 }),
          X('hollow_hold', 3, '20–30 с', { rest: 30, core: true }),
          X('shoulder_taps', 2, '20 касаний', { rest: 30, core: true })
        ]),
        B: D('B', 'Ягодицы — объём + 40/20', 'Интервалы и много повторов', 'lower', 'lower', [
          BK('i40_20', W(6, 8, 8)),
          X('hip_thrust', 4, '12–15', { rest: 60 }),
          X('glute_bridge', 3, '20', { rest: 45, note: 'С гантелью, пауза 1 с наверху.' }),
          X('db_leg_curl', 3, '15', { rest: 45 }),
          X('side_hip_abd', 3, '15 на сторону', { rest: 30 }),
          X('box_squat_bw', 3, '20', { rest: 45 }),
          X('calf_raise', 3, '20', { rest: 30 })
        ]),
        C: D('C', 'Верх: тяги — объём', 'Спина и гигантский сет на бицепс', 'upper', 'upper', [
          X('db_row', 4, '12–15 на руку', { rest: 60 }),
          X('prone_row', 3, '15', { rest: 45 }),
          X('prone_rev_fly', 3, '15–20', { rest: 45 }),
          X('db_curl', 3, '10', { ss: 'A' }), X('hammer_curl', 3, '10', { ss: 'A' }), X('conc_curl', 3, '10 на руку', { ss: 'A', rest: 75, note: 'Гигантский сет: три упражнения подряд.' }),
          X('ytw', 2, '8 каждой буквы', { rest: 30, core: true }),
          X('bird_dog', 3, '8 на сторону', { rest: 30, core: true })
        ]),
        D: D('D', '5 кардио-силовых раундов', 'На время', 'full', 'full', [
          CIR({ id: 'b5_rounds', kind: 'fortime', title: '5 раундов на время', rounds: 5, list: [{ ex: 'bike_hiit', txt: '2 мин: 30 с быстро / 30 с легко' }, { ex: 'pushup', txt: '10' }, { ex: 'db_floor_press', txt: '12' }, { ex: 'glute_bridge', txt: '15' }, { ex: 'bear_plank', txt: '30 с' }], note: 'Отдых между раундами — сколько нужно, но меньше 90 с. Запиши общее время.' }),
          X('side_plank', 2, '45 с на сторону', { rest: 30, core: true })
        ]),
        E: D('E', 'Всё тело + табата', 'Контрольные упражнения и 4 минуты табаты', 'full', 'full', [
          X('db_press', 3, '10', { rest: 90 }),
          X('db_row', 3, '10 на руку', { rest: 75 }),
          X('hip_thrust', 3, '10', { rest: 90 }),
          BK('tabata', 1),
          X('plank', 2, '60 с', { rest: 45, core: true })
        ])
      }
    },
    {
      id: 'b6', name: 'Таймеры: EMOM и AMRAP', scheme: 'EMOM — каждую минуту начинаешь новый подход, остаток минуты — отдых. AMRAP — максимум кругов за отведённое время.',
      novelty: 'Тренировки по таймеру, табата из двух серий, интервалы 30/30 × 10.',
      days: {
        A: D('A', 'Верх: EMOM 12', 'Жим и отжимания по минутам', 'upper', 'upper', [
          X('db_press', 6, '8', { ss: 'A', emom: 12, note: 'EMOM 12 минут: нечётные минуты — 8 жимов, чётные — отжимания.' }), X('pushup', 6, '8–10', { ss: 'A' }),
          X('db_fly', 3, '12', { rest: 60 }),
          X('db_lateral_lying', 3, '12 на сторону', { rest: 45 }),
          X('db_skull', 3, '12', { rest: 60 }),
          X('dead_bug', 3, '10 на сторону', { rest: 30, core: true }),
          X('plank', 2, '60 с', { rest: 45, core: true })
        ]),
        B: D('B', 'Табата + мост EMOM', 'Две серии табаты и мост по минутам', 'lower', 'lower', [
          BK('tabata', 2),
          X('hip_thrust', 10, '8', { emom: 10, note: 'EMOM 10 минут: в начале каждой минуты 8 повторов.' }),
          X('db_leg_curl', 3, '12', { rest: 60 }),
          X('sl_bridge', 3, '10 на ногу', { rest: 45 }),
          X('calf_raise', 3, '15', { rest: 30 }),
          X('side_plank', 2, '45 с на сторону', { rest: 30, core: true })
        ]),
        C: D('C', 'Верх: тяги EMOM 12', 'Тяга и разводка по минутам', 'upper', 'upper', [
          X('db_row', 6, '8 на руку', { ss: 'A', emom: 12, note: 'EMOM 12 минут: нечётные — тяга (обе руки подряд), чётные — разводка.' }), X('prone_rev_fly', 6, '12', { ss: 'A' }),
          X('db_curl', 3, '10', { rest: 60 }),
          X('hammer_curl', 3, '10', { rest: 60 }),
          X('ytw', 2, '8 каждой буквы', { rest: 30, core: true }),
          X('prone_ext', 3, '10', { rest: 30, core: true })
        ]),
        D: D('D', 'AMRAP 15', 'Максимум кругов за 15 минут', 'full', 'full', [
          CIR({ id: 'b6_amrap', kind: 'amrap', minutes: 15, title: 'AMRAP 15 минут', list: [{ ex: 'pushup', txt: '8' }, { ex: 'glute_bridge', txt: '12' }, { ex: 'prone_row', txt: '8' }, { ex: 'bike_hiit', txt: '30 с быстро' }, { ex: 'dead_bug', txt: '6 на сторону' }], note: 'Запиши, сколько полных кругов успел.' }),
          X('bird_dog', 2, '8 на сторону', { rest: 30, core: true })
        ]),
        E: D('E', 'Всё тело + 30/30', 'Контрольные упражнения', 'full', 'full', [
          X('db_press', 3, '8–10', { rest: 90 }),
          X('db_row', 3, '8–10 на руку', { rest: 75 }),
          X('hip_thrust', 3, '8–10', { rest: 90 }),
          BK('i30_30', 10),
          X('side_plank', 2, '45 с на сторону', { rest: 30, core: true })
        ])
      }
    },
    {
      id: 'b7', name: 'Темп и паузы', scheme: 'Медленное опускание 3–4 секунды и паузы. Вес на 10–20% меньше обычного — мышцы всё равно горят.',
      novelty: 'Темповые повторы, «полтора повтора» в приседе, жёсткая планка по 20 с, круг 45/15 с гантелями.',
      days: {
        A: D('A', 'Верх: жимы — темп', 'Медленно вниз, пауза', 'upper', 'upper', [
          X('db_press', 4, '8', { rest: 90, note: 'Темп 3-1-1: 3 с вниз, пауза 1 с у груди, вверх.' }),
          X('pushup', 3, '6–8', { rest: 75, note: '3 с вниз, пауза 1 с внизу.' }),
          X('db_fly', 3, '10', { rest: 60, note: 'Пауза 2 с в растяжении.' }),
          X('db_lateral', 3, '12', { rest: 45, note: '2 с вверх, 3 с вниз.' }),
          X('db_skull', 3, '10', { rest: 60, note: '3 с вниз.' }),
          X('plank', 4, '20 с', { rest: 30, core: true, note: 'Максимальное напряжение: сожми ягодицы, тяни локти к носкам.' }),
          X('dead_bug', 3, '6 на сторону', { rest: 30, core: true, note: 'Очень медленно, по 4 с.' })
        ]),
        B: D('B', 'Ягодицы — паузы + спринты', 'Спринты 10/50 и паузы', 'lower', 'lower', [
          BK('spr10', W(8, 10, 10)),
          X('hip_thrust', 4, '8', { rest: 90, note: 'Пауза 2 с наверху.' }),
          X('box_squat_bw', 3, '10', { rest: 60, note: 'Полтора повтора: вниз, до середины вверх, снова вниз, затем встать — это 1.' }),
          X('db_leg_curl', 3, '10', { rest: 60, note: 'Опускание 4 с.' }),
          X('glute_bridge_march', 3, '10 на ногу', { rest: 45, core: true }),
          X('calf_raise', 3, '12', { rest: 30, note: 'Пауза 2 с наверху и внизу.' }),
          X('side_plank', 2, '45 с на сторону', { rest: 30, core: true })
        ]),
        C: D('C', 'Верх: тяги — паузы', 'Пауза 2 с в каждом повторе', 'upper', 'upper', [
          X('db_row', 4, '8 на руку', { rest: 75, note: 'Пауза 2 с наверху.' }),
          X('prone_row', 3, '10', { rest: 60, note: 'Пауза 2 с.' }),
          X('prone_rev_fly', 3, '12', { rest: 45, note: '3 с вниз.' }),
          X('db_curl', 3, '8', { rest: 60, note: 'Опускание 4 с.' }),
          X('conc_curl', 2, '10 на руку', { rest: 45 }),
          X('ytw', 2, '6 каждой буквы', { rest: 30, core: true, note: 'Удержание 3 с.' }),
          X('bird_dog', 3, '6 на сторону', { rest: 30, core: true, note: 'Удержание 5 с.' })
        ]),
        D: D('D', 'Круг 45/15 с гантелями', 'Шесть станций', 'full', 'full', [
          CIR({ id: 'b7_circ', kind: 'interval', title: 'Круг 45/15', rounds: 4, work: 45, rest: 15, restRound: 90, list: ['bike_hiit', 'db_floor_press', 'prone_row', 'glute_bridge', 'bear_plank', 'wall_sit'] })
        ]),
        E: D('E', 'Всё тело + пирамида', 'Контроль в обычном темпе', 'full', 'full', [
          X('db_press', 3, '8', { rest: 90, note: 'Обычный темп.' }),
          X('db_row', 3, '8 на руку', { rest: 75 }),
          X('hip_thrust', 3, '8', { rest: 90 }),
          BK('pyr', 1),
          X('plank', 2, '60 с', { rest: 45, core: true })
        ])
      }
    },
    {
      id: 'b8', name: 'Сила 2', scheme: 'Основные упражнения 5 × 5–6, отдых 2 минуты. Если гантели упёрлись в 20 кг — пауза 2 с внизу или «полтора повтора».',
      novelty: 'Пять подходов по пять, отжимания с ногами на скамье, лодочка, реванш «Лестницы» из 8–9 недель.',
      days: {
        A: D('A', 'Верх: жимы 5 × 5', 'Сила', 'upper', 'upper', [
          X('db_press', 5, '5–6', { rest: 120, alt2: 'bb_press' }),
          X('db_floor_press', 3, '8', { rest: 90 }),
          X('pushup_decline', 3, '10', { rest: 75 }),
          X('db_lateral', 3, '12', { rest: 45 }),
          X('db_skull', 3, '8–10', { rest: 60 }),
          X('shoulder_taps', 3, '24 касания', { rest: 30, core: true }),
          X('hollow_hold', 3, '30 с', { rest: 30, core: true })
        ]),
        B: D('B', 'Ягодицы 5 × 5 + горки', 'Сила и горки', 'lower', 'lower', [
          BK('hills', W(6, 7, 8)),
          X('hip_thrust', 5, '5–6', { rest: 120 }),
          X('sl_bridge', 3, '8 на ногу', { rest: 60, note: 'Гантель на тазу.' }),
          X('db_leg_curl', 3, '8–10', { rest: 60 }),
          X('wall_sit', 3, '60 с', { rest: 45 }),
          X('calf_raise', 3, '12 на одной ноге', { rest: 30 }),
          X('side_plank', 2, '50 с на сторону', { rest: 30, core: true })
        ]),
        C: D('C', 'Верх: тяги 5 × 6', 'Сила', 'upper', 'upper', [
          X('db_row', 5, '6 на руку', { rest: 90 }),
          X('prone_row', 3, '8', { rest: 75 }),
          X('prone_rev_fly', 3, '12', { rest: 45 }),
          X('db_curl', 4, '6–8', { rest: 60 }),
          X('hammer_curl', 3, '8', { rest: 60 }),
          X('ytw', 2, '8 каждой буквы', { rest: 30, core: true }),
          X('prone_ext', 3, '12', { rest: 30, core: true })
        ]),
        D: D('D', 'Лестница — реванш', 'Тот же формат, что в неделях 8–9', 'full', 'full', [
          CIR({ id: 'ladder', kind: 'fortime', title: 'Лестница 2→10→2', list: [{ ex: 'pushup', txt: 'N' }, { ex: 'glute_bridge', txt: '2 × N' }, { ex: 'prone_row', txt: 'N' }, { ex: 'bike_hiit', txt: '30 с быстро между ступенями' }], note: 'Сравни время с тем, что было в неделях 8–9.' }),
          X('plank', 2, '60 с', { rest: 45, core: true })
        ]),
        E: D('E', 'Всё тело + 30/30', 'Контрольные упражнения', 'full', 'full', [
          X('db_press', 3, '6', { rest: 120 }),
          X('db_row', 3, '6 на руку', { rest: 90 }),
          X('hip_thrust', 3, '6', { rest: 120 }),
          BK('i30_30', 10),
          X('plank', 2, '60 с', { rest: 45, core: true })
        ])
      }
    },
    {
      id: 'b9', name: 'Полтора повтора и дроп-сеты', scheme: '«Полтора повтора»: полная амплитуда + половина = 1 повтор. Механический дроп-сет: от тяжёлого варианта упражнения к лёгкому без отдыха.',
      novelty: 'Поочерёдный жим, механический дроп-сет в отжиманиях, пирамида вниз 10→1.',
      days: {
        A: D('A', 'Верх: поочерёдный жим + дроп-сет', 'Новые варианты жима', 'upper', 'upper', [
          X('db_press_alt', 4, '8–10 на руку', { rest: 90 }),
          X('pushup_decline', 3, 'дроп-сет', { rest: 120, note: 'Ноги на скамье до запаса 1 → сразу обычные отжимания → сразу от скамьи. Это 1 подход. Запиши сумму повторов.' }),
          X('db_pullover', 3, '12', { rest: 60 }),
          X('db_lateral_lying', 3, '12 на сторону', { rest: 45 }),
          X('db_close_press', 3, '10', { rest: 60 }),
          X('dead_bug', 3, '10 на сторону', { rest: 30, core: true }),
          X('side_plank', 2, '50 с на сторону', { rest: 30, core: true })
        ]),
        B: D('B', 'Ягодицы — полтора повтора', 'Интервалы 40/20 и полтора повтора', 'lower', 'lower', [
          BK('i40_20', W(8, 10, 10)),
          X('hip_thrust', 4, '10', { rest: 90, note: 'Полтора повтора: вверх, до середины вниз, снова вверх, вниз — это 1.' }),
          X('sl_bridge', 3, '12 на ногу', { rest: 45 }),
          X('db_leg_curl', 3, '12', { rest: 60, note: 'Полтора повтора.' }),
          X('box_squat_bw', 3, '15', { ss: 'A' }), X('wall_sit', 3, '30 с', { ss: 'A', rest: 60 }),
          X('calf_raise', 3, '20', { rest: 30 }),
          X('bear_plank', 3, '40 с', { rest: 30, core: true })
        ]),
        C: D('C', 'Верх: тяги — полтора повтора', 'Спина, бицепс', 'upper', 'upper', [
          X('db_row', 4, '10 на руку', { rest: 75, note: 'Полтора повтора.' }),
          X('prone_row', 3, '12', { rest: 60, note: 'Нейтральный хват.' }),
          X('prone_y', 3, '10', { rest: 45 }),
          X('prone_rev_fly', 3, '15', { rest: 45 }),
          X('conc_curl', 3, '10 на руку', { rest: 45 }),
          X('hammer_curl', 3, '12', { rest: 60, note: 'В последнем подходе — дроп-сет.' }),
          X('bird_dog', 3, '8 на сторону', { rest: 30, core: true }),
          X('prone_ext', 3, '12', { rest: 30, core: true })
        ]),
        D: D('D', 'Пирамида вниз 10→1', 'На время', 'full', 'full', [
          CIR({ id: 'b9_down', kind: 'fortime', title: 'Пирамида 10→1', list: [{ ex: 'pushup', txt: 'N' }, { ex: 'glute_bridge', txt: 'N' }, { ex: 'prone_row', txt: 'N' }, { ex: 'bike_hiit', txt: '20 с быстро после каждой ступени' }], note: 'Ступени 10, 9, 8 … 1. Запиши время.' })
        ]),
        E: D('E', 'Всё тело + табата', 'Контрольные упражнения', 'full', 'full', [
          X('db_press', 3, '8–10', { rest: 90 }),
          X('db_row', 3, '8–10 на руку', { rest: 75 }),
          X('hip_thrust', 3, '8–10', { rest: 90 }),
          BK('tabata', 2),
          X('plank', 2, '60 с', { rest: 45, core: true })
        ])
      }
    },
    {
      id: 'b10', name: 'Челленджи', scheme: 'Обычные подходы 8–10, а в конце каждой тренировки — финишер с личным рекордом.',
      novelty: 'Финишеры с рекордами: 50 отжиманий за минимум подходов, 3 минуты стульчика, «Чиппер».',
      days: {
        A: D('A', 'Верх + финишер «50 отжиманий»', 'Грудь, плечи, трицепс', 'upper', 'upper', [
          X('db_press', 4, '8–10', { rest: 90 }),
          X('db_fly', 3, '12', { rest: 60 }),
          X('db_lateral', 3, '12', { rest: 45 }),
          X('db_skull', 3, '12', { rest: 60 }),
          X('pushup', 1, '50 за минимум подходов', { result: { id: 'pushup50', label: 'подходов', better: 'lower' }, note: 'Финишер: набери 50 отжиманий за как можно меньшее число подходов. Отдых между подходами 30–45 с.' }),
          X('dead_bug', 3, '10 на сторону', { rest: 30, core: true })
        ]),
        B: D('B', 'Ягодицы + финишер «3 минуты»', 'Табата и стульчик', 'lower', 'lower', [
          BK('tabata', W(2, 2, 3)),
          X('hip_thrust', 4, '10', { rest: 90 }),
          X('db_leg_curl', 3, '12', { rest: 60 }),
          X('sl_bridge', 3, '10 на ногу', { rest: 45 }),
          X('wall_sit', 1, '3 мин суммарно', { result: { id: 'wallsit3', label: 'подходов', better: 'lower' }, note: 'Финишер: набери 3 минуты в стульчике за минимум подходов.' })
        ]),
        C: D('C', 'Тяги + финишер Y-T-W', 'Спина и осанка', 'upper', 'upper', [
          X('db_row', 4, '8–10 на руку', { rest: 75 }),
          X('prone_row', 3, '10', { rest: 60 }),
          X('prone_rev_fly', 3, '15', { rest: 45 }),
          X('db_curl', 3, '10', { rest: 60 }),
          X('hammer_curl', 2, '12', { rest: 60 }),
          X('ytw', 3, '8 каждой буквы', { rest: 60, core: true, note: 'Финишер: три круга Y-T-W без отдыха между буквами.' })
        ]),
        D: D('D', '«Чиппер»', 'Всё подряд на время', 'full', 'full', [
          CIR({ id: 'chipper', kind: 'fortime', title: 'Чиппер', list: [{ ex: 'glute_bridge', txt: '50' }, { ex: 'pushup', txt: '40, любой вариант' }, { ex: 'prone_row', txt: '30' }, { ex: 'dead_bug', txt: '20 на сторону' }, { ex: 'bike_hiit', txt: '10 × (20 с быстро / 10 с легко)' }], note: 'Делай всё по порядку, разбивая как удобно. Запиши время.' })
        ]),
        E: D('E', 'Всё тело + спринты', 'Контрольные упражнения', 'full', 'full', [
          X('db_press', 3, '8', { rest: 90 }),
          X('db_row', 3, '8 на руку', { rest: 75 }),
          X('hip_thrust', 3, '8', { rest: 90 }),
          BK('spr10', 10),
          X('side_plank', 2, '50 с на сторону', { rest: 30, core: true })
        ])
      }
    },
    {
      id: 'b11', name: 'Сила 3', scheme: 'Основные 4 × 5–6. Если гантели 20 кг уже мало — жим штанги со стойкой или пауза 2 с внизу.',
      novelty: 'Минутные интервалы 1/1, медленный альпинист и мост с шагами в круговой.',
      days: {
        A: D('A', 'Верх: жимы — сила', 'Тяжело и чисто', 'upper', 'upper', [
          X('db_press', 4, '5–6', { rest: 120, alt2: 'bb_press' }),
          X('db_press_neutral', 3, '8', { rest: 90 }),
          X('pushup_decline', 3, '10–12', { rest: 75 }),
          X('db_lateral', 3, '12', { rest: 45 }),
          X('db_skull', 3, '8', { rest: 60 }),
          X('plank', 3, '60 с', { rest: 45, core: true }),
          X('shoulder_taps', 2, '24 касания', { rest: 30, core: true })
        ]),
        B: D('B', 'Ягодицы — сила + 1/1', 'Минутные интервалы', 'lower', 'lower', [
          BK('min1', W(6, 7, 8)),
          X('hip_thrust', 4, '5–6', { rest: 120 }),
          X('sl_bridge', 3, '8 на ногу', { rest: 60, note: 'Гантель на тазу.' }),
          X('db_leg_curl', 3, '8', { rest: 60 }),
          X('box_squat_bw', 3, '20', { rest: 45 }),
          X('calf_raise', 3, '15 на одной ноге', { rest: 30 }),
          X('side_plank', 2, '60 с на сторону', { rest: 30, core: true })
        ]),
        C: D('C', 'Верх: тяги — сила', 'Спина, бицепс', 'upper', 'upper', [
          X('db_row', 4, '5–6 на руку', { rest: 90 }),
          X('prone_row', 3, '8', { rest: 75 }),
          X('prone_rev_fly', 3, '12', { rest: 45 }),
          X('db_curl', 4, '6', { rest: 60 }),
          X('conc_curl', 2, '8 на руку', { rest: 45 }),
          X('ytw', 2, '8 каждой буквы', { rest: 30, core: true }),
          X('prone_ext', 3, '12', { rest: 30, core: true })
        ]),
        D: D('D', 'Круг 40/20 — новые станции', 'Шесть станций', 'full', 'full', [
          CIR({ id: 'b11_circ', kind: 'interval', title: 'Круг 40/20', rounds: 4, work: 40, rest: 20, restRound: 90, list: ['bike_hiit', 'pushup_decline', 'glute_bridge_march', 'prone_row', 'slow_climber', 'wall_sit'] })
        ]),
        E: D('E', 'Всё тело + пирамида', 'Контрольные упражнения', 'full', 'full', [
          X('db_press', 3, '6', { rest: 120 }),
          X('db_row', 3, '6 на руку', { rest: 90 }),
          X('hip_thrust', 3, '6', { rest: 120 }),
          BK('pyr', 1),
          X('plank', 2, '60 с', { rest: 45, core: true })
        ])
      }
    },
    {
      id: 'b12', name: 'Плотность', scheme: 'Блок на время: за 8 минут сделай как можно больше качественных повторов пары упражнений, чередуя по 5–8 повторов. Запиши сумму и в следующую неделю добавь 5–10%.',
      novelty: 'Тренировка «плотности», AMRAP 20, интервалы 30/30 × 12.',
      days: {
        A: D('A', 'Верх: плотность 8 минут', 'Жим + отжимания', 'upper', 'upper', [
          X('db_press', 1, 'сумма за 8 мин', { ss: 'A', dens: 8, note: 'Вес — тот, с которым можешь сделать 12. Чередуй: 6 жимов → 8 отжиманий. Запиши сумму повторов.' }), X('pushup', 1, 'сумма за 8 мин', { ss: 'A' }),
          X('db_fly', 3, '12', { rest: 60 }),
          X('db_lateral', 3, '15', { rest: 45 }),
          X('db_skull', 3, '12', { rest: 60 }),
          X('hollow_hold', 3, '30 с', { rest: 30, core: true }),
          X('dead_bug', 2, '10 на сторону', { rest: 30, core: true })
        ]),
        B: D('B', 'Ягодицы: плотность + 30/30', 'Мост + сгибания ног', 'lower', 'lower', [
          BK('i30_30', W(10, 12, 12)),
          X('hip_thrust', 1, 'сумма за 8 мин', { ss: 'A', dens: 8, note: 'Чередуй по 8 повторов.' }), X('db_leg_curl', 1, 'сумма за 8 мин', { ss: 'A' }),
          X('sl_bridge', 3, '12 на ногу', { rest: 45 }),
          X('calf_raise', 3, '20', { rest: 30 }),
          X('side_plank', 2, '60 с на сторону', { rest: 30, core: true })
        ]),
        C: D('C', 'Верх: плотность тяг', 'Тяга + разводка, бицепс', 'upper', 'upper', [
          X('db_row', 1, 'сумма за 8 мин', { ss: 'A', dens: 8, note: 'Чередуй: 6 тяг каждой рукой → 10 разводок.' }), X('prone_rev_fly', 1, 'сумма за 8 мин', { ss: 'A' }),
          X('db_curl', 1, 'сумма за 6 мин', { ss: 'B', dens: 6, note: 'Чередуй по 8.' }), X('hammer_curl', 1, 'сумма за 6 мин', { ss: 'B' }),
          X('ytw', 2, '8 каждой буквы', { rest: 30, core: true }),
          X('bird_dog', 3, '8 на сторону', { rest: 30, core: true })
        ]),
        D: D('D', 'AMRAP 20', 'Максимум кругов за 20 минут', 'full', 'full', [
          CIR({ id: 'b12_amrap', kind: 'amrap', minutes: 20, title: 'AMRAP 20 минут', list: [{ ex: 'pushup', txt: '10' }, { ex: 'glute_bridge', txt: '15' }, { ex: 'prone_row', txt: '10' }, { ex: 'slow_climber', txt: '10 на ногу' }, { ex: 'bike_hiit', txt: '30 с быстро' }] })
        ]),
        E: D('E', 'Всё тело + 40/20', 'Контрольные упражнения', 'full', 'full', [
          X('db_press', 3, '8', { rest: 90 }),
          X('db_row', 3, '8 на руку', { rest: 75 }),
          X('hip_thrust', 3, '8', { rest: 90 }),
          BK('i40_20', 10),
          X('plank', 2, '60 с', { rest: 45, core: true })
        ])
      }
    },
    {
      id: 'b13', name: 'Гигантские сеты', scheme: '3–4 упражнения на одну зону подряд без отдыха — это один круг. Отдых 2 минуты после круга.',
      novelty: 'Гигантские сеты, интервалы-лесенка, круг 30/15.',
      days: {
        A: D('A', 'Верх: гигантские сеты', 'Грудь и плечи', 'upper', 'upper', [
          X('db_press', 4, '12', { ss: 'A' }), X('db_fly', 4, '12', { ss: 'A' }), X('pushup', 4, 'макс − 2', { ss: 'A' }), X('db_close_press', 4, '10', { ss: 'A', rest: 120 }),
          X('db_lateral', 3, '12', { ss: 'B' }), X('db_lateral_lying', 3, '10 на сторону', { ss: 'B' }), X('prone_y', 3, '10', { ss: 'B', rest: 90 }),
          X('db_skull', 3, '12', { rest: 60 }),
          X('hollow_hold', 3, '30 с', { rest: 30, core: true }),
          X('shoulder_taps', 2, '24 касания', { rest: 30, core: true })
        ]),
        B: D('B', 'Ягодицы: гигантский сет + лесенка', 'Лесенка на велике', 'lower', 'lower', [
          BK('ladder', W(1, 1, 2)),
          X('hip_thrust', 4, '12', { ss: 'A' }), X('glute_bridge_march', 4, '10 на ногу', { ss: 'A' }), X('sl_bridge', 4, '10 на ногу', { ss: 'A' }), X('side_hip_abd', 4, '15 на сторону', { ss: 'A', rest: 120 }),
          X('db_leg_curl', 3, '15', { rest: 45 }),
          X('calf_raise', 3, '20', { rest: 30 }),
          X('side_plank', 2, '60 с на сторону', { rest: 30, core: true })
        ]),
        C: D('C', 'Тяги: гигантские сеты', 'Спина и руки', 'upper', 'upper', [
          X('db_row', 4, '12 на руку', { ss: 'A' }), X('prone_row', 4, '12', { ss: 'A' }), X('prone_rev_fly', 4, '15', { ss: 'A' }), X('ytw', 4, '1 круг', { ss: 'A', rest: 120, core: true }),
          X('db_curl', 3, '10', { ss: 'B' }), X('hammer_curl', 3, '10', { ss: 'B' }), X('conc_curl', 3, '10 на руку', { ss: 'B', rest: 90 }),
          X('bird_dog', 3, '8 на сторону', { rest: 30, core: true }),
          X('prone_ext', 3, '12', { rest: 30, core: true })
        ]),
        D: D('D', 'Круг 30/15', 'Короткий отдых', 'full', 'full', [
          CIR({ id: 'b13_circ', kind: 'interval', title: 'Круг 30/15', rounds: 5, work: 30, rest: 15, restRound: 90, list: ['bike_hiit', 'pushup', 'glute_bridge', 'prone_row', 'bear_plank', 'slow_climber'] })
        ]),
        E: D('E', 'Всё тело + табата', 'Контрольные упражнения', 'full', 'full', [
          X('db_press', 3, '10', { rest: 90 }),
          X('db_row', 3, '10 на руку', { rest: 75 }),
          X('hip_thrust', 3, '10', { rest: 90 }),
          BK('tabata', 2),
          X('plank', 2, '60 с', { rest: 45, core: true })
        ])
      }
    },
    {
      id: 'b14', name: 'Сила 4: топ-сет', scheme: 'Топ-сет: один тяжёлый подход на 4–5 повторов с запасом 1–2, затем 3 подхода по 6–8 с весом на 10% меньше.',
      novelty: 'Топ-сеты, горки по 8, реванш «Чиппера» из 31–33 недель.',
      days: {
        A: D('A', 'Верх: топ-сет в жиме', 'Сила', 'upper', 'upper', [
          X('db_press', 4, '1 × 4 тяжело + 3 × 6', { rest: 120, alt2: 'bb_press', note: 'Топ-сет на 4 с запасом 1–2, затем 3 подхода по 6 с весом −10%.' }),
          X('db_floor_press', 3, '8', { rest: 90 }),
          X('pushup', 3, 'макс − 2', { rest: 75 }),
          X('db_lateral', 3, '12', { rest: 45 }),
          X('db_skull', 3, '8', { rest: 60 }),
          X('plank', 3, '60 с', { rest: 45, core: true }),
          X('dead_bug', 2, '10 на сторону', { rest: 30, core: true })
        ]),
        B: D('B', 'Ягодицы: топ-сет + горки', 'Сила и горки', 'lower', 'lower', [
          BK('hills', W(7, 8, 8)),
          X('hip_thrust', 4, '1 × 4 тяжело + 3 × 6', { rest: 120 }),
          X('sl_bridge', 3, '10 на ногу', { rest: 45 }),
          X('db_leg_curl', 3, '10', { rest: 60 }),
          X('wall_sit', 2, '90 с', { rest: 60 }),
          X('calf_raise', 3, '15 на одной ноге', { rest: 30 }),
          X('side_plank', 2, '60 с на сторону', { rest: 30, core: true })
        ]),
        C: D('C', 'Верх: топ-сет в тяге', 'Спина', 'upper', 'upper', [
          X('db_row', 4, '1 × 5 тяжело + 3 × 8', { rest: 90 }),
          X('prone_row', 3, '8', { rest: 75 }),
          X('prone_rev_fly', 3, '12', { rest: 45 }),
          X('db_curl', 4, '6–8', { rest: 60 }),
          X('hammer_curl', 2, '10', { rest: 60 }),
          X('ytw', 2, '8 каждой буквы', { rest: 30, core: true }),
          X('prone_ext', 3, '12', { rest: 30, core: true })
        ]),
        D: D('D', '«Чиппер» — реванш', 'Сравни с неделями 31–33', 'full', 'full', [
          CIR({ id: 'chipper', kind: 'fortime', title: 'Чиппер', list: [{ ex: 'glute_bridge', txt: '50' }, { ex: 'pushup', txt: '40, любой вариант' }, { ex: 'prone_row', txt: '30' }, { ex: 'dead_bug', txt: '20 на сторону' }, { ex: 'bike_hiit', txt: '10 × (20 с быстро / 10 с легко)' }], note: 'Тот же «Чиппер». Сравни время.' })
        ]),
        E: D('E', 'Всё тело + спринты', 'Контрольные упражнения', 'full', 'full', [
          X('db_press', 3, '6', { rest: 120 }),
          X('db_row', 3, '6 на руку', { rest: 90 }),
          X('hip_thrust', 3, '6', { rest: 120 }),
          BK('spr10', 12),
          X('plank', 2, '60 с', { rest: 45, core: true })
        ])
      }
    },
    {
      id: 'b15', name: 'Пик: подготовка к финалу', scheme: 'Объём меньше, вес рабочий. Тренируешь сами тесты: отжимания подходами по 60% от максимума, планку, велотест.',
      novelty: 'Реванш «4 кругов на время» из 2-го месяца — увидишь, насколько стал быстрее.',
      days: {
        A: D('A', 'Верх: к тесту', 'Жим и отжимания', 'upper', 'upper', [
          X('db_press', 4, '6', { rest: 120, alt2: 'bb_press' }),
          X('pushup', 3, '60% от максимума', { rest: 90, note: 'Отжимания к тесту: 3 подхода по 60% от твоего последнего максимума.' }),
          X('db_fly', 2, '12', { rest: 60 }),
          X('db_lateral', 2, '12', { rest: 45 }),
          X('db_skull', 2, '10', { rest: 60 }),
          X('plank', 3, '60 с', { rest: 45, core: true })
        ]),
        B: D('B', 'Ягодицы + минутные', 'Интервалы 1/1', 'lower', 'lower', [
          BK('min1', W(6, 6, 4)),
          X('hip_thrust', 4, '6', { rest: 120 }),
          X('db_leg_curl', 2, '10', { rest: 60 }),
          X('sl_bridge', 2, '10 на ногу', { rest: 45 }),
          X('side_plank', 2, '60 с на сторону', { rest: 30, core: true })
        ]),
        C: D('C', 'Тяги + осанка', 'Спина', 'upper', 'upper', [
          X('db_row', 4, '6 на руку', { rest: 90 }),
          X('prone_row', 2, '10', { rest: 60 }),
          X('prone_rev_fly', 2, '12', { rest: 45 }),
          X('db_curl', 3, '8', { rest: 60 }),
          X('ytw', 2, '8 каждой буквы', { rest: 30, core: true }),
          X('bird_dog', 2, '8 на сторону', { rest: 30, core: true })
        ]),
        D: D('D', 'Реванш: 4 круга на время', 'Сравни с неделями 5–7', 'full', 'full', [
          CIR({ id: 'b2_fortime', kind: 'fortime', title: '4 круга на время', rounds: 4, list: [{ ex: 'bike_hiit', txt: '1 мин быстро' }, { ex: 'pushup', txt: '10' }, { ex: 'glute_bridge', txt: '15 с гантелью' }, { ex: 'prone_row', txt: '10' }, { ex: 'dead_bug', txt: '8 на сторону' }], note: 'Тот же круг, что во 2-м месяце. Сравни время.' })
        ]),
        E: D('E', 'Всё тело + 30/30', 'Контрольные упражнения', 'full', 'full', [
          X('db_press', 3, '6', { rest: 120 }),
          X('db_row', 3, '6 на руку', { rest: 90 }),
          X('hip_thrust', 3, '6', { rest: 120 }),
          BK('i30_30', 8)
        ])
      }
    }
  ];

  var TAPER = [
    D('A', 'Подводка: верх', 'Легко и чисто', 'upper', 'upper', [
      X('db_press', 2, '5', { rest: 120, note: 'Рабочий вес, без усталости.' }),
      X('pushup', 2, '50% от максимума', { rest: 90 }),
      X('db_row', 2, '5 на руку', { rest: 90 }),
      X('plank', 2, '30 с', { rest: 45, core: true })
    ]),
    D('B', 'Подводка: ягодицы + интервалы', 'Коротко', 'lower', 'lower', [
      BK('i30_30', 6),
      X('hip_thrust', 2, '5', { rest: 120 }),
      X('side_plank', 2, '30 с на сторону', { rest: 30, core: true })
    ]),
    D('C', 'Подводка: подвижность', 'Лёгкий круг', 'full', 'full', [
      CIR({ id: 'taper_circ', kind: 'interval', title: 'Лёгкий круг 30/30', rounds: 2, work: 30, rest: 30, restRound: 60, list: ['bike_hiit', 'pushup_incline', 'glute_bridge', 'bird_dog', 'prone_rev_fly'] }),
      X('ytw', 2, '6 каждой буквы', { core: true })
    ])
  ];

  var FINAL = [
    D('A', 'Финал: замеры и жимы', 'Повтор теста недели 1', 'upper', 'upper', [
      MEASURE(),
      X('pushup', 1, 'макс', { test: 'pushups', rest: 180, note: 'Помнишь цифру недели 1? Побей её.' }),
      X('db_press', 2, '1 разминочный + 1 на максимум', { rest: 150, note: 'Рабочим весом — максимум повторов с запасом 1.' }),
      X('db_fly', 2, '12', { rest: 60 }),
      X('dead_bug', 2, '8 на сторону', { core: true })
    ]),
    D('B', 'Финал: велотест и мост', 'Тот же уровень сопротивления, что в неделе 1', 'lower', 'lower', [
      BK('test5', 1, { test: 'bike5' }),
      X('hip_thrust', 2, '1 разминочный + 1 на максимум', { rest: 150 }),
      X('plank', 1, 'макс', { test: 'plank', core: true })
    ]),
    D('C', 'Финал: тяги и боковая планка', 'Повтор теста недели 1', 'upper', 'upper', [
      X('db_row', 2, '1 разминочный + 1 на максимум', { rest: 120 }),
      X('prone_rev_fly', 2, '12', { rest: 60 }),
      X('side_plank', 1, 'макс', { test: 'sideplank', core: true })
    ]),
    D('D', 'Праздничный «Чиппер»', 'Сравни с 31–33 и 44–46 неделями', 'full', 'full', [
      CIR({ id: 'chipper', kind: 'fortime', title: 'Чиппер', list: [{ ex: 'glute_bridge', txt: '50' }, { ex: 'pushup', txt: '40, любой вариант' }, { ex: 'prone_row', txt: '30' }, { ex: 'dead_bug', txt: '20 на сторону' }, { ex: 'bike_hiit', txt: '10 × (20 с быстро / 10 с легко)' }] })
    ]),
    D('E', 'Свободный день', 'Любимые упражнения года', 'full', 'full', [
      X('db_press', 3, '8–10', { rest: 90 }),
      X('db_row', 3, '8–10 на руку', { rest: 75 }),
      X('hip_thrust', 3, '8–10', { rest: 90 }),
      BK('i30_30', 8)
    ], [], { note: 'Год пройден. Сравни все цифры на вкладке «Прогресс» и выбери, что дальше.' })
  ];
  var FINAL_MIN = [
    D('M1', 'Финал: замеры и жим', 'Короткий вариант', 'short', 'short', [FINAL[0].items[0], FINAL[0].items[1], FINAL[0].items[2]]),
    D('M2', 'Финал: велотест и мост', 'Короткий вариант', 'short', 'short', FINAL[1].items),
    D('M3', 'Финал: тяга и боковая планка', 'Короткий вариант', 'short', 'short', FINAL[2].items)
  ];

  // ---------- календарь года ----------
  var SEGMENTS = [
    { kind: 'test', name: 'Тестовая неделя', weeks: [1, 1], desc: 'Разучиваешь технику, подбираешь рабочие веса, фиксируешь стартовые цифры.' },
    { kind: 'block', b: 0, weeks: [2, 4] },
    { kind: 'block', b: 1, weeks: [5, 7] },
    { kind: 'block', b: 2, weeks: [8, 9] },
    { kind: 'deload', b: 2, weeks: [10, 10] },
    { kind: 'block', b: 3, weeks: [11, 13] },
    { kind: 'block', b: 4, weeks: [14, 16] },
    { kind: 'block', b: 5, weeks: [17, 19] },
    { kind: 'deload', b: 5, weeks: [20, 20] },
    { kind: 'block', b: 6, weeks: [21, 23] },
    { kind: 'block', b: 7, weeks: [24, 26] },
    { kind: 'deload', b: 7, weeks: [27, 27] },
    { kind: 'block', b: 8, weeks: [28, 30] },
    { kind: 'block', b: 9, weeks: [31, 33] },
    { kind: 'block', b: 10, weeks: [34, 36] },
    { kind: 'deload', b: 10, weeks: [37, 37] },
    { kind: 'block', b: 11, weeks: [38, 40] },
    { kind: 'block', b: 12, weeks: [41, 43] },
    { kind: 'block', b: 13, weeks: [44, 46] },
    { kind: 'deload', b: 13, weeks: [47, 47] },
    { kind: 'block', b: 14, weeks: [48, 50] },
    { kind: 'taper', name: 'Подводка', weeks: [51, 51], desc: 'Три лёгкие тренировки, чтобы прийти на финальный тест свежим.' },
    { kind: 'final', name: 'Финальный тест', weeks: [52, 52], desc: 'Повторяешь тесты недели 1 и сравниваешь.' }
  ];
  SEGMENTS.forEach(function (s) {
    if (s.kind === 'block') { s.name = BLOCKS[s.b].name; s.block = BLOCKS[s.b]; }
    if (s.kind === 'deload') { s.name = 'Разгрузка'; s.desc = 'Те же упражнения, что в блоке «' + BLOCKS[s.b].name + '», но вдвое меньше подходов и вес −30%. Мышцы и суставы восстанавливаются — после разгрузки обычно приходят новые рекорды.'; }
  });

  var MILESTONES = [
    { id: 'm1', label: '1 месяц', week: 4, days: 28 },
    { id: 'm3', label: '3 месяца', week: 13, days: 91 },
    { id: 'm6', label: '6 месяцев', week: 26, days: 182 },
    { id: 'm12', label: '12 месяцев', week: 52, days: 364 }
  ];

  // ---------- сборка недели ----------
  function rv(v, wi) {
    if (v && v.__wk) return v.__wk[Math.min(wi, v.__wk.length - 1)];
    return v;
  }
  function resolveItem(it, wi) {
    var o = {}, k;
    for (k in it) o[k] = it[k];
    if (it.circuit) {
      var c = {};
      for (k in it.circuit) c[k] = rv(it.circuit[k], wi);
      o.circuit = c;
    } else {
      o.sets = rv(it.sets, wi); o.reps = rv(it.reps, wi); o.n = rv(it.n, wi);
    }
    return o;
  }
  function cloneDay(d, wi) {
    var o = {}, k;
    for (k in d) o[k] = d[k];
    o.items = d.items.map(function (it) { return resolveItem(it, wi); });
    o.extra = (d.extra || []).map(function (it) { return resolveItem(it, wi); });
    return o;
  }

  var PRESS = ['db_press', 'db_press_alt', 'db_press_neutral', 'db_floor_press', 'bb_press'];
  var ROWS = ['db_row', 'prone_row'];
  var HIPS = ['hip_thrust', 'sl_bridge', 'glute_bridge'];
  function simple(it, sets, ss, rest) {
    var o = { ex: it.ex, sets: Math.min(it.sets || 3, sets), reps: it.reps, rest: rest };
    if (ss) o.ss = ss;
    if (it.dens || it.emom || /сумма|тяжело|макс|дроп/.test(String(it.reps))) o.reps = it.ex === 'db_row' ? '8–10 на руку' : '8–10';
    if (it.core) o.core = true;
    if (it.pyramid) o.reps = '10';
    return o;
  }
  function pick(day, list) {
    for (var i = 0; i < day.items.length; i++) { var it = day.items[i]; if (it.ex && list.indexOf(it.ex) >= 0) return it; }
    return null;
  }
  function makeMinimal(days) {
    var A = days.A, B = days.B, C = days.C, E = days.E;
    var press = pick(A, PRESS) || X('db_press', 3, '10'), row = pick(C, ROWS) || X('db_row', 3, '10 на руку');
    var hip = pick(B, HIPS) || X('hip_thrust', 3, '10');
    var core = null;
    A.items.forEach(function (it) { if (!core && it.core && it.ex) core = it; });
    core = core || X('plank', 3, '45 с');
    var bike = pick(B, ['bike_hiit']);
    var bikeMin = bike ? { ex: 'bike_hiit', proto: bike.proto, n: bike.proto === 'tabata' || PROTOCOLS[bike.proto].list ? 1 : Math.min(bike.n || 6, 8) } : BK('i30_30', 6);
    var ctrl = E.items.filter(function (it) { return ['db_press', 'db_row', 'hip_thrust'].indexOf(it.ex) >= 0; });
    if (!ctrl.length) ctrl = [X('db_press', 3, '8–10'), X('db_row', 3, '8–10 на руку'), X('hip_thrust', 3, '8–10')];
    return [
      D('M1', 'Верх + ягодицы', 'Суперсеты, 30–40 минут', 'short', 'short', [
        simple(press, 3, 'A', 0), simple(row, 3, 'A', 75),
        simple(hip, 3, 'B', 0), simple(core, 3, 'B', 60)
      ]),
      D('M2', 'Интервалы + мини-круг', 'Велотренажёр и круг 30/30', 'short', 'short', [
        bikeMin,
        CIR({ id: 'min_circ', kind: 'interval', title: 'Мини-круг 30/30', rounds: 3, work: 30, rest: 30, restRound: 60, list: ['pushup', 'prone_row', 'glute_bridge', 'dead_bug'] })
      ]),
      D('M3', 'Контроль + осанка', 'Контрольные упражнения', 'short', 'short', ctrl.map(function (it) { return simple(it, 3, null, 75); }).concat([
        X('ytw', 2, '6 каждой буквы', { core: true, rest: 30 }),
        X('side_plank', 2, '30–45 с на сторону', { core: true, rest: 30 })
      ]))
    ];
  }

  function deloadDay(d) {
    var o = cloneDay(d, 0);
    o.title = 'Лёгкая: ' + d.title;
    o.focus = 'Вдвое меньше подходов, вес −30%, без отказа';
    o.items = o.items.map(function (it) {
      if (it.circuit) { var c = {}; for (var k in it.circuit) c[k] = it.circuit[k]; c.rounds = 2; c.kind = c.kind === 'interval' ? 'interval' : c.kind; return { circuit: c }; }
      var n = {}; for (var j in it) n[j] = it[j];
      if (n.ex === 'bike_hiit') { n.n = n.proto === 'tabata' || (PROTOCOLS[n.proto] && PROTOCOLS[n.proto].list) ? 1 : Math.ceil((n.n || 6) / 2); return n; }
      n.sets = Math.max(1, Math.ceil((n.sets || 2) / 2));
      if (n.emom || n.dens || n.result || /сумма|тяжело|дроп|макс/.test(String(n.reps))) { n.reps = '10'; n.sets = 2; delete n.emom; delete n.dens; delete n.result; }
      if (n.pyramid) { n.reps = '10'; delete n.pyramid; }
      n.note = 'Вес −30%, легко.';
      return n;
    });
    o.extra = [];
    return o;
  }
  function deloadD() {
    return D('D', 'Лёгкая: подвижность и круг', 'Восстановление', 'full', 'full', [
      CIR({ id: 'deload_circ', kind: 'interval', title: 'Лёгкий круг 30/30', rounds: 2, work: 30, rest: 30, restRound: 60, list: ['bike_hiit', 'pushup_incline', 'glute_bridge', 'bird_dog', 'prone_rev_fly'] }),
      X('ytw', 2, '6 каждой буквы', { core: true }),
      X('cat_cow', 1, '10', { core: true })
    ]);
  }

  // Применение разрешений ортопеда
  function applyFlags(day, flags) {
    flags = flags || {};
    var items = [];
    day.items.forEach(function (it) {
      if (flags.legs && it.ex === 'box_squat_bw') {
        var g = {}; for (var k in it) g[k] = it[k];
        g.ex = 'goblet_squat'; g.reps = '10–12'; g.note = 'Ортопед разрешил: вместо приседа к скамье. Начни с 8–10 кг.'; g.upgradedFrom = 'box_squat_bw';
        items.push(g);
        return;
      }
      items.push(it);
      if (flags.legs && day.code === 'B' && HIPS.indexOf(it.ex) >= 0 && !items.some(function (x) { return x.ex === 'split_squat'; }) && !day.checkpoint) {
        items.push(X('split_squat', 3, '8–10 на ногу', { rest: 60, note: 'Добавлено после одобрения ортопеда. Лёгкие гантели.' }));
      }
    });
    if (flags.hang && day.code === 'C' && !items.some(function (x) { return x.ex === 'pullup'; })) {
      items.unshift(X('pullup', 3, 'макс − 1', { rest: 120, note: 'Добавлено после одобрения ортопеда. Если меньше 3 — добавь 3 негатива по 5 с.' }));
    }
    var o = {}; for (var k2 in day) o[k2] = day[k2];
    o.items = items;
    if (flags.hang && day.code === 'C') o.coolExtra = [{ ex: 'dead_hang', txt: '2 × 20–30 с' }];
    return o;
  }

  function segmentOf(week) {
    for (var i = 0; i < SEGMENTS.length; i++) {
      var s = SEGMENTS[i];
      if (week >= s.weeks[0] && week <= s.weeks[1]) return s;
    }
    return SEGMENTS[SEGMENTS.length - 1];
  }
  function milestoneOf(week) {
    for (var i = 0; i < MILESTONES.length; i++) if (MILESTONES[i].week === week) return MILESTONES[i];
    return null;
  }

  function getWeek(week, mode, flags) {
    week = Math.max(1, Math.min(52, week));
    var seg = segmentOf(week), wi = week - seg.weeks[0], len = seg.weeks[1] - seg.weeks[0] + 1;
    var ms = milestoneOf(week), days;
    if (seg.kind === 'test') days = mode === 'min' ? TEST_MIN : TEST_DAYS;
    else if (seg.kind === 'final') days = mode === 'min' ? FINAL_MIN : FINAL;
    else if (seg.kind === 'taper') days = TAPER;
    else {
      var blk = BLOCKS[seg.b], src = {};
      ['A', 'B', 'C', 'D', 'E'].forEach(function (c) { src[c] = seg.kind === 'deload' ? (c === 'D' ? deloadD() : deloadDay(blk.days[c])) : cloneDay(blk.days[c], wi); });
      if (ms && seg.kind === 'block') {
        src.E = checkpointDay(ms.label);
        src.B.items = src.B.items.map(function (it) { return it.ex === 'bike_hiit' ? BK('test5', 1, { test: 'bike5', note: 'Контрольный велотест вместо интервалов: тот же уровень сопротивления, что в тестовую неделю.' }) : it; });
      } else if (seg.kind === 'block' && wi === len - 1) {
        src.E.items = [X('pushup', 1, 'макс', { test: 'pushups', rest: 180, note: 'Мини-контроль в конце блока: максимум чистых отжиманий в начале тренировки.' })].concat(src.E.items);
      }
      if (mode === 'min') {
        days = makeMinimal(src);
        if (ms && seg.kind === 'block') {
          var cp = checkpointDay(ms.label);
          days[2] = D('M3', cp.title, cp.focus, 'short', 'short', cp.items, [], { checkpoint: true });
          days[1].items[0] = BK('test5', 1, { test: 'bike5', note: 'Контрольный велотест.' });
        }
      } else days = ['A', 'B', 'C', 'D', 'E'].map(function (c) { return src[c]; });
    }
    days = days.map(function (d) { return applyFlags(cloneDay(d, wi), flags); });
    return { week: week, seg: seg, wi: wi, len: len, milestone: ms, mode: mode, days: days };
  }

  global.PROGRAM = {
    PROTOCOLS: PROTOCOLS, phases: phases, protoText: protoText,
    WARM: WARM, COOL: COOL, BLOCKS: BLOCKS, SEGMENTS: SEGMENTS, MILESTONES: MILESTONES,
    getWeek: getWeek, segmentOf: segmentOf, milestoneOf: milestoneOf,
    WEEK_ORDER_FULL: 'Пн A · Вт B · Ср отдых · Чт C · Пт D · Сб E · Вс отдых',
    WEEK_ORDER_MIN: 'Например Пн M1 · Ср M2 · Пт M3 — между тренировками день отдыха'
  };
})(window);
