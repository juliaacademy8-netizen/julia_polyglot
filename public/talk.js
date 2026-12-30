/* The student app, speaking part: Mrs Julia's questions (her own videos or voice, free), dialogues in 3 rounds,
 * the 60-45-30 talk with a voice diary, and the free talk with Mrs Julia AI (only when the server has an AI key).
 * Teacher page "Ilova": who practises, and recording the question videos. Server side: shared/practice.js. */
(function () {
  'use strict';
  const { esc, icon, $, $$ } = UI;
  const V = App.views, FACE = '/author/julia-round.png';
  const FEEL = ['😰', '😟', '😐', '🙂', '😎'], FEEL_T = ['Juda qo‘rqaman', 'Hayajondaman', 'O‘rtacha', 'Yaxshi', 'Bemalol gapiraman'];
  const speakTime = (s) => 900 + String(s).length * 75;
  const min = (sec) => sec < 60 ? sec + ' soniya' : Math.floor(sec / 60) + ' daqiqa';

  V.talk = async function (el) {
    const d = await App.call('talks'), first = d.voices[0], last = d.voices[d.voices.length - 1];
    el.innerHTML = '<section class="jl-top"><img src="' + FACE + '" alt="Mrs Julia" width="104" height="104"><div class="grow"><h1>Mrs Julia bilan gapiring</h1><p>Uyalmang, bu yerda sizni hech kim eshitmaydi. Jami gapirdingiz: <b class="num">' + min(d.sec) + '</b></p><div class="row">' +
      (d.lessons.some(l => l.ask) ? '<button class="btn lg gold" id="jask">Savol-javobni boshlash</button>' : '') + (d.julia.on ? '<button class="btn lg clear" id="jai">Erkin suhbat (AI)</button>' : '') + '</div></div></section>' +
      (first && last !== first ? '<section class="ba"><h2>O‘sishingizni eshiting</h2><div class="ba-g">' + [[first, 'Birinchi ovozim'], [last, 'Hozirgi ovozim']].map(x => '<div><b>' + x[1] + '</b><small class="muted">' + esc(UI.fmtDate(x[0].at)) + (x[0].after ? ' · ' + FEEL[x[0].after - 1] : '') + '</small><audio controls preload="none" src="' + esc(x[0].url) + '"></audio></div>').join('') + '</div></section>' : '') +
      '<h2 style="margin:22px 0 10px">Darslar bo‘yicha</h2><div class="stack">' + d.lessons.map(l => '<section class="tl" id="tl-' + l.n + '"><h3>' + l.n + '. ' + esc(l.title) + '</h3><div class="tl-g">' +
        (l.ask ? '<button data-ask="' + l.n + '"><span aria-hidden="true">👩‍🏫</span><b>Savol-javob</b><small>Mrs Julia ' + l.ask + ' ta savol beradi</small></button>' : '') +
        (l.talk ? '<button data-dlg="' + l.n + '"><span aria-hidden="true">🎭</span><b>Dialog</b><small>' + (l.round >= 3 ? 'Yoddan aytdingiz ✓' : (l.round + 1) + '-bosqich / 3') + '</small><i class="rounds" aria-hidden="true">' + [1, 2, 3].map(r => '<em class="' + (r <= l.round ? 'on' : '') + '"></em>').join('') + '</i></button>' : '') +
        (l.drills.fast ? '<button data-fast="' + l.n + '"><span aria-hidden="true">⚡</span><b>Tez o‘qish</b><small>' + (l.bestFast ? 'Rekord: daqiqada ' + l.bestFast + ' so‘z' : 'Ovoz chiqarib, 3 tezlikda') + '</small></button>' : '') + (l.drills.twist.length ? '<button data-tw="' + l.n + '"><span aria-hidden="true">👅</span><b>Tez aytish</b><small>' + (l.bestTwist ? 'Rekord: ' + l.bestTwist + ' soniya' : 'Talaffuz uchun') + '</small></button>' : '') +
        (l.speech ? '<button data-sp="' + l.n + '"><span aria-hidden="true">⏱️</span><b>1 daqiqa gapiraman</b><small>' + (l.voice ? 'Ovozingiz saqlangan ✓' : '60, 45, 30 soniya') + '</small></button>' : '') + '</div></section>').join('') + '</div>' + (d.lessons.length ? '' : '<div class="empty"><h3>Gapirish mashqlari darslar bilan ochiladi</h3></div>');
    const L = (n) => d.lessons.find(l => l.n === Number(n)), cur = d.lessons.filter(l => l.ask).pop();
    if ($('#jask')) $('#jask').onclick = () => interview(cur.n); if ($('#jai')) $('#jai').onclick = () => chat(cur ? cur.n : 0, d.julia);
    $$('[data-ask]', el).forEach(b => b.onclick = () => interview(L(b.dataset.ask).n)); $$('[data-dlg]', el).forEach(b => b.onclick = () => dialogue(L(b.dataset.dlg))); $$('[data-fast]', el).forEach(b => b.onclick = () => fast(L(b.dataset.fast))); $$('[data-tw]', el).forEach(b => b.onclick = () => twist(L(b.dataset.tw))); $$('[data-sp]', el).forEach(b => b.onclick = () => speech(L(b.dataset.sp)));
    const at = App.params && App.params.lesson && $('#tl-' + App.params.lesson); if (at) { at.classList.add('here'); at.scrollIntoView({ block: 'center' }); }
  };

  async function endScreen(p, r, title, text, again) {
    const g = await App.freeGain().catch(() => null), bd = (g && g.badges) || []; p.bar(1); p.el.classList.add('over'); App.sfx('win');
    p.mid.innerHTML = '<div class="play-end"><span class="play-e" aria-hidden="true">🎉</span><h1>' + esc(title) + '</h1><p>' + esc(text) + '</p><div class="chips2">' + (r.xp ? '<span>⚡ +' + r.xp + ' ball</span>' : '') + (r.chest ? '<span>🎁 Kunlik sovg‘a: +20</span>' : '') + bd.map(b => '<span>' + b[0] + ' ' + esc(b[1]) + '</span>').join('') + '</div>' + (again ? '<button class="btn" data-more>' + esc(again[0]) + '</button>' : '') + '</div>';
    if (again) $('[data-more]', p.mid).onclick = () => { p.close(); again[1](); }; p.next('Tayyor', () => { p.close(); App.render(); });
  }
  const need = async () => { if (!App.path) App.path = await App.call('freePath').catch(() => null); };
  const send = async (p, fn, args, then) => { p.noFoot(); p.mid.innerHTML = '<div class="empty"><span class="spinner"></span><p>Saqlanmoqda…</p></div>'; try { const r = await App.call(fn, args); await then(r); } catch (e) { p.mid.innerHTML = '<div class="empty"><h3>Saqlanmadi</h3><p>' + esc(e.message) + '</p></div>'; p.next('Qayta yuborish', () => send(p, fn, args, then)); } };

  /* ---------- dialogue: read it, say it half hidden, say it by heart ---------- */
  const hide = (s, round) => round === 1 ? s : s.split(' ').map((w, i) => round === 2 ? (i % 2 ? w.replace(/[A-Za-z’']+/, m => m.length > 1 ? m[0] + '_'.repeat(Math.min(6, m.length - 1)) : m) : w) : (i === 0 ? w : '')).join(' ').trim() + (round === 3 && s.includes(' ') ? ' …' : '');
  async function dialogue(l) {
    await need(); const round = Math.min(3, l.round + 1), p = App.player(() => App.render()), T = l.talk, lines = T.lines; let i = 0, said = 0, sec = 0, mine = lines.filter(x => x.who === T.you).length;
    p.bar(0); p.mid.innerHTML = '<div class="play-end"><span class="play-e" aria-hidden="true">🎭</span><h1>' + round + '-bosqich: ' + ['o‘qib ayting', 'yarmi yashirin', 'yoddan ayting'][round - 1] + '</h1><p>' + esc(T.intro) + '</p><p class="who"><b class="red">Qizil</b> gaplarni Mrs Julia aytadi, <b class="blue">ko‘k</b> gaplarni siz aytasiz.</p></div>'; p.next('Boshladik', start);
    function start() { p.noFoot(); p.mid.innerHTML = '<div class="dlg" aria-live="polite"></div>'; step(); }
    function bubble(x, txt, me) { const b = document.createElement('div'); b.className = 'bub two' + (me ? ' me' : ''); b.innerHTML = '<small>' + (me ? 'Siz' : 'Mrs Julia') + (/^(julia|siz)$/i.test(x.who) ? '' : ' · ' + esc(x.who)) + '</small><p>' + esc(txt) + '</p>'; $('.dlg', p.mid).appendChild(b); b.scrollIntoView({ block: 'end', behavior: 'smooth' }); return b; }
    function step() {
      if (!p.alive) return; if (i >= lines.length) return send(p, 'talkDone', { n: l.n, round, said, sec }, r => endScreen(p, r, r.pass ? 'Suhbat tugadi!' : 'Yana bir urinib ko‘ring', r.pass ? said + '/' + mine + ' gapingiz tushunarli chiqdi.' : 'Gaplarning yarmini aytsangiz, keyingi bosqich ochiladi.', r.pass && round < 3 ? [(round + 1) + '-bosqichga o‘tish', () => dialogue(Object.assign({}, l, { round }))] : ['Qayta o‘ynash', () => dialogue(l)]));
      p.bar(i / lines.length); const x = lines[i];
      if (x.who !== T.you) { const b = bubble(x, x.text); UI.speak(x.text); b.onclick = () => UI.speak(x.text); i++; return setTimeout(step, i >= lines.length || lines[i].who !== T.you ? speakTime(x.text) : 350); }
      const b = bubble(x, hide(x.text, round), true), box = document.createElement('div'); box.className = 'say'; $('.dlg', p.mid).appendChild(box);
      if (round > 1) { const s = document.createElement('button'); s.className = 'btn sm'; s.textContent = 'Ko‘rsatish'; if (x.uz) b.insertAdjacentHTML('beforeend', '<em class="cue">' + esc(x.uz) + '</em>'); b.appendChild(s); s.onclick = () => { $('p', b).textContent = x.text; s.remove(); }; }
      App.sayBox(box, x.text, r => { sec += r.sec; if (r.ok) said++; App.good(r.ok, b); box.remove(); $('p', b).textContent = x.text; const s = $('button', b), cu = $('.cue', b); if (s) s.remove(); if (cu) cu.remove(); b.classList.add(r.ok ? 'ok' : 'no'); i++; setTimeout(step, 450); });
      setTimeout(() => box.scrollIntoView({ block: 'end', behavior: 'smooth' }), 60);
    }
  }

  /* ---------- 60-45-30: the same story three times, each time shorter; the third one is saved ---------- */
  const FRAME = '<div class="frame"><p><small>Boshlanishi</small>Hello! My name is … and today I want to talk about …</p><p><small>Oxiri</small>Thank you, everyone, for your attention!</p></div>';
  const feel = (host, q, then) => { host.innerHTML = '<h1>' + esc(q) + '</h1><div class="feel">' + FEEL.map((x, i) => '<button data-f="' + (i + 1) + '"><span aria-hidden="true">' + x + '</span><small>' + FEEL_T[i] + '</small></button>').join('') + '</div>'; $$('[data-f]', host).forEach(b => b.onclick = () => then(Number(b.dataset.f))); };
  async function speech(l) {
    await need(); const p = App.player(() => App.render()), T = [60, 45, 30]; let before = 0, k = 0, total = 0;
    p.bar(0); feel(p.mid, 'Hozir inglizcha gapirishga tayyormisiz?', v => { before = v; plan(); });
    const prompt = '<p class="sp-p">' + esc(l.speech.replace(/^[^:]{0,60}1 daqiqa gapiring:\s*/, '')) + '</p>';
    function plan() { p.bar(.15); p.mid.innerHTML = '<h1>Nima haqida gapirasiz?</h1>' + prompt + (l.model ? '<details class="sp-m"><summary>Namunani ko‘rish</summary><p>' + esc(l.model) + '</p><button class="btn sm" data-m>' + icon('sound') + 'Eshitish</button></details>' : '') + FRAME + '<p class="small muted">Bitta hikoyani 3 marta aytasiz. Har safar vaqt qisqaradi, nutqingiz esa ravonlashadi.</p>'; if ($('[data-m]', p.mid)) $('[data-m]', p.mid).onclick = () => UI.speak(l.model); p.next('Tayyorman', round); }
    async function round() {
      UI.hush(); p.noFoot(); p.bar(.25 + k * .22); let rec = null;
      p.mid.innerHTML = '<h1>' + (k + 1) + '-urinish: ' + T[k] + ' soniya</h1>' + prompt + FRAME + '<div class="ring"><b class="num">' + T[k] + '</b></div><p class="small muted" role="status">' + ['Shoshilmang. Xato qilsangiz ham to‘xtamang.', 'O‘sha hikoya, endi tezroq.', 'Oxirgisi! Shu ovozingiz saqlanadi.'][k] + '</p>';
      const ring = $('.ring', p.mid), num = $('b', ring), show = (s) => { num.textContent = Math.max(0, Math.ceil(T[k] - s)); ring.style.setProperty('--k', Math.min(1, s / T[k])); };
      try { rec = await App.record(T[k], show); } catch (e) { p.mid.insertAdjacentHTML('beforeend', '<p class="feedback no">' + esc(e.message) + '</p>'); return p.next('Qayta urinish', round); }
      p.next('Tugatdim', () => rec.stop()); const v = await rec.done; if (!p.alive) return; total += v.sec;
      if (v.sec < 8) { p.mid.innerHTML = '<div class="play-end"><span class="play-e">🙂</span><h1>Juda qisqa bo‘ldi</h1><p>Bitta gap bo‘lsa ham ayting: I am … . I like … .</p></div>'; return p.next('Yana bir marta', round); }
      k++; if (k < 3) { p.mid.innerHTML = '<div class="play-end"><span class="play-e" aria-hidden="true">👏</span><h1>Zo‘r!</h1><p>Endi shu hikoyani ' + T[k] + ' soniyada ayting.</p></div>'; return p.next('Davom etish', round); }
      p.noFoot(); feel(p.mid, 'Endi o‘zingizni qanday his qilyapsiz?', after => save(v, after));
    }
    async function save(v, after) {
      p.noFoot(); p.mid.innerHTML = '<div class="empty"><span class="spinner"></span><p>Ovozingiz saqlanmoqda…</p></div>';
      try {
        const up = await Platform.upload(new File([v.blob], 'ovoz.' + App.ext(v.blob), { type: v.blob.type })), r = await App.call('voiceAdd', { n: l.n, url: up.url, sec: v.sec, total, before, after });
        await endScreen(p, r, 'Ovozingiz saqlandi!', after > before ? 'Ishonchingiz oshdi: ' + FEEL[before - 1] + ' → ' + FEEL[after - 1] : r.voices.length > 1 ? 'Birinchi ovozingiz bilan solishtirib ko‘ring.' : 'Bu sizning birinchi ovozingiz. Kurs oxirida qayta eshitasiz!');
      } catch (e) { p.mid.innerHTML = '<div class="empty"><h3>Saqlanmadi</h3><p>' + esc(e.message) + '</p></div>'; p.next('Qayta yuborish', () => save(v, after)); }
    }
  }

  /* ---------- speed reading: the words light up faster and faster, then the student reads against the clock ---------- */
  async function fast(l) {
    await need(); const p = App.player(() => App.render()), F = l.drills.fast, words = F.text.split(/\s+/), S = [[80, 'Sekin'], [110, 'O‘rtacha'], [140, 'Tez']]; let k = 0;
    const text = () => '<p class="fast">' + words.map(w => '<span>' + esc(w) + '</span>').join(' ') + '</p>';
    p.bar(0); p.mid.innerHTML = '<h1>⚡ ' + esc(F.title) + '</h1>' + text() + '<button class="btn sm" data-m style="align-self:center">' + icon('sound') + 'Avval eshitish</button><p class="small muted">So‘zlar yonib boradi, siz ular bilan birga ovoz chiqarib o‘qiysiz. Har safar tezroq!</p>'; $('[data-m]', p.mid).onclick = () => UI.speak(F.text); p.next('Boshladik', run);
    function run() {
      UI.hush(); p.noFoot(); p.bar((k + 1) / 5); p.mid.innerHTML = '<h1>' + S[k][1] + ' tezlik</h1>' + text(); const sp = $$('.fast span', p.mid); let i = -3; const pre = document.createElement('b'); pre.className = 'arena-c num'; p.mid.prepend(pre);
      const step = () => { if (!pre.isConnected && i < 0) return; if (!p.alive || !sp[0].isConnected) return; if (i < 0) { pre.textContent = -i; App.sfx('tick'); i++; return setTimeout(step, 700); } pre.remove(); if (i) { sp[i - 1].className = 'was'; } if (i >= sp.length) { App.sfx('ok'); k++; return k < 3 ? p.next(S[k][1] + ' tezlikda o‘qish', run) : p.next('Endi vaqtga qarshi!', race); } sp[i].className = 'now'; if (i % 8 === 0) sp[i].scrollIntoView({ block: 'center', behavior: 'smooth' }); i++; setTimeout(step, 60000 / S[k][0] * (/[.!?,]$/.test(words[i - 1]) ? 1.35 : 1)); }; step();
    }
    function race() { p.bar(.85); p.mid.innerHTML = '<h1>Vaqtga qarshi</h1><p class="small muted">Boshlash tugmasini bosing, matnni ovoz chiqarib o‘qing va oxirida «Tugatdim»ni bosing.</p>' + text() + '<b class="arena-c num">0</b>'; p.next('Boshlash', () => { const t0 = Date.now(), c = $('.arena-c', p.mid); App.sfx('go'); const iv = setInterval(() => { if (!c.isConnected) return clearInterval(iv); c.textContent = Math.floor((Date.now() - t0) / 1000); }, 250); p.next('Tugatdim', () => { clearInterval(iv); done((Date.now() - t0) / 1000); }); }); }
    async function done(sec) { p.noFoot(); let r; try { r = await App.call('drillDone', { n: l.n, kind: 'fast', sec }); } catch (e) { UI.toast(e.message, true); return race(); } await endScreen(p, r, 'Daqiqada ' + r.val + ' so‘z!', r.better ? 'Bu sizning yangi rekordingiz!' : r.best > r.val ? 'Rekordingiz: ' + r.best + ' so‘z.' : 'Keyingi safar shu natijani yangilang.', ['Yana bir marta', () => fast(Object.assign({}, l, { bestFast: r.best }))]); }
  }
  /* ---------- tongue twisters: slowly, normally, fast ---------- */
  async function twist(l) {
    await need(); const p = App.player(() => App.render()), T = l.drills.twist, R = [['🐢 Sekin, har bir tovushni aniq', .6], ['🚶 Oddiy tezlikda', .9], ['🚀 Iloji boricha tez', 1.1]]; let i = 0, k = 0, sec = 0, n = 0;
    const step = () => {
      if (!p.alive) return; if (i >= T.length) return n ? send(p, 'drillDone', { n: l.n, kind: 'twist', sec: Math.max(1, sec / n) }, r => endScreen(p, r, r.better ? 'Yangi rekord!' : 'Tilingiz charxlandi!', 'Eng tez natijangiz: ' + r.best + ' soniya.', ['Yana bir marta', () => twist(l)])) : (p.close(), UI.toast('Yana bir marta urinib ko‘ring. Sekin aytsangiz ham bo‘ladi.'));
      const x = T[i]; p.noFoot(); p.bar((i * 3 + k) / (T.length * 3)); p.mid.innerHTML = '<p class="play-t">' + R[k][0] + '</p><div class="play-w"><b>' + esc(x.en) + '</b>' + (x.uz ? '<span>' + esc(x.uz) + '</span>' : '') + '<button class="btn sm" data-m>' + icon('sound') + 'Eshitish</button></div><div class="say"></div>';
      const play = () => UI.speak(x.en, R[k][1]); $('[data-m]', p.mid).onclick = play; play();
      App.sayBox($('.say', p.mid), x.en, r => { App.good(r.ok, $('.play-w', p.mid)); if (r.ok && k === 2) { sec += Math.max(1, r.sec); n++; } if (++k > 2) { k = 0; i++; } setTimeout(step, 700); });
    }; step();
  }

  /* ---------- Mrs Julia on the screen ---------- */
  function face(host) {
    host.innerHTML = '<div class="jl"><video playsinline hidden></video><img src="' + FACE + '" alt="Mrs Julia"></div>'; const box = $('.jl', host), v = $('video', host), im = $('img', host); let tm = 0;
    const talk = (ms) => { clearTimeout(tm); box.classList.add('on'); tm = setTimeout(() => box.classList.remove('on'), ms); };
    return {
      // Her own short video if there is one (fetched whole: iPhones do not play it straight from /files), else her photo and voice.
      async ask(text, url) { v.hidden = true; im.hidden = false; if (url) try { const b = await (await fetch(url)).blob(); v.src = URL.createObjectURL(b); v.hidden = false; im.hidden = true; await v.play(); return; } catch (e) { v.hidden = true; im.hidden = false; } UI.speak(text); talk(speakTime(text)); },
      async sound(b64, text) { v.hidden = true; im.hidden = false; if (!b64) { UI.speak(text); return talk(speakTime(text)); } const a = App.juliaSound || (App.juliaSound = new Audio()); a.src = 'data:audio/mpeg;base64,' + b64; a.onended = () => box.classList.remove('on'); clearTimeout(tm); box.classList.add('on'); try { await a.play(); } catch (e) { UI.speak(text); talk(speakTime(text)); } },
      stop() { try { v.pause(); if (App.juliaSound) App.juliaSound.pause(); } catch (e) { /* nothing plays */ } UI.hush(); box.classList.remove('on'); }
    };
  }
  const WELL = ['Great!', 'Very good!', 'Nice!', 'Well done!', 'Wonderful!'];
  async function interview(n) {
    await need(); const p = App.player(() => App.render()); p.mid.innerHTML = '<div class="empty"><span class="spinner"></span></div>'; let d, i = 0, said = 0, sec = 0;
    try { d = await App.call('interview', { n }); } catch (e) { p.close(); return UI.toast(e.message, true); }
    p.mid.innerHTML = '<div data-face></div><div data-q></div>'; const f = face($('[data-face]', p.mid)), box = $('[data-q]', p.mid);
    p.bar(0); box.innerHTML = '<div class="play-end"><h1>' + esc(d.title) + '</h1><p>Mrs Julia ' + d.qs.length + ' ta savol beradi. O‘zingiz haqingizda, ovoz chiqarib javob bering.</p></div>'; p.next('Boshladik', step);
    function step() {
      if (!p.alive) return; if (i >= d.qs.length) return send(p, 'interviewDone', { n, said, sec }, r => endScreen(p, r, 'Suhbat uchun rahmat!', said + ' ta savolga inglizcha javob berdingiz.', ['Yana bir marta', () => interview(n)]));
      const q = d.qs[i]; p.noFoot(); p.bar(i / d.qs.length); box.innerHTML = '<div class="jq"><button class="jq-t">' + icon('sound') + '<b>' + esc(q.q) + '</b></button><details><summary>Tarjimasi</summary>' + esc(q.uz) + '</details></div><div class="say"></div>';
      $('.jq-t', box).onclick = () => f.ask(q.q, q.video); f.ask(q.q, q.video); const s = $('.say', box);
      s.addEventListener('click', e => { if (e.target.closest('.mic')) f.stop(); }, true);
      App.sayBox(s, '', r => { sec += r.sec; if (r.ok) said++; const w = WELL[i % WELL.length]; if (r.ok) f.sound('', w); s.innerHTML = (r.ok ? '<p class="feedback ok">' + w + '</p>' : '') + (r.text ? '<p class="bub me"><small>Siz</small>' + esc(r.text) + '</p>' : '') + '<button class="play-ex"><small>Mana bunday ham deyish mumkin</small>' + icon('sound') + '<span>' + esc(q.a) + '</span></button>'; $('.play-ex', s).onclick = () => { f.stop(); UI.speak(q.a); }; i++; p.next(i < d.qs.length ? 'Keyingi savol' : 'Tugatish', step); });
    }
  }

  /* ---------- free talk with Mrs Julia AI ---------- */
  const b64 = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
  async function chat(n, st) {
    await need(); const p = App.player(() => App.render()), hist = []; let left = st.left, busy = false, rec = null;
    p.bar(0, ''); p.mid.innerHTML = '<div data-face></div><p class="ai-n">Bu sun’iy intellekt. Julia ustozning o‘zi emas, xato qilishi mumkin.</p><div class="dlg" aria-live="polite"></div>';
    p.foot.innerHTML = '<div class="ai-f"><form><input class="i" placeholder="Yoki yozing…" maxlength="300" aria-label="Javobingiz"></form><button class="mic sm" aria-label="Bosing va gapiring">' + icon('mic') + '</button></div><p class="mic-l small" role="status"></p>';
    const f = face($('[data-face]', p.mid)), D = $('.dlg', p.mid), mic = $('.mic', p.foot), l = $('.mic-l', p.foot), inp = $('input', p.foot);
    const bub = (me, html) => { const b = document.createElement('div'); b.className = 'bub' + (me ? ' me' : ''); b.innerHTML = html; D.appendChild(b); b.scrollIntoView({ block: 'end', behavior: 'smooth' }); return b; };
    const idle = () => { l.textContent = left > 0 ? 'Bosing va gapiring. Bugun yana ' + left + ' ta javob.' : 'Bugungi suhbat tugadi. Ertaga davom etamiz!'; mic.disabled = left <= 0; };
    async function turn(a) {
      if (busy) return; busy = true; mic.disabled = true; l.textContent = 'Mrs Julia o‘ylayapti…'; const mine = a.text ? bub(true, '<p>' + esc(a.text) + '</p>') : null;
      try {
        const r = await App.call('juliaTurn', Object.assign({ n, history: hist }, a)); if (!p.alive) return; left = r.left;
        if (r.heard && !mine) bub(true, '<p>' + esc(r.heard) + '</p>'); if (r.heard) hist.push({ me: true, t: r.heard }); hist.push({ t: r.say });
        const b = bub(false, '<p>' + esc(r.say) + '</p>' + (r.fix ? '<p class="fix">✏️ ' + esc(r.fix) + '</p>' : '') + (r.uz ? '<details><summary>Tarjimasi</summary>' + esc(r.uz) + '</details>' : '')); $('p', b).onclick = () => f.sound(r.audio, r.say); f.sound(r.audio, r.say); idle();
      } catch (e) { if (mine) mine.remove(); l.textContent = e.message; if (a.text) inp.value = a.text; mic.disabled = left <= 0; } finally { busy = false; if (left > 0) mic.disabled = false; }
    }
    mic.onclick = async () => {
      if (rec) return rec.stop(); f.stop();
      try { rec = await App.record(20, s => { l.textContent = 'Eshityapman… ' + Math.floor(s) + ' s. Tugatsangiz, bosing.'; }); } catch (e) { l.textContent = e.message; return; }
      mic.classList.add('on'); const v = await rec.done; rec = null; mic.classList.remove('on'); if (!p.alive) return; if (v.sec < 1) return idle(); turn({ audio: await b64(v.blob), type: v.blob.type, sec: v.sec });
    };
    $('form', p.foot).onsubmit = (e) => { e.preventDefault(); const t = inp.value.trim(); if (!t || busy || left <= 0) return; inp.value = ''; f.stop(); turn({ text: t }); };
    if (left > 0) turn({}); else idle();
  }

  /* ---------- teacher: "Ilova" ---------- */
  V.appstats = async function (el) {
    const [rows, courses] = await Promise.all([App.call('practiceReport'), App.call('clips')]), act = rows.filter(r => r.days), quiet = act.filter(r => r.quiet >= 3);
    const all = courses.flatMap(c => c.lessons.flatMap(l => l.qs)), have = all.filter(q => q.video).length;
    el.innerHTML = App.head('O‘quvchilar ilovasi', 'Kim mashq qilyapti, kim gapiryapti, kimga yozish kerak.') +
      '<div class="kpis">' + App.kpi('O‘quvchilar', rows.length, act.length + ' tasi mashq qilgan') + App.kpi('Gapirildi', Math.round(rows.reduce((m, r) => m + r.minutes, 0)) + ' daq', 'hamma birga') + App.kpi('Jim qolganlar', quiet.length, '3 kundan beri kirmagan') + App.kpi('Mrs Julia videolari', have + '/' + all.length, 'savollar') + '</div>' +
      '<div class="tbl-wrap" style="margin:18px 0 28px"><table class="tbl"><thead><tr><th>O‘quvchi</th><th class="n">Hafta balli</th><th class="n">Yod so‘zlar</th><th class="n">Gapirdi</th><th>Ishonch</th><th>Oxirgi kirish</th><th>Birinchi va oxirgi ovozi</th></tr></thead><tbody>' + rows.slice(0, 200).map(r => '<tr><td>' + esc(r.name) + '<div class="tiny muted">' + esc(r.group) + '</div></td><td class="n num">' + r.week + '</td><td class="n num">' + r.known + '</td><td class="n num">' + r.minutes + ' daq</td><td>' + (r.confidence ? FEEL[r.confidence.from - 1] + ' → ' + FEEL[r.confidence.to - 1] : '—') + '</td><td>' + (r.quiet == null ? '<span class="faint">hali yo‘q</span>' : r.quiet === 0 ? 'bugun' : '<span class="' + (r.quiet >= 3 ? 'pill bad' : '') + '">' + r.quiet + ' kun oldin</span>') + '</td><td><div class="row">' + [r.first, r.last].filter(Boolean).map((v, i) => '<button class="btn sm" data-au="' + esc(v.url) + '">▶ ' + (i ? 'Oxirgi' : 'Birinchi') + '</button>').join('') + '</div></td></tr>').join('') + '</tbody></table></div>' +
      '<div id="arenaAdm"></div><h2>Mrs Julia savollari</h2><p class="muted" style="margin:4px 0 14px">Kameraga qarab savolni ayting, 3–6 soniya. O‘quvchi sizni ko‘radi va javob beradi. Video yo‘q joyda rasmingiz chiqadi va savolni telefon o‘qiydi.</p>' +
      courses.map((c, ci) => '<h3 style="margin:16px 0 8px">' + esc(c.name) + '</h3>' + c.lessons.map((l, li) => '<details class="voice-b"' + (ci === 0 && li === 0 ? ' open' : '') + '><summary><b>' + l.n + '. ' + esc(l.title) + '</b> <span class="muted num">' + l.qs.filter(q => q.video).length + '/' + l.qs.length + '</span></summary><div class="stack-sm">' + l.qs.map((q, qi) => '<div class="card voice-row"><div class="grow"><p class="voice-t">' + esc(q.q) + '</p><p class="tiny muted">' + esc(q.uz) + '</p></div><div class="row">' + (q.video ? '<span class="pill good">✓ Video bor</span>' : '') + '<button class="btn sm ' + (q.video ? '' : 'primary') + '" data-clip="' + ci + '.' + li + '.' + qi + '">' + (q.video ? 'Qayta olish' : 'Videoga olish') + '</button></div></div>').join('') + '</div></details>').join('')).join('');
    App.arenaAdmin($('#arenaAdm'));
    const au = new Audio(); $$('[data-au]', el).forEach(b => b.onclick = () => { au.src = b.dataset.au; au.play().catch(() => UI.toast('Bu ovozni ochib bo‘lmadi', true)); });
    $$('[data-clip]', el).forEach(b => b.onclick = () => { const [ci, li, qi] = b.dataset.clip.split('.'), c = courses[ci], l = c.lessons[li]; film(c, l, l.qs[qi], () => { b.textContent = 'Qayta olish'; b.classList.remove('primary'); if (!b.parentNode.querySelector('.pill')) b.insertAdjacentHTML('beforebegin', '<span class="pill good">✓ Video bor</span>'); }); });
  };
  function film(c, l, q, saved) {
    let cam = null, mr = null, blob = null; const off = () => { if (cam) cam.getTracks().forEach(x => x.stop()); cam = null; };
    const m = UI.modal({ title: q.q, sticky: true, foot: false, onClose: off, body: '<video playsinline muted class="film"></video><p class="small muted" role="status" style="margin:8px 0">Kamera ochilmoqda…</p><div class="row"><button class="btn danger" data-r hidden>● Yozish</button><button class="btn primary" data-s hidden>Saqlash</button><label class="btn">Tayyor video yuklash<input type="file" accept="video/*" hidden></label></div>' });
    const v = $('video', m.body), msg = $('p', m.body), r = $('[data-r]', m.body), s = $('[data-s]', m.body);
    const show = (b) => { blob = b; v.srcObject = null; v.src = URL.createObjectURL(b); v.muted = false; v.controls = true; s.hidden = false; r.textContent = 'Qayta yozish'; msg.textContent = 'Ko‘ring. Yoqsa, saqlang.'; };
    async function open() { try { cam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } }, audio: { echoCancellation: true, noiseSuppression: true } }); v.controls = false; v.muted = true; v.removeAttribute('src'); v.srcObject = cam; await v.play(); r.hidden = false; r.textContent = '● Yozish'; msg.textContent = '«' + q.q + '» deng. Eng ko‘pi 10 soniya.'; return true; } catch (e) { msg.textContent = 'Kamera ochilmadi. Ruxsat bering yoki tayyor video yuklang.'; return false; } }
    r.onclick = async () => {
      if (mr) return mr.stop(); s.hidden = true; if (!cam && !await open()) return; const ch = [], type = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'].find(x => MediaRecorder.isTypeSupported(x));
      mr = new MediaRecorder(cam, Object.assign({ videoBitsPerSecond: 700000, audioBitsPerSecond: 64000 }, type ? { mimeType: type } : {})); mr.ondataavailable = e => e.data.size && ch.push(e.data); const tm = setTimeout(() => mr && mr.stop(), 10000);
      mr.onstop = () => { clearTimeout(tm); const b = new Blob(ch, { type: (mr.mimeType || type || 'video/webm').split(';')[0] }); mr = null; off(); show(b); }; mr.start(); r.textContent = '■ To‘xtatish'; msg.textContent = 'Yozilyapti…';
    };
    $('input', m.body).onchange = (e) => { const f = e.target.files[0]; if (!f) return; if (f.size > 5e6) return UI.toast('Video 5 MB dan katta. Qisqaroq oling yoki shu yerda kamera bilan yozing.', true); off(); show(f); };
    s.onclick = () => UI.busy(s, async () => { const up = await Platform.upload(new File([blob], 'savol.' + (/mp4/.test(blob.type) ? 'mp4' : /quicktime/.test(blob.type) ? 'mov' : 'webm'), { type: blob.type })); await App.call('saveClip', { courseId: c.id, n: l.n, q: q.q, url: up.url }); UI.toast('Saqlandi. O‘quvchilar endi sizni ko‘radi.'); m.close(); saved(); });
    open();
  }
})();
