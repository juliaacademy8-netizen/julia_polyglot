/* The new face of the student app (path courses): the lesson covers on Home, two quick games (letter wheel, tug of war with a bot),
 * the stage with a teleprompter and the student's own camera, and the student's own magazine cover to post.
 * Videos and covers stay on the student's phone; only a link to the posted video is sent. Server side: shared/practice.js (stage*, arcade*). Uzbek only. */
(function () {
  'use strict';
  const { esc, icon, $, $$ } = UI, V = App.views, calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, TAG = '@julia_polyglot';
  const IMG = ['j8719', 'j8712', 'j8710', 'j8746'], WALL = ['#7a1a30', '#232126', '#1d2d49', '#5b2a1c'];
  const keep = (k, v) => { try { if (v === undefined) return localStorage.getItem('jp.' + k) || ''; localStorage.setItem('jp.' + k, v); } catch (e) { /* storage blocked or full */ } return ''; };
  // The longest word of a title gets the orange italic, as on the Reels covers.
  const title = (s) => { const w = String(s).split(' '), k = w.reduce((m, x, i) => x.length >= w[m].length ? i : m, 0); return w.map((x, i) => i === k ? '<i>' + esc(x) + '</i>' : esc(x)).join(' '); };
  const G = {
    wheel: ['So‘z halqasi', 'Harflarni barmoq bilan ulang', '<circle cx="24" cy="24" r="18"/><circle cx="24" cy="10" r="4"/><circle cx="37" cy="30" r="4"/><circle cx="11" cy="30" r="4"/><path d="M24 14L14 27M15 30h18"/>'],
    duel: ['Arqon jangi', 'Bilim bilan torting', '<path d="M4 26h40M24 20v12"/><circle cx="11" cy="14" r="4"/><circle cx="37" cy="14" r="4"/><path d="M11 18l3 9-5 12M37 18l-3 9 5 12"/>'],
    stage: ['Sahna', 'Nutq ayting, videoga oling', '<path d="M5 6h38v36H5zM5 6c8 8 8 24 0 36M43 6c-8 8-8 24 0 36"/><path d="M24 18a4 4 0 0 1 4 4v4a4 4 0 0 1-8 0v-4a4 4 0 0 1 4-4zM24 34v5"/>']
  };
  App.freshGo = (kind, n) => ({ wheel, duel, stage }[kind] || stage)(n);

  /* gold confetti over the open player */
  const boom = (el, n) => {
    const box = $('.play.fresh'); if (calm || !box) return; let c = $('canvas.fx', box); if (!c) { c = document.createElement('canvas'); c.className = 'fx'; c.setAttribute('aria-hidden', 'true'); box.appendChild(c); c.ps = []; }
    const b = box.getBoundingClientRect(), r = el ? el.getBoundingClientRect() : { left: b.width / 2, top: b.height * .33, width: 0, height: 0 }, x = c.getContext('2d'), idle = !c.ps.length; if (idle) { c.width = b.width; c.height = b.height; }
    for (let i = 0; i < (n || 60); i++) { const a = Math.random() * 6.3, v = 3 + Math.random() * 8; c.ps.push({ x: r.left + r.width / 2, y: r.top + r.height / 2, u: Math.cos(a) * v, v: Math.sin(a) * v - 5, w: 4 + Math.random() * 7, r: a, l: 1, c: ['#E9CDA3', '#FF9A62', '#F8F2EC', '#C9A574'][i % 4] }); }
    const tick = () => { if (!c.isConnected) return; x.clearRect(0, 0, c.width, c.height); c.ps = c.ps.filter(p => p.l > 0); c.ps.forEach(p => { p.x += p.u; p.y += p.v; p.v += .28; p.u *= .985; p.r += .16; p.l -= .013; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.scale(1, Math.cos(p.r * 2)); x.globalAlpha = Math.min(1, p.l * 2); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.w / 3, p.w, p.w * .66); x.restore(); }); if (c.ps.length) requestAnimationFrame(tick); };
    if (idle) requestAnimationFrame(tick);
  };
  const open = (cls, ask) => { const p = App.player(() => App.render(), ask); p.el.classList.add('fresh', cls); return p; };
  const load = async (p, fn, a) => { p.mid.innerHTML = '<div class="empty"><span class="spinner"></span></div>'; try { return await App.call(fn, a || {}); } catch (e) { p.close(); UI.toast(e.message, true); return null; } };
  const need = async () => { if (!App.path) App.path = await App.call('freePath').catch(() => null); };
  const chips = async (r) => { const g = await App.freeGain().catch(() => null); return '<div class="chips2">' + (r.xp ? '<span>⚡ +' + r.xp + ' ball</span>' : '') + (r.chest ? '<span>🎁 Kunlik sovg‘a: +20</span>' : '') + ((g && g.badges) || []).map(b => '<span>' + b[0] + ' ' + esc(b[1]) + '</span>').join('') + '</div>'; };
  async function over(p, s, a, words, again, next) {
    App.music(false); p.bar(1); p.noFoot(); p.mid.innerHTML = '<div class="empty"><span class="spinner"></span></div>'; let r;
    try { r = await App.call('arcadeFinish', { id: s.id, picks: a.picks, win: a.win }); } catch (e) { p.mid.innerHTML = '<div class="empty"><h3>Natija saqlanmadi</h3><p>' + esc(e.message) + '</p></div>'; return p.next('Qayta yuborish', () => over(p, s, a, words, again, next)); }
    const c = await chips(r); if (!p.alive) return; p.el.classList.add('over'); App.sfx('win');
    p.mid.innerHTML = '<div class="fr-end"><h1>' + esc(r.win ? words[0] : words[1]) + '</h1><p>' + r.ok + ' ta to‘g‘ri javob' + (r.xp ? '' : '. Bugungi ballar yig‘ildi, endi bilim uchun!') + '</p>' + c + '<button class="btn clear" data-again>Yana bir marta</button><button class="btn clear" data-next>' + esc(next[0]) + '</button></div>';
    if (r.win) boom(null, 120); $('[data-again]', p.mid).onclick = () => { p.close(); again(); }; $('[data-next]', p.mid).onclick = () => { p.close(); next[1](); }; p.next('Tayyor', () => { p.close(); App.render(); }, 'gold');
  }

  /* ---------- Home: every lesson is a magazine cover ---------- */
  App.magHome = function (p, s, name) {
    const cur = s ? s.l : p.lessons.filter(l => l.open).pop() || p.lessons[0];
    return '<section class="mag"><div class="mag-h"><h1>' + esc(name) + '</h1><dl><div><dt>ball</dt><dd>' + p.xp + '</dd></div><div><dt>dars</dt><dd>' + p.done + '/' + p.total + '</dd></div><div><dt>kun</dt><dd>' + p.streak + '</dd></div></dl></div>' +
      '<div class="cv" tabindex="0" role="group" aria-label="Darslar">' + p.lessons.map((l, i) => { const c = l.cover || { en: l.title, uz: '' }; return '<button class="c' + (l.open ? '' : ' lk') + '" data-n="' + l.n + '"' + (cur && l.n === cur.n ? ' data-cur' : '') + ' style="--w:' + WALL[i % 4] + '"><span class="wall"></span><span class="mast" aria-hidden="true">JULIA</span><img src="/author/cut/' + IMG[i % 4] + '.webp" alt=""' + (cur && Math.abs(l.n - cur.n) < 2 ? '' : ' loading="lazy"') + '><span class="t"><span>' + l.n + '-dars' + (l.done ? ', tugadi ' + '★'.repeat(l.stars) : l.open ? '' : ', yopiq') + '</span><strong>' + title(c.en) + '</strong><small>' + esc(c.uz || (l.cover ? '' : '')) + '</small></span></button>'; }).join('') + '</div>' +
      '<div class="mag-go"><button class="btn lg gold" id="freeGo"></button><p class="mag-l" id="magLock" hidden></p></div>' +
      '<div class="mag-g">' + Object.keys(G).map(k => '<button data-g="' + k + '"><svg viewBox="0 0 48 48" aria-hidden="true">' + G[k][2] + '</svg><b>' + G[k][0] + '</b><small>' + G[k][1] + '</small></button>').join('') + '</div><button class="mag-t" id="freeTour">Yo‘riqnoma</button></section>';
  };
  App.magBind = function (el, p, s, go) {
    const c = $('.cv', el), cs = $$('.c', c), b = $('#freeGo', el), lock = $('#magLock', el), next = s && s.l; let at = -1;
    const label = (l) => { b.hidden = !l.open; lock.hidden = l.open; if (!l.open) lock.textContent = App.lockText(l); b.textContent = next && l.n === next.n ? (p.xp ? 'Davom ettirish' : '1-darsni boshlash') : l.n + '-darsni ochish'; };
    const see = (e, smooth) => c.scrollTo({ left: e.offsetLeft - (c.clientWidth - e.offsetWidth) / 2, behavior: smooth && !calm ? 'smooth' : 'auto' });
    const draw = () => { const m = c.scrollLeft + c.clientWidth / 2; let best = 0, bd = 1e9; cs.forEach((e, i) => { const d = e.offsetLeft + e.offsetWidth / 2 - m; if (Math.abs(d) < bd) { bd = Math.abs(d); best = i; } if (!calm && Math.abs(d) < 1000) { e.style.setProperty('--x', (d * -.13).toFixed(1) + 'px'); e.style.transform = 'scale(' + (1 - Math.min(.09, Math.abs(d) / 4200)).toFixed(3) + ')'; } }); if (best !== at) { at = best; label(p.lessons[at]); } };
    const enter = () => { const l = p.lessons[at]; if (!l.open) return UI.toast(App.lockText(l)); if (next && l.n === next.n) return go(); App.go('mycourses', { courseId: p.courseId, week: l.n }); };
    see($('[data-cur]', c) || cs[0]); draw(); let q = 0; c.addEventListener('scroll', () => { if (!q) q = requestAnimationFrame(() => { q = 0; draw(); }); }, { passive: true });
    c.onkeydown = (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d && cs[at + d]) { e.preventDefault(); see(cs[at + d], true); } };
    cs.forEach((e, i) => { e.onclick = () => i === at ? enter() : see(e, true); }); b.onclick = enter;
    $$('[data-g]', el).forEach(x => { x.onclick = () => { App.sfx('tap'); const l = p.lessons[at]; App.freshGo(x.dataset.g, l && l.open ? l.n : 0); }; });
  };

  /* ---------- the letter wheel ---------- */
  async function wheel(n) {
    await need(); const p = open('f-wheel'), s = await load(p, 'arcadeStart', { kind: 'wheel', lesson: n || 0 }); if (!s || !p.alive) return; const picks = []; let k = 0; App.music(true); word();
    function word() {
      if (!p.alive) return; if (k >= s.items.length) return over(p, s, { picks }, ['So‘zlar sizniki!', 'Yaxshi harakat!'], () => wheel(n), ['Arqon jangi', () => duel(n)]);
      const it = s.items[k], w = it.a; let L = w.split(''), tries = 0; for (let g = 0; g < 20 && L.join('') === w; g++) L = L.map(c => [Math.random(), c]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
      p.noFoot(); p.bar(k / s.items.length, (k + 1) + '/' + s.items.length);
      p.mid.innerHTML = '<div class="wh"><h1>' + esc(it.q) + '</h1><div class="slots" aria-live="polite">' + L.map(() => '<i></i>').join('') + '</div><div class="wheel"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="" vector-effect="non-scaling-stroke"/></svg>' + L.map(c => '<button>' + esc(c) + '</button>').join('') + '</div><p class="fr-n">' + (k ? '' : 'Harflarni barmog‘ingiz bilan ulang') + '</p></div>';
      const wh = $('.wheel', p.mid), bs = $$('button', wh), path = $('path', wh), slots = $$('.slots i', p.mid), note = $('.fr-n', p.mid), pos = bs.map((b, i) => { const a = i / bs.length * 6.283 - 1.57; b.style.left = (50 + 36 * Math.cos(a)) + '%'; b.style.top = (50 + 36 * Math.sin(a)) + '%'; return [50 + 36 * Math.cos(a), 50 + 36 * Math.sin(a)]; });
      let sel = [], down = false, done = false, moved = false;
      const draw = (q) => { path.setAttribute('d', sel.map((i, m) => (m ? 'L' : 'M') + pos[i].join(' ')).join('') + (q && sel.length ? 'L' + q.join(' ') : '')); bs.forEach((b, i) => b.classList.toggle('s', sel.includes(i))); slots.forEach((e, m) => { e.textContent = sel[m] != null ? L[sel[m]] : ''; }); };
      const at = (e) => { const r = wh.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100]; }, hit = (q, d) => pos.findIndex(x => Math.hypot(x[0] - q[0], x[1] - q[1]) < d);
      const take = (i) => { if (sel.includes(i)) { if (sel[sel.length - 2] === i) sel.pop(); return; } sel.push(i); App.sfx('tap'); };
      const finish = (ok) => { done = true; picks[k] = ok ? w : ''; UI.speak(w); k++; if (ok) { slots.forEach((e, m) => { e.classList.add('on'); e.style.animationDelay = m * 70 + 'ms'; }); App.sfx('ok'); boom($('.slots', p.mid), 70); setTimeout(word, 1500); } else { slots.forEach((e, m) => { e.textContent = w[m]; }); note.textContent = 'To‘g‘risi: ' + w; p.next('Davom etish', word, 'gold'); } };
      const check = () => { const g = sel.map(i => L[i]).join(''); if (g === w) return finish(true); App.sfx('no'); if (navigator.vibrate) navigator.vibrate(60); wh.classList.add('shake'); setTimeout(() => wh.classList.remove('shake'), 450); sel = []; draw(); if (++tries >= 2) { note.innerHTML = 'Birinchi harf: <b>' + esc(w[0]) + '</b>'; p.next('Javobni ko‘rsatish', () => { p.noFoot(); finish(false); }, 'clear'); } };
      wh.onpointerdown = (e) => { if (done) return; const i = hit(at(e), 14); if (i < 0) return; e.preventDefault(); down = true; moved = false; try { wh.setPointerCapture(e.pointerId); } catch (x) { /* old browser */ } take(i); draw(); };
      wh.onpointermove = (e) => { if (!down || done) return; const q = at(e), i = hit(q, 11); if (i >= 0 && i !== sel[sel.length - 1]) { take(i); moved = true; } draw(q); };
      wh.onpointerup = wh.onpointercancel = () => { if (!down || done) return; down = false; draw(); if (sel.length === w.length || moved) check(); }; // letters can be joined with one line or tapped one by one
      bs.forEach((b, i) => { b.onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && !done) { e.preventDefault(); take(i); draw(); if (sel.length === w.length) check(); } }; });
    }
  }

  /* ---------- tug of war: a right answer pulls the rope to you, a wrong one and time to the bot ---------- */
  const man = (x, c, f) => '<g class="man" data-f="' + f + '" style="transform-origin:' + x + 'px 182px"><path d="M' + x + ' 104l' + (f * -16) + ' 40 ' + (f * -14) + ' 38M' + (x - f * 16) + ' 144l' + (f * 22) + ' 38" stroke="' + c + '" stroke-width="13"/><path d="M' + x + ' 102L' + (x + f * 32) + ' 122M' + (x - f * 4) + ' 110L' + (x + f * 20) + ' 126" stroke="#F8F2EC" stroke-width="8"/><circle cx="' + (x + f * 3) + '" cy="82" r="14" fill="#E7B99A" stroke="none"/><path d="M' + (x - 19) + ' 76h44" stroke="' + c + '" stroke-width="6"/><path d="M' + (x - 9) + ' 72c1-15 23-15 24 0z" fill="' + c + '" stroke="' + c + '" stroke-width="3"/></g>';
  async function duel(n) {
    await need(); const p = open('f-duel'), s = await load(p, 'arcadeStart', { kind: 'duel', lesson: n || 0 }); if (!s || !p.alive) return; const picks = []; let at = 0, end = false, tm = 0; App.music(true);
    p.mid.innerHTML = '<div class="du"><div class="du-v"><b>Siz</b><b>Dilshod (bot)</b></div><div class="sky"><svg viewBox="0 0 400 210" preserveAspectRatio="xMidYMid slice" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M0 188h400" stroke="#ffffff30" stroke-width="3"/><path d="M200 60v122" stroke="#ffffff40" stroke-width="2" stroke-dasharray="3 9"/><g class="rope"><path d="M26 124h348" stroke="#C9A574" stroke-width="7"/><path d="M26 124h348" stroke="#7a5a34" stroke-width="7" stroke-dasharray="1 13"/><path d="M200 124v34l13-9 13 9v-34z" fill="#FF9A62"/>' + man(68, '#F8F2EC', 1) + man(112, '#E9CDA3', 1) + man(282, '#3b5c93', -1) + man(326, '#0d0d0f', -1) + '</g></svg></div><h2 class="du-q" aria-live="polite"></h2><div class="du-a"></div></div>';
    const move = (d) => {
      at = Math.max(-4, Math.min(4, at + d)); $('.rope', p.mid).style.transform = 'translateX(' + (-at * 15) + 'px)'; $$('.man', p.mid).forEach(m => { const f = Number(m.dataset.f), lean = (d > 0) === (f === 1); m.style.transform = 'rotate(' + (lean ? -f * 17 : f * 7) + 'deg)'; setTimeout(() => { m.style.transform = 'rotate(' + (-f * 6) + 'deg)'; }, 480); });
      if (Math.abs(at) >= 4) stop(at > 0);
    };
    const stop = (win) => { if (end) return; end = true; clearTimeout(tm); setTimeout(() => p.alive && over(p, s, { picks, win }, ['Siz yutdingiz!', 'Oz qoldi!'], () => duel(n), ['Sahnaga chiqish', () => stage(n)]), 800); };
    const bot = () => { tm = setTimeout(() => { if (end || !p.alive) return; if (!document.hidden && Math.random() < .6) move(-1); bot(); }, 5200 + Math.random() * 2600); };
    const ask = () => {
      if (end || !p.alive) return; const i = picks.length, q = s.items[i]; if (!q) return stop(at > 0); p.bar((at + 4) / 8); $('.du-q', p.mid).textContent = q.q; const a = $('.du-a', p.mid); a.innerHTML = q.o.map(x => '<button>' + esc(x) + '</button>').join('');
      $$('button', a).forEach((b, m) => { b.onclick = () => { if (end || picks.length > i) return; const ok = q.o[m] === q.a; picks.push(q.o[m]); b.className = ok ? 'y' : 'n'; App.sfx(ok ? 'ok' : 'no'); if (ok) boom(b, 16); else $$('button', a)[q.o.indexOf(q.a)].className = 'y'; move(ok ? 1 : -1); p.bar((at + 4) / 8); setTimeout(ask, ok ? 650 : 1500); }; });
    };
    ask(); bot();
  }

  /* ---------- the stage ---------- */
  const strip = (s) => s.replace(/[[\]]/g, ''), LEVEL = ['Matn bilan', 'Yarmi yashirin', 'Yoddan'];
  let cam = null; const camOff = () => { if (cam) cam.getTracks().forEach(t => t.stop()); cam = null; };
  async function stage(n) {
    await need(); const p = open('f-stage', 'Sahnadan tushasizmi? Bu chiqish saqlanmaydi.'), d = await load(p, 'stage'); if (!d || !p.alive) return;
    const shut = p.close; p.close = () => { camOff(); shut(); }; window.addEventListener('hashchange', camOff, { once: true });
    if (!d.lessons.length) { p.mid.innerHTML = '<div class="empty"><h3>Nutqlar darslar bilan ochiladi</h3></div>'; return; }
    let l = d.lessons.find(x => x.n === Number(n)) || d.lessons[d.lessons.length - 1], round = Math.min(2, l.round), film = false; intro();

    function mine() { try { return JSON.parse(keep('nutq.' + App.me.id + '.' + l.n)) || {}; } catch (e) { return {}; } }
    function lines() { const m = mine(); return l.speech.p.map(x => x.replace(/\[([^\]]+)\]/g, (a, w) => m[w] || w)); }
    function intro() {
      camOff(); UI.hush(); p.bar(0); p.el.classList.remove('live', 'over'); const s = l.speech, slots = Array.from(new Set((s.p.join(' ').match(/\[[^\]]+\]/g) || []).map(strip))), m = mine(), t = Math.floor(s.sec / 60) + ':' + String(s.sec % 60).padStart(2, '0');
      p.mid.innerHTML = '<div class="st-i">' + (d.lessons.length > 1 ? '<label><span class="sr">Nutqni tanlang</span><select>' + d.lessons.map(x => '<option value="' + x.n + '"' + (x === l ? ' selected' : '') + '>' + x.n + '. ' + esc(x.speech.en) + (x.round >= 3 ? ' ✓' : '') + '</option>').join('') + '</select></label>' : '') + '<h1>' + title(s.en) + '</h1><p class="st-s">' + (s.uz ? esc(s.uz) + ', ' : '') + 'taxminan ' + t + '</p>' + (s.tip ? '<p class="st-tip">' + esc(s.tip) + '</p>' : '') +
        '<div class="st-seg" role="group" aria-label="Bosqich">' + LEVEL.map((x, i) => '<button data-r="' + i + '" aria-pressed="' + (i === round) + '">' + x + '</button>').join('') + '</div>' +
        '<label class="st-cam"><input type="checkbox"' + (film ? ' checked' : '') + '><span><b>Meni videoga ol</b><small>Matn kamera ustida yuradi. Video telefoningizda qoladi.</small></span></label>' +
        '<details class="st-t"><summary>Nutqni o‘qish va o‘zimga moslash</summary>' + (slots.length ? '<p class="fr-n">O‘z so‘zlaringizni inglizcha yozing:</p><div class="st-f">' + slots.map(w => '<input maxlength="40" data-w="' + esc(w) + '" placeholder="' + esc(w) + '" aria-label="' + esc(w) + ' o‘rniga" value="' + esc(m[w] || '') + '">').join('') + '</div>' : '') + '<div class="st-p"></div></details><button class="btn clear" data-hear>' + icon('sound') + 'Namunani eshitish</button></div>';
      const text = () => { $('.st-p', p.mid).innerHTML = lines().map(x => '<p>' + esc(x) + '</p>').join(''); }; text();
      if ($('select', p.mid)) $('select', p.mid).onchange = (e) => { l = d.lessons.find(x => x.n === Number(e.target.value)); round = Math.min(2, l.round); intro(); };
      $$('[data-r]', p.mid).forEach(b => { b.onclick = () => { round = Number(b.dataset.r); $$('[data-r]', p.mid).forEach(x => x.setAttribute('aria-pressed', x === b)); }; });
      $$('[data-w]', p.mid).forEach(i => { i.oninput = () => { const o = mine(); if (i.value.trim()) o[i.dataset.w] = i.value.trim(); else delete o[i.dataset.w]; keep('nutq.' + App.me.id + '.' + l.n, JSON.stringify(o)); text(); }; });
      $('.st-cam input', p.mid).onchange = (e) => { film = e.target.checked; }; $('[data-hear]', p.mid).onclick = () => UI.speak(strip(s.p.join(' '))); p.next('Sahnaga chiqish', go, 'gold');
    }
    async function go() {
      UI.hush(); App.music(false); App.stopMic(); const s = l.speech; let mr = null, ch = [], i = 0, on = false, speed = 1, tm = 0, t0 = 0, spent = 0;
      if (film) {
        try { cam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: { echoCancellation: true, noiseSuppression: true } }); } catch (e) { film = false; $('.st-cam input', p.mid).checked = false; return UI.toast('Kamera ochilmadi. Brauzerda ruxsat bering yoki kamerasiz mashq qiling.', true); }
        if (!p.alive) return camOff();
      }
      p.el.classList.add('live'); p.noFoot(); p.mid.innerHTML = '<div class="stg' + (film ? ' film' : '') + '">' + (film ? '<video playsinline muted></video>' : '<div class="beam"></div>') + '<div class="pr"><div></div></div>' + (film ? '' : '<div class="crowd2">' + '<i></i>'.repeat(11) + '</div>') + '<div class="cur l"></div><div class="cur r"></div></div>';
      const st = $('.stg', p.mid), pr = $('.pr', st), box = $('div', pr); if (film) { const v = $('video', st); v.srcObject = cam; v.play().catch(() => {}); }
      box.innerHTML = lines().map(x => '<p>' + x.split(' ').map(w => '<u>' + esc(w) + '</u>').join(' ') + '</p>').join(''); const us = $$('u', box);
      us.forEach((u, k) => u.classList.toggle('h', (round === 1 && k % 2 === 1) || (round === 2 && u !== u.parentNode.firstChild)));
      const pace = s.sec * 1000 / us.length, put = (u) => { box.style.transform = 'translateY(' + (-(u.offsetTop - pr.clientHeight * (film ? .2 : .36))) + 'px)'; };
      const step = () => { if (!on || !p.alive || !box.isConnected) return; if (i >= us.length) return fin(); if (i) us[i - 1].classList.replace('on', 'was'); const u = us[i++]; u.classList.add('on'); put(u); p.bar(i / us.length); tm = setTimeout(step, pace / speed * (/[.!?]”?$/.test(u.textContent) ? 2 : .84)); };
      const run = () => { on = true; t0 = Date.now(); step(); }, halt = () => { if (!on) return; on = false; spent += (Date.now() - t0) / 1000; clearTimeout(tm); };
      pr.onclick = () => { box.classList.add('peek'); setTimeout(() => box.classList.remove('peek'), 1600); }; // a hint: tap to see the hidden words for a moment
      const fin = async () => {
        halt(); p.noFoot(); if (mr) mr.stop(); st.classList.add('clap'); App.sfx('claps'); boom(null, 130); await new Promise(r => setTimeout(r, 2300)); if (!p.alive) return; camOff();
        save(Math.round(spent), mr ? new Blob(ch, { type: (mr.mimeType || 'video/mp4').split(';')[0] }) : null);
      };
      requestAnimationFrame(() => requestAnimationFrame(() => st.classList.add('open'))); App.sfx('curtain');
      p.foot.innerHTML = '<div class="st-c"><button class="btn clear" data-s>Sekinroq</button>' + (film ? '' : '<button class="btn clear" data-p>To‘xtatish</button>') + '<button class="btn gold" data-e>Tugatdim</button></div>';
      $('[data-s]', p.foot).onclick = (e) => { speed = speed === 1 ? .7 : 1; e.target.textContent = speed === 1 ? 'Sekinroq' : 'Tezroq'; }; if ($('[data-p]', p.foot)) $('[data-p]', p.foot).onclick = (e) => { if (on) halt(); else run(); e.target.textContent = on ? 'To‘xtatish' : 'Davom etish'; }; $('[data-e]', p.foot).onclick = fin;
      setTimeout(() => {
        if (!p.alive || !box.isConnected) return;
        if (film) try { const type = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'].find(x => MediaRecorder.isTypeSupported(x)); mr = new MediaRecorder(cam, Object.assign({ videoBitsPerSecond: 2500000, audioBitsPerSecond: 96000 }, type ? { mimeType: type } : {})); mr.ondataavailable = e => { if (e.data.size) ch.push(e.data); }; mr.start(1000); } catch (e) { mr = null; UI.toast('Bu brauzerda video yozilmaydi. Saytni Chrome yoki Safari’da oching.', true); }
        run();
      }, calm ? 300 : 1600);
    }
    async function save(sec, blob) {
      p.el.classList.remove('live'); p.noFoot(); p.mid.innerHTML = '<div class="empty"><span class="spinner"></span></div>'; let r = null, why = '';
      try { r = await App.call('stageDone', { n: l.n, round: round + 1, sec }); l.round = r.round; } catch (e) { why = e.message; }
      const c = r ? await chips(r) : ''; if (!p.alive) return; if (r) p.el.classList.add('over'); const next = round < 2 && r;
      p.mid.innerHTML = '<div class="fr-end"><h1>' + (r ? 'Zal sizga qarsak chaldi!' : 'Yana bir marta') + '</h1><p>' + esc(why || (next ? 'Keyingi bosqich: ' + LEVEL[round + 1].toLowerCase() + '.' : 'Siz bu nutqni yoddan ayta olasiz.')) + '</p>' + c + (blob ? '<video class="st-v" playsinline controls></video><div data-share></div>' : '') + '<button class="btn clear" data-again>' + (next ? 'Keyingi bosqich' : 'Yana bir marta') + '</button></div>';
      if (blob) { const v = $('.st-v', p.mid); v.src = URL.createObjectURL(blob); const mp4 = /mp4/.test(blob.type); share($('[data-share]', p.mid), blob, 'nutq-' + l.n + (mp4 ? '.mp4' : '.webm'), 'Videoni ulashish', mp4 ? '' : 'Bu telefon videoni WebM shaklida yozadi, Instagram uni olmasligi mumkin. Unda telefon kamerasi bilan yozing.'); }
      $('[data-again]', p.mid).onclick = () => { if (next) round++; intro(); }; p.next(r ? 'Muqovamni olish' : 'Orqaga', () => r ? cover() : intro(), 'gold');
    }

    /* The student's own magazine cover, 1080x1920 for Stories. */
    async function cover() {
      p.bar(1); p.mid.innerHTML = '<div class="my"><h1>Sizning muqovangiz</h1><canvas width="1080" height="1920" role="img" aria-label="Muqova"></canvas><div class="my-f"><input maxlength="12" aria-label="Ismingiz"><label class="btn clear">Rasmim<input type="file" accept="image/*" hidden></label></div><div data-share></div>' +
        '<form class="my-l"><label for="stl"><b>Videongizni Instagram’ga qo‘ying va ' + TAG + ' ni belgilang.</b> Havolasini yuboring, Julia ustoz ko‘radi' + (l.link ? '.' : ': +30 ball.') + '</label><div class="my-f"><input id="stl" type="url" inputmode="url" placeholder="https://www.instagram.com/…" value="' + esc(l.link) + '"><button class="btn gold">Yuborish</button></div><p class="fr-n" role="status">' + (l.link ? 'Yuborilgan ✓' : '') + '</p></form></div>';
      const c = $('canvas', p.mid), nm = $('.my-f input', p.mid); let pic = null; nm.value = keep('ism') || App.me.name.split(' ')[0];
      const put = async () => { await paint(c, nm.value || App.me.name.split(' ')[0], l, pic); c.toBlob(b => { if (b && c.isConnected) share($('[data-share]', p.mid), b, 'muqova-' + l.n + '.jpg', 'Muqovani ulashish'); }, 'image/jpeg', .92); };
      const old = keep('rasm.' + App.me.id); if (old) { pic = new Image(); pic.src = old; try { await pic.decode(); } catch (e) { pic = null; } }
      let q = 0; nm.oninput = () => { keep('ism', nm.value); clearTimeout(q); q = setTimeout(put, 250); };
      $('input[type=file]', p.mid).onchange = async (e) => { const f = e.target.files[0]; if (!f) return; const im = new Image(); im.src = URL.createObjectURL(f); try { await im.decode(); } catch (x) { return UI.toast('Bu rasm ochilmadi. Boshqasini tanlang.', true); } const k = Math.min(1, 1200 / Math.max(im.width, im.height)), t = document.createElement('canvas'); t.width = Math.round(im.width * k); t.height = Math.round(im.height * k); t.getContext('2d').drawImage(im, 0, 0, t.width, t.height); pic = t; keep('rasm.' + App.me.id, t.toDataURL('image/jpeg', .8)); put(); };
      $('form', p.mid).onsubmit = async (e) => { e.preventDefault(); const st = $('.my-l .fr-n', p.mid), v = $('#stl', p.mid).value; try { const r = await App.call('stageLink', { n: l.n, link: v }); l.link = v; st.textContent = 'Yuborildi ✓' + (r.xp ? ' +' + r.xp + ' ball' : ''); App.sfx('win'); boom(null, 90); } catch (x) { st.textContent = x.message; } };
      p.next('Tayyor', () => { p.close(); App.render(); }, 'gold'); await put(); App.sfx('win');
    }
  }
  function share(host, blob, name, label, note) {
    const file = new File([blob], name, { type: blob.type }), can = !!(navigator.canShare && navigator.canShare({ files: [file] })), url = URL.createObjectURL(blob);
    host.innerHTML = '<div class="shr">' + (can ? '<button class="btn gold">' + esc(label) + '</button>' : '') + '<a class="btn ' + (can ? 'clear' : 'gold') + '" download="' + esc(name) + '" href="' + url + '">Yuklab olish</a></div>' + (note ? '<p class="fr-n">' + esc(note) + '</p>' : '');
    if (can) $('button', host).onclick = () => navigator.share({ files: [file], text: 'My English speech ' + TAG }).catch(() => {});
  }
  async function paint(c, name, l, pic) {
    const x = c.getContext('2d'), W = c.width, H = c.height; name = String(name).toUpperCase().slice(0, 12);
    try { await Promise.all([document.fonts.load('400 200px Anton', name), document.fonts.load('500 100px Bodoni', 'Aa'), document.fonts.load('italic 500 100px Bodoni', 'Aa')]); } catch (e) { /* system fonts */ }
    x.fillStyle = WALL[(l.n - 1) % 4]; x.fillRect(0, 0, W, H); for (let i = 0; i < W; i += 96) { const g = x.createLinearGradient(i, 0, i + 96, 0); g.addColorStop(.3, 'rgba(0,0,0,0)'); g.addColorStop(.65, 'rgba(0,0,0,.24)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(i, 0, 96, H); }
    let g = x.createRadialGradient(W / 2, H * .35, 0, W / 2, H * .35, W * .8); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.textAlign = 'center'; x.textBaseline = 'alphabetic'; let f = 460; x.font = '400 ' + f + 'px Anton, Impact, sans-serif'; f = Math.min(f, f * 960 / x.measureText(name).width); x.font = '400 ' + f + 'px Anton, Impact, sans-serif'; x.fillStyle = '#F8F2EC'; const base = 150 + f * .86; x.fillText(name, W / 2, base);
    const top = Math.min(base - f * .12, 560);
    if (pic) { const t = document.createElement('canvas'); t.width = W; t.height = H - top; const y = t.getContext('2d'), iw = pic.width, ih = pic.height, k = Math.max(W / iw, t.height / ih); y.drawImage(pic, (W - iw * k) / 2, Math.min(0, (t.height - ih * k) * .2), iw * k, ih * k); y.globalCompositeOperation = 'destination-in'; const m = y.createLinearGradient(0, 0, 0, 260); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, '#000'); y.fillStyle = m; y.fillRect(0, 0, W, t.height); x.drawImage(t, 0, top); }
    else { x.save(); x.translate(W / 2 - 540, top - 60); x.scale(5.4, 5.4); [['M20 290c2-90 34-112 80-112s78 22 80 112z', '#F4E9DF'], ['M82 150h36v40c-8 12-28 12-36 0z', '#D9A788'], ['M65 116a35 43 0 1 0 70 0a35 43 0 1 0-70 0', '#E7B99A'], ['M62 190c-8-40-6-94 38-98 44 4 46 58 38 98-14 0-12-60-16-82-14 2-36 0-44-6-6 24-2 88-16 88z', '#1b1013'], ['M22 82a78 13 0 1 0 156 0a78 13 0 1 0-156 0', '#120a0c'], ['M58 82c2-46 16-56 42-50 26-6 40 4 42 50z', '#120a0c'], ['M58 72c24 9 60 9 84 0v10c-24 9-60 9-84 0z', '#8A2238']].forEach(a => { x.fillStyle = a[1]; x.fill(new Path2D(a[0])); }); x.restore(); }
    g = x.createLinearGradient(0, H * .52, 0, H * .86); g.addColorStop(0, 'rgba(20,4,10,0)'); g.addColorStop(1, 'rgba(20,4,10,.95)'); x.fillStyle = g; x.fillRect(0, H * .52, W, H * .48);
    // the title: words flow over at most three lines, the longest word in orange italics
    const words = l.speech.en.split(' '), big = words.reduce((m, w, i) => w.length >= words[m].length ? i : m, 0); let z = 132, rows; const F = (i) => (i === big ? 'italic ' : '') + '500 ' + z + 'px Bodoni, Georgia, serif', wd = (i) => { x.font = F(i); return x.measureText(words[i]).width; };
    for (;;) { x.font = F(-1); const sp = x.measureText(' ').width; rows = [[]]; let w = 0; words.forEach((q, i) => { const a = wd(i); if (w && w + sp + a > 900) { rows.push([]); w = 0; } rows[rows.length - 1].push(i); w += (w ? sp : 0) + a; }); if ((rows.length <= 3 && words.every((q, i) => wd(i) <= 920)) || z < 70) break; z -= 8; }
    x.textAlign = 'left'; let y = H - 230 - (rows.length - 1) * z * 1.06; x.font = '500 40px Golos, "Golos Text", sans-serif'; x.fillStyle = '#E9CDA3'; x.fillText(l.n + '-nutq, Julia Academy', 84, y - z - 20);
    rows.forEach(r => { let u = 84; r.forEach(i => { x.font = F(i); x.fillStyle = i === big ? '#FF9A62' : '#F8F2EC'; x.fillText(words[i], u, y); u += x.measureText(words[i]).width; x.font = F(-1); u += x.measureText(' ').width; }); y += z * 1.06; });
    x.font = '600 44px Golos, "Golos Text", sans-serif'; x.fillStyle = '#F8F2EC'; x.fillText(TAG, 84, H - 130);
  }

  /* ---------- speaking page: the stage of every lesson; teacher page: the videos students have posted ---------- */
  const talk = V.talk; V.talk = async function (el) {
    await talk(el); const top = $('.jl-top', el); if (!top) return; const b = document.createElement('button'); b.className = 'st-ban'; b.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true">' + G.stage[2] + '</svg><span><b>Sahna</b><small>Nutqni yod oling, videoga tushing, muqovangizni oling</small></span>'; b.onclick = () => stage(App.params && App.params.lesson); top.after(b);
  };
  const stats = V.appstats; V.appstats = async function (el) {
    await stats(el); const list = await App.call('stageLinks').catch(() => []), h = document.createElement('section'); h.style.margin = '0 0 28px';
    h.innerHTML = '<h2>O‘quvchilar videolari</h2>' + (list.length ? '<div class="tbl-wrap" style="margin-top:10px"><table class="tbl"><thead><tr><th>O‘quvchi</th><th class="n">Nutq</th><th>Qachon</th><th>Video</th></tr></thead><tbody>' + list.map(x => '<tr><td>' + esc(x.name) + '</td><td class="n num">' + x.n + '</td><td>' + esc(UI.fmtDate(x.at)) + '</td><td><a target="_blank" rel="noopener noreferrer" href="' + esc(x.link) + '">Ochish</a></td></tr>').join('') + '</tbody></table></div>' : '<p class="muted" style="margin-top:6px">O‘quvchi nutqini Instagram’ga qo‘yib, havolasini yuborsa, shu yerda ko‘rinadi.</p>');
    const at = $('#arenaAdm', el); if (at) at.before(h); else el.appendChild(h);
  };
})();
