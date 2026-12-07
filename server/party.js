/* Party quiz: Kahoot-style live game for a big screen + phones.
 * The host (teacher login) opens /party; players scan the QR and open /o?k=CODE — no login.
 * Everything lives in memory: a game ends when the server restarts, which is fine for one evening.
 */
'use strict';
const crypto = require('crypto');
const QUESTIONS = require('./party-questions.js');

const QTIME = 20; // seconds per question
const games = new Map();
const rid = (n) => crypto.randomBytes(n).toString('hex');

function newCode() {
  for (;;) { const c = String(1000 + crypto.randomInt(9000)); if (!games.has(c)) return c; }
}
function clean() {
  const now = Date.now();
  for (const [c, g] of games) if (now - g.touched > 8 * 3600e3) games.delete(c);
}
function tick(g) {
  if (g.phase === 'question') {
    const q = QUESTIONS[g.qi];
    const all = g.players.size > 0 && g.answers.size >= g.players.size;
    if (Date.now() >= g.qEnd || all) {
      g.phase = 'reveal';
      for (const [pid, a] of g.answers) {
        const p = g.players.get(pid); if (!p) continue;
        let pts = 0;
        if (q.correct != null && a.c === q.correct) pts = 500 + Math.round(500 * Math.max(0, (g.qEnd - a.t) / (QTIME * 1000)));
        p.last = pts; p.score += pts; if (pts) p.right++;
      }
      for (const [pid, p] of g.players) if (!g.answers.has(pid)) p.last = 0;
    }
  }
}
function ranking(g) {
  return [...g.players.values()].sort((a, b) => b.score - a.score || a.joined - b.joined);
}
function tables(g) {
  const t = {};
  for (const p of g.players.values()) if (p.table) { t[p.table] = t[p.table] || { table: p.table, score: 0, n: 0 }; t[p.table].score += p.score; t[p.table].n++; }
  return Object.values(t).sort((a, b) => b.score - a.score);
}
function counts(g) {
  const q = QUESTIONS[g.qi]; const c = q ? q.options.map(() => 0) : [];
  for (const a of g.answers.values()) if (c[a.c] != null) c[a.c]++;
  return c;
}

module.exports = function register(app, { userFromReq, QRCode }) {
  const isTeacher = (req) => { const u = userFromReq(req); return u && u.role === 'teacher'; };
  const getGame = (req, res) => {
    const g = games.get(String(req.params.code)); if (!g) { res.status(404).json({ error: 'O‘yin topilmadi' }); return null; }
    g.touched = Date.now(); tick(g); return g;
  };

  app.post('/api/party/new', (req, res) => {
    if (!isTeacher(req)) return res.status(401).json({ error: 'Avval o‘qituvchi sifatida kiring' });
    clean();
    const code = newCode();
    games.set(code, { code, phase: 'lobby', qi: -1, qEnd: 0, players: new Map(), answers: new Map(), touched: Date.now() });
    res.json({ code, total: QUESTIONS.length });
  });

  app.get('/api/party/:code/qr.svg', async (req, res) => {
    const g = games.get(String(req.params.code)); if (!g) return res.status(404).send('');
    const url = (req.protocol + '://' + req.get('host')) + '/o?k=' + g.code;
    res.setHeader('Content-Type', 'image/svg+xml'); res.setHeader('Cache-Control', 'no-store');
    res.send(await QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#0e2547', light: '#ffffff' } }));
  });

  app.get('/api/party/:code/host', (req, res) => {
    if (!isTeacher(req)) return res.status(401).json({ error: 'Avval o‘qituvchi sifatida kiring' });
    const g = getGame(req, res); if (!g) return;
    const q = QUESTIONS[g.qi];
    res.json({
      code: g.code, phase: g.phase, qi: g.qi, total: QUESTIONS.length, url: req.protocol + '://' + req.get('host') + '/o',
      question: q || null, left: g.phase === 'question' ? Math.max(0, Math.ceil((g.qEnd - Date.now()) / 1000)) : 0,
      answered: g.answers.size, counts: counts(g), players: [...g.players.values()].map(p => p.name),
      top: ranking(g).slice(0, 10).map(p => ({ name: p.name, table: p.table, score: p.score, last: p.last })),
      tables: tables(g),
    });
  });

  app.post('/api/party/:code/next', (req, res) => {
    if (!isTeacher(req)) return res.status(401).json({ error: 'Avval o‘qituvchi sifatida kiring' });
    const g = getGame(req, res); if (!g) return;
    if (g.phase === 'question') { g.qEnd = Date.now(); tick(g); }
    else if (g.phase === 'reveal') g.phase = 'board';
    else if (g.phase === 'lobby' || g.phase === 'board') {
      if (g.qi + 1 >= QUESTIONS.length) g.phase = 'end';
      else { g.qi++; g.answers = new Map(); g.phase = 'question'; g.qEnd = Date.now() + QTIME * 1000; }
    }
    res.json({ ok: true, phase: g.phase });
  });

  app.post('/api/party/:code/join', (req, res) => {
    const g = getGame(req, res); if (!g) return;
    const name = String((req.body || {}).name || '').replace(/\s+/g, ' ').trim().slice(0, 24);
    const table = Math.max(0, Math.min(20, parseInt((req.body || {}).table, 10) || 0));
    if (!name) return res.status(400).json({ error: 'Ismingizni yozing' });
    if (g.players.size >= 300) return res.status(400).json({ error: 'O‘yin to‘ldi' });
    const pid = rid(12);
    g.players.set(pid, { name, table, score: 0, right: 0, last: 0, joined: Date.now() });
    res.json({ pid });
  });

  app.get('/api/party/:code/me', (req, res) => {
    const g = getGame(req, res); if (!g) return;
    const p = g.players.get(String(req.query.pid || '')); if (!p) return res.status(404).json({ error: 'Qaytadan qo‘shiling' });
    const q = QUESTIONS[g.qi]; const a = g.answers.get(String(req.query.pid));
    const rank = ranking(g).indexOf(p) + 1;
    res.json({
      phase: g.phase, qi: g.qi, total: QUESTIONS.length, name: p.name, score: p.score, rank, players: g.players.size,
      left: g.phase === 'question' ? Math.max(0, Math.ceil((g.qEnd - Date.now()) / 1000)) : 0,
      question: q && g.phase !== 'lobby' ? { text: q.text, options: q.options, poll: q.correct == null } : null,
      answered: a ? a.c : null, last: p.last,
      correct: g.phase === 'reveal' || g.phase === 'board' ? (q ? q.correct : null) : undefined,
    });
  });

  app.post('/api/party/:code/answer', (req, res) => {
    const g = getGame(req, res); if (!g) return;
    const pid = String((req.body || {}).pid || ''); const p = g.players.get(pid);
    if (!p) return res.status(404).json({ error: 'Qaytadan qo‘shiling' });
    const qi = Number((req.body || {}).qi), c = Number((req.body || {}).c);
    const q = QUESTIONS[g.qi];
    if (g.phase !== 'question' || qi !== g.qi || !q || !(c >= 0 && c < q.options.length)) return res.status(400).json({ error: 'Kech qoldingiz' });
    if (!g.answers.has(pid)) g.answers.set(pid, { c, t: Date.now() });
    tick(g);
    res.json({ ok: true });
  });
};
