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
  function ctxFor(user) {
    return { user, store: db.store, ai, transcribeFile, hash: (pw) => bcrypt.hash(String(pw), 10), now: () => new Date().toISOString() };
  }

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
  const QRCode = require('qrcode');
  app.get('/api/qr.svg', async (req, res) => {
    const user = userFromReq(req); if (!user || user.role !== 'teacher') return res.status(401).send('Please log in');
    const text = String(req.query.t || '').slice(0, 500);
    if (!text) return res.status(400).send('No text');
    res.setHeader('Content-Type', 'image/svg+xml'); res.setHeader('Cache-Control', 'no-store');
    res.send(await QRCode.toString(text, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' }));
  });

  require('./party.js')(app, { userFromReq, QRCode });
  app.get('/party', (req, res) => res.sendFile(path.join(ROOT, 'public/party.html')));
  app.get('/o', (req, res) => res.sendFile(path.join(ROOT, 'public/play.html')));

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

  app.use('/shared', express.static(path.join(ROOT, 'shared')));
  app.use('/vendor/chart.js', express.static(path.join(ROOT, 'node_modules/chart.js/dist'), { maxAge: '7d' }));
  app.use('/vendor/xlsx', express.static(path.join(ROOT, 'node_modules/xlsx/dist'), { maxAge: '7d' }));
  app.use('/vendor/jspdf', express.static(path.join(ROOT, 'node_modules/jspdf/dist'), { maxAge: '7d' }));
  app.use('/vendor/jspdf-autotable', express.static(path.join(ROOT, 'node_modules/jspdf-autotable/dist'), { maxAge: '7d' }));
  app.use(express.static(path.join(ROOT, 'public')));
  app.use((req, res) => res.sendFile(path.join(ROOT, 'public/index.html')));

  app.listen(PORT, () => console.log('Julia Polyglot running on http://localhost:' + PORT + (ai.enabled ? ' (AI on)' : ' (AI off: set GROQ_API_KEY)')));
}

main().catch(e => { console.error(e); process.exit(1); });
