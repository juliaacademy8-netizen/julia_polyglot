/* /kurs: the public page about the paid A1 course, with a short sign-up (name and phone only).
 * /julia: the page for the link in the Instagram profile: who Julia is, the free lesson videos (no login), the broadcast, the app.
 * The price is never in this repository. It comes from /crm → Sozlamalar and is shown only when sales are open there
 * AND the price has been announced in the live broadcast (10 January 2027, from 19:40 Tashkent), so it cannot leak earlier by mistake.
 * A person who signs up here becomes "wants the full course" in /crm. */
'use strict';
const path = require('path');
const fs = require('fs');
const { contactKey } = require('./free-signup');

const PRICE_AT = Date.UTC(2027, 0, 10, 14, 40); // 19:40 in Tashkent: the broadcast starts at 19:00 and the price is said about 35 minutes in
const PLANS = { julia: '«Julia bilan»', self: '«Mustaqil»' };

function mount(app, { db, uid, root, lessonVideo = () => '', now = () => Date.now() }) {
  const hits = new Map();
  function limited(key, max) {
    const t = now(), r = hits.get(key);
    if (!r || t - r.t > 3600e3) { hits.set(key, { n: 1, t }); return false; }
    r.n++; return r.n > max;
  }
  const clean = (s, n) => String(s || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
  // Speaking and daily practice are part of the student app; the page promises them only when they are really on the site.
  const practice = fs.existsSync(path.join(root, 'public/practice.js')) && fs.existsSync(path.join(root, 'public/live.js'));

  app.get('/kurs', (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(root, 'public/kurs.html')); });

  app.get('/julia', (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(root, 'public/julia.html')); });
  // /tanlov: the contest rules. Hidden while an organiser detail is still a [[placeholder]], so a half-filled page cannot go public.
  const rules = fs.readFileSync(path.join(root, 'public/tanlov.html'), 'utf8');
  app.get(['/tanlov', '/tanlov.html'], (req, res) => { res.setHeader('Cache-Control', 'no-cache'); if (rules.includes('[[')) return res.status(404).type('text').send('Sahifa hali tayyor emas.'); res.type('html').send(rules); });
  // The three open lessons: whatever the teacher pasted at /videolar, else server/free-lesson-videos.js. A lesson without a video is left out.
  app.get('/api/julia', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ practice, lessons: [1, 2, 3].map(n => ({ n, video: lessonVideo(n) })).filter(l => l.video) });
  });

  app.get('/api/kurs', (req, res) => {
    const c = db.store.get('sysmeta', 'autopilot') || {}, started = now() >= PRICE_AT, shown = (p) => started && c.salesOpen && Number(p) > 0 ? Number(p) : null;
    res.setHeader('Cache-Control', 'no-store');
    res.json({ live: !started, price: shown(c.price), priceSelf: shown(c.priceSelf), practice });
  });

  app.post('/api/kurs', async (req, res) => {
    if (limited('ip:' + (req.ip || 'x'), 150) || limited('all', 600)) return res.status(429).json({ code: 'busy' });
    const b = req.body || {};
    if (b.jp_extra) return res.status(400).json({ code: 'fail' }); // hidden field: only robots fill it in
    const name = clean(b.name, 60), contact = clean(b.contact, 60), key = contactKey(contact);
    if (name.length < 2) return res.status(400).json({ code: 'name' });
    if (!key) return res.status(400).json({ code: 'contact' });
    const at = new Date(now()).toISOString();
    const s = db.store.all('students').find(x => String(x.username).toLowerCase() === key);
    if (s) { if (!s.wantsFull) await db.store.put('students', Object.assign({}, s, { wantsFull: at })); }
    else {
      const old = db.store.all('leads').find(x => contactKey(x.phone) === key);
      await db.store.put('leads', Object.assign({ id: uid('lead'), name, phone: contact, created: at, attempts: [], progress: {}, source: clean(b.source, 40) || 'kurs-sahifasi' }, old || {}, { waitlist: true, waitlistAt: (old && old.waitlistAt) || at }));
    }
    // The chosen plan goes into the teacher's note in /crm; what the teacher wrote there stays.
    const plan = PLANS[b.plan];
    if (plan) {
      const cur = db.store.get('crm', key) || { id: key }, line = 'Tarif: ' + plan, note = String(cur.note || '');
      await db.store.put('crm', Object.assign({}, cur, { note: /Tarif: («Julia bilan»|«Mustaqil»)/.test(note) ? note.replace(/Tarif: («Julia bilan»|«Mustaqil»)/, () => line) : (note ? note + '\n' : '') + line }));
    }
    res.json({ ok: true }); // the same answer for everybody: the page never tells whether a number is already known
  });
}
module.exports = { mount };
