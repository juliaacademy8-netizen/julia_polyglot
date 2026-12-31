/* "Jonli o'yin": the whole course plays the same 10 questions at the same moment. Server side: shared/live-arena.js.
 * The phone counts by the server's clock and asks the server only when something changes. */
(function () {
  'use strict';
  const { esc, icon, $, $$ } = UI;
  const V = App.views, MEDAL = ['🥇', '🥈', '🥉'], KIND = { en: 'Tarjimasini toping', uz: 'Inglizchasini toping', say: 'Eshiting va toping', gap: 'Bo‘sh joyni to‘ldiring' };
  const pad = (n) => String(n).padStart(2, '0');
  const count = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600); return h >= 24 ? Math.floor(h / 24) + ' kun ' + (h % 24) + ' soat' : (h ? h + ':' : '') + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60); };
  const DAY = ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'];
  App.arenaWhen = (iso) => { const d = new Date(Date.parse(iso) + 5 * 3600e3), n = new Date(Date.now() + 5 * 3600e3), k = Math.floor(d / 864e5) - Math.floor(n / 864e5), t = pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()); return (k === 0 ? 'Bugun ' : k === 1 ? 'Ertaga ' : DAY[d.getUTCDay()].replace(/^./, c => c.toUpperCase()) + ' ') + t; };
  let clock = 0;
  const who = (e) => e.count ? e.count + ' kishi yozildi' : 'Birinchi bo‘lib yoziling';
  App.arenaCard = (e) => !e ? '' : '<section class="arena"><span class="arena-e" aria-hidden="true">🎪</span><div class="grow"><h2>Jonli o‘yin: ' + App.arenaWhen(e.at).toLowerCase() + '</h2><p>' + (e.live ? 'Hozir o‘ynalyapti!' : '<b class="num" data-cd="' + esc(e.at) + '"></b> qoldi. ' + who(e) + '.') + '</p></div><button class="btn lg gold" data-arena="' + (e.open || e.live ? 'in' : e.signed ? 'see' : 'sign') + '" data-id="' + esc(e.id) + '">' + (e.open || e.live ? 'Kirish' : e.signed ? 'Yozilgansiz ✓' : 'Qatnashaman') + '</button></section>';
  App.bindArena = function (el, e) {
    if (!e) return; const skew = Date.parse(e.now) - Date.now(); clearInterval(clock);
    const tick = () => { const b = el.querySelector('[data-cd]'); if (!b || !b.isConnected) return clearInterval(clock); const left = Date.parse(e.at) - Date.now() - skew; b.textContent = count(left); if (!e.open && left < 10 * 60e3) { clearInterval(clock); App.render(); } }; tick(); clock = setInterval(tick, 1000);
    $$('[data-arena]', el).forEach(b => b.onclick = () => b.dataset.arena === 'in' ? App.arena(b.dataset.id) : b.dataset.arena === 'see' ? App.go('live') : UI.busy(b, async () => { const x = await App.call('arenaSign', { id: b.dataset.id }); App.sfx('go'); App.burst(b, '🎉⭐'); UI.toast('Yozildingiz! ' + App.arenaWhen(x.at) + ' da shu yerga kiring.'); setTimeout(() => App.render(), 700); }));
  };
  const row = (r) => '<li class="' + (r.me ? 'me' : '') + '"><b class="num">' + (r.pts && MEDAL[r.place - 1] || r.place) + '</b><span class="grow">' + esc(r.name) + (r.me ? ' (siz)' : '') + '</span><span class="num">' + r.pts + '</span></li>';

  V.live = async function (el) {
    const h = await App.call('arenaHome'), e = h.next;
    el.innerHTML = (e ? App.arenaCard(e) : '<div class="empty"><h3>Hozircha jonli o‘yin belgilanmagan</h3></div>') +
      '<div class="grid-2"><section class="card stack-sm"><h2>Qanday o‘ynaladi?</h2><ol class="how"><li>Oldindan <b>Qatnashaman</b> tugmasini bosing.</li><li>Boshlanishidan 10 daqiqa oldin shu yerga kiring.</li><li>Hammaga bir vaqtda bir xil 10 ta savol chiqadi. To‘g‘ri va tez javob ko‘proq ochko beradi.</li><li>1-o‘rin +50, 2-o‘rin +35, 3-o‘rin +25 ball. Har bir qatnashchi ham ball oladi.</li></ol>' + (e && e.count ? '<p class="small muted">Yozilganlar: ' + e.names.map(esc).join(', ') + (e.count > e.names.length ? ' va yana ' + (e.count - e.names.length) + ' kishi' : '') + '</p>' : '') + (e && e.signed && !e.open && !e.live ? '<button class="btn sm" id="aoff">Bu safar qatnashmayman</button>' : '') + '</section>' +
      '<section class="card stack-sm"><h2>Oxirgi o‘yinlar</h2>' + (h.last.length ? h.last.map(x => '<div><b>' + esc(App.fmtTash(x.at)) + '</b> <span class="small muted">' + x.players + ' o‘yinchi' + (x.mine ? ' · siz +' + x.mine.xp + ' ball' : '') + '</span><ol class="bt-list">' + x.top.map(row).join('') + '</ol></div>').join('') : '<p class="muted">G‘oliblar shu yerda chiqadi.</p>') + '</section></div>';
    App.bindArena(el, e); if ($('#aoff')) $('#aoff').onclick = async () => { await App.call('arenaSign', { id: e.id, off: true }); App.render(); };
    if (e && App.params && App.params.enter && (e.open || e.live)) App.arena(e.id);
  };
  App.fmtTash = (iso) => { const d = new Date(Date.parse(iso) + 5 * 3600e3); return pad(d.getUTCDate()) + '.' + pad(d.getUTCMonth() + 1) + ', ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()); };

  App.arena = async function (id) {
    if (!App.path) App.path = await App.call('freePath').catch(() => null);
    const p = App.player(() => App.render(), 'O‘yindan chiqasizmi? Qaytib kirsangiz, davom etasiz.'); let skew = 0, tm = 0, shown = '', err = 0, best = 0; p.mid.innerHTML = '<div class="empty"><span class="spinner"></span></div>'; App.music(true);
    const later = (ms) => { clearTimeout(tm); tm = setTimeout(ask, Math.max(150, ms)); }, now = () => Date.now() + skew;
    async function ask() {
      if (!p.alive) return clearTimeout(tm); let s; const t0 = Date.now();
      try { s = await App.call('arenaState', { id }); err = 0; } catch (e) { if (++err > 8) { p.close(); return UI.toast(e.message, true); } return later(1500); }
      if (!p.alive) return; if (s.now) skew = Date.parse(s.now) - (t0 + Date.now()) / 2; const spread = Math.random() * 250; // phones do not all call in the same instant
      if (s.phase === 'early') { p.close(); UI.toast('O‘yin boshlanishidan 10 daqiqa oldin ochiladi.'); return; }
      if (s.phase === 'wait') { wait(s); return later(Math.min(4000, Date.parse(s.at) - now() + 120 + spread)); }
      if (s.phase === 'ask') { question(s); return later(Date.parse(s.asked) + s.ask - now() + 500 + spread); }
      if (s.phase === 'show') { answer(s); return later(Date.parse(s.next) - now() + 60 + spread); }
      end(s);
    }
    function wait(s) {
      if (shown !== 'wait') { shown = 'wait'; p.noFoot(); p.bar(0); p.mid.innerHTML = '<div class="play-end"><span class="play-e bob" aria-hidden="true">🎪</span><h1>O‘yin boshlanmoqda!</h1><b class="arena-c num"></b><p data-n></p><div class="crowd"></div></div>'; const c = $('.arena-c', p.mid); let last = 99; const iv = setInterval(() => { if (!c.isConnected) return clearInterval(iv); const ms = Date.parse(s.at) - now(), k = Math.ceil(ms / 1000); c.textContent = count(ms); if (k !== last && k <= 5 && k > 0) App.sfx('tick'); last = k; }, 200); }
      $('[data-n]', p.mid).textContent = s.count + ' o‘yinchi tayyor'; $('.crowd', p.mid).innerHTML = s.players.map(x => '<span>' + esc(x) + '</span>').join('');
    }
    function question(s) {
      if (shown === 'q' + s.i) return; shown = 'q' + s.i; App.sfx('go'); p.noFoot(); p.bar(s.i / s.n, (s.i + 1) + '/' + s.n);
      p.mid.innerHTML = '<div class="bt-time" aria-hidden="true"><i></i></div><p class="play-t">' + KIND[s.q.kind] + '</p>' + (s.q.kind === 'say' ? '<button class="mic" aria-label="Eshitish">' + icon('sound') + '</button>' : '<div class="play-w"><b>' + esc(s.q.q) + '</b></div>') + '<div class="play-o four">' + s.q.o.map((x, k) => '<button class="g-opt c' + (k % 4) + '" data-k="' + k + '">' + esc(x) + '</button>').join('') + '</div><p class="feedback" role="status"></p>';
      if (s.q.kind === 'say') { $('.mic', p.mid).onclick = () => UI.speak(s.q.q); UI.speak(s.q.q); }
      const bar = $('.bt-time i', p.mid), fb = $('.feedback', p.mid), run = () => { if (!bar.isConnected) return; const k = Math.min(1, Math.max(0, (now() - Date.parse(s.asked)) / s.ask)); bar.style.transform = 'scaleX(' + (1 - k) + ')'; if (k >= 1) { $$('.g-opt', p.mid).forEach(x => { x.disabled = true; }); if (!fb.textContent) fb.textContent = 'Vaqt tugadi!'; return; } requestAnimationFrame(run); }; run();
      const sent = () => { $$('.g-opt', p.mid).forEach(x => { x.disabled = true; }); fb.className = 'feedback ok'; fb.textContent = 'Javob yuborildi. Boshqalarni kutyapmiz…'; }; if (s.sent) sent();
      $$('.g-opt', p.mid).forEach(b => b.onclick = async () => { b.classList.add('picked'); App.sfx('tap'); sent(); try { await App.call('arenaAnswer', { id, i: s.i, p: s.q.o[b.dataset.k] }); } catch (e) { fb.className = 'feedback no'; fb.textContent = e.message; } });
    }
    function answer(s) {
      shown = 's' + s.i; const ok = s.my && s.my.ok, me = s.table.find(r => r.me); App.sfx(ok ? 'ok' : 'no'); p.bar((s.i + 1) / s.n, (s.i + 1) + '/' + s.n); const up = me && best && me.place < best; if (me) best = me.place;
      p.mid.innerHTML = '<div class="play-end"><span class="play-e" aria-hidden="true">' + (ok ? '✅' : '❌') + '</span><h1>' + (ok ? '+' + s.my.pts : s.my ? 'Xato' : 'Javob berilmadi') + '</h1><p>To‘g‘ri javob: <b>' + esc(s.a) + '</b></p></div><ol class="bt-list rise">' + s.table.map(row).join('') + '</ol>' + (up ? '<p class="feedback ok">⬆️ Siz ' + me.place + '-o‘ringa chiqdingiz!</p>' : ''); if (ok) App.burst($('.play-e', p.mid));
    }
    async function end(s) {
      App.music(false); App.sfx('win'); p.bar(1); const m = s.mine; p.el.classList.add('over');
      p.mid.innerHTML = '<div class="play-end"><span class="play-e bob" aria-hidden="true">' + (m && MEDAL[m.place - 1] || '🎉') + '</span><h1>' + (m && m.place ? m.place + '-o‘rin!' : 'O‘yin tugadi!') + '</h1>' + (m ? '<div class="chips2"><span>⚡ +' + m.xp + ' ball</span></div>' : '') + '</div><ol class="bt-list rise">' + s.table.map(row).join('') + '</ol>'; if (m && m.place && m.place <= 3) App.burst($('.play-e', p.mid), '🎉⭐');
      p.next('Tayyor', () => { p.close(); App.render(); }); const g = await App.freeGain().catch(() => null); if (g && g.badges.length && p.alive) $('.play-end', p.mid).insertAdjacentHTML('beforeend', '<div class="chips2">' + g.badges.map(b => '<span>' + b[0] + ' ' + esc(b[1]) + '</span>').join('') + '</div>');
    }
    ask();
  };

  /* Teacher page "Ilova": the timetable. */
  App.arenaAdmin = async function (host) {
    const a = await App.call('arenaAdmin').catch(() => null); if (!a || !host.isConnected) return; const c = a.conf, D = ['Ya', 'Du', 'Se', 'Cho', 'Pa', 'Ju', 'Sha'];
    host.innerHTML = '<h2>Jonli o‘yinlar</h2><p class="muted" style="margin:4px 0 14px">O‘yin o‘zi boshlanadi va o‘zi tugaydi, sizdan hech narsa kerak emas. Vaqt Toshkent bo‘yicha.</p><div class="card stack-sm" style="margin-bottom:28px"><div class="row"><label class="row"><input type="checkbox" data-on ' + (c.on ? 'checked' : '') + '> Yoqilgan</label><label class="row">Soat <input class="i" type="time" data-t value="' + pad(c.hour) + ':' + pad(c.minute) + '" style="width:150px"></label></div><div class="row">' + [1, 2, 3, 4, 5, 6, 0].map(d => '<label class="chip"><input type="checkbox" data-d="' + d + '" ' + (c.days.includes(d) ? 'checked' : '') + '> ' + D[d] + '</label>').join('') + '</div><div class="row"><button class="btn primary" data-save>Saqlash</button><button class="btn" data-add>Qo‘shimcha o‘yin</button></div>' +
      a.next.map(e => '<p class="small">' + esc(e.course) + ': <b>' + esc(App.arenaWhen(e.at)) + '</b>, ' + (e.signed.length ? e.signed.length + ' kishi yozilgan (' + e.signed.slice(0, 12).map(esc).join(', ') + ')' : 'hali hech kim yozilmagan') + (e.extra ? ' <button class="btn sm" data-del="' + esc(e.id) + '">Bekor qilish</button>' : '') + '</p>').join('') + '</div>';
    $('[data-save]', host).onclick = (ev) => UI.busy(ev.currentTarget, async () => { const [h, m] = $('[data-t]', host).value.split(':'); await App.call('arenaSave', { on: $('[data-on]', host).checked, hour: Number(h), minute: Number(m), days: $$('[data-d]', host).filter(x => x.checked).map(x => Number(x.dataset.d)) }); UI.toast('Saqlandi'); App.arenaAdmin(host); });
    $$('[data-del]', host).forEach(b => b.onclick = async () => { await App.call('arenaRemove', { id: b.dataset.del }); App.arenaAdmin(host); });
    $('[data-add]', host).onclick = () => { const m = UI.modal({ title: 'Qo‘shimcha jonli o‘yin', foot: false, body: '<div class="stack-sm"><label>Kurs<select class="i" data-c>' + a.courses.map(x => '<option value="' + esc(x.id) + '">' + esc(x.name) + '</option>').join('') + '</select></label><label>Nomi<input class="i" data-n maxlength="60" value="Jonli o‘yin"></label><label>Kun va soat (Toshkent)<input class="i" type="datetime-local" data-w></label><button class="btn primary" data-ok>Qo‘shish</button></div>' });
      $('[data-ok]', m.body).onclick = (ev) => UI.busy(ev.currentTarget, async () => { const w = $('[data-w]', m.body).value; await App.call('arenaAdd', { courseId: $('[data-c]', m.body).value, title: $('[data-n]', m.body).value, at: w ? w + ':00+05:00' : '' }); m.close(); App.arenaAdmin(host); }); };
  };
})();
