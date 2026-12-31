/* The student app, words part: "Mashq" (a 5-minute round built for this student), quests on Home, the weekly league and awards.
 * Server side: shared/practice.js. The microphone helper (App.sayBox) is also used by public/talk.js. Uzbek only, like the path courses. */
(function () {
  'use strict';
  const { esc, icon, $, $$ } = UI;
  const V = App.views;

  /* ---------- full-screen player: one task on the screen, progress on top, one big button below ---------- */
  App.player = function (onExit, askText) {
    const old = $('.play'); if (old) old.remove();
    const box = document.createElement('div'); box.className = 'play'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Mashq');
    box.innerHTML = '<div class="play-top"><button class="btn ghost" data-x aria-label="Chiqish">' + icon('x') + '</button><div class="play-bar"><i></i></div><b class="num" data-n></b>' + App.soundBtn() + '</div><div class="play-mid"></div><div class="play-foot"></div>';
    document.body.appendChild(box); document.body.classList.add('playing');
    const o = { el: box, mid: $('.play-mid', box), foot: $('.play-foot', box), alive: true,
      bar(k, txt) { $('.play-bar i', box).style.width = Math.round(k * 100) + '%'; $('[data-n]', box).textContent = txt || ''; },
      close() { if (!o.alive) return; o.alive = false; App.music(false); UI.hush(); App.stopMic(); box.remove(); document.body.classList.remove('playing'); window.removeEventListener('hashchange', o.close); },
      next(label, fn, cls) { o.foot.innerHTML = '<button class="btn lg ' + (cls || 'primary') + '">' + esc(label) + '</button>'; $('button', o.foot).onclick = fn; }, noFoot() { o.foot.innerHTML = ''; } };
    window.addEventListener('hashchange', o.close);
    $('[data-x]', box).onclick = async () => { if (await box.classList.contains('over') || UI.confirm(askText || 'Mashqdan chiqasizmi? Bu mashqning natijasi saqlanmaydi.', 'Chiqish')) { o.close(); if (onExit) onExit(); } };
    return o;
  };

  /* ---------- microphone ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; let srOff = !SR, live = null, stream = null;
  App.stopMic = function () { const l = live; live = null; if (l) try { l(); } catch (e) { /* already stopped */ } if (stream) { stream.getTracks().forEach(x => x.stop()); stream = null; } };
  const SHORT = { "i'm": 'i am', "you're": 'you are', "he's": 'he is', "she's": 'she is', "it's": 'it is', "we're": 'we are', "they're": 'they are', "don't": 'do not', "doesn't": 'does not', "didn't": 'did not', "isn't": 'is not', "aren't": 'are not', "wasn't": 'was not', "weren't": 'were not', "can't": 'can not', cannot: 'can not', "couldn't": 'could not', "i'd": 'i would', "i'll": 'i will', "i've": 'i have', "that's": 'that is', "what's": 'what is', "who's": 'who is', "where's": 'where is', "let's": 'let us', "there's": 'there is', "how's": 'how is', gonna: 'going to', ok: 'okay' };
  const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TEN = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const say = (n) => n < 20 ? NUM[n] : n < 100 ? TEN[Math.floor(n / 10)] + (n % 10 ? ' ' + NUM[n % 10] : '') : n % 100 === 0 && n < 1000 ? NUM[n / 100] + ' hundred' : n % 1000 === 0 && n < 1e6 ? say(n / 1000) + ' thousand' : String(n);
  const tokens = (s) => String(s).replace(/[’‘ʻʼ`]/g, "'").toLowerCase().replace(/(\d)[, ](?=\d{3}\b)/g, '$1').replace(/\d+/g, m => ' ' + say(Number(m)) + ' ').replace(/[^a-z' ]+/g, ' ').split(/\s+/).filter(Boolean).flatMap(w => (SHORT[w] || w.replace(/'s$/, '')).split(' '));
  // How much of the target the phone heard. Names (capital letter inside a sentence) are optional: speech recognition rarely knows Uzbek names.
  App.heard = function (target, said) {
    const got = tokens(said), names = new Set((String(target).match(/[^.!?—]\s+[A-Z][a-z’']+/g) || []).map(x => tokens(x.slice(1))[0]).filter(x => x && x !== 'i')); let hit = 0, of = 0; const words = [];
    String(target).split(/\s+/).forEach(w => { const ts = tokens(w); if (!ts.length) return; const ok = ts.filter(x => { const k = got.indexOf(x); if (k < 0) return false; got.splice(k, 1); return true; }).length, opt = names.has(ts[0]); if (!opt) { hit += ok; of += ts.length; } words.push([w, ok === ts.length || opt]); });
    return { score: of ? hit / of : 1, words };
  };
  // Records with the microphone. Small files (Opus 24 kbit/s), because they are kept in the database.
  App.record = async function (max, tick) {
    if (!navigator.mediaDevices || !window.MediaRecorder) throw new Error('Bu brauzerda ovoz yozib bo‘lmaydi. Saytni Chrome yoki Safari’da oching.');
    UI.hush(); App.stopMic(); App.music(false);
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } }); } catch (e) { throw new Error('Mikrofonga ruxsat bering, keyin qayta bosing.'); }
    const st = stream; let mr; try { mr = new MediaRecorder(st, { audioBitsPerSecond: 24000 }); } catch (e) { mr = new MediaRecorder(st); }
    const ch = [], t0 = Date.now(); let iv = 0, stop; mr.ondataavailable = (e) => e.data.size && ch.push(e.data);
    const done = new Promise(res => { mr.onstop = () => { clearInterval(iv); st.getTracks().forEach(x => x.stop()); if (stream === st) stream = null; res({ blob: new Blob(ch, { type: mr.mimeType || 'audio/webm' }), sec: Math.round((Date.now() - t0) / 1000) }); }; });
    stop = () => { if (mr.state !== 'inactive') mr.stop(); }; live = stop; mr.start();
    iv = setInterval(() => { const s = (Date.now() - t0) / 1000; if (tick) tick(s); if (s >= max) stop(); }, 200);
    return { stop, done };
  };
  App.ext = (blob) => /mp4/.test(blob.type) ? 'm4a' : 'webm';

  /* "Say it": the phone listens and marks the words. Where speech recognition does not work (iPhone app, Telegram browser),
   * the student records, compares with the model and decides honestly. done({ ok, text, sec }). */
  App.sayBox = function (host, target, done, o) {
    o = o || {}; let tries = 0, sec = 0; const model = () => UI.speak(target);
    const end = (ok, text) => { App.stopMic(); done({ ok, text: text || '', sec: Math.round(sec) }); };
    const mic = (label) => '<button class="mic" aria-label="' + esc(label) + '">' + icon('mic') + '</button><p class="mic-l" role="status">' + esc(label) + '</p>';
    function auto() {
      host.innerHTML = mic('Bosing va ayting') + '<div class="say-x row"></div>'; const b = $('.mic', host), l = $('.mic-l', host), x = $('.say-x', host); let sr = null, best = '', on = false, t0 = 0;
      b.onclick = () => {
        if (on) { try { sr.stop(); } catch (e) { /* stopped */ } return; }
        UI.hush(); App.music(false); x.innerHTML = ''; best = ''; sr = new SR(); sr.lang = 'en-US'; sr.interimResults = true; sr.maxAlternatives = 3; let failed = '';
        sr.onresult = (e) => { let s = ''; for (let i = 0; i < e.results.length; i++) { const alts = Array.from(e.results[i]).map(a => a.transcript); s += ' ' + (target ? alts.sort((p, q) => App.heard(target, q).score - App.heard(target, p).score)[0] : alts[0]); } best = s.trim(); l.textContent = best; };
        sr.onerror = (e) => { failed = e.error; };
        sr.onend = () => {
          on = false; b.classList.remove('on'); sec += (Date.now() - t0) / 1000; if (live === halt) live = null; if (!host.isConnected || halted) return;
          if (/not-allowed|service|network|language|audio-capture/.test(failed)) { srOff = true; return self(failed === 'not-allowed' ? 'Mikrofonga ruxsat berilmadi.' : ''); }
          if (!best) { l.textContent = 'Eshitilmadi. Yana bir marta bosing va balandroq ayting.'; return more(); }
          if (!target) return tokens(best).length >= (o.min || 2) ? end(true, best) : (l.textContent = '“' + best + '”. To‘liqroq ayting!', more());
          const h = App.heard(target, best); l.innerHTML = h.words.map(w => '<span class="' + (w[1] ? 'y' : 'n') + '">' + esc(w[0]) + '</span>').join(' ');
          if (h.score >= 0.6) return end(true, best); more('Yashil so‘zlar eshitildi. Yana bir marta!');
        };
        let halted = false; const halt = () => { halted = true; try { sr.abort(); } catch (e) { /* stopped */ } }; live = halt;
        try { sr.start(); on = true; t0 = Date.now(); b.classList.add('on'); l.textContent = 'Eshityapman…'; } catch (e) { srOff = true; self(); }
      };
      function more(txt) { tries++; x.innerHTML = (txt ? '<p class="small muted" style="flex-basis:100%">' + esc(txt) + '</p>' : '') + (target ? '<button class="btn sm" data-m>' + icon('sound') + 'Namuna</button>' : '') + (tries >= 2 ? '<button class="btn sm" data-s>Davom etish</button>' : ''); if ($('[data-m]', x)) $('[data-m]', x).onclick = model; if ($('[data-s]', x)) $('[data-s]', x).onclick = () => end(false, best); }
    }
    function self(why) {
      host.innerHTML = (why ? '<p class="small muted">' + esc(why) + '</p>' : '') + mic('Bosing, ayting, yana bosing') + '<audio hidden></audio><div class="say-x row"></div>';
      const b = $('.mic', host), l = $('.mic-l', host), x = $('.say-x', host), au = $('audio', host); let r = null;
      const loud = () => { x.innerHTML = '<button class="btn primary" data-ok>Ovoz chiqarib aytdim</button>'; $('[data-ok]', x).onclick = () => end(true); };
      b.onclick = async () => {
        if (r) return r.stop();
        try { r = await App.record(20, s => { l.textContent = 'Yozilyapti… ' + Math.floor(s) + ' s. Tugatsangiz, bosing.'; }); } catch (e) { l.textContent = e.message; return loud(); }
        x.innerHTML = ''; b.classList.add('on'); const v = await r.done; r = null; if (!host.isConnected) return; b.classList.remove('on'); sec += v.sec; au.src = URL.createObjectURL(v.blob);
        l.textContent = target ? 'Endi solishtiring: siz va namuna.' : 'Yozildi!';
        x.innerHTML = '<button class="btn sm" data-p>▶ Men</button>' + (target ? '<button class="btn sm" data-m>' + icon('sound') + 'Namuna</button>' : '') + '<button class="btn sm primary" data-ok>' + (target ? 'O‘xshadi ✓' : 'Tayyor ✓') + '</button>' + (target ? '<button class="btn sm" data-no>Hali emas</button>' : '');
        $('[data-p]', x).onclick = () => { UI.hush(); au.play().catch(() => {}); }; if ($('[data-m]', x)) $('[data-m]', x).onclick = model; $('[data-ok]', x).onclick = () => end(true);
        if ($('[data-no]', x)) $('[data-no]', x).onclick = () => { tries++; if (tries >= 2) return end(false); x.innerHTML = ''; l.textContent = 'Namunani tinglang va yana ayting.'; model(); };
      };
    }
    if (srOff) self(); else auto();
  };

  /* ---------- a round of words ---------- */
  const TITLE = { learn: 'Yangi so‘z', en: 'Tarjimasini toping', uz: 'Inglizchasini toping', hear: 'Eshiting va toping', spell: 'So‘zni yig‘ing', build: 'Gap tuzing', say: 'Ovoz chiqarib ayting' };
  const same = (a, b) => String(a).toLowerCase().replace(/[^a-z0-9]+/g, '') === String(b).toLowerCase().replace(/[^a-z0-9]+/g, '');
  App.practice = async function (lesson) {
    const p = App.player(() => App.render()); p.mid.innerHTML = '<div class="empty"><span class="spinner"></span></div>'; let s;
    if (!App.path) App.path = await App.call('freePath').catch(() => null);
    try { s = await App.call('practiceStart', lesson ? { lesson } : {}); } catch (e) { p.close(); return UI.toast(e.message, true); }
    const queue = s.items.map((it, i) => ({ it, i })), picks = []; let k = 0, combo = 0;
    function next() {
      if (!p.alive) return; if (k >= queue.length) return finish(); p.mid.classList.remove('slide'); void p.mid.offsetWidth; p.mid.classList.add('slide');
      const { it, i, again } = queue[k]; App.music(it.kind !== 'say'); p.bar(k / queue.length, combo >= 3 ? '🔥 ' + combo : ''); p.noFoot();
      const big = it.kind === 'uz' || it.kind === 'spell' || it.kind === 'build' ? '' : it.en;
      p.mid.innerHTML = '<p class="play-t">' + (again ? 'Yana bir marta: ' : '') + TITLE[it.kind] + '</p>' +
        (it.kind === 'hear' ? '<button class="mic" data-say aria-label="Eshitish">' + icon('sound') + '</button>' : '<div class="play-w">' + (it.e && it.kind !== 'build' ? '<span class="play-e" aria-hidden="true">' + esc(it.e) + '</span>' : '') + '<b>' + esc(big || it.uz) + '</b>' + (it.kind === 'say' || it.kind === 'learn' ? '<span>' + esc(it.uz) + '</span>' : '') + (big ? '<button class="btn sm" data-say>' + icon('sound') + 'Eshitish</button>' : '') + '</div>') + '<div data-b></div><p class="feedback" role="status"></p>';
      const body = $('[data-b]', p.mid), fb = $('.feedback', p.mid); $$('[data-say]', p.mid).forEach(b => b.onclick = () => UI.speak(it.en));
      if (['learn', 'hear', 'say'].includes(it.kind)) UI.speak(it.en);
      const result = (ok, v, wait) => {
        if (!again) picks[i] = v; combo = ok ? combo + 1 : 0; if (!ok) { if (navigator.vibrate) navigator.vibrate(80); if (!again) queue.push({ it, i, again: true }); }
        fb.className = 'feedback ' + (ok ? 'ok' : 'no'); fb.textContent = ok ? (combo > 0 && combo % 5 === 0 ? combo + ' ta ketma-ket! Zo‘r!' : 'To‘g‘ri!') : it.kind === 'say' ? 'Hechqisi yo‘q, bu so‘z yana qaytadi.' : 'To‘g‘risi: ' + (it.a || it.en);
        if (it.kind === 'uz' || it.kind === 'spell' || it.kind === 'build') UI.speak(it.kind === 'build' ? it.ex : it.en);
        App.good(ok, ok ? $('.right', p.mid) || fb : $('.wrong', p.mid) || body, combo);
        k++; if (ok && !wait) setTimeout(next, 900); else p.next('Davom etish', next, ok ? 'primary' : 'gold');
      };
      if (it.kind === 'learn') { if (it.ex) { body.innerHTML = '<button class="play-ex">' + icon('sound') + '<span>' + esc(it.ex) + '</span></button>'; $('button', body).onclick = () => UI.speak(it.ex); } picks[i] = ''; p.next('Tushundim', () => { k++; next(); }); return; }
      if (it.kind === 'say') return App.sayBox(body, it.en, r => { body.innerHTML = ''; result(r.ok, r.ok ? 'ok' : 'no'); });
      if (it.kind === 'spell' || it.kind === 'build') return tiles(body, it, result);
      body.innerHTML = '<div class="play-o">' + it.o.map((x, n) => '<button class="g-opt" data-k="' + n + '">' + esc(x) + '</button>').join('') + '</div>';
      $$('.g-opt', body).forEach(b => b.onclick = () => { const v = it.o[b.dataset.k], ok = v === it.a; $$('.g-opt', body).forEach(x => { x.disabled = true; if (it.o[x.dataset.k] === it.a) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); }); if (it.kind === 'hear') $('.play-t', p.mid).textContent = it.en; result(ok, v); });
    }
    function tiles(body, it, result) {
      const letter = it.kind === 'spell', put = []; body.innerHTML = '<div class="tiles line" aria-live="polite"></div><div class="tiles">' + it.o.map((x, n) => '<button class="tile ' + (letter ? 'letter' : '') + '" data-k="' + n + '">' + esc(x) + '</button>').join('') + '</div>';
      const line = $('.line', body), text = () => put.map(n => it.o[n]).join(letter ? '' : ' ');
      const draw = () => { line.innerHTML = put.map(n => '<button class="tile ' + (letter ? 'letter' : '') + '" data-out="' + n + '">' + esc(it.o[n]) + '</button>').join(''); $$('[data-out]', line).forEach(b => b.onclick = () => { put.splice(put.indexOf(Number(b.dataset.out)), 1); draw(); }); $$('[data-k]', body).forEach(b => { b.disabled = put.includes(Number(b.dataset.k)); b.style.opacity = b.disabled ? .25 : 1; });
        if (put.length === it.o.length) p.next('Tekshirish', () => { p.noFoot(); $$('button', body).forEach(b => { b.disabled = true; }); const v = text(); result(same(v, it.a), v); }); else p.noFoot(); };
      $$('[data-k]', body).forEach(b => b.onclick = () => { App.sfx('tap'); put.push(Number(b.dataset.k)); draw(); }); draw();
    }
    async function finish() {
      App.music(false); p.bar(1); p.noFoot(); p.mid.innerHTML = '<div class="empty"><span class="spinner"></span><p>Natija saqlanmoqda…</p></div>'; let r;
      try { r = await App.call('practiceFinish', { id: s.id, picks }); } catch (e) { p.mid.innerHTML = '<div class="empty"><h3>Natija saqlanmadi</h3><p>' + esc(e.message) + '</p></div>'; return p.next('Qayta yuborish', finish); }
      const g = await App.freeGain().catch(() => null), bd = (g && g.badges) || []; App.sfx('win'); p.el.classList.add('over');
      p.mid.innerHTML = '<div class="play-end"><span class="play-e" aria-hidden="true">' + (r.ok === r.of ? '🏆' : r.ok >= r.of / 2 ? '🎉' : '💪') + '</span><h1>' + (r.ok === r.of ? 'Xatosiz!' : r.ok >= r.of / 2 ? 'Barakalla!' : 'Yaxshi harakat!') + '</h1><p>' + r.ok + '/' + r.of + ' to‘g‘ri</p><div class="chips2">' + (r.xp ? '<span>⚡ +' + r.xp + ' ball</span>' : '<span>Bugungi ballar yig‘ildi, endi bilim uchun!</span>') + (r.learned ? '<span>🧠 ' + r.learned + ' ta so‘z yod bo‘ldi</span>' : '') + (r.chest ? '<span>🎁 Kunlik sovg‘a: +20</span>' : '') + bd.map(b => '<span>' + b[0] + ' ' + esc(b[1]) + '</span>').join('') + '</div><button class="btn" data-more>Yana bir mashq</button></div>';
      $('[data-more]', p.mid).onclick = () => { p.close(); App.practice(lesson); }; p.next('Tayyor', () => { p.close(); App.render(); });
    }
    next();
  };

  const Q = { words: ['📚', 'Bitta so‘z mashqi', 'practice'], talk: ['🎙️', 'Bir marta gapiring', 'talk'], battle: ['⚔️', 'Bitta battle o‘ynang', 'battle'], xp: ['⚡', 'Mashqlardan 60 ball yig‘ing', 'practice'] };
  const TIER = ['🥉', '🥈', '🥇', '💎'];
  const questHtml = (h) => '<section class="quests"><div class="row between"><h2>Bugungi 3 vazifa</h2><span class="pill ' + (h.chest ? 'good' : 'warn') + '">' + (h.chest ? '🎁 Olindi: +' + h.chestXp : '🎁 +' + h.chestXp + ' ball') + '</span></div><div class="q-list">' + h.quests.map(q => { const x = Q[q.id], ok = q.got >= q.of; return '<button class="quest' + (ok ? ' ok' : '') + '" data-q="' + x[2] + '"><span aria-hidden="true">' + (ok ? '✅' : x[0]) + '</span><b>' + x[1] + '</b>' + (q.of > 1 ? '<small class="num">' + Math.max(0, q.got) + '/' + q.of + '</small>' : '') + '</button>'; }).join('') + '</div></section>';
  // Everybody's points: the first three, the student and the people next to them, and how many points are missing to the next place.
  const rankRow = (r) => '<li class="' + (r.me ? 'me' : '') + '"><b class="num">' + (['🥇', '🥈', '🥉'][r.place - 1] || r.place) + '</b><span class="grow">' + esc(r.name) + (r.me ? ' (siz)' : '') + '</span><span class="num">' + r.xp + ' ball</span></li>';
  const rows = (a) => a.rows.map((r, i) => (i && r.place > a.rows[i - 1].place + 1 ? '<li class="lg-line">· · ·</li>' : '') + rankRow(r)).join('');
  const gapText = (a) => !a.place ? 'Birinchi mashqingizni bajaring va reytingga kiring.' : a.place === 1 ? 'Siz 1-o‘rindasiz! O‘rningizni saqlang.' : (a.place - 1) + '-o‘ringa ' + a.gap + ' ball qoldi.';
  const rankHtml = (a) => '<button class="rank"><span class="row between"><b class="rank-h">Reyting</b><span class="pill info">' + (a.place ? a.place + '-o‘rin / ' + a.of : 'Hammasini ko‘rish') + '</span></span><ol class="bt-list">' + rows(a) + '</ol><small>' + gapText(a) + '</small></button>';
  const bindQuests = (el) => $$('[data-q]', el).forEach(b => b.onclick = () => b.dataset.q === 'practice' ? App.practice() : App.go(b.dataset.q, b.dataset.q === 'battle' ? { start: true } : {}));

  // Home: today's quests, words to repeat and the league. Loaded after the path, so Home opens at once.
  App.practiceHome = async function (el) {
    const h = await App.call('practiceHome').catch(() => null); if (!h || !el.isConnected) return;
    el.innerHTML = App.arenaCard(h.arena) + rankHtml(h.all) + questHtml(h) + '<div class="tiles2"><button data-t="practice"><span aria-hidden="true">🧠</span><b>' + (h.due ? h.due + ' ta so‘z sizni kutyapti' : h.fresh ? 'Yangi so‘zlar tayyor' : 'So‘zlarni mustahkamlang') + '</b><small>5 daqiqalik mashq</small></button><button data-t="talk"><span aria-hidden="true">👩‍🏫</span><b>Mrs Julia bilan gapiring</b><small>Savol-javob va dialoglar</small></button><button data-t="league"><span aria-hidden="true">' + TIER[h.league.tier] + '</span><b>' + esc(h.league.name) + ' liga: ' + h.league.place + '-o‘rin</b><small class="num">Bu hafta ' + h.league.xp + ' ball</small></button></div>';
    App.bindArena(el, h.arena); $('.rank', el).onclick = () => App.go('league', { all: true }); bindQuests(el); $$('[data-t]', el).forEach(b => b.onclick = () => b.dataset.t === 'practice' ? App.practice() : App.go(b.dataset.t));
  };

  V.practice = async function (el) {
    const h = await App.call('practiceHome'), pc = h.words ? h.known / h.words * 100 : 0;
    el.innerHTML = '<section class="path-top"><div class="grow"><h1>So‘z mashqi</h1><p>' + (h.due ? h.due + ' ta so‘zni takrorlash vaqti keldi.' : h.fresh ? 'Yangi so‘zlar sizni kutyapti.' : 'Bugun hammasi takrorlangan. Yana mustahkamlash mumkin.') + '</p><button class="btn lg gold" id="pgo">5 daqiqalik mashq</button></div><dl class="path-nums"><div><dt>Yod bo‘ldi</dt><dd>' + h.known + '<small>/' + h.words + '</small></dd></div></dl></section>' +
      '<p class="small muted" style="margin:-10px 0 20px">Mashq har kuni sizga moslab tuziladi: unutayotgan so‘zlaringiz 1, 2, 4, 8 kundan keyin qaytadi. So‘zni topasiz, eshitasiz, yozasiz va ovoz chiqarib aytasiz.</p>' +
      questHtml(h) + '<h2 style="margin:24px 0 10px">Darslar bo‘yicha</h2><div class="stack-sm">' + h.lessons.map(l => '<button class="wl" data-l="' + l.n + '"><span class="grow"><b>' + l.n + '. ' + esc(l.title) + '</b><span class="bar"><i style="width:' + Math.round(l.known / l.words * 100) + '%"></i></span></span><small class="num">' + l.known + '/' + l.words + '</small></button>').join('') + '</div>';
    $('#pgo').onclick = () => App.practice(); $$('[data-l]', el).forEach(b => b.onclick = () => App.practice(Number(b.dataset.l))); bindQuests(el);
  };

  V.league = async function (el) {
    const l = await App.call('league'), n = l.table.length, B = App.BADGES, last = l.last;
    const got = l.badges.filter(b => b.got).length;
    el.innerHTML = '<section class="lg-top"><div class="lg-t">' + l.tiers.map((x, i) => '<div class="' + (i === l.tier ? 'on' : i > l.tier ? 'off' : '') + '"><span aria-hidden="true">' + TIER[i] + '</span><small>' + esc(x) + '</small></div>').join('') + '</div><h1>' + esc(l.name) + ' liga</h1><p>' + (l.up ? 'Birinchi ' + l.up + ' kishi keyingi ligaga chiqadi. ' : 'Siz eng yuqori ligadasiz! ') + 'Hafta tugashiga ' + l.daysLeft + ' kun.</p></section>' +
      (last && last.xp > 0 ? '<div class="notice" style="margin-bottom:14px">O‘tgan hafta: ' + esc(l.tiers[last.tier]) + ' liga, ' + last.place + '-o‘rin, ' + last.xp + ' ball.' + (l.tier > last.tier ? ' <b>Siz yuqori ligaga chiqdingiz!</b>' : '') + '</div>' : '') +
      '<div class="path-cols"><section><div class="seg" role="tablist"><button role="tab" data-v="week">Bu hafta</button><button role="tab" data-v="all">Umumiy reyting</button></div><div data-p="all"><p class="small muted" style="margin-top:10px">' + gapText(l.all) + '</p><ol class="bt-list" style="margin-top:10px">' + rows(l.all) + '</ol></div><div data-p="week"><ol class="bt-list" style="margin-top:12px">' + l.table.map((r, i) => (l.up && i === l.up ? '<li class="lg-line">↑ keyingi liga</li>' : '') + (l.down && i === n - l.down ? '<li class="lg-line">↓ pastki liga</li>' : '') + '<li class="' + (r.me ? 'me' : '') + '"><b class="num">' + (r.xp ? ['🥇', '🥈', '🥉'][i] || r.place : r.place) + '</b><span class="grow">' + esc(r.name) + (r.me ? ' (siz)' : '') + '</span><span class="num">' + r.xp + ' ball</span></li>').join('') + '</ol>' + (n < 3 ? '<p class="small muted" style="margin-top:10px">Ligangiz hozircha kichik. Do‘stingizni battle’ga chaqiring, u ham shu yerda paydo bo‘ladi.</p>' : '') + '</div></section>' +
      '<aside><h2>Mukofotlarim: ' + got + '/' + l.badges.length + '</h2><ul class="awards two">' + l.badges.map(b => { const x = B[b.id]; return x ? '<li class="' + (b.got ? 'got' : '') + '"><span aria-hidden="true">' + x[0] + '</span><div><b>' + esc(x[1]) + '</b><small>' + esc(b.got ? 'Olindi' : x[2]) + '</small></div></li>' : ''; }).join('') + '</ul></aside></div>';
    const tab = (v) => { $$('[data-v]', el).forEach(b => b.setAttribute('aria-selected', b.dataset.v === v)); $$('[data-p]', el).forEach(x => { x.hidden = x.dataset.p !== v; }); }; $$('[data-v]', el).forEach(b => b.onclick = () => tab(b.dataset.v)); tab(App.params && App.params.all ? 'all' : 'week');
  };
})();
