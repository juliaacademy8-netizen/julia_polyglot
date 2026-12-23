/* Public HSK 1 page (/hsk1). Lessons: /shared/hsk1-course.js. Audio: /hsk1/native/<id>.mp3. */
'use strict';
const C = window.Hsk1Course, $ = (i) => document.getElementById(i);
let ME = null;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const zh = (s) => /[\u4e00-\u9fff]/.test(s) ? `<span lang="zh">${esc(s)}</span>` : esc(s);
const mix = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l14 8-14 8z"/></svg>';
const has = (id) => C.AUDIO.includes(id);
const pbtn = (id) => !has(id) ? '' : `<button class="p" data-play="${id}" aria-label="Tinglash">${PLAY}</button>`;
async function post(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'Xatolik yuz berdi'); return d;
}

/* ---- audio ---- */
const au = new Audio(); let queue = [], rate = 1;
function play(ids) {
  queue = [].concat(ids).filter(has); step();
}
function step() {
  document.querySelectorAll('.p.on').forEach(b => b.classList.remove('on'));
  const id = queue.shift(); if (!id) return;
  au.src = '/hsk1/native/' + id + '.mp3'; au.playbackRate = rate; au.play().catch(() => {});
  document.querySelectorAll(`[data-play="${id}"]`).forEach(b => b.classList.add('on'));
}
au.onended = () => setTimeout(step, queue.length ? 350 : 0);
document.addEventListener('click', (e) => { const b = e.target.closest('[data-play]'); if (b) play(b.dataset.play); });

