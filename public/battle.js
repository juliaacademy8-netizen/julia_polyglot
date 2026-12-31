/* Battle (free course): 7 questions against another real student. Server side: shared/free-battle.js. */
(function () {
  'use strict';
  const { esc, icon, $, $$ } = UI;
  const V = App.views;
  const invited = (v) => { try { if (v === null) localStorage.removeItem('jp.battle'); else return localStorage.getItem('jp.battle'); } catch (e) { /* storage blocked */ } return null; };
  const LABEL = { win: ['good', 'Yutdingiz'], lose: ['bad', 'Yutqazdingiz'], draw: ['info', 'Durang'], open: ['warn', 'Raqib kutilmoqda'] };
  const KIND = { en: 'Tarjimasini toping', uz: 'Inglizchasini toping', say: 'Eshiting va toping', gap: 'Bo‘sh joyni to‘ldiring' };

  App.battleCard = (news) => '<section class="battle-card"><span class="battle-ic" aria-hidden="true">⚔️</span><div class="grow"><h2>' + (news ? 'Chaqiruvingizga javob keldi!' : 'Battle: kim yutadi?') + '</h2><p>' + (news ? 'Kim yutganini ko‘ring.' : '7 ta savol, 1–2 daqiqa. Raqibingiz ham shu kursdan.') + '</p></div><button class="btn lg gold" data-battle="' + (news ? 'home' : 'start') + '">' + (news ? 'Natijani ko‘rish' : 'Raqib topish') + '</button></section>';
  App.bindBattleCard = (el) => $$('[data-battle]', el).forEach(b => b.onclick = () => App.go('battle', b.dataset.battle === 'start' ? { start: true } : {}));

  async function share(id) {
    const url = location.origin + '/?battle=' + encodeURIComponent(id), text = 'Ingliz tilidan battle’ga chaqiraman! 7 ta savol, meni yuta olasanmi?';
    if (navigator.share) { try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    window.open('https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text), '_blank', 'noopener');
  }

  V.battle = async function (el) {
    const start = App.params.start, topic = App.params.lesson; App.params = {};
    if (start) return play(el, null, topic);
    const h = await App.call('battleHome'), inv = invited();
    el.innerHTML = '<section class="path-top"><div class="grow"><h1>⚔️ Battle</h1><p>Bir xil 7 ta savol. To‘g‘ri javob 10 ball, tez javobga yana 5 ballgacha.</p><div class="row"><button class="btn lg gold" id="bgo">' + (inv ? 'Chaqiruvni qabul qilish' : 'Raqib topish') + '</button></div></div>' +
      '<dl class="path-nums"><div><dt>G‘alaba</dt><dd>' + h.wins + '</dd></div><div><dt>Battle</dt><dd>' + h.games + '</dd></div></dl></section>' +
      '<div class="grid-2"><section class="card stack-sm"><h2>Hafta jadvali</h2>' + (h.table.length ? '<ol class="bt-list">' + h.table.map(r => '<li class="' + (r.me ? 'me' : '') + '"><b class="num">' + (['🥇', '🥈', '🥉'][r.place - 1] || r.place) + '</b><span class="grow">' + esc(r.name) + (r.me ? ' (siz)' : '') + '</span><span class="small num">' + r.wins + ' g‘alaba · ' + r.points + ' ball</span></li>').join('') + '</ol><p class="tiny muted">Jadval har dushanba yangilanadi.</p>' : '<p class="muted">Bu hafta hali battle bo‘lmadi. Birinchi bo‘ling!</p>') + '</section>' +
      '<section class="card stack-sm"><h2>Mening battle’larim</h2>' + (h.mine.length ? '<ul class="bt-list">' + h.mine.map(b => '<li class="' + (b.isNew ? 'me' : '') + '"><span class="grow">' + (b.rival ? esc(b.rival.name) + ' <span class="num">' + b.score + ' : ' + b.rival.score + '</span>' : 'Sizning natijangiz: <span class="num">' + b.score + '</span>') + '</span><span class="pill ' + LABEL[b.state][0] + '">' + LABEL[b.state][1] + '</span>' + (b.state === 'open' ? '<button class="btn sm" data-share="' + esc(b.id) + '">Do‘stni chaqirish</button>' : '') + '</li>').join('') + '</ul>' : '<p class="muted">Battle’laringiz shu yerda ko‘rinadi.</p>') + '</section></div>';
    $('#bgo').onclick = () => play(el, inv);
    $$('[data-share]', el).forEach(b => b.onclick = () => share(b.dataset.share));
    if (h.news) App.call('battleSeen').catch(() => {});
  };

  async function play(el, id, topic) {
    el.innerHTML = '<div class="empty"><span class="spinner"></span><p>Raqib qidirilmoqda…</p></div>';
    let b;
    try { b = await App.call('battleStart', id ? { id } : topic ? { lesson: topic } : {}); } catch (e) { invited(null); UI.toast(e.message, true); return App.go('battle'); }
    invited(null);
    if (!App.path) App.path = await App.call('freePath').catch(() => null);
    const me = App.me.name.split(' ')[0], r = b.rival;
    el.innerHTML = '<div class="vs"><div><span class="vs-a">' + esc(me[0]) + '</span><b>' + esc(me) + '</b></div><strong>VS</strong><div><span class="vs-a r">' + esc(r ? r.name[0] : '?') + '</span><b>' + esc(r ? r.name : 'Raqib kutilmoqda') + '</b></div>' +
      (topic ? '<p><b>Mavzu: ' + esc(((App.path && App.path.lessons.find(l => l.n === topic)) || {}).title || topic + '-dars') + '</b></p>' : '') + '<p>' + (r ? 'Raqibingiz bu savollarga oldinroq javob bergan. Endi navbat sizda!' : 'Hozir bo‘sh raqib yo‘q. Siz birinchi o‘ynaysiz, keyin boshqa o‘quvchi yoki do‘stingiz javob beradi.') + '</p><button class="btn lg gold" id="bs">Boshladik!</button></div>';
    $('#bs').onclick = () => { App.sfx('go'); App.music(true); round(el, b, me, topic); };
  }

  function round(el, b, me, topic) {
    const picks = [], marks = []; let i = 0, raf = 0;
    const dots = (ms, n) => b.qs.map((q, k) => '<i class="' + (k < n && ms[k] ? (ms[k].ok ? 'ok' : 'no') : '') + '"></i>').join('');
    const count = (ms, n) => ms.slice(0, n).filter(m => m.ok).length;
    function next() {
      if (!el.isConnected) return; if (i >= b.qs.length) return finish();
      const q = b.qs[i], r = b.rival; let done = false;
      el.innerHTML = '<div class="bt"><div class="bt-row"><b>' + esc(me) + '</b><span class="dots">' + dots(marks, i) + '</span><b class="num">' + count(marks, i) + '</b></div>' +
        (r ? '<div class="bt-row"><b>' + esc(r.name) + '</b><span class="dots">' + dots(r.marks, i) + '</span><b class="num">' + count(r.marks, i) + '</b></div>' : '') +
        '<div class="bt-time" aria-hidden="true"><i id="bt-t"></i></div><p class="small muted" style="text-align:center">' + (i + 1) + '/' + b.qs.length + ' · ' + KIND[q.kind] + ' ' + App.soundBtn() + '</p>' +
        (q.kind === 'say' ? '<div style="text-align:center"><button class="btn primary lg" id="bsay">' + icon('sound') + 'Eshitish</button></div>' : '<div class="g-q">' + esc(q.q) + '</div>') +
        '<div class="g-opts bt-opts">' + q.o.map((o, k) => '<button class="g-opt" data-k="' + k + '">' + esc(o) + '</button>').join('') + '</div><div class="feedback" id="fb" aria-live="polite"></div></div>';
      if (q.kind === 'say') { $('#bsay').onclick = () => UI.speak(q.q); UI.speak(q.q); }
      const t0 = performance.now(), bar = $('#bt-t');
      const answer = (btn) => {
        if (done) return; done = true; cancelAnimationFrame(raf);
        const pick = btn ? q.o[btn.dataset.k] : null, ms = Math.round(performance.now() - t0), ok = pick === q.a;
        picks.push({ p: pick, ms }); marks.push({ ok, ms }); if (!ok && navigator.vibrate) navigator.vibrate(100);
        $$('.g-opt', el).forEach(x => { x.disabled = true; if (q.o[x.dataset.k] === q.a) x.classList.add('right'); else if (x === btn) x.classList.add('wrong'); });
        App.good(ok, ok ? btn : btn || $('#fb'));
        const rm = r && r.marks[i];
        $('#fb').className = 'feedback ' + (ok ? 'ok' : 'no'); $('#fb').textContent = (ok ? 'To‘g‘ri!' : btn ? 'Xato.' : 'Vaqt tugadi.') + (rm ? ' ' + r.name + (rm.ok ? ' ham topgan.' : ' topolmagan.') : '');
        if (rm && !ok && rm.ok) $('#fb').textContent = (btn ? 'Xato. ' : 'Vaqt tugadi. ') + r.name + ' topgan.';
        if (rm && !ok && !rm.ok) $('#fb').textContent = (btn ? 'Xato. ' : 'Vaqt tugadi. ') + r.name + ' ham topolmagan.';
        i++; setTimeout(next, ok ? 1000 : 1900);
      };
      $$('.g-opt', el).forEach(x => x.onclick = () => answer(x));
      const tick = (now) => { if (!bar.isConnected) return; const k = Math.min(1, (now - t0) / b.limit); bar.style.transform = 'scaleX(' + (1 - k) + ')'; if (k >= 1) return answer(null); raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    }
    async function finish() {
      App.music(false); UI.hush(); el.innerHTML = '<div class="empty"><span class="spinner"></span><p>Natija hisoblanmoqda…</p></div>';
      let r; try { r = await App.call('battleFinish', { id: b.id, picks }); }
      catch (e) { el.innerHTML = '<div class="empty"><h3>Natija saqlanmadi</h3><p>' + esc(e.message) + '</p><button class="btn primary" id="retry">Qayta yuborish</button></div>'; $('#retry').onclick = finish; return; }
      const g = await App.freeGain().catch(() => null), T = { win: ['🏆', 'Siz yutdingiz!'], lose: ['💪', 'Bu safar raqib kuchliroq'], draw: ['🤝', 'Durang!'], open: ['📣', 'Chaqiruv tayyor!'] }[r.state];
      el.innerHTML = '<div class="vs done"><div class="vs-e" aria-hidden="true">' + T[0] + '</div><h1>' + T[1] + '</h1><p class="vs-s num">' + r.me.score + (r.rival ? ' : ' + r.rival.score : ' ball') + '</p>' +
        '<p>' + r.me.right + '/' + b.qs.length + ' to‘g‘ri' + (r.rival ? ' · ' + esc(r.rival.name) + ': ' + r.rival.right + '/' + b.qs.length : '') + (g && g.xp > 0 ? '<br>⭐ +' + g.xp + ' ball' : '') + '</p>' +
        (r.state === 'open' ? '<p>Boshqa o‘quvchi javob bersa, natija shu bo‘limda chiqadi. Kutmasdan do‘stingizni chaqiring!</p>' : '') +
        '<div class="row" style="justify-content:center">' + (r.state === 'open' ? '<button class="btn lg gold" id="bshare">Do‘stni chaqirish</button>' : '') + '<button class="btn lg ' + (r.state === 'open' ? 'clear' : 'gold') + '" id="bagain">Yana battle</button><button class="btn lg clear" id="bback">Jadvalni ko‘rish</button></div></div>';
      $('#bagain').onclick = () => play(el, null, topic); $('#bback').onclick = () => App.go('battle');
      if ($('#bshare')) $('#bshare').onclick = () => share(r.id);
      const bd = (g && g.badges) || []; if (r.state !== 'win' && !bd.length) App.sfx(r.state === 'lose' ? 'no' : 'ok');
      if (r.state === 'win' || bd.length) UI.celebrate({ emoji: bd.length ? bd[0][0] : '🏆', title: r.state === 'win' ? 'Siz yutdingiz!' : 'Yangi mukofot!', score: r.rival ? r.me.score + ' : ' + r.rival.score : '', lines: bd.map(x => 'Yangi mukofot: ' + x[0] + ' ' + x[1]), button: 'Davom etish' });
    }
    next();
  }
})();
