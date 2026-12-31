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
const { mountInstagram } = require('./instagram');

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
  app.use(express.json({ limit: '5mb', verify: (req, res, buf) => { if (req.url.startsWith('/webhooks/')) req.rawBody = buf; } }));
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
  const videoUrl = require('./video').videoSigner();
  const freeVideos = require('./free-video-page').mount(app, { db, userFromReq, root: ROOT, videoUrl }); // teacher page /videolar
  const freeLessonVideo = (n) => freeVideos.link(n); // lesson videos: YouTube id or a signed Bunny Stream link
  function ctxFor(user) {
    return { user, store: db.store, ai, transcribeFile, hear: transcribe, fileOwner: db.fileOwner, delFile: db.delFile, videoUrl, freeLessonVideo, hash: (pw) => bcrypt.hash(String(pw), 10), now: () => new Date().toISOString() };
  }

  // Unit games (6 per unit, Units 1–13) are added to the A1 course automatically, so students can play at once.
  try {
    const r = await require('../shared/unit-games.js').seed(core.api, ctxFor({ role: 'teacher', id: 'teacher' }));
    if (r.added || r.updated) console.log('Unit games: ' + r.added + ' added, ' + r.updated + ' updated');
  } catch (e) { console.error('Unit games seed failed:', e.message); }
  // Final exam: 4 variants × 50 questions (the 200 yakuniy questions) are added to the A1 course automatically.
  try {
    const r = await require('../shared/final-exam.js').seed(core.api, ctxFor({ role: 'teacher', id: 'teacher' }));
    if (r.added || r.updated) console.log('Final exam variants: ' + r.added + ' added, ' + r.updated + ' updated');
  } catch (e) { console.error('Final exam seed failed:', e.message); }
  try {
    const r = await core.api.upgradeA1Grading(ctxFor({ role: 'teacher', id: 'teacher' }));
    if (r.changed) console.log('A1 grading upgraded: ' + r.changed + ' changes');
  } catch (e) { console.error('A1 grading upgrade failed:', e.message); }

  // Free starter course + free group for Instagram sign-ups (/bepul). Only free students see it; they see nothing else.
  try {
    const r = await require('../shared/free-course.js').seed(core.api, ctxFor({ role: 'teacher', id: 'teacher' }));
    if (r.tasks || r.games) console.log('Free course: ' + r.tasks + ' tasks, ' + r.games + ' games added/updated');
  } catch (e) { console.error('Free course seed failed:', e.message); }
  let voice = {}; try { voice = require('../public/voice/en/index.json'); } catch (e) { /* no recordings */ }
  require('../shared/free-battle.js').install(core, voice); // battles between students of one path course
  const practice = require('../shared/practice.js'); core.usePractice(practice.summary); // daily practice, speaking, league, Mrs Julia
  require('../shared/live-arena.js').install(core); // live games at a fixed hour, students sign up before
  practice.install(core, { voice: require('./julia-voice').makeJuliaVoice(process.env) });
  require('../shared/path-course.js').install(core); // loading a paid path course from the teacher's file
  const freeSignup = require('./free-signup');
  freeSignup.mount(app, { db, core, ctxFor, setSession, userFromReq, root: ROOT });

  require('./course-page').mount(app, { db, uid: core.uid, root: ROOT, lessonVideo: (n) => videoUrl(freeVideos.link(n)) }); // /kurs: about the paid course; /julia: the link in the Instagram profile

  // Autopilot: CRM (/crm), placement test (/test), Telegram bot, payments with approval, reminders, daily report.
  const autopilot = require('./autopilot').mount(app, { db, core, ai, ctxFor, userFromReq, root: ROOT, tgBase: process.env.TG_API_BASE });
  setInterval(autopilot.tick, 60e3).unref();

  app.get('/api/status', (req, res) => {
    res.json({ setup: !!db.store.get('auth', 'teacher'), ai: ai.enabled, aiProvider: ai.provider, instagram: true, permanentStorage: db.permanent, user: userFromReq(req) ? true : false });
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
    // Free sign-ups log in with their phone number or Telegram name, typed in any format (+998 90 123-45-67, @name).
    const ckey = freeSignup.contactKey((req.body || {}).username);
    if (tooMany('ip:' + ip, 300) || tooMany('u:' + username, 10) || (ckey && tooMany('u:' + ckey, 10))) return res.status(429).json({ error: 'Too many attempts. Try again in 15 minutes.' });
    const t = db.store.get('auth', 'teacher');
    if (t && t.username === username && await bcrypt.compare(password, t.pwHash)) { setSession(res, { role: 'teacher', id: 'teacher' }); return res.json({ role: 'teacher' }); }
    const s = db.store.all('students').find(x => String(x.username).toLowerCase() === username) || (ckey ? db.store.all('students').find(x => x.free && String(x.username).toLowerCase() === ckey) : null);
    if (s && s.active !== false && s.pwHash && await bcrypt.compare(password, s.pwHash)) { setSession(res, { role: 'student', studentId: s.id }); return res.json({ role: 'student' }); }
    failed('ip:' + ip); failed('u:' + username); if (ckey && ckey !== username) failed('u:' + ckey);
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

  // Public "Muallif haqida" (About the author) page: open to everyone, no login. Data: shared/author.js.
  app.get(['/muallif', '/about'], (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(ROOT, 'public/muallif.html')); });

  // Public privacy policy (needed for Meta lead forms).
  app.get(['/maxfiylik', '/privacy'], (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(ROOT, 'public/maxfiylik.html')); });

  // Free public Speaking A1 mini-course (/speaking) for Instagram followers.
  require('./free-course').mount(app, { db, ai, transcribe, SECRET, userFromReq, uid: core.uid, root: ROOT });

  app.post('/api/call/:fn', async (req, res) => {
    const fn = core.api[req.params.fn];
    if (!fn || !Object.prototype.hasOwnProperty.call(core.api, req.params.fn)) return res.status(404).json({ error: 'Unknown action' });
    const user = userFromReq(req);
    if (!user && req.params.fn !== 'meta') return res.status(401).json({ error: 'Please log in' });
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

  mountInstagram(app, { db, ai, transcribe, userFromReq }); // Instagram Direct auto-reply (webhook + teacher page)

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
    // iPhones play sound and video only from servers that answer "Range" requests.
    const d = f.data, m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || ''); res.setHeader('Accept-Ranges', 'bytes');
    if (!m || (!m[1] && !m[2])) return res.send(d);
    const a = m[1] ? Number(m[1]) : Math.max(0, d.length - Number(m[2])), b = m[1] && m[2] ? Math.min(Number(m[2]), d.length - 1) : d.length - 1;
    if (a > b) { res.setHeader('Content-Range', 'bytes */' + d.length); return res.status(416).end(); }
    res.status(206).setHeader('Content-Range', 'bytes ' + a + '-' + b + '/' + d.length); res.end(d.subarray(a, b + 1));
  });

  // Our own pages and scripts: the browser always asks for the newest version (no old menu after an update).
  const fresh = { setHeaders: (res) => res.setHeader('Cache-Control', 'no-cache') };
  // Only the files public pages need. The IUSI course, its tests and exam answers are never served as files: they are read
  // through /api/call, which shows a course only to students of its groups.
  const OPEN_SHARED = ['author.js', 'hsk1-course.js'];
  app.get('/shared/:file', (req, res) => { if (!OPEN_SHARED.includes(req.params.file)) return res.status(404).send('Not found'); res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(ROOT, 'shared', req.params.file)); });
  app.use('/shared', (req, res) => res.status(404).send('Not found'));
  // Front page: visitors see the two free courses (photo page); students and the teacher go straight to their own pages.
  // Login page: /kirish. QR attendance links and the installed app always open the app itself.
  // The link in the Instagram profile is the bare site address: a new visitor from Instagram gets the page made for it (/julia).
  // Not for free students, not for links inside our own site, and not for /?kurslar (the link on /julia to all courses).
  const fromInstagram = (req) => {
    if (req.query.kurslar !== undefined || (req.cookies && req.cookies.jpfree)) return false;
    let host = ''; try { host = new URL(req.get('referer')).hostname; } catch (e) { /* no referer */ }
    if (host && host === req.hostname) return false;
    return /(^|\.)instagram\.com$/.test(host) || /\bInstagram\b/.test(req.get('user-agent') || '') || req.query.utm_source === 'ig';
  };
  app.get('/', (req, res, next) => {
    res.setHeader('Vary', 'Cookie');
    if (req.query.battle && !userFromReq(req)) return res.redirect(302, '/bepul?src=battle&battle=' + encodeURIComponent(String(req.query.battle).slice(0, 40))); // a friend's challenge
    if (req.query.checkin || req.query.gq || req.query.source === 'app' || !db.store.get('auth', 'teacher') || userFromReq(req)) return next();
    res.setHeader('Cache-Control', 'no-cache'); res.setHeader('Vary', 'Cookie, User-Agent, Referer');
    if (fromInstagram(req)) return res.redirect(302, '/julia?src=' + encodeURIComponent(String(req.query.src || 'instagram-bio').slice(0, 40)));
    res.sendFile(path.join(ROOT, 'public/kurslar.html'));
  });
  app.use('/vendor/chart.js', express.static(path.join(ROOT, 'node_modules/chart.js/dist'), { maxAge: '7d' }));
  app.use('/vendor/xlsx', express.static(path.join(ROOT, 'node_modules/xlsx/dist'), { maxAge: '7d' }));
  app.use('/vendor/jspdf', express.static(path.join(ROOT, 'node_modules/jspdf/dist'), { maxAge: '7d' }));
  app.use('/vendor/jspdf-autotable', express.static(path.join(ROOT, 'node_modules/jspdf-autotable/dist'), { maxAge: '7d' }));
  app.use('/hsk1', express.static(path.join(ROOT, 'public/hsk1'), { maxAge: '7d', index: false, redirect: false })); // lesson audio and stroke data
  app.use('/voice', express.static(path.join(ROOT, 'public/voice'), { maxAge: '1d', index: false, redirect: false })); // English words read by real people
  app.use(express.static(path.join(ROOT, 'public'), fresh));
  app.use((req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(ROOT, 'public/index.html')); });

  app.listen(PORT, () => console.log('Julia Polyglot running on http://localhost:' + PORT + (ai.enabled ? ' (AI on)' : ' (AI off: set GROQ_API_KEY)')));
}

main().catch(e => { console.error(e); process.exit(1); });