/* ---- sign-up and list ---- */
async function loadMe() {
  try { ME = (await (await fetch('/api/free/me', { cache: 'no-store' })).json()).lead; } catch (e) { ME = null; }
  $('join').classList.toggle('hide', !!ME); $('hello').classList.toggle('hide', !ME);
  const pr = (ME && ME.hsk1 && ME.hsk1.progress) || {}, nx = C.FREE.find(n => !(pr[n] || {}).done) || 1;
  if (ME) { $('hi').textContent = 'Xush kelibsiz, ' + ME.name + '!'; $('go').textContent = nx + '-darsni boshlash'; $('go').onclick = () => open(nx); }
  xpBar(pr);
  $('cards').innerHTML = C.FREE.map(n => { const L = C.LESSONS[n], p = pr[n] || {};
    const shut = ME && !isOpen(n, pr); return `<button class="lc${shut ? ' shut' : ''}" data-l="${n}"${shut ? ' disabled' : ''}><span class="hz" lang="zh">${L.hanzi}</span><b>${n}-dars. ${esc(L.title)}</b><span>${esc(L.sub)}</span>${shut ? `<span>🔒 ${n - 1}-dars mashqlarini bajarsangiz ochiladi</span>` : p.quiz != null ? `<span class="ok">${stars(p.quiz)} Test: ${p.quiz}/5</span>` : ''}</button>`; }).join('');
  $('cards').querySelectorAll('[data-l]').forEach(b => b.onclick = () => open(+b.dataset.l));
  if (ME && ME.hsk1 && ME.hsk1.waitlist) waitDone();
}
/* Path: lesson n opens after the exercises of lesson n-1. 20 points per right answer, 50 for a finished lesson. */
const prog = () => (ME && ME.hsk1 && ME.hsk1.progress) || {};
const isOpen = (n, pr) => n === 1 || !!(pr[n - 1] || {}).done || !!(pr[n] || {}).done;
const starN = (q) => q >= 5 ? 3 : q >= 4 ? 2 : 1, stars = (q) => '★'.repeat(starN(q)) + '☆'.repeat(3 - starN(q));
const points = (pr) => C.FREE.reduce((s, n) => s + ((pr[n] || {}).quiz || 0) * 20 + ((pr[n] || {}).done ? 50 : 0), 0);
const AWARDS = [['🐣', 'Birinchi qadam', '1-darsni tugating', pr => (pr[1] || {}).done], ['🎯', 'Xatosiz', 'Mashqlarni 5/5 bajaring', pr => C.FREE.some(n => (pr[n] || {}).quiz === 5)], ['🐉', 'Ajdaho', '3 ta darsni tugating', pr => C.FREE.every(n => (pr[n] || {}).done)]];
function xpBar(pr) {
  let b = $('xp'); if (!ME) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'xp'; $('cards').before(b); }
  const d = C.FREE.filter(n => (pr[n] || {}).done).length;
  b.innerHTML = `<div class="xpn"><b>${points(pr)}</b> ball</div><div class="xpp"><span>${d} / ${C.FREE.length} dars tugadi</span><div><i style="width:${d / C.FREE.length * 100}%"></i></div></div><ul>${AWARDS.map(a => `<li class="${a[3](pr) ? 'got' : ''}"><span aria-hidden="true">${a[0]}</span><div><b>${a[1]}</b><small>${a[3](pr) ? 'Olindi' : a[2]}</small></div></li>`).join('')}</ul>`;
}
function reward(n, ok) {
  const pr = prog(), before = points(pr), had = AWARDS.map(a => !!a[3](pr));
  ME.hsk1 = ME.hsk1 || {}; ME.hsk1.progress = Object.assign({}, pr, { [n]: Object.assign({}, pr[n], { quiz: Math.max(ok, (pr[n] || {}).quiz || 0), done: true }) });
  const now = prog(), gain = points(now) - before, got = AWARDS.filter((a, i) => !had[i] && a[3](now)), last = n === C.FREE.length;
  const w = document.createElement('div'); w.className = 'rw'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true');
  w.innerHTML = `<div><div class="st3">${stars(ok)}</div><h2>${n}-dars tugadi!</h2><p>Natija: ${ok} / 5${gain > 0 ? ` · <b>+${gain} ball</b>` : ''}</p>${got.map(a => `<p>Yangi mukofot: ${a[0]} <b>${a[1]}</b></p>`).join('')}${last ? '<p>Hamma bepul darslarni tugatdingiz. <span lang="zh">很好！</span></p>' : `<p>🔓 ${n + 1}-dars ochildi: ${esc(C.LESSONS[n + 1].title)}</p>`}<button class="btn" data-go>${last ? 'Mukofotlarimni ko\'rish' : `${n + 1}-darsga o'tish`}</button><button class="btn ghost" data-stay>Shu darsda qolish</button></div>`;
  document.body.appendChild(w); const end = () => { w.remove(); const x = $('lesson').querySelector('.next .nx'); if (x) x.disabled = false; };
  w.querySelector('[data-stay]').onclick = end; w.querySelector('[data-go]').onclick = () => { end(); if (last) $('back').click(); else open(n + 1); }; w.querySelector('[data-go]').focus();
}
function waitDone() { document.querySelectorAll('.wmsg,#wt').forEach(x => x.textContent = "Rahmat! Siz ro'yxatdasiz: kurs boshlanganda xabar beramiz."); document.querySelectorAll('.wbtn,#wb').forEach(x => x.classList.add('hide')); }
async function wait() { if (!ME) return ask(); try { await post('/api/free/waitlist', { course: 'hsk1' }); ME.hsk1 = Object.assign({}, ME.hsk1, { waitlist: true }); waitDone(); } catch (e) { alert(e.message); } }
$('wb').onclick = wait;
function ask(n) { if (n) sessionStorage.setItem('jpHsk', n); $('hero').scrollIntoView(); setTimeout(() => $('nm').focus(), 300); }
$('f').onsubmit = async (e) => {
  e.preventDefault(); $('err').textContent = ''; const b = e.target.querySelector('button'); b.disabled = true;
  try {
    await post('/api/free/join', { name: $('nm').value, phone: $('ph').value, source: 'hsk1-' + (new URLSearchParams(location.search).get('from') || 'site') });
    await loadMe(); const n = +sessionStorage.getItem('jpHsk') || 1; sessionStorage.removeItem('jpHsk'); open(n);
  } catch (x) { $('err').textContent = x.message; }
  b.disabled = false;
};
function open(n) { if (!ME) return ask(n); if (location.hash === '#dars-' + n) route(); else location.hash = 'dars-' + n; }
function route() {
  const m = /^#dars-(\d)$/.exec(location.hash);
  if (location.hash && !m && !$('lesson').classList.contains('hide')) return; // section link inside a lesson
  const n = m && ME && C.FREE.includes(+m[1]) && isOpen(+m[1], prog()) ? +m[1] : 0;
  au.pause(); queue = []; $('list').classList.toggle('hide', !!n); $('hero').classList.toggle('hide', !!n); $('lesson').classList.toggle('hide', !n);
  if (n) { lesson(n); window.scrollTo(0, 0); }
}
window.addEventListener('hashchange', route);
const save = (n, d) => post('/api/free/progress', Object.assign({ course: 'hsk1', lesson: n }, d)).catch(() => {});

