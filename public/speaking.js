/* Public Speaking A1 page logic (/speaking). Course data: /shared/speaking-course.js (window.SpeakingCourse). */
'use strict';
const C = window.SpeakingCourse;
let ME = null; // { name, waitlist, progress }
let AI_ON = false; // from /api/free/me: AI promises are shown only when the server has AI
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function post(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Xatolik yuz berdi');
  return d;
}

/* ---------- text to speech (browser voice) ---------- */
let voice = null;
function pickVoice() {
  const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
  voice = vs.find(v => /en-GB/i.test(v.lang) && /female|Google UK English Female|Serena|Kate/i.test(v.name))
    || vs.find(v => /en-(GB|US)/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
}
if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function say(text, rate) {
  if (!window.speechSynthesis) return alert("Brauzeringiz ovozli o'qishni qo'llamaydi");
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(String(text).replace(/\//g, ','));
  u.lang = voice ? voice.lang : 'en-GB'; if (voice) u.voice = voice; u.rate = rate || 0.9;
  speechSynthesis.speak(u);
  return u;
}
function sayAll(lines) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  lines.forEach(t => { const u = new SpeechSynthesisUtterance(t); u.lang = voice ? voice.lang : 'en-GB'; if (voice) u.voice = voice; u.rate = 0.9; speechSynthesis.speak(u); });
}

/* ---------- list ---------- */
function renderList() {
  const box = $('lessons'); const p = (ME && ME.progress) || {};
  box.innerHTML = C.TOPICS.map(t => {
    const free = C.FREE.includes(t.n);
    const pr = p[t.n] || {};
    const tag = free ? 'Bepul' : "To'liq kursda";
    const done = free && pr.spoke ? `<div class="done">✓ Gapirdingiz${pr.best ? ' · ' + pr.best + '/10' : ''}</div>` : '';
    return `<button class="ls ${free ? '' : 'locked'}" ${free ? `onclick="openLesson(${t.n})"` : 'disabled aria-disabled="true"'}>
      <span class="tag">${tag}</span><div class="n">${t.n}-dars</div><h3>${esc(t.title)}</h3><p>${esc(t.uz)}</p>${done}</button>`;
  }).join('');
  if (ME && ME.waitlist) { $('waitText').textContent = "Rahmat! Siz ro'yxatdasiz: to'liq kurs boshlanganda birinchi bo'lib xabar olasiz."; $('waitBtn').classList.add('hide'); }
}

/* ---------- join ---------- */
$('joinForm').addEventListener('submit', async (e) => {
  e.preventDefault(); $('joinErr').textContent = '';
  const btn = e.target.querySelector('button'); btn.disabled = true;
  try {
    const src = new URLSearchParams(location.search).get('from') || 'site';
    await post('/api/free/join', { name: $('nm').value, phone: $('ph').value, source: src });
    await loadMe();
    const want = Number(sessionStorage.getItem('jpWant') || 0); sessionStorage.removeItem('jpWant');
    if (want) openLesson(want); else document.getElementById('listView').scrollIntoView({ behavior: 'smooth' });
  } catch (err) { $('joinErr').textContent = err.message; }
  btn.disabled = false;
});

async function loadMe() {
  try { const r = await fetch('/api/free/me', { cache: 'no-store' }); const d = await r.json(); ME = d.lead; AI_ON = !!d.ai; } catch (e) { ME = null; }
  $('aiLead').classList.toggle('hide', !AI_ON); $('aiChip').classList.toggle('hide', !AI_ON);
  $('videoChip').classList.toggle('hide', !C.FREE.every(n => C.LESSONS[n].video));
  $('joinCard').classList.toggle('hide', !!ME); $('helloCard').classList.toggle('hide', !ME);
  if (ME) $('helloName').textContent = 'Xush kelibsiz, ' + ME.name + '!';
  renderList();
}

async function joinWaitlist(btn) {
  if (!ME) { $('hero').scrollIntoView({ behavior: 'smooth' }); $('nm').focus(); return; }
  btn.disabled = true;
  try { await post('/api/free/waitlist'); ME.waitlist = true; renderList(); const s = document.querySelectorAll('.waitDone'); s.forEach(x => x.classList.remove('hide')); document.querySelectorAll('.waitAsk').forEach(x => x.classList.add('hide')); }
  catch (e) { alert(e.message); btn.disabled = false; }
}

/* ---------- lesson ---------- */
function ytEmbed(url) {
  const m = /(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{6,})/.exec(String(url || ''));
  return m ? 'https://www.youtube.com/embed/' + m[1] + '?rel=0' : null;
}
function openLesson(n) {
  if (!ME) { sessionStorage.setItem('jpWant', n); $('hero').scrollIntoView({ behavior: 'smooth' }); setTimeout(() => $('nm').focus(), 400); return; }
  if (!C.FREE.includes(n)) return;
  location.hash = 'lesson-' + n;
}
function showFromHash() {
  const m = /^#lesson-(\d+)$/.exec(location.hash);
  const n = m ? Number(m[1]) : 0;
  if (!n || !ME || !C.FREE.includes(n)) { $('lessonView').classList.add('hide'); $('listView').classList.remove('hide'); $('hero').classList.remove('hide'); return; }
  renderLesson(n);
}
window.addEventListener('hashchange', showFromHash);

function renderLesson(n) {
  const t = C.TOPICS[n - 1], L = C.LESSONS[n];
  const v = ytEmbed(L.video);
  const isLast = n === C.FREE[C.FREE.length - 1];
  const el = $('lessonView');
  el.innerHTML = `
  <div class="lhead"><button class="back" onclick="location.hash=''">← Barcha darslar</button></div>
  <div class="ltitle">${n}-dars. ${esc(t.title)}</div><p class="lsub">${esc(t.uz)}</p>
  ${v ? `<div class="video"><iframe src="${v}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen title="Video dars"></iframe></div>` : ''}

  <div class="card step"><h3><span class="num">1</span>Dars maqsadi</h3><p>${esc(L.goal)}</p>
    <p style="margin-top:10px"><b>Warm-up:</b> ${esc(L.warmup)} <button class="say" title="Tinglash" onclick="say(${esc(JSON.stringify(L.warmup))})">🔊</button></p></div>

  <div class="card step"><h3><span class="num">2</span>Kerakli iboralar <span style="font-weight:400;color:var(--muted);font-size:14px">· 🔊 bosib tinglang va takrorlang</span></h3>
    ${L.phrases.map(p => `<div class="ph"><button class="say" onclick="say(${esc(JSON.stringify(p[0]))})">🔊</button><span class="en">${esc(p[0])}</span><span class="uz">${esc(p[1])}</span></div>`).join('')}
    ${L.words ? `<h3 style="margin-top:16px;font-size:15.5px">So'zlar</h3>${L.words.map(p => `<div class="ph"><button class="say" onclick="say(${esc(JSON.stringify(p[0]))})">🔊</button><span class="en">${esc(p[0])}</span><span class="uz">${esc(p[1])}</span></div>`).join('')}` : ''}
  </div>

  <div class="card step"><h3><span class="num">3</span>Dialog</h3>
    ${L.dialogue.map(d => `<div class="dl"><b>${esc(d[0])}:</b><span>${esc(d[1])}</span></div>`).join('')}
    <button class="btn ghost" style="margin-top:10px" onclick='sayAll(${esc(JSON.stringify(L.dialogue.map(d => d[1])))})'>🔊 Dialogni tinglash</button>
    <p class="note">Maslahat: dialogni 2–3 marta tinglang, keyin rollarni almashtirib, ovoz chiqarib o'qing.</p></div>

  <div class="card step"><h3><span class="num">4</span>Grammatika: ${esc(L.tip.title)}</h3><div class="tip">${esc(L.tip.text)}</div></div>

  <div class="card step"><h3><span class="num">5</span>Mini-test</h3><div id="quiz"></div><p id="quizRes" style="font-weight:700;margin-top:8px"></p></div>

  <div class="card step"><h3><span class="num">6</span>Speaking: ${esc(L.task.title)}</h3>
    <p>Quyidagi savollarga javob berib, <b>ovozingizni yozing</b>. ${AI_ON ? 'AI javobingizni tekshirib, baho va maslahat beradi.' : "Keyin o'zingizni tinglab, namuna javob bilan solishtiring."}</p>
    <ol class="prompts">${L.task.prompts.map(p => `<li>${esc(p)}</li>`).join('')}</ol>
    <button class="btn ghost" onclick="const m=document.getElementById('model');m.style.display=m.style.display==='block'?'none':'block'">💡 Namuna javobni ko'rish</button>
    <div class="model" id="model">${esc(L.task.model)} <button class="say" onclick="say(${esc(JSON.stringify(L.task.model))})">🔊</button></div>
    <div class="rec" id="rec">
      <button class="btn red" id="recBtn">🎙 Yozishni boshlash</button><span class="timer hide" id="timer">0:00</span><span class="dot hide" id="dot"></span>
    </div>
    <audio id="player" controls class="hide"></audio>
    <div class="rec hide" id="sendRow"><button class="btn${AI_ON ? '' : ' hide'}" id="sendBtn">🤖 AI'ga tekshirtirish</button><button class="btn ghost" id="againBtn">↺ Qayta yozish</button></div>
    <div class="err" id="recErr"></div>
    <div id="fb"></div>
  </div>

  ${isLast ? `<div class="wait"><div class="grow"><h3>🎉 Bepul darslarni tugatdingiz!</h3><p class="waitAsk ${ME.waitlist ? 'hide' : ''}">Davom etamizmi? To'liq 20 darslik kursga oldindan yoziling: kurs boshlanganda birinchi bo'lib xabar olasiz.</p><p class="waitDone ${ME.waitlist ? '' : 'hide'}">Rahmat! Siz ro'yxatdasiz: to'liq kurs boshlanganda birinchi bo'lib xabar olasiz.</p></div>
     <button class="btn waitAsk ${ME.waitlist ? 'hide' : ''}" onclick="joinWaitlist(this)">To'liq kursga yozilish</button></div>` : ''}
  <div class="nextbar">
    ${n > 1 ? `<button class="btn ghost" onclick="openLesson(${n - 1})">← ${n - 1}-dars</button>` : ''}
    ${!isLast ? `<button class="btn" onclick="finish(${n}).then(()=>openLesson(${n + 1}))">Keyingi dars: ${n + 1} →</button>` : `<button class="btn ghost" onclick="finish(${n}).then(()=>location.hash='')">Barcha darslar</button>`}
  </div>`;
  $('listView').classList.add('hide'); $('hero').classList.add('hide'); el.classList.remove('hide');
  window.scrollTo(0, 0);
  renderQuiz(n, L.quiz);
  setupRecorder(n);
}

function renderQuiz(n, quiz) {
  let right = 0, answered = 0;
  $('quiz').innerHTML = quiz.map((q, i) => `<div class="q" data-i="${i}"><p>${i + 1}. ${esc(q.q)}</p><div class="opts">${q.o.map((o, j) => `<button class="opt" data-j="${j}">${esc(o)}</button>`).join('')}</div></div>`).join('');
  $('quiz').querySelectorAll('.q').forEach(div => {
    const q = quiz[Number(div.dataset.i)];
    div.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      if (div.dataset.done) return; div.dataset.done = 1; answered++;
      const j = Number(b.dataset.j);
      if (j === q.a) { b.classList.add('ok'); right++; } else { b.classList.add('no'); div.querySelectorAll('.opt')[q.a].classList.add('ok'); }
      if (answered === quiz.length) {
        $('quizRes').textContent = `Natija: ${right}/${quiz.length} ` + (right === quiz.length ? '🎉 Zo\'r!' : right >= 3 ? '👍 Yaxshi!' : "💪 Iboralarni yana bir bor takrorlang");
        post('/api/free/progress', { lesson: n, quiz: right }).catch(() => {});
      }
    });
  });
}

function finish(n) { return post('/api/free/progress', { lesson: n, done: true }).catch(() => {}).then(loadMe); }

/* ---------- recorder ---------- */
function setupRecorder(n) {
  let mr = null, chunks = [], blob = null, t0 = 0, tick = null, stream = null;
  const MAX = 90;
  const recBtn = $('recBtn'), timer = $('timer'), dot = $('dot'), player = $('player'), sendRow = $('sendRow'), err = $('recErr');
  function stopAll() { if (tick) clearInterval(tick); tick = null; timer.classList.add('hide'); dot.classList.add('hide'); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; }
  recBtn.onclick = async () => {
    err.textContent = '';
    if (mr && mr.state === 'recording') { mr.stop(); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) { err.textContent = "Bu brauzerda ovoz yozib bo'lmaydi. Chrome yoki Safari'ning yangi versiyasidan foydalaning."; return; }
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { err.textContent = "Mikrofonga ruxsat bering: brauzer so'raganda \"Allow / Ruxsat berish\" ni bosing."; return; }
    const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find(x => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(x)) || '';
    mr = new MediaRecorder(stream, type ? { mimeType: type } : undefined); chunks = [];
    mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    mr.onstop = () => {
      stopAll();
      blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
      player.src = URL.createObjectURL(blob); player.classList.remove('hide');
      recBtn.classList.add('hide'); sendRow.classList.remove('hide');
    };
    mr.start(); t0 = Date.now();
    recBtn.textContent = '⏹ Tugatish'; timer.classList.remove('hide'); dot.classList.remove('hide'); timer.textContent = '0:00';
    tick = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); timer.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if (s >= MAX) mr.stop(); }, 250);
  };
  $('againBtn').onclick = () => { blob = null; player.classList.add('hide'); sendRow.classList.add('hide'); recBtn.classList.remove('hide'); recBtn.textContent = '🎙 Yozishni boshlash'; $('fb').innerHTML = ''; };
  $('sendBtn').onclick = async () => {
    if (!blob) return; err.textContent = '';
    const btn = $('sendBtn'); btn.disabled = true; btn.textContent = '⏳ Tekshirilmoqda…';
    try {
      const fd = new FormData(); fd.append('lesson', n);
      fd.append('audio', blob, 'speaking.' + (/mp4/.test(blob.type) ? 'm4a' : /ogg/.test(blob.type) ? 'ogg' : 'webm'));
      const r = await fetch('/api/free/speak', { method: 'POST', body: fd });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Xatolik');
      showFeedback(d); loadMe();
    } catch (e) { err.textContent = e.message; }
    btn.disabled = false; btn.textContent = "🤖 AI'ga tekshirtirish";
  };
}

function showFeedback(d) {
  const emoji = d.score >= 8 ? '🌟' : d.score >= 5 ? '👍' : '💪';
  $('fb').innerHTML = `<div class="fb">
    <div class="score"><span class="big">${d.score}/10</span><span style="font-size:28px">${emoji}</span></div>
    <p>${esc(d.praise)}</p>
    <h4>Siz aytdingiz:</h4><p style="color:var(--muted);font-style:italic">"${esc(d.transcript)}"</p>
    ${d.mistakes && d.mistakes.length ? `<h4>Tuzatishlar:</h4>${d.mistakes.map(m => `<div class="mist"><s>${esc(m.said)}</s> → <b>${esc(m.better)}</b><br><span style="color:var(--muted)">${esc(m.why)}</span></div>`).join('')}` : ''}
    ${d.missing ? `<h4>Javob berilmagan savollar:</h4><p>${esc(d.missing)}</p>` : ''}
    ${d.better_answer ? `<h4>Yaxshilangan javobingiz:</h4><p>${esc(d.better_answer)} <button class="say" onclick="say(${esc(JSON.stringify(d.better_answer))})">🔊</button></p>` : ''}
    ${d.tip ? `<h4>Maslahat:</h4><p>${esc(d.tip)}</p>` : ''}
    <p class="note">Yaxshilangan javobni tinglab, yana bir marta yozib ko'ring: har safar natija oshadi!</p></div>`;
  $('fb').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

loadMe().then(showFromHash);
