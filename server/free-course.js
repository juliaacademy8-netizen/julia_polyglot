/* Free public "Speaking A1" mini-course (/speaking): sign-up, AI speaking feedback, waitlist for the full course.
 * Records: collection 'leads' = { id, name, phone, created, source, waitlist, attempts: [...], progress: {} }.
 * Teacher sees everyone who signed up at /speaking/leads (teacher login needed).
 */
'use strict';
const path = require('path');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const course = require('../shared/speaking-course.js');

const DAILY_CHECKS = 15; // AI speaking checks per person per day (free Groq limits)

function mount(app, { db, ai, transcribe, SECRET, userFromReq, uid, root }) {
  const hits = new Map(); // ip -> {n, t}
  function limited(key, max, windowMs) {
    const now = Date.now(); const r = hits.get(key);
    if (!r || now - r.t > windowMs) { hits.set(key, { n: 1, t: now }); return false; }
    r.n++; return r.n > max;
  }
  function leadFromReq(req) {
    const tok = req.cookies && req.cookies.jpfree; if (!tok) return null;
    try { const p = jwt.verify(tok, SECRET); return db.store.get('leads', p.lead) || null; } catch (e) { return null; }
  }
  // Same person = same phone digits, or same Telegram name (names that only share digits stay separate).
  const contactKey = (s) => { s = String(s || ''); return /[a-z_]/i.test(s) ? 'tg:' + s.toLowerCase().replace(/^.*t\.me\//, '').replace(/[@\s]/g, '') : 'tel:' + s.replace(/\D/g, '').slice(-9); };
  const clean = (s, n) => String(s || '').replace(/[<>]/g, '').trim().slice(0, n);

  // The public Speaking A1 course is closed (Dec 2026): only the free Chinese and English courses are open. Old links go to the course choice page.
  app.get(['/speaking', '/speaking.html', '/speaking.js'], (req, res) => { const i = req.url.indexOf('?'); res.setHeader('Cache-Control', 'no-cache'); res.redirect(302, '/kurslar' + (i < 0 ? '' : req.url.slice(i))); });
  app.get('/hsk1', (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(root, 'public/hsk1.html')); }); // free HSK 1 Chinese lessons

  app.get('/api/free/me', (req, res) => {
    const l = leadFromReq(req);
    res.json({ lead: l ? { name: l.name, waitlist: !!l.waitlist, progress: l.progress || {}, hsk1: l.hsk1 || {} } : null, ai: ai.enabled });
  });

  app.post('/api/free/join', async (req, res) => {
    if (limited('join:' + (req.ip || 'x'), 300, 60 * 60e3)) return res.status(429).json({ error: "Juda ko'p urinish. Birozdan keyin qayta urinib ko'ring." });
    const name = clean((req.body || {}).name, 60);
    const phone = clean((req.body || {}).phone, 40);
    if (name.length < 2) return res.status(400).json({ error: 'Ismingizni yozing' });
    if (!/[0-9@]/.test(phone) || phone.length < 5) return res.status(400).json({ error: 'Telefon raqamingiz yoki Telegram manzilingizni yozing' });
    const existing = db.store.all('leads').find(x => contactKey(x.phone) === contactKey(phone));
    const lead = existing || { id: uid('lead'), created: new Date().toISOString(), attempts: [], progress: {}, waitlist: false };
    lead.name = name; lead.phone = phone; lead.source = clean((req.body || {}).source, 40) || lead.source || 'site';
    await db.store.put('leads', lead);
    res.cookie('jpfree', jwt.sign({ lead: lead.id }, SECRET, { expiresIn: '180d' }), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 180 * 864e5 });
    res.json({ ok: true, name: lead.name });
  });

  app.post('/api/free/progress', async (req, res) => {
    const l = leadFromReq(req); if (!l) return res.status(401).json({ error: "Avval ro'yxatdan o'ting" });
    const n = Number((req.body || {}).lesson); if (!course.FREE.includes(n)) return res.status(400).json({ error: 'Bad lesson' });
    const box = req.body.course === 'hsk1' ? (l.hsk1 = l.hsk1 || {}) : l; // Chinese progress is kept apart from English
    box.progress = box.progress || {};
    const p = box.progress[n] || {};
    if (typeof req.body.quiz === 'number') p.quiz = Math.max(0, Math.min(5, req.body.quiz));
    if (req.body.done) p.done = true;
    box.progress[n] = p; await db.store.put('leads', l);
    res.json({ ok: true });
  });

  app.post('/api/free/waitlist', async (req, res) => {
    const l = leadFromReq(req); if (!l) return res.status(401).json({ error: "Avval ro'yxatdan o'ting" });
    const box = (req.body || {}).course === 'hsk1' ? (l.hsk1 = l.hsk1 || {}) : l;
    box.waitlist = true; box.waitlistAt = new Date().toISOString(); await db.store.put('leads', l);
    res.json({ ok: true });
  });

  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } });
  app.post('/api/free/speak', upload.single('audio'), async (req, res) => {
    const l = leadFromReq(req); if (!l) return res.status(401).json({ error: "Avval ro'yxatdan o'ting" });
    const n = Number((req.body || {}).lesson); const lesson = course.LESSONS[n];
    if (!course.FREE.includes(n) || !lesson) return res.status(400).json({ error: 'Bad lesson' });
    if (!req.file) return res.status(400).json({ error: 'Ovoz yozilmadi' });
    const today = new Date().toISOString().slice(0, 10);
    const used = (l.attempts || []).filter(a => String(a.at).slice(0, 10) === today).length;
    if (used >= DAILY_CHECKS) return res.status(429).json({ error: "Bugungi tekshiruvlar soni tugadi. Ertaga yana urinib ko'ring!" });
    if (!ai.enabled) return res.status(503).json({ error: "AI hozircha yoqilmagan. Javobingizni Julia ustozga direktda yuboring." });

    let text = null;
    try { text = await transcribe(req.file.buffer, req.file.originalname || 'speaking.webm', req.file.mimetype); } catch (e) { text = null; }
    if (!text || text.split(/\s+/).length < 3) return res.status(400).json({ error: "Ovozingiz eshitilmadi. Mikrofonga yaqinroq bo'lib, kamida 2–3 ta gap ayting." });

    const system = 'You are Julia, a kind and encouraging English speaking coach for Uzbek A1 (beginner) learners. ' +
      'You get a transcript of a short spoken answer. Give feedback mostly in Uzbek (Latin script), short and warm. ' +
      'Be honest but motivating. Only correct real mistakes that matter at A1. Keep English corrections simple (A1 level).';
    const prompt = 'Lesson: ' + course.TOPICS[n - 1].title + '\nTask: ' + lesson.task.title + '\nQuestions to answer: ' + lesson.task.prompts.join(' | ') +
      '\n\nStudent said (speech-to-text, may have small recognition errors):\n"""' + text.slice(0, 2500) + '"""\n\n' +
      'Return JSON: {"score": integer 1-10, "praise": "1-2 sentences in Uzbek about what was good", ' +
      '"mistakes": [{"said": "short quote", "better": "correct English", "why": "very short reason in Uzbek"}] (0-4 items), ' +
      '"missing": "which questions they did not answer, in Uzbek, or empty string", ' +
      '"better_answer": "an improved version of THEIR answer in simple English, 3-6 sentences, keep their facts", ' +
      '"tip": "one practical tip in Uzbek for next time"}';
    let fb;
    try { fb = await ai(system, prompt, { json: true, maxTokens: 1500 }); }
    catch (e) { return res.status(503).json({ error: e.message || "AI band. Birozdan keyin urinib ko'ring." }); }
    const out = {
      transcript: text,
      score: Math.max(1, Math.min(10, parseInt(fb.score, 10) || 5)),
      praise: clean(fb.praise, 400), missing: clean(fb.missing, 300), tip: clean(fb.tip, 300),
      better_answer: clean(fb.better_answer, 900),
      mistakes: (Array.isArray(fb.mistakes) ? fb.mistakes : []).slice(0, 4).map(m => ({ said: clean(m.said, 160), better: clean(m.better, 200), why: clean(m.why, 200) }))
    };
    l.attempts = (l.attempts || []).concat([{ at: new Date().toISOString(), lesson: n, transcript: text.slice(0, 2500), score: out.score }]).slice(-60);
    l.progress = l.progress || {}; l.progress[n] = Object.assign(l.progress[n] || {}, { spoke: true, best: Math.max(out.score, (l.progress[n] || {}).best || 0) });
    await db.store.put('leads', l);
    res.json(out);
  });

  // Teacher: everyone who signed up (name, phone, progress, waitlist) + CSV download.
  app.get(['/speaking/leads', '/speaking/leads.csv'], (req, res) => {
    const u = userFromReq(req);
    if (!u || u.role !== 'teacher') return res.status(401).send('<p style="font-family:sans-serif">Avval saytga o\'qituvchi sifatida kiring: <a href="/">kirish</a></p>');
    const leads = db.store.all('leads').sort((a, b) => String(b.created).localeCompare(String(a.created)));
    const done = (l) => Object.keys(l.progress || {}).filter(k => (l.progress[k] || {}).spoke).join(', ') || '—';
    const hsk = (l) => Object.keys((l.hsk1 && l.hsk1.progress) || {}).join(', ') || (/^hsk1/.test(l.source || '') ? 'yozilgan' : '—');
    if (req.path.endsWith('.csv')) {
      const esc = (s) => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
      const rows = [['Ism', 'Telefon / Telegram', "Ro'yxatdan o'tgan", 'Gapirgan darslar', "To'liq kursni kutmoqda", 'HSK 1 darslari', 'HSK 1 kursini kutmoqda', 'Manba']]
        .concat(leads.map(l => [l.name, l.phone, String(l.created).slice(0, 16).replace('T', ' '), done(l), l.waitlist ? 'Ha' : "Yo'q", hsk(l), l.hsk1 && l.hsk1.waitlist ? 'Ha' : "Yo'q", l.source]));
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="speaking-a1-royxat.csv"');
      return res.send('\ufeff' + rows.map(r => r.map(esc).join(',')).join('\n'));
    }
    const h = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const wl = leads.filter(l => l.waitlist).length;
    res.setHeader('Cache-Control', 'no-store');
    res.send(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Speaking A1 — ro'yxat</title>
<style>body{font-family:system-ui,sans-serif;margin:24px;color:#132238}h1{font-size:22px}table{border-collapse:collapse;width:100%;font-size:14px}th,td{border-bottom:1px solid #DCE3EE;padding:8px;text-align:left}th{background:#E8EFF8}.y{color:#1D7A4C;font-weight:700}a.b{display:inline-block;background:#1D4A86;color:#fff;padding:8px 14px;border-radius:8px;text-decoration:none;margin:8px 0 16px}</style></head>
<body><h1>Bepul darslarga yozilganlar (Speaking A1 va HSK 1)</h1><p>Jami: <b>${leads.length}</b> · To'liq kursni kutayotganlar: <b>${wl}</b></p>
<a class="b" href="/speaking/leads.csv">Excel (CSV) yuklab olish</a>
<table><tr><th>Ism</th><th>Telefon / Telegram</th><th>Sana</th><th>Gapirgan darslar</th><th>To'liq kurs</th><th>HSK 1 darslari</th><th>HSK 1 kursi</th></tr>
${leads.map(l => `<tr><td>${h(l.name)}</td><td>${h(l.phone)}</td><td>${h(String(l.created).slice(0, 16).replace('T', ' '))}</td><td>${h(done(l))}</td><td>${l.waitlist ? '<span class="y">Kutmoqda</span>' : '—'}</td><td>${h(hsk(l))}</td><td>${l.hsk1 && l.hsk1.waitlist ? '<span class="y">Kutmoqda</span>' : '—'}</td></tr>`).join('')}
</table></body></html>`);
  });
}

module.exports = { mount };
