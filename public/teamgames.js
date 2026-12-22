/* Team games in class (teacher, big screen / smartboard).
 * The teacher picks a group and a unit, the class is split into 2–4 teams (random, from the group list),
 * then plays one of six games: Question board, 60-second relay, Hot seat, Buzzer quiz, Sentence auction, Word order race.
 * Questions come from the unit games (Units 1–13) plus a small vocabulary pack for the group's own field
 * (Law, Architecture, Economics, Tourism, IT / AI). At the end the teacher can save bonus points for every
 * member of each team: they appear on "Points & participation" and on each student's "My points". */
(function () {
  'use strict';
  const { esc, $, $$ } = UI;
  const V = App.views;
  const KEY = 'jp.teamgame';
  const UNIT_OF = (g) => g.unit || (g.week ? (Number(g.week) <= 7 ? Number(g.week) : Number(g.week) - 1) : null);
  const shuffle = UI.shuffle;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const uid = () => 'tg' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const COLORS = ['#1D4A86', '#C0392B', '#1E8449', '#B9770E'];

  /* ---------- the group's own field: team names + a small vocabulary pack (elementary) ---------- */
  const FIELDS = {
    law: { label: 'Law', test: /yur|law|юр|huquq/i, teams: [['⚖️', 'Judges'], ['📜', 'Lawyers'], ['🔍', 'Detectives'], ['🏛️', 'Jury']], words: [
      ['judge', 'судья', 'This person decides in court.'], ['lawyer', 'юрист, адвокат', 'This person helps you in court.'], ['court', 'суд', 'The place where a judge works.'],
      ['law', 'закон', 'A rule for everybody in a country.'], ['police officer', 'полицейский', 'This person stops thieves in the street.'], ['crime', 'преступление', 'Stealing a car is a ____.'],
      ['thief', 'вор', 'A person who steals things.'], ['prison', 'тюрьма', 'Criminals stay here for years.'], ['witness', 'свидетель', 'A person who saw the crime.'],
      ['contract', 'договор', 'A paper you sign with a company.'], ['fine', 'штраф', 'Money you pay when you park in the wrong place.'], ['steal', 'красть', 'Take something that is not yours.'],
      ['guilty', 'виновный', 'The opposite of innocent.'], ['evidence', 'доказательство', 'Photos and fingerprints are ____.'], ['rule', 'правило', '"No phones in class" is a ____.'], ['rights', 'права', 'Every person has human ____.']] },
    arch: { label: 'Architecture', test: /arx|arch|архит|me.mor/i, teams: [['🏗️', 'Builders'], ['📐', 'Designers'], ['🏙️', 'Skyscrapers'], ['🌉', 'Bridges']], words: [
      ['building', 'здание', 'A house, a school or an office.'], ['bridge', 'мост', 'You cross a river on it.'], ['tower', 'башня', 'A tall, narrow building.'],
      ['roof', 'крыша', 'The top of a house.'], ['wall', 'стена', 'A room has four of them.'], ['floor', 'этаж; пол', 'My flat is on the fifth ____.'],
      ['stairs', 'лестница', 'You walk up them when there is no lift.'], ['window', 'окно', 'You look outside through it.'], ['architect', 'архитектор', 'This person designs buildings.'],
      ['brick', 'кирпич', 'Red building block.'], ['skyscraper', 'небоскрёб', 'A very, very tall building in a big city.'], ['design', 'проект; дизайн', 'Plan how a thing looks.'],
      ['modern', 'современный', 'The opposite of old-fashioned.'], ['square', 'площадь', 'An open place in the city centre.'], ['ancient', 'древний', 'Very, very old, like Samarkand.'], ['lift', 'лифт', 'It takes you up to the 20th floor.']] },
    econ: { label: 'Economics', test: /iqtis|econ|эконом|bank|moliya/i, teams: [['💰', 'Bankers'], ['🐂', 'Bulls'], ['🐻', 'Bears'], ['🚀', 'Start-ups']], words: [
      ['money', 'деньги', 'You keep it in a wallet.'], ['bank', 'банк', 'You keep your money here.'], ['price', 'цена', 'How much something costs.'],
      ['cheap', 'дешёвый', 'The opposite of expensive.'], ['expensive', 'дорогой', 'It costs a lot of money.'], ['salary', 'зарплата', 'Money you get every month for your work.'],
      ['tax', 'налог', 'Money you pay to the government.'], ['market', 'рынок', 'Chorsu Bazaar is a big ____.'], ['company', 'компания', 'A business with workers.'],
      ['customer', 'покупатель, клиент', 'A person who buys things in a shop.'], ['profit', 'прибыль', 'Money a company earns after costs.'], ['budget', 'бюджет', 'A plan for how to spend money.'],
      ['sell', 'продавать', 'The opposite of buy.'], ['save', 'копить', 'Keep money for later.'], ['discount', 'скидка', '20% off the price.'], ['credit card', 'кредитная карта', 'You pay with it, not with cash.']] },
    tour: { label: 'Tourism', test: /tur|touris|тур|sayoh/i, teams: [['🧭', 'Explorers'], ['✈️', 'Pilots'], ['🌍', 'Globetrotters'], ['⚓', 'Captains']], words: [
      ['hotel', 'гостиница', 'You stay here on holiday.'], ['passport', 'паспорт', 'You need it to go to another country.'], ['ticket', 'билет', 'You buy it for a train or a plane.'],
      ['airport', 'аэропорт', 'Planes take off and land here.'], ['luggage', 'багаж', 'Your bags and suitcases.'], ['tour guide', 'гид, экскурсовод', 'This person shows tourists the city.'],
      ['museum', 'музей', 'You see old and famous things here.'], ['beach', 'пляж', 'Sand and sea.'], ['visa', 'виза', 'Some countries ask for it with your passport.'],
      ['map', 'карта', 'It helps you find the way.'], ['flight', 'рейс, полёт', 'Your ____ to Istanbul leaves at 9.'], ['booking', 'бронь', 'I have a ____ for two nights.'],
      ['souvenir', 'сувенир', 'A small present from a trip.'], ['sightseeing', 'осмотр достопримечательностей', 'Visiting famous places in a city.'], ['check in', 'регистрироваться', 'Do this at the hotel desk or the airport.'], ['abroad', 'за границей', 'In another country.']] },
    it: { label: 'IT & AI', test: /suniy|sun.iy|intel|axborot|kiber|cyber|\bit\b|ai\b|информ|програм|kompyut/i, teams: [['💻', 'Coders'], ['🤖', 'Robots'], ['🛡️', 'Firewalls'], ['⚡', 'Hackers']], words: [
      ['computer', 'компьютер', 'You use it for work and games.'], ['password', 'пароль', 'Secret word to open your account.'], ['data', 'данные', 'Information in a computer.'],
      ['keyboard', 'клавиатура', 'You type on it.'], ['screen', 'экран', 'You look at it on a phone or laptop.'], ['app', 'приложение', 'Telegram is an ____.'],
      ['website', 'сайт', 'A page on the internet.'], ['download', 'скачать', 'Take a file from the internet to your phone.'], ['robot', 'робот', 'A machine that works like a person.'],
      ['virus', 'вирус', 'A bad program that breaks your computer.'], ['online', 'онлайн', 'Connected to the internet.'], ['hacker', 'хакер', 'A person who breaks into computers.'],
      ['smart', 'умный', 'A ____ phone can do many things.'], ['update', 'обновление', 'A new version of an app.'], ['save', 'сохранить', 'Do this before you close the file.'], ['email', 'электронная почта', 'You write it to a teacher from your computer.']] },
    any: { label: 'Everyday English', test: /$^/, teams: [['🦁', 'Lions'], ['🦅', 'Eagles'], ['🐯', 'Tigers'], ['🐺', 'Wolves']], words: [] }
  };
  const fieldOf = (g) => { const s = [g && g.name, g && g.code, g && g.faculty].join(' '); return Object.keys(FIELDS).find(k => k !== 'any' && FIELDS[k].test.test(s)) || 'any'; };

  const MODES = [
    ['board', '🎯', 'Question board', 'Jeopardy-style: teams choose a topic and a price (100–500). One secret cell is ×2.'],
    ['relay', '⚡', '60-second relay', 'Each team answers as many questions as it can in 60 seconds.'],
    ['hot', '🔥', 'Hot seat', 'One student sits with their back to the board; the team explains the word in English.'],
    ['buzz', '🔔', 'Buzzer quiz', 'The fastest team presses its button (keys 1–4) and answers. A wrong answer gives the others a chance.'],
    ['auction', '💰', 'Sentence auction', 'Is the sentence right or wrong? Teams bet their coins.'],
    ['order', '🧩', 'Word order race', 'Put the words in the right order. The first team to read the sentence wins the point.']
  ];

  /* ---------- sounds (no files) ---------- */
  let AC = null;
  function tone(freqs, dur, type, vol) {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      let t0 = AC.currentTime;
      freqs.forEach(f => { const o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(vol || 0.18, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur); o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + dur); t0 += dur * 0.85; });
    } catch (e) { /* no audio */ }
  }
  const SND = { ok: () => tone([660, 880, 1320], 0.13, 'triangle'), bad: () => tone([220, 160], 0.22, 'sawtooth', 0.12), tick: () => tone([1000], 0.05, 'square', 0.06), buzz: () => tone([520], 0.25, 'square', 0.14), end: () => tone([392, 523, 659, 784, 1047], 0.16, 'triangle'), coin: () => tone([988, 1319], 0.09, 'square', 0.08) };

  /* ---------- questions from the unit games ---------- */
  function buildPools(games, unit, field) {
    const ug = games.filter(g => g.key && (unit === 'all' || UNIT_OF(g) === Number(unit)));
    const part = (suf) => ug.filter(g => String(g.key).endsWith('-' + suf)).reduce((a, g) => a.concat((g.items || []).map(i => Object.assign({ unit: UNIT_OF(g) }, i))), []);
    const words = part('words').filter(i => i.q && i.a);
    const clues = part('clues').filter(i => i.q && i.a && i.q.length <= 18);
    const gaps = part('gaps').filter(i => i.q && i.a && /_{2,}/.test(i.q));
    const grammar = part('grammar').filter(i => i.q && i.a && (i.options || []).length > 1 && /_{2,}/.test(i.q));
    const sentences = part('sentences').map(i => i.q).filter(q => q && q.split(/\s+/).length >= 4 && q.split(/\s+/).length <= 11);
    const job = (FIELDS[field] || FIELDS.any).words.map(w => ({ q: w[0], ru: w[1], a: w[2] }));
    return { words, clues, gaps, grammar, sentences, job };
  }
  const hint = (w, full) => { const n = w.replace(/[^A-Za-z]/g, '').length; return full ? n + ' letters, starts with “' + w[0].toUpperCase() + '”' : n + ' letters'; };
  const gapHtml = (q) => esc(q).replace(/_{2,}/g, '<span class="tg-gap">?</span>');
  function scramble(s) {
    const w = s.replace(/[.?!]$/, '').split(/\s+/);
    let x = shuffle(w), k = 0; while (x.join(' ') === w.join(' ') && k++ < 10) x = shuffle(w);
    return x;
  }
  // one question of a kind; level 1–5 makes it harder
  function makeQ(P, kind, level, used) {
    const fresh = (arr, keyf) => { const f = arr.filter(x => !used.has(keyf(x))); const x = pick(f.length ? f : arr); if (x) used.add(keyf(x)); return x; };
    level = level || 2;
    if (kind === 'words' && P.words.length) {
      const w = fresh(P.words, x => 'w' + x.q);
      return level <= 2 ? { kind, html: 'What does it mean?' + '<div class="tg-big">' + esc(w.q) + '</div>', ans: w.a, say: w.q }
        : { kind, html: 'Say it in English:' + '<div class="tg-big">' + esc(w.a) + '</div><div class="tg-hint">' + esc(hint(w.q, level <= 3)) + '</div>', ans: w.q };
    }
    if ((kind === 'clues' && P.clues.length) || (kind === 'job' && P.job.length)) {
      const arr = kind === 'job' ? P.job : P.clues;
      const w = fresh(arr, x => 'c' + x.q);
      return { kind, html: 'What’s the word?' + '<div class="tg-mid">' + esc(w.a) + '</div><div class="tg-hint">' + esc(hint(w.q, level <= 3)) + '</div>', ans: w.q + (w.ru ? ' — ' + w.ru : ''), word: w.q };
    }
    if (kind === 'gaps' && P.gaps.length) {
      const w = fresh(P.gaps, x => 'g' + x.q);
      const opts = w.options && level <= 3 ? shuffle(w.options) : null;
      return { kind, html: 'Fill the gap' + '<div class="tg-mid">' + gapHtml(w.q) + '</div>' + (opts ? '<div class="tg-opts">' + opts.map((o, i) => '<span>' + 'ABCD'[i] + ') ' + esc(o) + '</span>').join('') + '</div>' : '<div class="tg-hint">' + esc(hint(w.a, level <= 4)) + '</div>'), ans: w.a, options: opts };
    }
    if (kind === 'grammar' && P.grammar.length) {
      const w = fresh(P.grammar, x => 'r' + x.q);
      const opts = shuffle(w.options);
      return { kind, html: 'Choose the right answer' + '<div class="tg-mid">' + gapHtml(w.q) + '</div><div class="tg-opts">' + opts.map((o, i) => '<span>' + 'ABCD'[i] + ') ' + esc(o) + '</span>').join('') + '</div>', ans: w.a, options: opts };
    }
    if (kind === 'order' && P.sentences.length) {
      const sorted = P.sentences.slice().sort((a, b) => a.split(' ').length - b.split(' ').length);
      const band = sorted.slice(Math.floor((level - 1) / 5 * sorted.length * 0.6), Math.max(3, Math.ceil(level / 5 * sorted.length)));
      const s = fresh(band.length ? band : sorted, x => 'o' + x);
      return { kind, html: 'Put the words in order' + '<div class="tg-chips">' + scramble(s).map(w => '<span>' + esc(w) + '</span>').join('') + '</div>', ans: s };
    }
    return null;
  }
  function anyQ(P, used, kinds, level) {
    for (const k of shuffle(kinds)) { const q = makeQ(P, k, level, used); if (q) return q; }
    return null;
  }
  // multiple-choice question for the buzzer quiz
  function mcq(P, used) {
    const kinds = shuffle(['grammar', 'gaps', 'words', 'job']);
    for (const k of kinds) {
      if (k === 'grammar' && P.grammar.length) return makeQ(P, 'grammar', 2, used);
      if (k === 'gaps') { const c = P.gaps.filter(g => g.options && !used.has('g' + g.q)); if (c.length) { const w = pick(c); used.add('g' + w.q); const opts = shuffle(w.options); return { html: 'Fill the gap' + '<div class="tg-mid">' + gapHtml(w.q) + '</div>', ans: w.a, options: opts }; } }
      if (k === 'words' && P.words.length >= 4) { const w = pick(P.words.filter(x => !used.has('m' + x.q)).concat([])) || pick(P.words); used.add('m' + w.q); const opts = shuffle([w.a].concat(shuffle(P.words.filter(x => x.a !== w.a)).slice(0, 3).map(x => x.a))); return { html: 'What does it mean?' + '<div class="tg-big">' + esc(w.q) + '</div>', ans: w.a, options: opts }; }
      if (k === 'job' && P.job.length >= 4) { const w = pick(P.job.filter(x => !used.has('j' + x.q))) || pick(P.job); used.add('j' + w.q); const opts = shuffle([w.q].concat(shuffle(P.job.filter(x => x.q !== w.q)).slice(0, 3).map(x => x.q))); return { html: 'What’s the word?' + '<div class="tg-mid">' + esc(w.a) + '</div>', ans: w.q, options: opts }; }
    }
    return null;
  }
  // right-or-wrong sentences for the auction (half of them have a mistake)
  function auctionItems(P, n) {
    const src = shuffle(P.grammar.concat(P.gaps.filter(g => g.options))).slice(0, n);
    return src.map((w, i) => {
      const wrong = (w.options || []).filter(o => o !== w.a);
      const bad = i % 2 === 1 && wrong.length;
      const fill = (x) => w.q.replace(/_{2,}/, x);
      return { text: fill(bad ? pick(wrong) : w.a), right: !bad, fix: fill(w.a) };
    }).sort(() => Math.random() - 0.5);
  }

  /* ---------- state (kept in this browser so a page refresh does not lose the scores) ---------- */
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } };
  const save = (S) => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } };

  let ctx = null; // { el, games, groups, students, S, P }
  let clock = null;
  const stopClock = () => { if (clock) { clearInterval(clock); clock = null; } };
  document.addEventListener('keydown', (e) => { if (ctx && ctx.onKey && location.hash.slice(1) === 'teamgames' && !/INPUT|SELECT|TEXTAREA/.test((e.target || {}).tagName)) ctx.onKey(e); });

  V.teamgames = async function (el) {
    stopClock();
    const [games, groups] = await Promise.all([App.call('games'), App.call('groups')]);
    ctx = { el, games: games.filter(g => g.key), groups, onKey: null };
    let S = load();
    if (App.params.fresh) S = null;
    if (S && !groups.some(g => g.id === S.groupId)) S = null;
    ctx.S = S;
    if (!ctx.games.length) { el.innerHTML = App.head(t('Team games')) + App.empty(t('No unit games yet'), t('Open Games and press "Add unit games (Units 1–13)".')); return; }
    if (!S || !S.teams) return setup(el, S);
    ctx.P = buildPools(ctx.games, S.unit, S.field);
    if (!S.mode) return menu();
    play();
  };

  /* ---------- 1. setup: group, unit, teams ---------- */
  async function setup(el, prev) {
    const groups = ctx.groups;
    const units = Array.from(new Set(ctx.games.map(UNIT_OF))).filter(Boolean).sort((a, b) => a - b);
    const st = prev && prev.draft ? prev : { groupId: (App.cache.liveGroup && groups.some(g => g.id === App.cache.liveGroup) ? App.cache.liveGroup : (groups[0] || {}).id), unit: App.cache.liveUnit || units[0], n: 3 };
    const draw = async () => {
      const g = groups.find(x => x.id === st.groupId) || {};
      st.field = st.fieldPicked || fieldOf(g);
      const studs = st.groupId ? (await App.call('students', { groupId: st.groupId })).filter(s => s.active !== false) : [];
      if (!st.split || st.splitFor !== st.groupId + ':' + st.n) {
        const sh = shuffle(studs.map(s => s.id));
        st.split = Array.from({ length: st.n }, (_, k) => sh.filter((_, i) => i % st.n === k));
        st.absent = []; st.splitFor = st.groupId + ':' + st.n;
        st.names = FIELDS[st.field].teams.slice(0, st.n).map(x => x[0] + ' ' + t(x[1]));
      }
      const name = (id) => (studs.find(s => s.id === id) || {}).name || '?';
      el.innerHTML = App.head(t('Team games'), t('Fun team games for the big screen. Pick the group and unit, split the class into teams and play.'),
        (load() && load().teams ? '<button class="btn" id="tg-back">↩ ' + esc(t('Back to the current game')) + '</button>' : '')) +
        '<div class="card stack" style="margin-bottom:14px"><div class="row" style="flex-wrap:wrap;gap:10px">' +
        '<label class="f">' + esc(t('Group')) + '<select class="i" id="s-g">' + groups.map(x => UI.opt(x.id, x.name, st.groupId)).join('') + '</select></label>' +
        '<label class="f">' + esc(t('Unit')) + '<select class="i" id="s-u">' + units.map(u => UI.opt(u, t('Unit {n}', { n: u }), st.unit)).join('') + UI.opt('all', t('All units (1–13 mix)'), st.unit) + '</select></label>' +
        '<label class="f">' + esc(t('Teams')) + '<select class="i" id="s-n">' + [2, 3, 4].map(n => UI.opt(n, n + ' ' + t('teams'), st.n)).join('') + '</select></label>' +
        '<label class="f">' + esc(t('Our field (extra words)')) + '<select class="i" id="s-f">' + Object.keys(FIELDS).map(k => UI.opt(k, t(FIELDS[k].label), st.field)).join('') + '</select></label>' +
        '</div><p class="small muted">' + esc(t('Tap a student’s name to move them to the next team. Tap ✕ if the student is absent today.')) + '</p></div>' +
        (studs.length ? '' : '<div class="panel" style="margin-bottom:12px">' + esc(t('This group has no students on the site yet. You can still play: points just will not be saved to students.')) + '</div>') +
        '<div class="tg-teamsetup">' + st.split.map((ids, k) => '<div class="card tg-tcard" style="border-top:6px solid ' + COLORS[k] + '"><input class="i tg-tname" data-k="' + k + '" value="' + esc(st.names[k]) + '"><div class="tiny muted">' + ids.length + ' ' + esc(t('students')) + '</div><div class="tg-mem">' +
          ids.map(id => '<span class="tg-m" data-mv="' + id + '" data-k="' + k + '">' + esc(name(id)) + '<b data-ab="' + id + '" title="' + esc(t('Absent')) + '">✕</b></span>').join('') + '</div></div>').join('') + '</div>' +
        (st.absent.length ? '<p class="small" style="margin-top:8px"><b>' + esc(t('Absent today')) + ':</b> ' + st.absent.map(id => '<span class="tg-m off" data-back="' + id + '">' + esc(name(id)) + ' ↩</span>').join(' ') + '</p>' : '') +
        '<div class="row" style="margin-top:14px;gap:10px"><button class="btn" id="s-mix">🔀 ' + esc(t('Mix the teams again')) + '</button><div class="grow"></div><button class="btn primary lg" id="s-go">' + esc(t('Next: choose a game')) + ' →</button></div>';
      const redo = () => { st.split = null; draw(); };
      $('#s-g').onchange = (e) => { st.groupId = e.target.value; st.fieldPicked = ''; redo(); };
      $('#s-u').onchange = (e) => { st.unit = e.target.value; };
      $('#s-n').onchange = (e) => { st.n = Number(e.target.value); redo(); };
      $('#s-f').onchange = (e) => { st.fieldPicked = e.target.value; st.field = e.target.value; st.names = FIELDS[st.field].teams.slice(0, st.n).map(x => x[0] + ' ' + t(x[1])); draw(); };
      $('#s-mix').onclick = redo;
      if ($('#tg-back')) $('#tg-back').onclick = () => App.go('teamgames');
      $$('.tg-tname', el).forEach(i => i.oninput = () => { st.names[i.dataset.k] = i.value; });
      $$('[data-mv]', el).forEach(m => m.onclick = (e) => {
        const id = m.dataset.mv, k = Number(m.dataset.k);
        st.split[k] = st.split[k].filter(x => x !== id);
        if (e.target.dataset.ab) st.absent.push(id); else st.split[(k + 1) % st.n].push(id);
        draw();
      });
      $$('[data-back]', el).forEach(m => m.onclick = () => { st.absent = st.absent.filter(x => x !== m.dataset.back); const k = st.split.reduce((b, a, i) => a.length < st.split[b].length ? i : b, 0); st.split[k].push(m.dataset.back); draw(); });
      $('#s-go').onclick = () => {
        App.cache.liveGroup = st.groupId; if (st.unit !== 'all') App.cache.liveUnit = st.unit;
        const S = { groupId: st.groupId, group: g.name || '', unit: st.unit, field: st.field, teams: st.split.map((ids, k) => ({ name: (st.names[k] || '').trim() || t('Team {n}', { n: k + 1 }), color: COLORS[k], members: ids, names: ids.map(name), score: 0 })), mode: '' };
        ctx.S = S; save(S); ctx.P = buildPools(ctx.games, S.unit, S.field); menu();
      };
    };
    await draw();
  }

  /* ---------- 2. choose a game ---------- */
  function menu() {
    stopClock(); ctx.onKey = null;
    const S = ctx.S; const el = ctx.el;
    el.innerHTML = App.head(t('Team games'), S.group + ' · ' + (S.unit === 'all' ? t('All units (1–13 mix)') : t('Unit {n}', { n: S.unit })) + ' · ' + t(FIELDS[S.field].label),
      '<button class="btn" id="m-teams">👥 ' + esc(t('Change teams')) + '</button><button class="btn" id="m-hist">🗂 ' + esc(t('Saved games')) + '</button>') +
      '<div class="tg-teamline">' + S.teams.map(tm => '<span style="border-color:' + tm.color + ';color:' + tm.color + '"><b>' + esc(tm.name) + '</b> · ' + tm.members.length + '</span>').join('') + '</div>' +
      '<div class="tg-modes">' + MODES.map(m => '<button class="card tg-mode" data-m="' + m[0] + '"><div class="tg-memoji">' + m[1] + '</div><h3>' + esc(t(m[2])) + '</h3><p class="small muted">' + esc(t(m[3])) + '</p></button>').join('') + '</div>';
    $('#m-teams').onclick = () => { const st = Object.assign({ draft: true, n: S.teams.length, split: S.teams.map(x => x.members.slice()), splitFor: S.groupId + ':' + S.teams.length, absent: [], names: S.teams.map(x => x.name), fieldPicked: S.field }, S); setup(el, st); };
    $('#m-hist').onclick = () => history();
    $$('[data-m]', el).forEach(b => b.onclick = () => { S.mode = b.dataset.m; S.run = null; S.sessionId = uid(); S.saved = false; S.teams.forEach(x => { x.score = b.dataset.m === 'auction' ? 500 : 0; }); save(S); play(); });
  }

  async function history() {
    const S = ctx.S;
    const list = await App.call('teamGameHistory', { groupId: S.groupId });
    const box = UI.modal({ title: t('Saved team games') + ' — ' + S.group, wide: true, noFocus: true, body: list.length ? '<div class="stack-sm">' + list.map(x => '<div class="row between" style="border-bottom:1px solid var(--line);padding:8px 0;gap:10px"><div><b>' + esc(x.title) + '</b> <span class="tiny muted">' + esc(UI.fmtDateTime(x.at)) + ' · ' + x.students + ' ' + esc(t('students')) + '</span><div class="small">' + x.teams.map(tm => tm.place + '. ' + esc(tm.name) + ' (+' + tm.points + ')').join(' · ') + '</div></div><button class="btn sm danger" data-rm="' + esc(x.sessionId) + '">' + esc(t('Remove')) + '</button></div>').join('') + '</div>' : '<p class="muted">' + esc(t('Nothing yet.')) + '</p>' });
    $$('[data-rm]', box.body || document).forEach(b => b.onclick = async () => { if (!(await UI.confirm(t('Remove these points from the students?'), t('Remove'), true))) return; await App.call('teamGameRemove', { sessionId: b.dataset.rm }); UI.toast(t('Removed')); b.closest('.row').remove(); });
  }

  /* ---------- 3. play ---------- */
  function shell(title, sub) {
    const S = ctx.S;
    ctx.el.innerHTML = '<div class="tg" id="tg"><div class="tg-head"><div><div class="tg-title">' + esc(title) + '</div><div class="tg-sub">' + esc(sub || '') + '</div></div><div class="row" style="gap:6px">' +
      '<button class="btn sm" id="g-menu">☰ ' + esc(t('Games')) + '</button><button class="btn sm" id="g-full">⛶</button><button class="btn sm primary" id="g-end">🏁 ' + esc(t('Finish')) + '</button></div></div>' +
      '<div class="tg-score" id="g-score"></div><div class="tg-stage" id="g-stage"></div></div>';
    $('#g-menu').onclick = () => { stopClock(); menu(); };
    $('#g-end').onclick = () => finish();
    $('#g-full').onclick = () => { const b = $('#tg'); (b.requestFullscreen && !document.fullscreenElement ? b.requestFullscreen() : (document.exitFullscreen ? document.exitFullscreen() : Promise.reject())).catch(() => b.classList.toggle('tg-fs')); };
    drawScore();
    return $('#g-stage');
  }
  function drawScore(turn, bump) {
    const S = ctx.S; const box = $('#g-score'); if (!box) return;
    const top = Math.max.apply(null, S.teams.map(x => x.score));
    box.innerHTML = S.teams.map((tm, k) => '<div class="tg-team' + (turn === k ? ' turn' : '') + (bump === k ? ' bump' : '') + '" style="--c:' + tm.color + '"><div class="tg-tn">' + (tm.score === top && top > 0 ? '👑 ' : '') + esc(tm.name) + '</div><div class="tg-pts">' + tm.score + '</div>' +
      '<div class="tg-adj"><button data-adj="' + k + '" data-d="-1" title="−">−</button><span class="tiny">' + (k + 1) + '</span><button data-adj="' + k + '" data-d="1" title="+">+</button></div></div>').join('');
    $$('[data-adj]', box).forEach(b => b.onclick = () => { const step = S.mode === 'board' ? 100 : S.mode === 'auction' ? 100 : 1; S.teams[b.dataset.adj].score += Number(b.dataset.d) * step; save(S); drawScore(turn); });
  }
  function award(k, pts) { const S = ctx.S; S.teams[k].score += pts; save(S); if (pts > 0) SND.ok(); else if (pts < 0) SND.bad(); drawScore(null, k); }
  function timerBar(sec, onEnd, holder) {
    stopClock();
    const end = Date.now() + sec * 1000; let last = sec;
    const tick = () => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      const h = holder(); if (!h) { stopClock(); return; }
      h.innerHTML = '<div class="tg-clock' + (left <= 5 ? ' low' : '') + '"><i style="width:' + (left / sec * 100) + '%"></i><b>' + left + '</b></div>';
      if (left !== last && left <= 5 && left > 0) SND.tick(); last = left;
      if (left <= 0) { stopClock(); SND.buzz(); onEnd && onEnd(); }
    };
    tick(); clock = setInterval(tick, 250);
  }
  const unitLabel = () => ctx.S.unit === 'all' ? t('Units 1–13') : t('Unit {n}', { n: ctx.S.unit });

  function play() {
    const S = ctx.S;
    ({ board: playBoard, relay: playRelay, hot: playHot, buzz: playBuzz, auction: playAuction, order: playOrder })[S.mode]();
  }

  /* 🎯 Question board */
  function playBoard() {
    const S = ctx.S, P = ctx.P;
    const cats = [['words', 'Words'], ['clues', 'What’s the word?'], ['gaps', 'Fill the gap'], ['grammar', 'Grammar'], ['order', 'Word order']].filter(c => makeQ(P, c[0], 1, new Set()));
    if (P.job.length) cats.push(['job', FIELDS[S.field].label + ' words']);
    if (!S.run) { S.run = { cats, done: {}, x2: pick(cats)[0] + ':' + (2 + Math.floor(Math.random() * 3)) }; save(S); }
    const R = S.run;
    const stage = shell(t('Question board'), unitLabel());
    const drawBoard = () => {
      ctx.onKey = null;
      stage.innerHTML = '<div class="tg-board" style="grid-template-columns:repeat(' + R.cats.length + ',1fr)">' + R.cats.map(c => '<div class="tg-cat">' + esc(c[1]) + '</div>').join('') +
        [1, 2, 3, 4, 5].map(v => R.cats.map(c => { const id = c[0] + ':' + v; const d = R.done[id]; return '<button class="tg-cell' + (d ? ' done' : '') + '" data-c="' + id + '"' + (d ? ' disabled style="--c:' + (d.k != null ? S.teams[d.k].color : '#999') + '"' : '') + '>' + (d ? (d.k != null ? esc(S.teams[d.k].name.split(' ')[0]) : '—') : v * 100) + '</button>'; }).join('')).join('') + '</div>' +
        '<p class="tiny muted" style="text-align:center;margin-top:8px">' + esc(t('Teams take turns to choose a cell. One secret cell is worth double!')) + '</p>';
      $$('[data-c]', stage).forEach(b => b.onclick = () => openCell(b.dataset.c));
      if (Object.keys(R.done).length >= R.cats.length * 5) setTimeout(finish, 600);
    };
    const openCell = (id) => {
      const [kind, lv] = id.split(':'); const level = Number(lv); const x2 = R.x2 === id;
      const q = makeQ(P, kind, level, new Set(Object.values(R.done).map(d => d.key)));
      const val = level * 100 * (x2 ? 2 : 1);
      let shown = false;
      const render = () => {
        stage.innerHTML = '<div class="tg-qcard">' + (x2 ? '<div class="tg-x2">⭐ ×2 ⭐</div>' : '') + '<div class="tg-qmeta">' + esc((R.cats.find(c => c[0] === kind) || [])[1] || '') + ' · <b>' + val + '</b></div>' +
          '<div class="tg-q">' + q.html + '</div><div id="g-clock"></div>' +
          '<div class="tg-ans' + (shown ? ' on' : '') + '">' + (shown ? '✅ ' + esc(q.ans) : '') + '</div>' +
          '<div class="tg-ctl">' + (shown ? '' : '<button class="btn lg" id="q-show">👁 ' + esc(t('Show answer')) + ' <span class="tiny">(Space)</span></button>') +
          S.teams.map((tm, k) => '<button class="btn lg tg-tb" style="--c:' + tm.color + '" data-w="' + k + '">+' + val + ' ' + esc(tm.name) + '</button>').join('') +
          '<button class="btn" id="q-none">' + esc(t('Nobody')) + '</button></div>' +
          '<div class="tg-ctl small">' + S.teams.map((tm, k) => '<button class="btn sm ghost" data-l="' + k + '">−' + val + ' ' + esc(tm.name) + '</button>').join('') + '</div></div>';
        if (!shown) timerBar(30, null, () => $('#g-clock'));
        if ($('#q-show')) $('#q-show').onclick = () => { shown = true; stopClock(); render(); };
        $$('[data-w]', stage).forEach(b => b.onclick = () => close(Number(b.dataset.w), val));
        $$('[data-l]', stage).forEach(b => b.onclick = () => { award(Number(b.dataset.l), -val); b.disabled = true; });
        $('#q-none').onclick = () => close(null, 0);
        ctx.onKey = (e) => { if (e.code === 'Space' && !shown) { e.preventDefault(); shown = true; stopClock(); render(); } else if (/^[1-4]$/.test(e.key) && S.teams[e.key - 1]) close(Number(e.key) - 1, val); };
      };
      const close = (k, pts) => { stopClock(); if (k != null) award(k, pts); R.done[id] = { k, key: q.word || q.ans }; save(S); drawBoard(); };
      render();
    };
    drawBoard();
  }

  /* ⚡ 60-second relay and 🔥 Hot seat (same flow: each team has a turn of 60 seconds) */
  function playRelay() { turnGame('relay', t('60-second relay'), ['words', 'clues', 'gaps', 'grammar', 'job'], false); }
  function playHot() { turnGame('hot', t('Hot seat'), null, true); }
  function turnGame(mode, title, kinds, hot) {
    const S = ctx.S, P = ctx.P;
    if (!S.run) { S.run = { turn: 0, rounds: 2, done: 0 }; save(S); }
    const R = S.run;
    const words = hot ? P.words.filter(w => w.q.split(' ').length <= 3).map(w => ({ w: w.q, ru: w.a })).concat(P.clues.map(c => ({ w: c.q, clue: c.a }))).concat(P.job.map(j => ({ w: j.q, ru: j.ru, clue: j.a }))) : null;
    const stage = shell(title, unitLabel() + ' · ' + t('Round {r} of {n}', { r: Math.min(R.rounds, Math.floor(R.done / S.teams.length) + 1), n: R.rounds }));
    const used = new Set();
    const ready = () => {
      ctx.onKey = null; drawScore(R.turn);
      if (R.done >= R.rounds * S.teams.length) { stage.innerHTML = '<div class="tg-qcard"><div class="tg-big">🏁</div><button class="btn primary lg" id="r-fin">' + esc(t('See the winners')) + '</button></div>'; $('#r-fin').onclick = finish; return; }
      const tm = S.teams[R.turn];
      stage.innerHTML = '<div class="tg-qcard"><div class="tg-qmeta">' + esc(t('Get ready!')) + '</div><div class="tg-big" style="color:' + tm.color + '">' + esc(tm.name) + '</div>' +
        (hot ? '<p class="tg-mid">' + esc(t('One student sits with their back to the board. The team explains the words in English — no Russian, no Uzbek, and do not say the word!')) + '</p>' : '<p class="tg-mid">' + esc(t('Answer as many questions as you can in 60 seconds. You can say “Pass”.')) + '</p>') +
        (tm.names && tm.names.length ? '<p class="small muted">' + tm.names.map(esc).join(' · ') + '</p>' : '') +
        '<div class="tg-ctl"><button class="btn primary lg" id="r-go">▶ ' + esc(t('Start 60 seconds')) + '</button>' + (R.done ? '' : '<label class="small row">' + esc(t('Rounds')) + ' <select class="i" id="r-n" style="width:auto">' + [1, 2, 3].map(n => UI.opt(n, n, R.rounds)).join('') + '</select></label>') + '</div></div>';
      if ($('#r-n')) $('#r-n').onchange = (e) => { R.rounds = Number(e.target.value); save(S); };
      $('#r-go').onclick = go;
      ctx.onKey = (e) => { if (e.code === 'Space') { e.preventDefault(); go(); } };
    };
    const go = () => {
      const k = R.turn; let got = 0, q = null, flash = '';
      const next = () => {
        if (hot) { const f = words.filter(x => !used.has(x.w)); const w = pick(f.length ? f : words); used.add(w.w); q = { html: '<div class="tg-big">' + esc(w.w) + '</div>' + (w.clue ? '<div class="tg-hint">💡 ' + esc(w.clue) + '</div>' : ''), ans: w.w }; }
        else q = anyQ(P, used, kinds, 2 + Math.floor(Math.random() * 3));
        draw();
      };
      const draw = () => {
        stage.innerHTML = '<div class="tg-qcard"><div class="tg-qmeta" style="color:' + S.teams[k].color + '"><b>' + esc(S.teams[k].name) + '</b> · ✅ ' + got + '</div><div id="g-clock"></div><div class="tg-q">' + (q ? q.html : '') + '</div>' +
          '<div class="tg-ans on">' + flash + '</div>' +
          '<div class="tg-ctl"><button class="btn lg tg-yes" id="r-ok">✓ ' + esc(t('Correct')) + ' <span class="tiny">(→)</span></button><button class="btn lg" id="r-pass">⤼ ' + esc(t('Pass')) + ' <span class="tiny">(P)</span></button></div></div>';
        $('#r-ok').onclick = ok; $('#r-pass').onclick = pass;
      };
      const ok = () => { got++; S.teams[k].score++; save(S); SND.ok(); drawScore(k, k); flash = '<span class="tg-prev">' + esc(t('Previous')) + ': ✅ ' + esc(q.ans) + '</span>'; next(); };
      const pass = () => { SND.bad(); flash = '<span class="tg-prev">' + esc(t('Previous')) + ': ⤼ ' + esc(q.ans) + '</span>'; next(); };
      ctx.onKey = (e) => { if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); ok(); } else if (e.key === 'p' || e.key === 'P' || e.key === 'ArrowLeft') pass(); };
      next();
      timerBar(60, () => {
        ctx.onKey = null; R.done++; R.turn = (R.turn + 1) % S.teams.length; save(S);
        stage.innerHTML = '<div class="tg-qcard"><div class="tg-qmeta">⏰ ' + esc(t('Time is up!')) + '</div><div class="tg-big" style="color:' + S.teams[k].color + '">' + esc(S.teams[k].name) + ': +' + got + '</div><button class="btn primary lg" id="r-nx">' + esc(t('Next team')) + ' →</button></div>';
        $('#r-nx').onclick = () => { $('.tg-sub') && ($('.tg-sub').textContent = unitLabel() + ' · ' + t('Round {r} of {n}', { r: Math.min(R.rounds, Math.floor(R.done / S.teams.length) + 1), n: R.rounds })); ready(); };
      }, () => $('#g-clock'));
    };
    ready();
  }

  /* 🔔 Buzzer quiz */
  function playBuzz() {
    const S = ctx.S, P = ctx.P;
    if (!S.run) { S.run = { i: 0, n: 12 }; save(S); }
    const R = S.run; const used = new Set();
    const stage = shell(t('Buzzer quiz'), unitLabel());
    const nextQ = () => {
      if (R.i >= R.n) { stage.innerHTML = '<div class="tg-qcard"><div class="tg-big">🏁</div><button class="btn primary lg" id="b-fin">' + esc(t('See the winners')) + '</button></div>'; $('#b-fin').onclick = finish; return; }
      R.i++; save(S);
      const q = mcq(P, used); if (!q) { finish(); return; }
      let buzz = null, out = [], shown = false;
      const draw = () => {
        drawScore(buzz);
        stage.innerHTML = '<div class="tg-qcard"><div class="tg-qmeta">' + esc(t('Question {i} of {n}', { i: R.i, n: R.n })) + '</div><div class="tg-q">' + q.html + '</div>' +
          '<div class="tg-mcq">' + q.options.map((o, i) => '<button class="tg-o' + (shown && o === q.ans ? ' right' : '') + '" data-o="' + i + '"' + (buzz == null || shown ? ' disabled' : '') + '><b>' + 'ABCD'[i] + '</b> ' + esc(o) + '</button>').join('') + '</div><div id="g-clock"></div>' +
          '<div class="tg-ans on tg-status">' + (shown ? '' : buzz != null ? '🔔 ' + esc(t('{team} answers…', { team: S.teams[buzz].name })) : esc(t('Press your team button (or key 1–4) to answer first!'))) + '</div>' +
          '<div class="tg-ctl">' + (shown ? '<button class="btn primary lg" id="b-nx">' + esc(t('Next question')) + ' → <span class="tiny">(Space)</span></button>' :
            S.teams.map((tm, k) => '<button class="btn lg tg-tb tg-buzz" style="--c:' + tm.color + '" data-b="' + k + '"' + (buzz != null || out.includes(k) ? ' disabled' : '') + '>🔔 ' + esc(tm.name) + ' <span class="tiny">(' + (k + 1) + ')</span></button>').join('') + '<button class="btn" id="b-show">👁 ' + esc(t('Show answer')) + '</button>') + '</div></div>';
        $$('[data-b]', stage).forEach(b => b.onclick = () => hit(Number(b.dataset.b)));
        $$('[data-o]', stage).forEach(b => b.onclick = () => choose(Number(b.dataset.o)));
        if ($('#b-show')) $('#b-show').onclick = () => { shown = true; stopClock(); draw(); };
        if ($('#b-nx')) $('#b-nx').onclick = nextQ;
      };
      const hit = (k) => { if (buzz != null || shown || out.includes(k) || !S.teams[k]) return; buzz = k; SND.buzz(); draw(); timerBar(10, () => { out.push(buzz); buzz = null; if (out.length >= S.teams.length) shown = true; draw(); }, () => $('#g-clock')); };
      const choose = (i) => {
        stopClock();
        if (q.options[i] === q.ans) { award(buzz, 1); shown = true; draw(); return; }
        SND.bad(); out.push(buzz); buzz = null; if (out.length >= S.teams.length) shown = true; draw();
      };
      ctx.onKey = (e) => { if (/^[1-4]$/.test(e.key)) hit(Number(e.key) - 1); else if (buzz != null && /^[a-dA-D]$/.test(e.key)) choose('abcd'.indexOf(e.key.toLowerCase())); else if (e.code === 'Space' && shown) { e.preventDefault(); nextQ(); } };
      draw();
    };
    nextQ();
  }

  /* 💰 Sentence auction */
  function playAuction() {
    const S = ctx.S, P = ctx.P;
    if (!S.run) { S.run = { items: auctionItems(P, 8), i: 0 }; save(S); }
    const R = S.run;
    const stage = shell(t('Sentence auction'), unitLabel() + ' · ' + t('Every team starts with 500 coins'));
    if (!R.items.length) { stage.innerHTML = App.empty(t('Not enough sentences in this unit. Choose another game or unit.')); return; }
    const round = () => {
      ctx.onKey = null; drawScore();
      if (R.i >= R.items.length) { stage.innerHTML = '<div class="tg-qcard"><div class="tg-big">🏁</div><button class="btn primary lg" id="a-fin">' + esc(t('See the winners')) + '</button></div>'; $('#a-fin').onclick = finish; return; }
      const it = R.items[R.i];
      const bets = S.teams.map(tm => ({ v: tm.score > 0 ? 100 : 0, ch: null }));
      let open = false;
      const draw = () => {
        stage.innerHTML = '<div class="tg-qcard"><div class="tg-qmeta">' + esc(t('Sentence {i} of {n}', { i: R.i + 1, n: R.items.length })) + '</div><div class="tg-big tg-sent">' + esc(it.text) + '</div>' +
          (open ? '<div class="tg-ans on">' + (it.right ? '✅ ' + esc(t('Correct sentence!')) : '❌ ' + esc(t('Wrong! Correct:')) + ' <b>' + esc(it.fix) + '</b>') + '</div>' : '<p class="small muted">' + esc(t('Each team decides: right or wrong? Then bet 100–500 coins.')) + '</p>') +
          '<div class="tg-bets">' + S.teams.map((tm, k) => { const b = bets[k]; const res = open && b.ch != null ? ((b.ch === 'R') === it.right ? 'win' : 'lose') : ''; return '<div class="tg-bet ' + res + '" style="--c:' + tm.color + '"><b>' + esc(tm.name) + '</b><div class="tiny">💰 ' + tm.score + '</div>' +
            '<div class="row" style="gap:4px;justify-content:center"><button class="btn sm' + (b.ch === 'R' ? ' primary' : '') + '" data-ch="' + k + ':R"' + (open ? ' disabled' : '') + '>✓ ' + esc(t('Right')) + '</button><button class="btn sm' + (b.ch === 'W' ? ' primary' : '') + '" data-ch="' + k + ':W"' + (open ? ' disabled' : '') + '>✗ ' + esc(t('Wrong')) + '</button></div>' +
            '<div class="row" style="gap:4px;justify-content:center;margin-top:4px"><button class="btn sm" data-bv="' + k + ':-100"' + (open ? ' disabled' : '') + '>−</button><b class="tg-bv">' + b.v + '</b><button class="btn sm" data-bv="' + k + ':100"' + (open ? ' disabled' : '') + '>+</button></div>' +
            (res ? '<div class="tg-res">' + (res === 'win' ? '+' : '−') + b.v + '</div>' : '') + '</div>'; }).join('') + '</div>' +
          '<div class="tg-ctl">' + (open ? '<button class="btn primary lg" id="a-nx">' + esc(t('Next sentence')) + ' →</button>' : '<button class="btn primary lg" id="a-open">🔨 ' + esc(t('Sold! Show the answer')) + '</button>') + '</div></div>';
        $$('[data-ch]', stage).forEach(b => b.onclick = () => { const [k, c] = b.dataset.ch.split(':'); bets[k].ch = c; draw(); });
        $$('[data-bv]', stage).forEach(b => b.onclick = () => { const [k, d] = b.dataset.bv.split(':').map(Number); bets[k].v = Math.max(0, Math.min(500, S.teams[k].score, bets[k].v + d)); SND.coin(); draw(); });
        if ($('#a-open')) $('#a-open').onclick = () => {
          open = true;
          bets.forEach((b, k) => { if (b.ch == null || !b.v) return; S.teams[k].score += ((b.ch === 'R') === it.right ? b.v : -b.v); });
          R.i++; save(S); SND.end(); drawScore(); draw();
        };
        if ($('#a-nx')) $('#a-nx').onclick = round;
      };
      draw();
    };
    round();
  }

  /* 🧩 Word order race */
  function playOrder() {
    const S = ctx.S, P = ctx.P;
    if (!S.run) { S.run = { i: 0, n: 10 }; save(S); }
    const R = S.run; const used = new Set();
    const stage = shell(t('Word order race'), unitLabel());
    if (!P.sentences.length) { stage.innerHTML = App.empty(t('Not enough sentences in this unit. Choose another game or unit.')); return; }
    const nextQ = () => {
      if (R.i >= R.n) { stage.innerHTML = '<div class="tg-qcard"><div class="tg-big">🏁</div><button class="btn primary lg" id="o-fin">' + esc(t('See the winners')) + '</button></div>'; $('#o-fin').onclick = finish; return; }
      R.i++; save(S);
      const q = makeQ(P, 'order', 1 + Math.floor((R.i - 1) / R.n * 5), used);
      let shown = false;
      const draw = () => {
        stage.innerHTML = '<div class="tg-qcard"><div class="tg-qmeta">' + esc(t('Sentence {i} of {n}', { i: R.i, n: R.n })) + '</div><div class="tg-q">' + q.html + '</div><div id="g-clock"></div>' +
          '<div class="tg-ans' + (shown ? ' on' : '') + '">' + (shown ? '✅ ' + esc(q.ans) : '') + '</div>' +
          '<div class="tg-ctl">' + (shown ? '' : '<button class="btn lg" id="o-show">👁 ' + esc(t('Show answer')) + ' <span class="tiny">(Space)</span></button>') +
          S.teams.map((tm, k) => '<button class="btn lg tg-tb" style="--c:' + tm.color + '" data-w="' + k + '">+1 ' + esc(tm.name) + ' <span class="tiny">(' + (k + 1) + ')</span></button>').join('') + '<button class="btn" id="o-skip">' + esc(t('Nobody')) + '</button></div></div>';
        if (!shown) timerBar(45, null, () => $('#g-clock'));
        if ($('#o-show')) $('#o-show').onclick = () => { shown = true; stopClock(); draw(); };
        $$('[data-w]', stage).forEach(b => b.onclick = () => { stopClock(); award(Number(b.dataset.w), 1); nextQ(); });
        $('#o-skip').onclick = () => { stopClock(); nextQ(); };
      };
      ctx.onKey = (e) => { if (e.code === 'Space' && !shown) { e.preventDefault(); shown = true; stopClock(); draw(); } else if (/^[1-4]$/.test(e.key) && S.teams[e.key - 1]) { stopClock(); award(Number(e.key) - 1, 1); nextQ(); } };
      draw();
    };
    nextQ();
  }

  /* ---------- 4. winners + save points ---------- */
  function finish() {
    stopClock(); ctx.onKey = null;
    const S = ctx.S;
    const ranked = S.teams.map((tm, k) => Object.assign({ k }, tm)).sort((a, b) => b.score - a.score);
    let place = 0, prev = null; ranked.forEach((r, i) => { if (r.score !== prev) { place = i + 1; prev = r.score; } r.place = place; });
    const DEF = [5, 3, 2, 1];
    const bonus = ranked.map(r => S.bonus && S.bonus[r.k] != null ? S.bonus[r.k] : DEF[r.place - 1]);
    const title = t(MODES.find(m => m[0] === S.mode)[2]) + ' · ' + (S.unit === 'all' ? t('Units 1–13') : t('Unit {n}', { n: S.unit }));
    const stage = shell(t('Winners'), title);
    const medal = ['🥇', '🥈', '🥉', '🏅'];
    stage.innerHTML = '<div class="tg-podium">' + ranked.map((r, i) => '<div class="tg-pod p' + r.place + '" style="--c:' + r.color + '"><div class="tg-medal">' + medal[r.place - 1] + '</div><div class="tg-tn">' + esc(r.name) + '</div><div class="tg-pts">' + r.score + '</div>' +
      '<label class="small">' + esc(t('Bonus points for each member')) + '<input class="i num" type="number" min="0" max="20" data-bn="' + i + '" value="' + bonus[i] + '" style="width:80px;margin:4px auto 0;display:block;text-align:center"></label>' +
      '<div class="tiny muted">' + (r.names || []).map(esc).join(', ') + '</div></div>').join('') + '</div>' +
      '<div class="tg-ctl" style="margin-top:16px">' + (S.teams.some(x => x.members.length) ? '<button class="btn primary lg" id="f-save">' + (S.saved ? '✓ ' + esc(t('Saved — save again')) : '⭐ ' + esc(t('Save points to students'))) + '</button>' : '') +
      '<button class="btn lg" id="f-again">🎮 ' + esc(t('Play another game')) + '</button><button class="btn" id="f-new">👥 ' + esc(t('New teams')) + '</button></div>' +
      '<p class="tiny muted" style="text-align:center">' + esc(t('Points are added to “Points & participation” and to each student’s “My points”. Saving again replaces them, it does not add twice.')) + '</p>';
    $$('[data-bn]', stage).forEach(i => i.oninput = () => { S.bonus = S.bonus || {}; S.bonus[ranked[i.dataset.bn].k] = Math.max(0, Math.min(20, Number(i.value) || 0)); save(S); });
    if ($('#f-save')) $('#f-save').onclick = async (e) => { const btn = e.currentTarget; const ok = await UI.busy(btn, async () => {
      const teams = ranked.map((r, i) => ({ name: r.name, score: r.score, place: r.place, studentIds: r.members, bonus: Number(($('[data-bn="' + i + '"]', stage) || {}).value) || 0 }));
      const res = await App.call('teamGameSave', { sessionId: S.sessionId, groupId: S.groupId, unit: S.unit === 'all' ? '' : S.unit, title, teams, max: Math.max.apply(null, teams.map(x => x.bonus)) });
      S.saved = true; save(S);
      UI.toast(t('Saved: points for {n} students', { n: res.saved }));
      return true;
    }); if (ok && btn.isConnected) btn.innerHTML = '✓ ' + esc(t('Saved — save again')); };
    $('#f-again').onclick = () => menu();
    $('#f-new').onclick = () => { try { localStorage.removeItem(KEY); } catch (er) { /* ignore */ } App.go('teamgames', { fresh: 1 }); };
    SND.end();
    if (ranked[0] && ranked[0].score > 0) UI.celebrate({ emoji: '🏆', title: t('Winner: {team}', { team: ranked.filter(r => r.place === 1).map(r => r.name).join(' & ') }), score: ranked.map(r => r.name + ': ' + r.score).join(' · '), lines: [t('Great job, everybody!')] });
  }
})();