/* ---- lesson ---- */
const yt = (u) => { const m = /(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{6,})/.exec(u || ''); return m && 'https://www.youtube.com/embed/' + m[1] + '?rel=0'; };
const CURVE = { 1: 'M10 14H110', 2: 'M10 46L110 10', 3: 'M10 28Q45 62 62 52T110 18', 4: 'M10 8L110 54' };
const TN = { 1: '1-ton', 2: '2-ton', 3: '3-ton', 4: '4-ton' };
function lesson(n) {
  const L = C.LESSONS[n], v = yt(L.video), S = (id, t, note, html) => `<section class="st" id="${id}"><h2>${t}</h2>${note ? `<p class="n">${note}</p>` : ''}${html}</section>`;
  $('lesson').innerHTML = `<button class="btn ghost" id="back">Barcha darslar</button>
  <div class="lh"><div class="hz" lang="zh">${L.hanzi}</div><div><h1>${n}-dars. ${esc(L.title)}</h1><p>${esc(L.goal)}</p></div></div>
  <nav class="tabs" aria-label="Dars bo'limlari">${[['s1', "So'zlar"], ['s2', 'Dialog'], ['s3', 'Grammatika'], ['s4', 'Listening'], ['s5', 'Mashqlar'], ['s6', "O'yinlar"], ['s7', 'Yozuv'], ['s8', 'Gapirish']].map(a => `<a href="#${a[0]}">${a[1]}</a>`).join('')}</nav>
  ${v ? `<div class="video"><iframe src="${v}" title="Video dars" allowfullscreen allow="encrypted-media; picture-in-picture"></iframe></div>` : ''}
  ${S('s1', "Yangi so'zlar", "Tinglang va ovoz chiqarib takrorlang.", `<div class="bar"><button class="btn" id="allw">Hammasini tinglash</button><button class="btn ghost" id="slow" aria-pressed="false">Sekin</button></div><div class="words">${L.words.map((w, i) => `<div class="w">${pbtn(n + 'w' + i) || '<span class="p0"></span>'}<div><span class="hz" lang="zh">${w[0]}</span> <span class="py">${w[1]}</span><div class="uz">${esc(w[2])}</div></div></div>`).join('')}</div>`)}
  ${S('s2', 'Dialog', '', `<div class="bar"><button class="btn${L.dialogue.every((_, i) => has(n + 'd' + i)) ? '' : ' hide'}" id="alld">Dialogni tinglash</button><button class="btn ghost" id="tpy">Pinyinni yashirish</button><button class="btn ghost" id="tuz">Tarjimani yashirish</button></div><div id="dlg">${L.dialogue.map((d, i) => `<div class="line">${pbtn(n + 'd' + i)}<div><div class="sp" lang="zh">${d[0]}</div><div class="hz" lang="zh">${d[1]}</div><div class="py">${esc(d[2])}</div><div class="uz">${esc(d[3])}</div></div></div>`).join('')}</div>`)}
  ${S('s3', esc(L.grammar.title), '', `<ul class="gr">${L.grammar.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>${n === 1 ? `<div class="tones">${[0, 1, 2, 3].map(i => `<button data-play="1t${i}"><svg viewBox="0 0 120 64" aria-hidden="true"><path d="${CURVE[i + 1]}"/></svg><b>${TN[i + 1]}: ${L.tones[i][1]}</b>${esc(L.tones[i][2])}</button>`).join('')}</div>` : ''}`)}
  ${S('s4', 'Listening', 'Avval tinglang, keyin javobni tanlang.', '<div id="lis"></div>')}
  ${S('s5', 'Mashqlar', '', '<div id="qz"></div><p class="res" id="qr"></p>')}
  ${S('s6', "O'yinlar", '', `<div class="gtabs" id="gt">${[['pairs', 'Juftini top'], ['tone', 'Tonni top'], ['build', 'Gap tuz'], ['speed', 'Eshit va top']].map(g => `<button data-g="${g[0]}">${g[1]}</button>`).join('')}</div><div class="game" id="game"></div>`)}
  ${S('s7', 'Iyeroglif yozish', "Chiziqlar tartibini ko'ring, keyin barmog'ingiz bilan yozing.", `<div class="strokes">${L.write.map((c, i) => `<div><div class="box" id="hw${i}"></div><button class="btn ghost" data-a="${i}">Ko'rsatish</button><button class="btn" data-w="${i}">Yozib ko'rish</button></div>`).join('')}</div>`)}
  ${S('s8', "O'zingiz gapiring", esc(L.task.text), `<div class="bar"><button class="btn ghost${L.task.lines.every(i => has(n + 'd' + i)) ? '' : ' hide'}" id="mod">Namunani tinglash</button><button class="btn" id="rec">Ovozimni yozish</button></div><p class="ex" lang="zh">${L.task.lines.map(i => L.dialogue[i][1]).join(' ')}</p><audio id="mine" class="hide" controls></audio><div class="err" id="re"></div>`)}
  <div class="next">${n > 1 ? `<button class="btn ghost" data-l="${n - 1}">${n - 1}-dars</button>` : ''}${n < 3 ? `<button class="btn nx" data-l="${n + 1}"${isOpen(n + 1, prog()) ? '' : ' disabled'}>Keyingi: ${n + 1}-dars</button>` : ''}</div>
  ${n === 3 ? `<div class="wait"><div><h3>3 ta darsni tugatdingiz. <span lang="zh">很好！</span></h3><p class="wmsg">To'liq HSK 1 kursi boshlanganda xabar olish uchun yoziling.</p></div><button class="btn wbtn">Oldindan yozilish</button></div>` : ''}`;
  $('back').onclick = () => { history.pushState(null, '', location.pathname + location.search); $('lesson').classList.add('hide'); route(); loadMe(); };
  $('lesson').querySelectorAll('.next [data-l]').forEach(b => b.onclick = () => open(+b.dataset.l));
  const w = $('lesson').querySelector('.wbtn'); if (w) { w.onclick = wait; if (ME.hsk1 && ME.hsk1.waitlist) waitDone(); }
  $('lesson').querySelectorAll('nav.tabs a').forEach(a => a.onclick = (e) => { e.preventDefault(); $(a.getAttribute('href').slice(1)).scrollIntoView(); });
  $('allw').onclick = () => play(L.words.map((_, i) => n + 'w' + i)); $('alld').onclick = () => play(L.dialogue.map((_, i) => n + 'd' + i));
  rate = 1; $('slow').onclick = (e) => { rate = rate === 1 ? .7 : 1; e.target.textContent = rate === 1 ? 'Sekin' : 'Oddiy tezlik'; e.target.setAttribute('aria-pressed', rate !== 1); };
  const tg = (b, c, a, z) => $(b).onclick = () => { $(b).textContent = $('dlg').classList.toggle(c) ? z : a; };
  tg('tpy', 'nopy', 'Pinyinni yashirish', "Pinyinni ko'rsatish"); tg('tuz', 'nouz', 'Tarjimani yashirish', "Tarjimani ko'rsatish");
  ask4($('lis'), L.listening.map((s, i) => ({ q: s.q, o: s.o, a: s.a, id: s.id, ex: `<span lang="zh">${s.zh}</span> ${esc(s.py)}` })), () => {});
  ask4($('qz'), L.quiz, (ok, all) => { $('qr').textContent = `Natija: ${ok} / ${all}. ` + (ok === all ? "A'lo!" : ok >= 3 ? "Yaxshi, xatolaringizni qayta ko'ring." : "So'zlarni yana bir marta takrorlang."); save(n, { quiz: Math.max(ok, (prog()[n] || {}).quiz || 0), done: true }); reward(n, ok); });
  $('gt').querySelectorAll('button').forEach(b => b.onclick = () => { $('gt').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); GAMES[b.dataset.g](n, L, $('game')); });
  $('gt').firstElementChild.click(); strokes(L); recorder(n, L);
}
function ask4(box, qs, end) {
  let left = qs.length, ok = 0;
  box.innerHTML = qs.map((q, i) => `<div class="q" data-i="${i}"><div class="t">${q.id ? pbtn(q.id) : ''}<span>${zh(q.q)}</span></div><div class="o">${q.o.map((o, j) => `<button data-j="${j}">${zh(o)}</button>`).join('')}</div></div>`).join('');
  box.querySelectorAll('.q').forEach(el => el.querySelector('.o').onclick = (e) => {
    const b = e.target.closest('[data-j]'); if (!b || b.disabled) return; const q = qs[+el.dataset.i];
    el.querySelectorAll('[data-j]').forEach((x, j) => { x.disabled = true; if (j === q.a) x.classList.add('right'); });
    if (+b.dataset.j === q.a) ok++; else b.classList.add('wrong');
    if (q.ex) el.insertAdjacentHTML('beforeend', `<p class="ex">${q.ex}</p>`);
    if (!--left) end(ok, qs.length);
  });
}

