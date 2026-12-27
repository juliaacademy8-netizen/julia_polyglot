/* Free sign-up for Instagram followers: /bepul (public page) → a real student account in the free group,
 * which sees ONLY the free starter course (enforced in shared/core.js: courseVisible / isFreeStudent).
 * Login = the person's phone number (digits) or Telegram username; password = their own choice.
 * This is also the page ads lead to: /bepul?src=meta-reklama (src = where the person came from; ?lang=ru or en for other languages).
 * Teacher: /crm lists these people as new leads; /bepul/royxat.csv — everyone who signed up (name, contact, source, date, wants the full course). */
'use strict';
const path = require('path');
const bcrypt = require('bcryptjs');
const free = require('../shared/free-course.js');

// "+998 (90) 123-45-67" → "998901234567"; "@julia_eng" or t.me/julia_eng → "julia_eng"; anything else → null
function contactKey(raw) {
  const s = String(raw || '').trim();
  const digits = s.replace(/\D/g, '');
  if (/^[+\d\s()\-]+$/.test(s) && digits.length >= 9 && digits.length <= 15) return digits.length === 9 ? '998' + digits : digits;
  const low = s.toLowerCase();
  if (!/^(@|(https?:\/\/)?(www\.)?t(elegram)?\.me\/)/.test(low)) return null; // a Telegram name must start with @ (or be a t.me link)
  const h = low.replace(/^(https?:\/\/)?(www\.)?t(elegram)?\.me\//, '').replace(/^@/, '');
  return /^[a-z][a-z0-9_]{4,31}$/.test(h) ? h : null;
}

function mount(app, { db, core, ctxFor, setSession, userFromReq, root }) {
  const hits = new Map(); // key -> { n, t }
  function limited(key, max, windowMs) {
    const now = Date.now(); const r = hits.get(key);
    if (!r || now - r.t > windowMs) { hits.set(key, { n: 1, t: now }); return false; }
    r.n++; return r.n > max;
  }
  const clean = (s, n) => String(s || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);

  app.get('/kurslar', (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(root, 'public/kurslar.html')); }); // choose a free course: Chinese or English
  app.get(['/bepul', '/free'], (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(root, 'public/bepul.html')); });

  app.post('/api/signup', async (req, res) => {
    // Mobile networks put many people behind one IP, and behind a proxy the IP may be shared, so the IP limit is generous; there is also an overall cap.
    if (limited('ip:' + (req.ip || 'x'), 150, 60 * 60e3) || limited('all', 600, 60 * 60e3)) return res.status(429).json({ code: 'busy', error: "Juda ko'p urinish. Birozdan keyin qayta urinib ko'ring." });
    const b = req.body || {};
    if (b.jp_extra) return res.status(400).json({ code: 'fail', error: 'Saqlanmadi' }); // a hidden field: people never fill it in, spam robots do
    const name = clean(b.name, 60);
    const contact = clean(b.contact, 60);
    const password = String(b.password || '');
    if (name.length < 2) return res.status(400).json({ code: 'name', error: 'Ismingizni yozing' });
    const key = contactKey(contact);
    if (!key) return res.status(400).json({ code: 'contact', error: 'Telefon raqamingizni (masalan +998 90 123 45 67) yoki Telegram nomingizni (@ism) yozing' });
    if (password.length < 6) return res.status(400).json({ code: 'password', error: "Parol kamida 6 ta belgidan iborat bo'lsin" });
    const taken = db.store.all('students').find(s => String(s.username).toLowerCase() === key) || (db.store.get('auth', 'teacher') || {}).username === key;
    if (taken) return res.status(409).json({ code: 'exists', error: "Bu raqam (yoki Telegram) bilan allaqachon ro'yxatdan o'tilgan. «Kirish» tugmasini bosing. Parolni unutgan bo'lsangiz, Julia ustozga yozing.", exists: true });
    if (!db.store.get('groups', free.GROUP.id)) { try { await free.seed(core.api, ctxFor({ role: 'teacher', id: 'teacher' })); } catch (e) { console.error('Free course seed failed:', e.message); } }
    const s = { id: core.uid('s'), name, username: key, phone: contact, groupId: free.GROUP.id, active: true, free: true,
      source: clean(b.source, 40) || 'site', createdAt: new Date().toISOString(), pwHash: await bcrypt.hash(password, 10) };
    await db.store.put('students', s);
    setSession(res, { role: 'student', studentId: s.id });
    res.json({ ok: true, username: key, name });
  });

  // Teacher: everyone who signed up for free (Excel opens the CSV).
  app.get('/bepul/royxat.csv', async (req, res) => {
    const u = userFromReq(req);
    if (!u || u.role !== 'teacher') return res.status(401).send('Avval saytga o‘qituvchi sifatida kiring');
    const studs = db.store.all('students').filter(s => s.groupId === free.GROUP.id).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const subs = db.store.all('submissions');
    // Anyone can type a name, so a value that Excel would run as a formula is saved as plain text (phone numbers stay as they are).
    const esc = (v) => { v = String(v == null ? '' : v); if (/^[=+\-@\t]/.test(v) && !/^\+\d[\d\s()-]*$/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    const rows = [['Ism', 'Telefon / Telegram', 'Login', "Ro'yxatdan o'tgan", 'Manba', 'Topshirgan vazifalar', "To'liq kursni xohlaydi"]]
      .concat(studs.map(s => [s.name, s.phone, s.username, String(s.createdAt || '').slice(0, 16).replace('T', ' '), s.source || '', subs.filter(x => x.studentId === s.id).length, s.wantsFull ? 'Ha' : '']));
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="bepul-kurs-royxat.csv"');
    res.setHeader('Cache-Control', 'no-store');
    res.send('\ufeff' + rows.map(r => r.map(esc).join(',')).join('\n'));
  });
}

module.exports = { mount, contactKey };
