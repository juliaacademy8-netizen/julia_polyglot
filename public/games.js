/* Game library: 12 classroom games that run inside the platform, plus the game builder. */
(function () {
  'use strict';
  const { esc, icon, $, $$, shuffle } = UI;
  const V = App.views;

  const INFO = {
    matching: ['Vocabulary Matching', 'Match each word with its meaning.', 'word | definition'],
    grammar: ['Grammar Challenge', 'Timed multiple-choice grammar questions.', 'question | correct answer | wrong; wrong; wrong'],
    wordbuild: ['Word Building', 'Build the word from mixed letters.', 'word | clue'],
    sentence: ['Sentence Construction', 'Put the words in the right order.', 'a correct sentence | hint (optional)'],
    listening: ['Listening Game', 'Listen and choose what you heard.', 'word or sentence to say | (same text)'],
    spelling: ['Spelling Game', 'Listen and type the word.', 'word | example sentence'],
    wheel: ['Random Question Wheel', 'Spin the wheel and answer the question.', 'question | model answer'],
    team: ['Team Competition', 'Teams take turns; the most points win.', 'question | correct answer | wrong; wrong; wrong'],
    memory: ['Memory Game', 'Turn cards and find the pairs.', 'word | its pair'],
    association: ['Word Association', 'Choose the word that goes with the cue.', 'cue word | associated word | wrong; wrong; wrong'],
    battle: ['Quiz Battle', 'Two teams race to answer first.', 'question | correct answer | wrong; wrong; wrong'],
    speaking: ['Speaking Challenge', 'Speak for one minute on the card.', 'speaking prompt | useful phrases; separated; by semicolons'],
    rain: ['Word rain', 'Catch the meaning before the word falls.', 'word | translation'],
    flash: ['Flashcards', 'Turn the card. Say if you know the word.', 'word | translation'],
    swipe: ['Yes or no', 'Is the translation right? Swipe or tap.', 'word | translation']
  };
  App.gameInfo = INFO;

  function choices(item, items, n) {
    n = n || 4;
    let o = (item.options || []).filter(Boolean);
    if (o.length >= 2) { if (!o.some(x => x.trim().toLowerCase() === String(item.a).trim().toLowerCase())) o = o.slice(0, n - 1).concat([item.a]); return shuffle(o.slice(0, Math.max(n, o.length))); }
    const pool = shuffle(items.filter(x => x !== item && x.a && x.a !== item.a).map(x => x.a));
    return shuffle([item.a].concat(pool.slice(0, n - 1)));
  }
  const same = (a, b) => String(a).trim().toLowerCase().replace(/[.!?]+$/, '').replace(/\s+/g, ' ') === String(b).trim().toLowerCase().replace(/[.!?]+$/, '').replace(/\s+/g, ' ');

  /* ---------- runner ---------- */
  App.playGame = function (host, game, onExit) {
    let score = 0, total = 0, present = false;
    host.innerHTML = '<div class="game-stage" id="gs"><div class="g-top"><div><b>' + esc(game.title) + '</b><div class="tiny muted">' + esc(t(INFO[game.type][0])) + '</div></div><div class="row"><span class="g-score" id="gsc"></span><button class="btn sm" id="gpres">' + icon('expand') + esc(t('Full screen')) + '</button><button class="btn sm" id="grst">' + esc(t('Restart')) + '</button>' + (onExit ? '<button class="btn sm" id="gx">' + esc(t('Close')) + '</button>' : '') + '</div></div><div id="gb" class="stack"></div></div>';
    const stage = $('#gs', host), box = $('#gb', host);
    const setScore = () => { $('#gsc', host).textContent = total ? score + ' / ' + total : ''; };
    // Live board in class: the phone reports which game it is playing and how far (at most every 2 seconds).
    let liveT = null, liveLast = 0;
    const live = () => {
      if (!game.id || !App.me || App.me.role !== 'student') return;
      const send = () => { liveLast = Date.now(); liveT = null; App.call('liveGameProgress', { gameId: game.id, answered: Math.min(total, api.items.length), total: api.items.length, score }).catch(() => {}); };
      if (liveT) return; const wait = Math.max(0, 2000 - (Date.now() - liveLast)); liveT = setTimeout(send, wait);
    };
    const api = {
      box, items: shuffle((game.items || []).filter(i => i.q)), all: game.items || [],
      point(ok) { if (App.sfx) App.sfx(ok ? 'ok' : 'no'); total++; if (ok) score++; setScore(); live(); },
      setTotal(n) { total = n; setScore(); }, add(n) { score += n; setScore(); },
      finish(extra) {
        UI.hush();
        box.innerHTML = '<div class="empty" style="background:var(--card)"><div class="timer">' + (total ? Math.round(score / total * 100) + '%' : '★') + '</div><h3>' + esc(total ? t('You scored {s} out of {n}', { s: score, n: total }) : t('Well done!')) + '</h3>' + (extra || '') + '<button class="btn primary" id="again">' + esc(t('Play again')) + '</button></div>';
        $('#again', box).onclick = start;
        if (!game.id || !App.me || App.me.role !== 'student') return;
        const note = document.createElement('p'); note.className = 'pts-note'; note.textContent = t('Saving your points…'); $('#again', box).before(note);
        const free = App.isFree && App.isFree();
        (free && !App.path ? App.call('freePath').then(p => { App.path = p; }) : Promise.resolve())
          .then(() => App.call('gameResult', { gameId: game.id, score, total: total || score }))
          .then(async r => {
            if (free && r && r.saved) { const g = await App.freeGain(); if (g) { note.textContent = g.xp > 0 ? '⭐ +' + g.xp + ' ball' : 'Eng yaxshi natijangiz saqlangan. Yaxshilasangiz, yana ball olasiz.'; if (g.badges.length) UI.celebrate({ emoji: g.badges[0][0], title: 'Yangi mukofot!', lines: g.badges.map(b => b[1]) }); } return; }
            note.innerHTML = r && r.saved ? '⭐ <b>+' + esc(r.points) + ' ' + esc(t('points')) + '</b> · ' + esc(t('saved for {name}', { name: App.me.name || '' })) + '<br><span class="tiny muted">' + esc(t('Your best in this game: {b} · plays: {n}', { b: r.best, n: r.attempts })) + '</span>' : ''; })
          .catch(() => { note.className = 'pts-note bad'; note.textContent = t('Points were not saved: no internet. Play again when you are online.'); });
      }
    };
    function start() { score = 0; total = 0; setScore(); api.items = shuffle((game.items || []).filter(i => i.q)); if (Number(game.perPlay) > 0) api.items = api.items.slice(0, Number(game.perPlay)); live(); if (!api.items.length) { box.innerHTML = App.empty(t('This game has no items yet')); return; } ENGINES[game.type](api); }
    $('#grst', host).onclick = start;
    $('#gpres', host).onclick = () => { present = !present; stage.classList.toggle('present', present); $('#gpres', host).innerHTML = present ? icon('x') + esc(t('Exit full screen')) : icon('expand') + esc(t('Full screen')); };
    if ($('#gx', host)) $('#gx', host).onclick = () => { UI.hush(); onExit(); };
    start();
  };

  /* ---------- engines ---------- */
  function mcqFlow(api, opts) {
    let i = 0; let timer = null;
    const items = api.items;
    function next() {
      clearInterval(timer);
      if (i >= items.length) return api.finish();
      const it = items[i]; const ch = choices(it, api.all);
      let left = opts.seconds || 0;
      api.box.innerHTML = (opts.header ? opts.header(it) : '') + '<div class="tiny muted" style="text-align:center">' + esc(t('Question {k} of {n}', { k: i + 1, n: items.length })) + (left ? ' · <b id="tl">' + left + '</b>s' : '') + '</div>' +
        (opts.hideQ ? '' : '<div class="g-q">' + esc(opts.cue ? opts.cue(it) : it.q) + '</div>') + (opts.extra ? opts.extra(it) : '') +
        '<div class="g-opts">' + ch.map(c => '<button class="g-opt" data-c="' + esc(c) + '">' + esc(c) + '</button>').join('') + '</div><div class="feedback" id="fb"></div>';
      if (opts.onShow) opts.onShow(it);
      let answered = false;
      const done = (btn) => {
        if (answered) return; answered = true; clearInterval(timer);
        const ok = btn && same(btn.dataset.c, it.a);
        $$('.g-opt', api.box).forEach(b => { if (same(b.dataset.c, it.a)) b.classList.add('right'); else if (b === btn) b.classList.add('wrong'); b.disabled = true; });
        $('#fb', api.box).className = 'feedback ' + (ok ? 'ok' : 'no'); $('#fb', api.box).textContent = ok ? t('Correct!') : (btn ? t('Not quite. Answer: {a}', { a: it.a }) : t('Time is up. Answer: {a}', { a: it.a }));
        if (opts.onAnswer) opts.onAnswer(ok); else api.point(ok);
        i++; setTimeout(next, ok ? 900 : 1800);
      };
      $$('.g-opt', api.box).forEach(b => b.onclick = () => done(b));
      if (left) timer = setInterval(() => { left--; const el = $('#tl', api.box); if (el) el.textContent = left; if (left <= 0) done(null); }, 1000);
    }
    next();
  }

  const ENGINES = {
    grammar(api) { mcqFlow(api, { seconds: 20 }); },
    association(api) { mcqFlow(api, { cue: (it) => it.q, extra: () => '<p class="muted" style="text-align:center">' + esc(t('Which word goes best with this one?')) + '</p>' }); },
    listening(api) {
      // the spoken text is the answer: options are other items' texts
      api.all = api.all.map(i => ({ q: i.q, a: i.q }));
      api.items = api.items.map(i => ({ q: i.q, a: i.q }));
      mcqFlow(api, {
        hideQ: true, seconds: 0,
        header: () => '<div style="text-align:center"><button class="btn primary lg" id="say">' + icon('sound') + esc(t('Listen')) + '</button> <button class="btn" id="slow">' + esc(t('Slowly')) + '</button></div>',
        onShow: (it) => { $('#say', api.box).onclick = () => UI.speak(it.q); $('#slow', api.box).onclick = () => UI.speak(it.q, 0.6); UI.speak(it.q); }
      });
    },
    matching(api) {
      const set = api.items.slice(0, 8); const left = shuffle(set), right = shuffle(set);
      let sel = null, got = 0, tries = 0;
      api.setTotal(0);
      api.box.innerHTML = '<p class="muted" style="text-align:center">' + esc(t('Click a word, then its meaning.')) + '</p><div class="g-cols"><div class="stack-sm">' + left.map((x, i) => '<button class="g-opt" data-l="' + i + '">' + esc(x.q) + '</button>').join('') + '</div><div class="stack-sm">' + right.map((x, i) => '<button class="g-opt" data-r="' + i + '" style="font-weight:500">' + esc(x.a) + '</button>').join('') + '</div></div><div class="feedback" id="fb"></div>';
      $$('[data-l]', api.box).forEach(b => b.onclick = () => { $$('[data-l]', api.box).forEach(x => x.classList.remove('sel')); b.classList.add('sel'); sel = left[b.dataset.l]; sel._b = b; });
      $$('[data-r]', api.box).forEach(b => b.onclick = () => {
        if (!sel) return; tries++;
        const r = right[b.dataset.r];
        if (r === sel) { got++; b.classList.add('right', 'done'); sel._b.classList.remove('sel'); sel._b.classList.add('right', 'done'); sel = null; $('#fb', api.box).className = 'feedback ok'; $('#fb', api.box).textContent = t('Correct!'); if (got === set.length) { api.setTotal(tries); api.add(got); setTimeout(() => api.finish('<p class="muted">' + esc(t('{n} pairs in {k} tries', { n: got, k: tries })) + '</p>'), 600); } }
        else { b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 500); $('#fb', api.box).className = 'feedback no'; $('#fb', api.box).textContent = t('Try again'); }
      });
    },
    memory(api) {
      const set = api.items.slice(0, 8);
      const cards = shuffle(set.flatMap((x, i) => [{ k: i, txt: x.q }, { k: i, txt: x.a }]));
      let open = [], got = 0, moves = 0, lock = false;
      api.box.innerHTML = '<p class="muted" style="text-align:center">' + esc(t('Turn two cards. Find each word and its pair.')) + ' <b id="mv">0</b> ' + esc(t('moves')) + '</p><div class="mem-grid">' + cards.map((c, i) => '<button class="mem" data-i="' + i + '" aria-label="' + esc(t('Card {n}', { n: i + 1 })) + '">?</button>').join('') + '</div>';
      $$('.mem', api.box).forEach(b => b.onclick = () => {
        const c = cards[b.dataset.i]; if (lock || b.classList.contains('up') || b.classList.contains('got')) return;
        b.classList.add('up'); b.textContent = c.txt; open.push([b, c]);
        if (open.length === 2) {
          moves++; $('#mv', api.box).textContent = moves; lock = true;
          const [[b1, c1], [b2, c2]] = open;
          if (c1.k === c2.k) { b1.classList.add('got'); b2.classList.add('got'); open = []; lock = false; got++; if (got === set.length) { api.setTotal(moves); api.add(got); setTimeout(() => api.finish('<p class="muted">' + esc(t('{n} pairs in {k} moves', { n: got, k: moves })) + '</p>'), 600); } }
          else setTimeout(() => { [b1, b2].forEach(x => { x.classList.remove('up'); x.textContent = '?'; }); open = []; lock = false; }, 1000);
        }
      });
    },
    wordbuild(api) { buildFlow(api, (it) => it.q.trim().split(''), (it) => it.a ? t('Clue: {c}', { c: it.a }) : '', true); },
    sentence(api) { buildFlow(api, (it) => it.q.trim().replace(/\s+/g, ' ').split(' '), (it) => it.a && !same(it.a, it.q) ? t('Hint: {c}', { c: it.a }) : t('Put the words in order.'), false); },
    spelling(api) {
      let i = 0; const items = api.items;
      function next() {
        if (i >= items.length) return api.finish();
        const it = items[i];
        const hint = it.a ? String(it.a).replace(new RegExp(it.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig'), '_____') : '';
        api.box.innerHTML = '<div class="tiny muted" style="text-align:center">' + esc(t('Word {k} of {n}', { k: i + 1, n: items.length })) + '</div><div style="text-align:center"><button class="btn primary lg" id="say">' + icon('sound') + esc(t('Listen')) + '</button> <button class="btn" id="slow">' + esc(t('Slowly')) + '</button></div>' +
          (hint ? '<p class="muted" style="text-align:center">' + esc(hint) + '</p>' : '') + '<form id="sf" class="stack-sm" style="max-width:420px;margin:0 auto;width:100%"><input class="i big-input" id="si" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="' + esc(t('Type the word')) + '"><button class="btn primary">' + esc(t('Check')) + '</button></form><div class="feedback" id="fb"></div>';
        $('#say', api.box).onclick = () => UI.speak(it.q); $('#slow', api.box).onclick = () => UI.speak(it.q, 0.55); UI.speak(it.q);
        $('#si', api.box).focus();
        $('#sf', api.box).onsubmit = (e) => { e.preventDefault(); const ok = same($('#si', api.box).value, it.q); api.point(ok); $('#fb', api.box).className = 'feedback ' + (ok ? 'ok' : 'no'); $('#fb', api.box).textContent = ok ? t('Correct!') : t('The word is: {a}', { a: it.q }); $('#sf button', api.box).disabled = true; i++; setTimeout(next, ok ? 900 : 2000); };
      }
      next();
    },
    wheel(api) {
      let items = api.items.slice(); let angle = 0;
      api.box.innerHTML = '<div class="wheel-wrap"><canvas id="wc" width="420" height="420"></canvas><button class="btn primary lg" id="spin">' + esc(t('Spin the wheel')) + '</button><div id="wq" class="stack-sm" style="width:100%"></div></div>';
      const cv = $('#wc', api.box), ctx = cv.getContext('2d');
      const p = UI.palette();
      function draw() {
        const n = items.length; ctx.clearRect(0, 0, 420, 420);
        if (!n) return;
        for (let k = 0; k < n; k++) {
          const a0 = angle + k * 2 * Math.PI / n, a1 = a0 + 2 * Math.PI / n;
          ctx.beginPath(); ctx.moveTo(210, 210); ctx.arc(210, 210, 195, a0, a1); ctx.closePath();
          ctx.fillStyle = k % 2 ? p.brand : p.brand2; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
          ctx.save(); ctx.translate(210, 210); ctx.rotate((a0 + a1) / 2); ctx.fillStyle = '#fff'; ctx.font = '700 18px system-ui'; ctx.textAlign = 'right'; ctx.fillText(String(api.items.indexOf(items[k]) + 1), 180, 6); ctx.restore();
        }
        ctx.beginPath(); ctx.arc(210, 210, 26, 0, 2 * Math.PI); ctx.fillStyle = '#fff'; ctx.fill();
        ctx.beginPath(); ctx.moveTo(400, 210); ctx.lineTo(420, 198); ctx.lineTo(420, 222); ctx.closePath(); ctx.fillStyle = p.bad; ctx.fill();
      }
      draw();
      $('#spin', api.box).onclick = () => {
        if (!items.length) return api.finish();
        $('#spin', api.box).disabled = true; $('#wq', api.box).innerHTML = '';
        const target = Math.random() * 2 * Math.PI + 8 * Math.PI; const startA = angle; const t0 = performance.now(); const dur = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 50 : 3200;
        const step = (now) => {
          const k = Math.min(1, (now - t0) / dur); angle = startA + target * (1 - Math.pow(1 - k, 3)); draw();
          if (k < 1) return requestAnimationFrame(step);
          const n = items.length; const rel = ((2 * Math.PI - (angle % (2 * Math.PI))) % (2 * Math.PI)); const idx = Math.floor(rel / (2 * Math.PI / n)) % n;
          const it = items[idx];
          $('#wq', api.box).innerHTML = '<div class="g-q">' + esc(it.q) + '</div>' + (it.a ? '<div style="text-align:center"><button class="btn" id="rev">' + esc(t('Show the answer')) + '</button><p id="ans" class="prose" hidden style="margin-top:8px">' + esc(it.a) + '</p></div>' : '') + '<div class="row" style="justify-content:center"><button class="btn" data-ok="1">' + esc(t('Good answer')) + ' +1</button><button class="btn" data-ok="0">' + esc(t('Next')) + '</button></div>';
          if ($('#rev', api.box)) $('#rev', api.box).onclick = () => { $('#ans', api.box).hidden = false; };
          $$('[data-ok]', api.box).forEach(b => b.onclick = () => { api.point(b.dataset.ok === '1'); items.splice(idx, 1); draw(); $('#wq', api.box).innerHTML = items.length ? '' : ''; if (!items.length) api.finish(); });
          $('#spin', api.box).disabled = false;
        };
        requestAnimationFrame(step);
      };
    },
    team(api) { teamsSetup(api, (teams) => {
      let turn = 0;
      const header = () => '<div class="teams">' + teams.map((tm, k) => '<div class="team ' + (k === turn ? 'turn' : '') + '"><div class="small">' + esc(tm.name) + '</div><div class="pts">' + tm.pts + '</div></div>').join('') + '</div><p style="text-align:center"><b>' + esc(t('{team}, your turn!', { team: teams[turn].name })) + '</b></p>';
      mcqFlow(api, { header, onAnswer: (ok) => { if (ok) teams[turn].pts++; turn = (turn + 1) % teams.length; }, seconds: 30 });
      const origFinish = api.finish; api.finish = () => { const best = teams.slice().sort((a, b) => b.pts - a.pts); origFinish('<p><b>' + esc(t('Winner: {team}', { team: best[0].name })) + '</b></p><div class="teams" style="width:100%">' + teams.map(tm => '<div class="team"><div class="small">' + esc(tm.name) + '</div><div class="pts">' + tm.pts + '</div></div>').join('') + '</div>'); api.finish = origFinish; };
    }); },
    battle(api) { teamsSetup(api, (teams) => {
      teams = teams.slice(0, 2);
      let i = 0; const items = api.items;
      const end = () => { const w = teams[0].pts === teams[1].pts ? t('It is a draw!') : t('Winner: {team}', { team: (teams[0].pts > teams[1].pts ? teams[0] : teams[1]).name }); api.finish('<p><b>' + esc(w) + '</b></p><p class="muted">' + esc(teams[0].name + ' ' + teams[0].pts + ' : ' + teams[1].pts + ' ' + teams[1].name) + '</p>'); };
      function next() {
        if (i >= items.length) return end();
        const it = items[i]; const ch = choices(it, api.all); let buzz = null, tried = [];
        const draw = () => {
          api.box.innerHTML = '<div class="teams">' + teams.map((tm, k) => '<div class="team ' + (buzz === k ? 'turn' : '') + '"><div class="small">' + esc(tm.name) + '</div><div class="pts">' + tm.pts + '</div><button class="btn primary" data-buzz="' + k + '" ' + (buzz != null || tried.includes(k) ? 'disabled' : '') + '>' + esc(t('Buzz!')) + ' (' + (k ? 'L' : 'A') + ')</button></div>').join('') + '</div>' +
            '<div class="g-q">' + esc(it.q) + '</div><div class="g-opts">' + ch.map(c => '<button class="g-opt" data-c="' + esc(c) + '" ' + (buzz == null ? 'disabled' : '') + '>' + esc(c) + '</button>').join('') + '</div><div class="feedback" id="fb">' + esc(buzz == null ? t('Press Buzz (or key A / L) to answer first.') : t('{team} answers…', { team: teams[buzz].name })) + '</div>';
          $$('[data-buzz]', api.box).forEach(b => b.onclick = () => { buzz = Number(b.dataset.buzz); draw(); });
          $$('.g-opt', api.box).forEach(b => b.onclick = () => {
            const ok = same(b.dataset.c, it.a);
            if (ok) { teams[buzz].pts++; b.classList.add('right'); $('#fb', api.box).className = 'feedback ok'; $('#fb', api.box).textContent = t('Point for {team}!', { team: teams[buzz].name }); i++; setTimeout(next, 1200); $$('.g-opt', api.box).forEach(x => { x.disabled = true; }); }
            else { tried.push(buzz); b.classList.add('wrong'); if (tried.length >= 2) { $('#fb', api.box).className = 'feedback no'; $('#fb', api.box).textContent = t('Answer: {a}', { a: it.a }); i++; setTimeout(next, 1800); } else { buzz = null; setTimeout(draw, 700); } }
          });
        };
        draw();
      }
      const key = (e) => { if (!api.box.isConnected) return document.removeEventListener('keydown', key); const k = e.key.toLowerCase(); const b = $('[data-buzz="' + (k === 'a' ? 0 : k === 'l' ? 1 : -1) + '"]', api.box); if (b && !b.disabled) b.click(); };
      document.addEventListener('keydown', key);
      next();
    }); },
    speaking(api) {
      let i = 0, timer = null; const items = api.items;
      function next() {
        clearInterval(timer);
        if (i >= items.length) return api.finish();
        const it = items[i]; let left = 60;
        const phrases = String(it.a || '').split(';').map(x => x.trim()).filter(Boolean);
        api.box.innerHTML = '<div class="tiny muted" style="text-align:center">' + esc(t('Card {k} of {n}', { k: i + 1, n: items.length })) + '</div><div class="g-q">' + esc(it.q) + '</div>' +
          (phrases.length ? '<div class="chips" style="justify-content:center">' + phrases.map(p => '<span class="chip">' + esc(p) + '</span>').join('') + '</div>' : '') +
          '<div class="timer" id="tm">1:00</div><div class="row" style="justify-content:center"><button class="btn primary" id="go">' + esc(t('Start 1 minute')) + '</button></div>' +
          '<div class="row" style="justify-content:center" id="stars" hidden><span class="small muted">' + esc(t('Score the speaker')) + ':</span>' + [1, 2, 3, 4, 5].map(n => '<button class="btn" data-st="' + n + '">' + n + ' ★</button>').join('') + '</div>';
        $('#go', api.box).onclick = () => {
          $('#go', api.box).disabled = true; $('#stars', api.box).hidden = false;
          timer = setInterval(() => { left--; $('#tm', api.box).textContent = '0:' + String(Math.max(0, left)).padStart(2, '0'); if (left <= 0) { clearInterval(timer); $('#tm', api.box).textContent = t('Time!'); } }, 1000);
        };
        $$('[data-st]', api.box).forEach(b => b.onclick = () => { api.setTotal((i + 1) * 5); api.add(Number(b.dataset.st)); i++; next(); });
      }
      next();
    }
  };

  // "salom" and "salom (do‘stlarga)" are the same answer: never offered against each other
  const base = (s) => String(s).replace(/\(.*?\)/g, '').trim().toLowerCase();
  /* Phone game: a word falls, tap its translation before it lands. 3 lives; every right answer in a row makes it faster. */
  ENGINES.rain = function (api) {
    const items = api.items, plan = items.length; let i = 0, lives = 3, combo = 0, raf = 0;
    api.setTotal(0);
    api.box.innerHTML = '<div class="rain-top"><span id="rl"></span><b id="rc"></b><span class="num" id="rn"></span></div><div class="rain-sky" id="sky"><div class="rain-w" id="rw"></div></div><div class="rain-opts" id="ro"></div>';
    const sky = $('#sky', api.box), w = $('#rw', api.box);
    const top = () => { $('#rl', api.box).textContent = '❤️'.repeat(lives) + '🤍'.repeat(3 - lives); $('#rc', api.box).textContent = combo > 1 ? '🔥 x' + combo : ''; $('#rn', api.box).textContent = (i + 1) + '/' + plan; };
    // words not reached count as missed, so losing all lives early gives a lower result
    const end = () => { cancelAnimationFrame(raf); api.setTotal(plan); api.finish(lives <= 0 ? '<p class="muted">' + esc(t('Try again')) + ' 💪</p>' : ''); };
    function next() {
      if (!w.isConnected) return; if (i >= plan || lives <= 0) return end();
      top(); const it = items[i], ch = choices({ a: it.a }, api.all.filter(x => base(x.a) !== base(it.a)), 3); let done = false;
      w.className = 'rain-w'; w.textContent = it.q; w.style.transform = 'translate(-50%,0)';
      $('#ro', api.box).innerHTML = ch.map(c => '<button class="g-opt" data-c="' + esc(c) + '">' + esc(c) + '</button>').join('');
      const fall = Math.max(3200, 7000 - combo * 350), t0 = performance.now(), dist = () => sky.clientHeight - w.offsetHeight;
      const answer = (b) => {
        if (done) return; done = true; cancelAnimationFrame(raf); const ok = !!b && same(b.dataset.c, it.a);
        $$('.g-opt', api.box).forEach(x => { x.disabled = true; if (same(x.dataset.c, it.a)) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
        w.classList.add(ok ? 'pop' : 'splash'); if (ok) { combo++; api.add(1); } else { combo = 0; lives--; if (navigator.vibrate) navigator.vibrate(120); }
        top(); i++; setTimeout(next, ok ? 450 : 1500);
      };
      $$('.g-opt', api.box).forEach(b => b.onclick = () => answer(b));
      const step = (now) => { if (!w.isConnected) return; const k = Math.min(1, (now - t0) / fall); w.style.transform = 'translate(-50%,' + k * dist() + 'px)'; if (k >= 1) return answer(null); raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    }
    next();
  };
  /* Flashcards: turn the card, then say if you knew it. A card you did not know comes back until you know it.
   * The score is the number of cards known the first time. */
  ENGINES.flash = function (api) {
    const items = api.items, total = items.length, missed = new Set(); let queue = items.slice(), known = 0;
    api.setTotal(0);
    function next() {
      if (!api.box.isConnected) return;
      if (!queue.length) { api.setTotal(total); api.add(total - missed.size); return api.finish(missed.size ? '<p class="muted">Takrorlang: ' + esc(Array.from(missed).map(x => x.q).join(', ')) + '</p>' : ''); }
      const it = queue[0];
      api.box.innerHTML = '<div class="bt-time"><i style="background:var(--good);transform:scaleX(' + known / total + ')"></i></div><p class="small muted" style="text-align:center">' + known + '/' + total + ' ta so‘z yodlandi</p>' +
        '<button type="button" class="fc" id="fc" aria-label="Kartochkani ochish"><span class="fc-in"><span class="fc-f"><i>' + esc(it.e || '🗂️') + '</i><b>' + esc(it.q) + '</b><small>Ochish uchun bosing</small></span><span class="fc-b"><b>' + esc(it.a) + '</b><em>' + esc(it.ex || '') + '</em></span></span></button>' +
        '<div style="text-align:center"><button class="btn" id="say">' + icon('sound') + esc(t('Listen')) + '</button></div><div class="swipe-btns" id="fcb" style="visibility:hidden"><button class="btn lg" data-k="0" style="color:var(--bad)">Yana ko‘raman</button><button class="btn lg" data-k="1" style="color:var(--good)">Bilaman ✓</button></div>';
      $('#say', api.box).onclick = () => UI.speak(it.q);
      $('#fc', api.box).onclick = (e) => { const on = e.currentTarget.classList.toggle('on'); if (on) { UI.speak(it.q); $('#fcb', api.box).style.visibility = 'visible'; } };
      $$('[data-k]', api.box).forEach(b => b.onclick = () => { queue.shift(); if (b.dataset.k === '1') known++; else { missed.add(it); queue.splice(Math.min(3, queue.length), 0, it); } next(); });
    }
    next();
  };
  /* Phone game: a card with a word and a translation. Swipe right (or ✓) if it is right, left (or ✗) if it is wrong. */
  ENGINES.swipe = function (api) {
    const items = api.items; let i = 0;
    function next() {
      if (!api.box.isConnected) return; if (i >= items.length) return api.finish();
      const it = items[i], others = shuffle(api.all.filter(x => x.a && base(x.a) !== base(it.a))), truth = Math.random() < 0.5 || !others.length, shown = truth ? it.a : others[0].a;
      api.box.innerHTML = '<div class="tiny muted" style="text-align:center">' + (i + 1) + '/' + items.length + '</div><div class="swipe-area"><div class="swipe-card" id="sc"><b>' + esc(it.q) + '</b><span>' + esc(shown) + '</span></div></div>' +
        '<div class="swipe-btns"><button class="btn lg" data-y="0" style="color:var(--bad)">✗ Yo‘q</button><button class="btn lg" data-y="1" style="color:var(--good)">Ha ✓</button></div><div class="feedback" id="fb" aria-live="polite"></div>';
      const card = $('#sc', api.box); let done = false, x0 = null, dx = 0;
      const answer = (yes) => {
        if (done) return; done = true; const ok = yes === truth; api.point(ok); $$('.swipe-btns button', api.box).forEach(b => { b.disabled = true; });
        card.style.transition = 'transform .3s'; card.style.transform = ok ? 'translateX(' + (yes ? 130 : -130) + '%) rotate(' + (yes ? 14 : -14) + 'deg)' : 'none'; if (!ok) card.classList.add('bad');
        $('#fb', api.box).className = 'feedback ' + (ok ? 'ok' : 'no'); $('#fb', api.box).textContent = ok ? t('Correct!') : it.q + ' — ' + it.a;
        i++; setTimeout(next, ok ? 550 : 1900);
      };
      $$('[data-y]', api.box).forEach(b => b.onclick = () => answer(b.dataset.y === '1'));
      card.onpointerdown = (e) => { x0 = e.clientX; card.setPointerCapture(e.pointerId); };
      card.onpointermove = (e) => { if (x0 == null || done) return; dx = e.clientX - x0; card.style.transform = 'translateX(' + dx + 'px) rotate(' + dx / 18 + 'deg)'; };
      card.onpointerup = card.onpointercancel = () => { if (x0 == null || done) return; x0 = null; if (Math.abs(dx) > 70) answer(dx > 0); else { dx = 0; card.style.transform = 'none'; } };
    }
    next();
  };

  function buildFlow(api, split, clue, letters) {
    let i = 0; const items = api.items;
    function next() {
      if (i >= items.length) return api.finish();
      const it = items[i]; const parts = split(it); let pool = shuffle(parts.map((p, k) => ({ p, k })));
      if (pool.length > 1 && pool.every((x, k) => x.k === k)) pool = pool.reverse();
      let picked = [];
      const draw = () => {
        api.box.innerHTML = '<div class="tiny muted" style="text-align:center">' + esc(t('{k} of {n}', { k: i + 1, n: items.length })) + '</div><p class="muted" style="text-align:center">' + esc(clue(it)) + '</p>' +
          '<div class="answer-line">' + picked.map((x, k) => '<button class="tile ' + (letters ? 'letter' : '') + '" data-back="' + k + '">' + esc(x.p) + '</button>').join('') + '</div>' +
          '<div class="tiles">' + pool.map((x, k) => '<button class="tile ' + (letters ? 'letter' : '') + '" data-pick="' + k + '">' + esc(x.p) + '</button>').join('') + '</div>' +
          '<div class="row" style="justify-content:center"><button class="btn" id="clr">' + esc(t('Clear')) + '</button><button class="btn primary" id="chk" ' + (pool.length ? 'disabled' : '') + '>' + esc(t('Check')) + '</button></div><div class="feedback" id="fb"></div>';
        $$('[data-pick]', api.box).forEach(b => b.onclick = () => { picked.push(pool.splice(Number(b.dataset.pick), 1)[0]); draw(); });
        $$('[data-back]', api.box).forEach(b => b.onclick = () => { pool.push(picked.splice(Number(b.dataset.back), 1)[0]); draw(); });
        $('#clr', api.box).onclick = () => { pool = pool.concat(picked); picked = []; draw(); };
        $('#chk', api.box).onclick = () => {
          const built = picked.map(x => x.p).join(letters ? '' : ' ');
          const ok = same(built, parts.join(letters ? '' : ' '));
          api.point(ok); $('#chk', api.box).disabled = true;
          $('#fb', api.box).className = 'feedback ' + (ok ? 'ok' : 'no'); $('#fb', api.box).textContent = ok ? t('Correct!') : t('Answer: {a}', { a: it.q });
          i++; setTimeout(next, ok ? 900 : 2200);
        };
      };
      draw();
    }
    next();
  }

  function teamsSetup(api, go) {
    api.box.innerHTML = '<div class="card stack" style="max-width:460px;margin:0 auto;width:100%"><h3>' + esc(t('Teams')) + '</h3><div class="stack-sm" id="tn">' + ['Team A', 'Team B'].map((n, k) => '<input class="i" value="' + esc(t(n)) + '" aria-label="' + esc(t('Team name')) + ' ' + (k + 1) + '">').join('') + '</div><div class="row"><button class="btn sm" id="addt">' + icon('plus') + esc(t('Add team')) + '</button><div class="grow"></div><button class="btn primary" id="startg">' + esc(t('Start')) + '</button></div></div>';
    $('#addt', api.box).onclick = () => { const n = $$('#tn input', api.box).length; if (n >= 6) return; const i = document.createElement('input'); i.className = 'i'; i.value = t('Team') + ' ' + String.fromCharCode(65 + n); $('#tn', api.box).appendChild(i); };
    $('#startg', api.box).onclick = () => go($$('#tn input', api.box).map(i => ({ name: i.value.trim() || 'Team', pts: 0 })));
  }

  /* ---------- library & builder ---------- */
  const UNIT_OF = (g) => g.unit || (g.week ? (Number(g.week) <= 7 ? Number(g.week) : Number(g.week) - 1) : null);
  const ON = 'border-color:var(--brand);color:var(--brand)';
  V.games = async function (el) {
    const teacher = App.me.role === 'teacher';
    const [all, courses] = await Promise.all([App.call('games'), App.call('courses')]);
    const units = Array.from(new Set(all.filter(g => g.key).map(UNIT_OF))).sort((a, b) => a - b);
    const f = App.params.unit != null ? String(App.params.unit) : '';
    const list = all.filter(g => !f || (f === 'other' ? !g.key : g.key && String(UNIT_OF(g)) === f));
    const badge = (g) => teacher ? '<span class="pill ' + (g.published ? 'good' : 'warn') + '">' + esc(g.published ? t('Published') : t('Draft')) + '</span>'
      : (g.myPlays ? '<span class="pill good">⭐ ' + esc(g.myBest + (g.myOf ? ' / ' + g.myOf : '')) + '</span>' : '<span class="pill warn">' + esc(t('New')) + '</span>');
    const card = (g) => '<div class="card stack-sm"><div class="row between"><span class="pill info">' + esc(t(INFO[g.type][0])) + '</span>' + badge(g) + '</div><h3>' + esc(g.title) + '</h3>' +
      '<p class="tiny muted">' + esc(g.perPlay ? t('{n} questions per game', { n: g.perPlay }) : t('{n} items', { n: (g.items || []).length })) + (g.week ? ' · ' + esc(t('Week {n}', { n: g.week })) : '') + (g.myPlays ? ' · ' + esc(t('played {n} times', { n: g.myPlays })) : '') + '</p>' +
      '<div class="row"><button class="btn primary sm" data-play="' + g.id + '">' + icon('play') + esc(t('Play')) + '</button>' + (teacher ? '<button class="btn sm" data-ed="' + g.id + '">' + icon('edit') + esc(t('Edit')) + '</button>' : '') + '</div></div>';
    const sections = [];
    list.forEach(g => { const k = g.key ? 'u' + UNIT_OF(g) : 'other'; let s = sections.find(x => x.k === k); if (!s) sections.push(s = { k, title: g.key ? t('Unit {n}', { n: UNIT_OF(g) }) : t('Other games'), items: [] }); s.items.push(g); });
    const body = sections.map(s => (sections.length > 1 || s.k !== 'other' ? '<h2 style="margin:18px 0 10px">' + esc(s.title) + (!teacher && s.k !== 'other' ? ' <span class="tiny muted">' + esc(t('{a} of {b} played', { a: s.items.filter(g => g.myPlays).length, b: s.items.length })) + '</span>' : '') + '</h2>' : '') + '<div class="grid">' + s.items.map(card).join('') + '</div>').join('');
    const actions = teacher
      ? '<button class="btn" id="ugames">' + icon('down') + esc(t('Add unit games (Units 1–13)')) + '</button><button class="btn" id="gopts">' + icon('star') + esc(t('Points & participation')) + '</button><button class="btn primary" id="newg">' + icon('plus') + esc(t('New game')) + '</button>'
      : '<button class="btn primary" id="gopts">⭐ ' + esc(t('My points')) + '</button>';
    const chips = units.length ? '<div class="chips" style="margin-bottom:6px"><button class="chip" data-u="" style="' + (!f ? ON : '') + '">' + esc(t('All')) + '</button>' +
      units.map(u => '<button class="chip" data-u="' + u + '" style="' + (f === String(u) ? ON : '') + '">' + esc(t('Unit {n}', { n: u })) + '</button>').join('') +
      (all.some(g => !g.key) ? '<button class="chip" data-u="other" style="' + (f === 'other' ? ON : '') + '">' + esc(t('Other games')) + '</button>' : '') + '</div>' : '';
    el.innerHTML = App.head(t('Games'), teacher ? t('Twelve game types that run right here. Make one from any topic, by hand or with AI, and play it on the projector.') : t('Play on your phone. Every game you finish gives you points; your teacher sees them.'), actions) + chips +
      (list.length ? body : App.empty(t('No games yet'), teacher ? t('Create a game in a minute: choose a type, add words or questions, or let AI write them.') : t('Your teacher has not published games yet.'), teacher ? '<button class="btn primary" id="newg2">' + esc(t('Create a game')) + '</button>' : '')) +
      (teacher ? '<h2 style="margin:22px 0 10px">' + esc(t('Game types')) + '</h2><div class="game-types">' + Object.keys(INFO).map(k => '<button class="gt" data-new="' + k + '"><b>' + esc(t(INFO[k][0])) + '</b><span>' + esc(t(INFO[k][1])) + '</span></button>').join('') + '</div>' : '');
    $$('[data-u]', el).forEach(b => b.onclick = () => App.go('games', b.dataset.u ? { unit: b.dataset.u } : {}));
    $$('[data-play]', el).forEach(b => b.onclick = () => App.go('play', { gameId: b.dataset.play, back: f }));
    $('#gopts').onclick = () => App.go(App.isFree && App.isFree() ? 'league' : 'points');
    if (!teacher) return;
    $('#ugames').onclick = (e) => UI.busy(e.currentTarget, async () => { const r = await App.call('loadUnitGames', {}); UI.toast(t('Unit games ready: {a} added, {b} updated.', { a: r.added, b: r.updated })); App.render(); });
    const nw = (type) => gameEditor({ type: type || 'matching', items: [], courseId: App.cache.courseId }, courses);
    if ($('#newg')) $('#newg').onclick = () => nw(); if ($('#newg2')) $('#newg2').onclick = () => nw();
    $$('[data-new]', el).forEach(b => b.onclick = () => nw(b.dataset.new));
    $$('[data-ed]', el).forEach(b => b.onclick = () => gameEditor(list.find(g => g.id === b.dataset.ed), courses));
  };
  V.play = async function (el) {
    const list = await App.call('games');
    const g = list.find(x => x.id === App.params.gameId);
    if (!g) { App.go('games'); return; }
    el.innerHTML = '<div id="gh"></div>';
    const back = App.params.back; App.playGame($('#gh'), g, () => App.go('games', back ? { unit: back } : {}));
  };

  function itemsToText(items) { return (items || []).map(i => [i.q, i.a || ''].concat(i.options && i.options.length ? [i.options.filter(o => !same(o, i.a)).join('; ')] : []).join(' | ')).join('\n'); }
  function textToItems(s) { return UI.lines(s).map(l => { const p = l.split('|').map(x => x.trim()); const it = { q: p[0], a: p[1] || '' }; if (p[2]) it.options = [it.a].concat(p[2].split(';').map(x => x.trim()).filter(Boolean)); return it; }).filter(i => i.q); }

  function gameEditor(g, courses) {
    const box = UI.modal({
      title: g.id ? t('Edit game') : t('New game'), wide: true, sticky: true,
      body: '<div class="game-types" id="types">' + Object.keys(INFO).map(k => '<button type="button" class="gt ' + (g.type === k ? 'on' : '') + '" data-type="' + k + '"><b>' + esc(t(INFO[k][0])) + '</b><span>' + esc(t(INFO[k][1])) + '</span></button>').join('') + '</div>' +
        '<div class="fields"><label class="f wide">' + esc(t('Title')) + '<input class="i" name="title" value="' + esc(g.title || '') + '" placeholder="Week 5: Food vocabulary"></label>' +
        '<label class="f">' + esc(t('Course')) + App.courseSelect(courses, g.courseId, 'courseId', '—') + '</label>' +
        '<label class="f">' + esc(t('Week')) + '<input class="i" type="number" name="week" min="1" max="30" value="' + esc(g.week || '') + '"></label>' +
        '<label class="check"><input type="checkbox" name="published" ' + (g.published ? 'checked' : '') + '> ' + esc(t('Students can play it')) + '</label></div>' +
        '<div class="panel stack-sm"><div class="row"><span class="small"><b>' + esc(t('Let AI write the items')) + '</b></span></div><div class="row"><input class="i grow" id="aitopic" placeholder="' + esc(t('Topic, e.g. "jobs and workplaces" or "present perfect"')) + '"><input class="i num" id="aicount" type="number" value="10" min="4" max="30" style="width:80px" aria-label="' + esc(t('Number of items')) + '"><button class="btn ai-btn" id="aigo">' + icon('spark') + esc(t('Generate')) + '</button></div></div>' +
        '<label class="f">' + esc(t('Items, one per line')) + ' <span class="tiny faint" id="fmt"></span><textarea class="i" name="items" rows="12" style="font-family:var(--mono);font-size:13.5px">' + esc(itemsToText(g.items)) + '</textarea></label>',
      buttons: [g.id ? { label: t('Delete'), cls: 'danger', onClick: async ({ close }) => { if (!await UI.confirm(t('Delete this game?'), t('Delete'), true)) return false; await App.call('removeGame', { id: g.id }); close(); App.render(); } } : null,
        { label: t('Try it'), closeAfter: false, onClick: ({ body }) => { const f = UI.form(body); const tmp = Object.assign({}, g, { title: f.title || t('Preview'), type: cur, items: textToItems(f.items) }); const m = UI.modal({ title: t('Preview'), wide: true, body: '<div id="pv"></div>', noFocus: true }); App.playGame($('#pv', m.body), tmp); } },
        { label: t('Cancel') }, { label: t('Save'), cls: 'primary', onClick: async ({ body }) => { const f = UI.form(body); const x = { id: g.id, type: cur, title: f.title || t(INFO[cur][0]), courseId: f.courseId, week: Number(f.week) || '', published: f.published, items: textToItems(f.items) }; if (!x.items.length) throw new Error(t('Add at least one item')); await App.call('saveGame', x); UI.toast(t('Game saved')); App.render(); } }].filter(Boolean)
    });
    let cur = g.type;
    const fmt = () => { $('#fmt', box.body).textContent = '(' + INFO[cur][2] + ')'; };
    fmt();
    $$('[data-type]', box.body).forEach(b => b.onclick = () => { cur = b.dataset.type; $$('[data-type]', box.body).forEach(x => x.classList.toggle('on', x === b)); fmt(); });
    $('#aigo', box.body).onclick = (e) => { if (App.aiOff()) return; UI.busy(e.currentTarget, async () => {
      const course = courses.find(c => c.id === $('[name=courseId]', box.body).value) || {};
      const r = await App.call('aiGame', { type: cur, topic: $('#aitopic', box.body).value, count: Number($('#aicount', box.body).value), level: course.level });
      $('[name=items]', box.body).value = itemsToText(r.items || []);
      if (!$('[name=title]', box.body).value) $('[name=title]', box.body).value = r.title || $('#aitopic', box.body).value;
    }, t('AI is writing…')); };
  }
})();