/* ---- games ---- */
const again = (box, msg, fn) => { box.innerHTML = `<div class="center"><h3>${msg}</h3><button class="btn">Yana o'ynash</button></div>`; box.querySelector('.btn').onclick = fn; };
const GAMES = {
  pairs(n, L, box) {
    const ws = mix(L.words.map((w, i) => ({ w, i }))).slice(0, 6), t0 = Date.now(); let sel = null, left = 6, miss = 0;
    const cs = mix(ws.flatMap(x => [{ k: x.i, z: 1, t: x.w[0] }, { k: x.i, t: x.w[2] }]));
    box.innerHTML = `<div class="gh"><span>Iyeroglif va tarjimasini toping</span><span id="ps">0 / 6</span></div><div class="pairs">${cs.map((c, i) => `<button data-c="${i}" ${c.z ? 'class="z" lang="zh"' : ''}>${esc(c.t)}</button>`).join('')}</div>`;
    box.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
      const c = cs[+b.dataset.c]; if (c.z) play(n + 'w' + c.k);
      if (!sel || sel.b === b || !!sel.c.z === !!c.z) { if (sel) sel.b.classList.remove('sel'); sel = sel && sel.b === b ? null : { b, c }; if (sel) b.classList.add('sel'); return; }
      const s = sel; sel = null; s.b.classList.remove('sel');
      if (s.c.k === c.k) { b.classList.add('done'); s.b.classList.add('done'); left--; $('ps').textContent = (6 - left) + ' / 6'; if (!left) again(box, `Topdingiz! ${Math.round((Date.now() - t0) / 1000)} soniya, ${miss} ta xato`, () => GAMES.pairs(n, L, box)); }
      else { miss++; [b, s.b].forEach(x => { x.classList.add('wrong'); setTimeout(() => x.classList.remove('wrong'), 450); }); }
    });
  },
  tone(n, L, box) {
    const r = mix(L.tones.map((t, i) => ({ t, i }))); let k = 0, ok = 0;
    (function go() {
      if (k === r.length) return again(box, `Tonlar: ${ok} / ${r.length}`, () => GAMES.tone(n, L, box));
      const { t, i } = r[k], id = n + 't' + i;
      box.innerHTML = `<div class="gh"><span>Qaysi ton?</span><span>${k + 1} / ${r.length}</span></div><div class="center">${pbtn(id)}<div class="tones">${[1, 2, 3, 4].map(x => `<button data-t="${x}"><svg viewBox="0 0 120 64" aria-hidden="true"><path d="${CURVE[x]}"/></svg><b>${TN[x]}</b></button>`).join('')}</div><p class="res" id="tr"></p></div>`;
      if (k) play(id);
      box.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
        box.querySelectorAll('[data-t]').forEach(x => { x.disabled = true; if (+x.dataset.t === t[3]) x.classList.add('right'); });
        if (+b.dataset.t === t[3]) ok++; else b.classList.add('wrong');
        $('tr').innerHTML = `<span lang="zh">${t[0]}</span> ${t[1]}: ${esc(t[2])}`; k++; setTimeout(() => { if (box.contains(b)) go(); }, 1600);
      });
    })();
  },
  build(n, L, box) {
    let k = 0;
    (function go() {
      if (k === L.build.length) return again(box, "Hamma gaplarni tuzdingiz!", () => GAMES.build(n, L, box));
      const q = L.build[k], ts = mix(q.parts.map((p, i) => ({ p, i }))), put = [];
      box.innerHTML = `<div class="gh"><span>${esc(q.uz)}</span><span>${k + 1} / ${L.build.length}</span></div><div class="slot" id="sl"></div><div class="o" id="tl"></div><p class="res" id="br"></p>`;
      const draw = () => {
        const mk = (t, a) => `<button class="tile" lang="zh" data-${a}="${t.i}">${esc(t.p)}</button>`;
        $('sl').innerHTML = put.map(t => mk(t, 'x')).join(''); $('tl').innerHTML = ts.filter(t => !put.includes(t)).map(t => mk(t, 'y')).join('');
        $('sl').querySelectorAll('[data-x]').forEach(b => b.onclick = () => { put.splice(put.findIndex(t => t.i === +b.dataset.x), 1); $('br').textContent = ''; draw(); });
        $('tl').querySelectorAll('[data-y]').forEach(b => b.onclick = () => { put.push(ts.find(t => t.i === +b.dataset.y)); draw(); if (put.length === ts.length) check(); });
      };
      const check = () => {
        if (put.map(t => t.p).join('') === q.parts.join('')) { $('sl').querySelectorAll('.tile').forEach(x => { x.classList.add('right'); x.disabled = true; }); $('br').textContent = "To'g'ri!"; k++; setTimeout(() => { if ($('sl')) go(); }, 1300); }
        else $('br').textContent = "Tartibi boshqacha. So'zni bosib, qaytarib qo'ying.";
      };
      draw();
    })();
  },
  speed(n, L, box) {
    const all = L.words.map((w, i) => ({ w, i })).filter(x => has(n + 'w' + x.i)), r = mix(all).slice(0, 8); let k = 0, ok = 0, t0 = 0;
    box.innerHTML = `<div class="center"><h3>So'zni eshitasiz, iyeroglifini tez toping</h3><button class="btn" id="st">Boshlash</button></div>`;
    const go = () => {
      if (k === r.length) return again(box, `${ok} / ${r.length} to'g'ri, ${Math.round((Date.now() - t0) / 1000)} soniya`, () => { GAMES.speed(n, L, box); });
      const c = r[k], os = mix([c].concat(mix(all.filter(x => x.i !== c.i)).slice(0, 3)));
      box.innerHTML = `<div class="gh"><span>To'g'ri: ${ok}</span><span>${k + 1} / ${r.length}</span></div><div class="center">${pbtn(n + 'w' + c.i)}<div class="o">${os.map(x => `<button class="tile" lang="zh" data-k="${x.i}">${x.w[0]}</button>`).join('')}</div><p class="res" id="sr"></p></div>`;
      play(n + 'w' + c.i);
      box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { box.querySelectorAll('[data-k]').forEach(x => { x.disabled = true; if (+x.dataset.k === c.i) x.classList.add('right'); }); if (+b.dataset.k === c.i) ok++; else b.classList.add('wrong'); $('sr').textContent = c.w[1] + ': ' + c.w[2]; k++; setTimeout(() => { if (box.contains(b)) go(); }, 1100); });
    };
    $('st').onclick = () => { t0 = Date.now(); go(); };
  }
};

