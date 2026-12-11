/* IRMM Education — web server.
 * Node + Express. Data: PostgreSQL (DATABASE_URL) or an embedded Postgres (PGlite) folder for local use.
 * AI: free Groq API (GROQ_API_KEY) or Anthropic Claude API (ANTHROPIC_API_KEY).
 */
'use strict';
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const core = require('../shared/core.js');
const { openDb } = require('./db');
const { makeAi, transcribe } = require('./ai');

const PORT = process.env.PORT || 3000;
const ROOT = path.join(__dirname, '..');

async function main() {
  const db = await openDb();
  const secretDoc = db.store.get('auth', 'secret');
  const SECRET = process.env.JWT_SECRET || (secretDoc && secretDoc.value) || crypto.randomBytes(32).toString('hex');
  if (!process.env.JWT_SECRET && !secretDoc) await db.store.put('auth', { id: 'secret', value: SECRET });
  const ai = makeAi();

  const app = express();
  app.set('trust proxy', 1);
  app.use(require('compression')()); // gzip: pages and scripts load about 4x faster on phones
  app.use(express.json({ limit: '5mb' }));
  app.use(cookieParser());

  const loginAttempts = new Map();
  // Only FAILED logins count. A whole class shares one school IP, so the IP limit is high; each login has its own limit.
  function tooMany(key, max) { const rec = loginAttempts.get(key); return !!rec && Date.now() - rec.t < 15 * 60e3 && rec.n >= max; }
  function failed(key) { const now = Date.now(); const rec = loginAttempts.get(key); if (!rec || now - rec.t > 15 * 60e3) loginAttempts.set(key, { n: 1, t: now }); else rec.n++; }

  function userFromReq(req) {
    const tok = req.cookies && req.cookies.irmm;
    if (!tok) return null;
    try {
      const u = jwt.verify(tok, SECRET);
      if (u.role === 'student') {
        const s = db.store.get('students', u.studentId);
        if (!s || s.active === false) return null;
        return { role: 'student', id: s.id, studentId: s.id, groupId: s.groupId };
      }
      return u;
    } catch (e) { return null; }
  }
  function setSession(res, payload) {
    res.cookie('irmm', jwt.sign(payload, SECRET, { expiresIn: '30d' }), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 30 * 864e5 });
  }
  // Turns an uploaded voice file (/files/<id>/...) into text with free Groq Whisper.
  async function transcribeFile(url) {
    const m = /^\/files\/([^/?#]+)/.exec(String(url || '')); if (!m) return null;
    const f = await db.getFile(m[1]); if (!f) return null;
    return transcribe(f.data, f.name, f.type);
  }
  // Telegram bot for attendance codes (free). The teacher pastes the bot token in Settings.
  let baseUrl = (process.env.RENDER_EXTERNAL_URL || process.env.PUBLIC_URL || '').replace(/\/+$/, '');
  async function tgApi(token, method, body) {
    const r = await fetch('https://api.telegram.org/bot' + token + '/' + method, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
    const j = await r.json().catch(() => ({}));
    if (!j.ok) { const e = new Error(j.description || ('Telegram error ' + r.status)); e.code = 'bad_request'; throw e; }
    return j.result;
  }
  const tg = {
    send: (token, chatId, text) => tgApi(token, 'sendMessage', { chat_id: chatId, text }),
    unhook: (token) => tgApi(token, 'deleteWebhook', {}),
    setup: async (token, hookKey) => {
      let me; try { me = await tgApi(token, 'getMe'); } catch (e) { const x = new Error('Telegram did not accept this token. Copy it again from @BotFather.'); x.code = 'bad_request'; throw x; }
      if (!baseUrl) { const x = new Error('The site address is unknown. Open the site by its address and try again.'); x.code = 'bad_request'; throw x; }
      await tgApi(token, 'setWebhook', { url: baseUrl + '/api/tg/' + hookKey, allowed_updates: ['message'] });
      return me.username;
    }
  };
  function ctxFor(user) {
    return { user, store: db.store, ai, tg, transcribeFile, hash: (pw) => bcrypt.hash(String(pw), 10), now: () => new Date().toISOString() };
  }
  app.post('/api/tg/:key', async (req, res) => {
    try { await core.api.tgUpdate(ctxFor(null), { key: req.params.key, update: req.body || {} }); } catch (e) { if (e.code !== 'not_found') console.error('Telegram update:', e.message); }
    res.json({ ok: true });
  });

  // Unit games (6 per unit, Units 1–13) are added to the A1 course automatically, so students can play at once.
  try {
    const r = await require('../shared/unit-games.js').seed(core.api, ctxFor({ role: 'teacher', id: 'teacher' }));
    if (r.added || r.updated) console.log('Unit games: ' + r.added + ' added, ' + r.updated + ' updated');
  } catch (e) { console.error('Unit games seed failed:', e.message); }
  // Extra games: New Year (6 phone + 3 class games) and Unit 12 class games.
  try {
    const r = await require('../shared/extra-games.js').seed(core.api, ctxFor({ role: 'teacher', id: 'teacher' }));
    if (r.added || r.updated) console.log('Extra games: ' + r.added + ' added, ' + r.updated + ' updated');
  } catch (e) { console.error('Extra games seed failed:', e.message); }
  // Final exam: 4 variants × 50 questions (the 200 yakuniy questions) are added to the A1 course automatically.
  try {
    const r = await require('../shared/final-exam.js').seed(core.api, ctxFor({ role: 'teacher', id: 'teacher' }));
    if (r.added || r.updated) console.log('Final exam variants: ' + r.added + ' added, ' + r.updated + ' updated');
  } catch (e) { console.error('Final exam seed failed:', e.message); }
  try {
    const r = await core.api.upgradeA1Grading(ctxFor({ role: 'teacher', id: 'teacher' }));
    if (r.changed) console.log('A1 grading upgraded: ' + r.changed + ' changes');
  } catch (e) { console.error('A1 grading upgrade failed:', e.message); }

  app.get('/api/status', (req, res) => {
    res.json({ setup: !!db.store.get('auth', 'teacher'), ai: ai.enabled, aiProvider: ai.provider, user: userFromReq(req) ? true : false });
  });

  app.post('/api/setup', async (req, res) => {
    if (db.store.get('auth', 'teacher')) return res.status(400).json({ error: 'Already set up' });
    const { name, username, password } = req.body || {};
    if (!username || !password || String(password).length < 8) return res.status(400).json({ error: 'Choose a login and a password of at least 8 characters' });
    await db.store.put('auth', { id: 'teacher', username: String(username).trim().toLowerCase(), pwHash: await bcrypt.hash(String(password), 10) });
    await db.store.put('settings', Object.assign(db.store.get('settings', 'main') || { id: 'main' }, { teacherName: name || 'Teacher', institution: 'Julia Polyglot' }));
    setSession(res, { role: 'teacher', id: 'teacher' });
    res.json({ ok: true });
  });

  app.post('/api/login', async (req, res) => {
    const ip = req.ip || 'x';
    const username = String((req.body || {}).username || '').toLowerCase().replace(/\s+/g, '').replace(/[’'`ʻʼ‘]/g, '');
    const password = String((req.body || {}).password || '').trim();
    if (tooMany('ip:' + ip, 300) || tooMany('u:' + username, 10)) return res.status(429).json({ error: 'Too many attempts. Try again in 15 minutes.' });
    const t = db.store.get('auth', 'teacher');
    if (t && t.username === username && await bcrypt.compare(password, t.pwHash)) { setSession(res, { role: 'teacher', id: 'teacher' }); return res.json({ role: 'teacher' }); }
    const s = db.store.all('students').find(x => String(x.username).toLowerCase() === username);
    if (s && s.active !== false && s.pwHash && await bcrypt.compare(password, s.pwHash)) { setSession(res, { role: 'student', studentId: s.id }); return res.json({ role: 'student' }); }
    failed('ip:' + ip); failed('u:' + username);
    res.status(401).json({ error: 'Wrong login or password' });
  });

  app.post('/api/logout', (req, res) => { res.clearCookie('irmm'); res.json({ ok: true }); });

  app.post('/api/password', async (req, res) => {
    const u = userFromReq(req); if (!u) return res.status(401).json({ error: 'Please log in' });
    const { oldPassword, newPassword } = req.body || {};
    if (!newPassword || String(newPassword).length < 6) return res.status(400).json({ error: 'New password must have at least 6 characters' });
    if (u.role === 'teacher') {
      const t = db.store.get('auth', 'teacher');
      if (!await bcrypt.compare(String(oldPassword || ''), t.pwHash)) return res.status(400).json({ error: 'Current password is wrong' });
      t.pwHash = await bcrypt.hash(String(newPassword), 10); await db.store.put('auth', t);
    } else {
      const s = db.store.get('students', u.studentId);
      if (!await bcrypt.compare(String(oldPassword || ''), s.pwHash)) return res.status(400).json({ error: 'Current password is wrong' });
      s.pwHash = await bcrypt.hash(String(newPassword), 10); delete s.initialPassword; await db.store.put('students', s);
    }
    res.json({ ok: true });
  });

  const QRCode = require('qrcode');
  // Public classroom-screen page for QR attendance: /qr/<session>/<key> (no login; shows only the changing QR).
  app.get('/api/qrdisplay/:s/:k', async (req, res) => {
    try {
      const d = await core.api.qrDisplay(ctxFor(null), { s: req.params.s, k: req.params.k });
      const url = (req.headers['x-forwarded-proto'] || req.protocol) + '://' + req.get('host') + '/?checkin=' + encodeURIComponent(req.params.s) + '.' + d.code;
      d.svg = d.open ? await QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' }) : '';
      delete d.code; res.setHeader('Cache-Control', 'no-store'); res.json(d);
    } catch (e) { res.status(404).json({ error: 'Not found' }); }
  });
  // Short way for the classroom computer: open /qr and type the 4-digit PIN shown on the teacher's screen.
  app.get('/api/qrpin/:pin', async (req, res) => {
    try { res.json(await core.api.qrByPin(ctxFor(null), { pin: req.params.pin })); } catch (e) { res.status(404).json({ error: 'Not found' }); }
  });
  app.get('/qr', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.send(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>QR attendance</title>
<style>body{margin:0;font-family:system-ui,sans-serif;background:#0f2a5c;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;gap:16px}
input{font-size:48px;width:220px;text-align:center;border-radius:14px;border:0;padding:10px;letter-spacing:10px}button{font-size:24px;padding:12px 28px;border-radius:12px;border:0;background:#fff;color:#0f2a5c;font-weight:700;cursor:pointer}p{opacity:.9;font-size:20px;margin:0}</style></head>
<body><h1>QR attendance</h1><p>Enter the 4-digit PIN from the teacher's screen</p><input id="p" inputmode="numeric" maxlength="4" autofocus><button id="b">Show QR</button><p id="e"></p>
<script>async function go(){const v=document.getElementById('p').value.trim();const r=await fetch('/api/qrpin/'+encodeURIComponent(v),{cache:'no-store'});if(!r.ok){document.getElementById('e').textContent='Wrong PIN or attendance is closed';return;}const d=await r.json();location.href='/qr/'+encodeURIComponent(d.s)+'/'+d.k;}
document.getElementById('b').onclick=go;document.getElementById('p').onkeydown=e=>{if(e.key==='Enter')go();};</script></body></html>`);
  });
  app.get('/qr/:s/:k', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.send(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>QR attendance</title>
<style>body{margin:0;font-family:system-ui,sans-serif;background:#0f2a5c;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;gap:14px}
#q{background:#fff;border-radius:18px;padding:14px;width:min(78vh,90vw);aspect-ratio:1}#q svg{width:100%;height:100%}h1{margin:0;font-size:clamp(20px,3.5vh,36px)}p{margin:0;font-size:clamp(14px,2.4vh,24px);opacity:.9}</style></head>
<body><h1 id="g">QR attendance</h1><div id="q"></div><p id="i"></p><p id="c"></p>
<script>
const api='/api/qrdisplay/${encodeURIComponent(req.params.s)}/${encodeURIComponent(req.params.k)}';
const hm=d=>new Date(d).toTimeString().slice(0,5);
async function load(){try{const r=await fetch(api,{cache:'no-store'});const d=await r.json();if(!r.ok)throw 0;
document.getElementById('g').textContent=d.group+' — QR attendance';
if(!d.open){document.getElementById('q').innerHTML='';document.getElementById('i').textContent='Attendance is closed.';return;}
document.getElementById('q').innerHTML=d.svg;
const until=new Date(Date.parse(d.startAt)+d.graceMin*60000);
document.getElementById('i').textContent='Start '+hm(d.startAt)+' · present until '+hm(until)+' · after that = NB';
document.getElementById('c').textContent='Checked in: '+d.checked+'  ·  Log in on your phone, then scan';
setTimeout(load,d.nextInMs+300);}catch(e){document.getElementById('i').textContent='Connecting…';setTimeout(load,4000);}}
load();setInterval(()=>{},1000);
</script></body></html>`);
  });

  app.post('/api/call/:fn', async (req, res) => {
    const fn = core.api[req.params.fn];
    if (!fn || !Object.prototype.hasOwnProperty.call(core.api, req.params.fn)) return res.status(404).json({ error: 'Unknown action' });
    const user = userFromReq(req);
    if (!user && req.params.fn !== 'meta') return res.status(401).json({ error: 'Please log in' });
    if (!baseUrl && req.get('host') && !/^(localhost|127\.)/.test(req.get('host'))) baseUrl = (req.headers['x-forwarded-proto'] || req.protocol) + '://' + req.get('host');
    try {
      const out = await fn(ctxFor(user), req.body || {});
      res.json({ ok: true, data: out === undefined ? null : out });
    } catch (e) {
      const status = e.code === 'forbidden' ? 403 : e.code === 'unauthorized' ? 401 : e.code === 'not_found' ? 404 : e.code === 'ai_off' ? 503 : 400;
      if (status >= 500 || !e.code) console.error(e);
      res.status(status).json({ error: e.message || 'Something went wrong' });
    }
  });

  // QR picture (SVG) for the teacher's attendance screen.
  app.get('/api/qr.svg', async (req, res) => {
    const user = userFromReq(req); if (!user || user.role !== 'teacher') return res.status(401).send('Please log in');
    const text = String(req.query.t || '').slice(0, 500);
    if (!text) return res.status(400).send('No text');
    res.setHeader('Content-Type', 'image/svg+xml'); res.setHeader('Cache-Control', 'no-store');
    res.send(await QRCode.toString(text, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' }));
  });

  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: (Number(process.env.MAX_UPLOAD_MB) || 50) * 1024 * 1024 } });
  app.post('/api/upload', upload.single('file'), async (req, res) => {
    const user = userFromReq(req); if (!user) return res.status(401).json({ error: 'Please log in' });
    if (!req.file) return res.status(400).json({ error: 'No file' });
    const id = core.uid('f');
    await db.saveFile({ id, name: req.file.originalname, type: req.file.mimetype, data: req.file.buffer, owner: user.role === 'teacher' ? 'teacher' : user.studentId });
    res.json({ url: '/files/' + id + '/' + encodeURIComponent(req.file.originalname), name: req.file.originalname, size: req.file.size });
  });
  app.get(['/files/:id', '/files/:id/:name'], async (req, res) => {
    const user = userFromReq(req); if (!user) return res.status(401).send('Please log in');
    const f = await db.getFile(req.params.id); if (!f) return res.status(404).send('Not found');
    if (user.role === 'student' && f.owner !== 'teacher' && f.owner !== user.studentId) return res.status(403).send('Forbidden');
    res.setHeader('Content-Type', f.type || 'application/octet-stream');
    res.setHeader('Content-Disposition', 'inline; filename="' + encodeURIComponent(f.name) + '"');
    res.send(f.data);
  });

  // Our own pages and scripts: the browser always asks for the newest version (no old menu after an update).
  const fresh = { setHeaders: (res) => res.setHeader('Cache-Control', 'no-cache') };
  app.use('/shared', express.static(path.join(ROOT, 'shared'), fresh));
  app.use('/vendor/chart.js', express.static(path.join(ROOT, 'node_modules/chart.js/dist'), { maxAge: '7d' }));
  app.use('/vendor/xlsx', express.static(path.join(ROOT, 'node_modules/xlsx/dist'), { maxAge: '7d' }));
  app.use('/vendor/jspdf', express.static(path.join(ROOT, 'node_modules/jspdf/dist'), { maxAge: '7d' }));
  app.use('/vendor/jspdf-autotable', express.static(path.join(ROOT, 'node_modules/jspdf-autotable/dist'), { maxAge: '7d' }));
  app.use(express.static(path.join(ROOT, 'public'), fresh));
  app.use((req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(ROOT, 'public/index.html')); });

  app.listen(PORT, () => console.log('Julia Polyglot running on http://localhost:' + PORT + (ai.enabled ? ' (AI on)' : ' (AI off: set GROQ_API_KEY)')));
}

main().catch(e => { console.error(e); process.exit(1); });