/* ---- writing and speaking ---- */
function strokes(L) {
  if (!window.HanziWriter) return;
  const hw = L.write.map((c, i) => { const el = $('hw' + i), z = el.clientWidth || 140;
    return HanziWriter.create(el, c, { width: z, height: z, padding: 8, strokeColor: '#2A1214', outlineColor: '#EBDAD7', drawingColor: '#C8161D', highlightColor: '#FFD430', drawingWidth: 22, showCharacter: true,
      charDataLoader: (ch, ok, bad) => fetch('/hsk1/strokes/' + ch.charCodeAt(0).toString(16) + '.json').then(r => r.json()).then(ok).catch(bad) }); });
  $('lesson').querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const h = hw[+b.dataset.a]; h.cancelQuiz(); h.animateCharacter(); });
  $('lesson').querySelectorAll('[data-w]').forEach(b => b.onclick = () => { b.textContent = 'Yozing'; hw[+b.dataset.w].quiz({ onComplete: () => { b.textContent = 'Barakalla! Yana'; } }); });
}
function recorder(n, L) {
  $('mod').onclick = () => play(L.task.lines.map(i => n + 'd' + i));
  let mr = null; const b = $('rec');
  b.onclick = async () => {
    if (mr && mr.state === 'recording') return mr.stop();
    let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { $('re').textContent = "Mikrofonga ruxsat bering. Instagram ichida ishlamasa, sahifani Chrome yoki Safari'da oching."; return; }
    $('re').textContent = ''; const ch = []; mr = new MediaRecorder(st); mr.ondataavailable = e => ch.push(e.data);
    mr.onstop = () => { st.getTracks().forEach(t => t.stop()); $('mine').src = URL.createObjectURL(new Blob(ch, { type: mr.mimeType })); $('mine').classList.remove('hide'); b.textContent = 'Qayta yozish'; };
    au.pause(); mr.start(); b.textContent = 'Tugatish'; setTimeout(() => mr.state === 'recording' && mr.stop(), 60000);
  };
}

$('vChip').classList.toggle('hide', !C.FREE.every(n => C.LESSONS[n].video));
loadMe().then(route);
