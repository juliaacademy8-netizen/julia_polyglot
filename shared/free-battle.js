/* Battle for the free course: two real students answer the same 7 questions, each in their own time.
 * The second player sees the first player's recorded answers as they go, so nobody has to be online together.
 * Records: collection 'battles' = { id, set, lesson, qs, owner, a: run|null, b: run|null, hold, rec, at, seen }
 *   run = { sid, score, right, ms, marks: [{ ok, ms }], at };  rec = a replay of someone's older run (counts only for player b).
 * install(core, voice) adds the API functions; points for battles are added in core.js (freePath). */
'use strict';

const N = 7, LIMIT = 12000, HOLD = 10 * 60e3, MAX_OPEN = 5;
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const vkey = (s) => String(s).replace(/[’‘ʻʼ`]/g, "'").trim().toLowerCase().replace(/[.!?…]+$/, '').trim();

const base = (s) => String(s).replace(/\(.*?\)/g, '').trim().toLowerCase(); // "salom" = "salom (do‘stlarga)"

function install(core, voice) {
  const api = core.api, side = core.battleSide;
  const fail = (m) => { const e = new Error(m); e.code = 'bad_request'; return e; };
  async function me(ctx) {
    const p = ctx.user && ctx.user.role === 'student' ? await api.freePath(ctx) : null;
    if (!p) { const e = new Error('Bu kursda battle yo‘q'); e.code = 'forbidden'; throw e; }
    const lessons = material(ctx, p.courseId), can = p.lessons.filter(l => l.open && lessons.some(w => w.n === l.n)).map(l => l.n);
    return { sid: ctx.user.studentId, cid: p.courseId, lessons, max: Math.max(1, ...can) };
  }
  // Other students see only the first name and the first letter of the surname.
  function short(ctx, sid) {
    const s = ctx.store.get('students', sid); if (!s) return 'O‘quvchi';
    const w = String(s.name).trim().split(/\s+/); return w[0].slice(0, 18) + (w[1] ? ' ' + w[1][0].toUpperCase() + '.' : '');
  }
  // Words and grammar questions of a course, lesson by lesson (from its weeks and its "quick grammar" games).
  const material = (ctx, cid) => ctx.store.all('weeks').filter(w => w.courseId === cid && w.published && Array.isArray(w.vocabulary) && w.vocabulary.length >= 6).sort((a, b) => a.n - b.n)
    .map(w => ({ n: w.n, vocabulary: w.vocabulary, bank: ((ctx.store.all('games').find(g => g.courseId === cid && Number(g.week) === w.n && /-quick$/.test(g.key || '')) || {}).items || []).filter(i => (i.options || []).length) }));
  // Battles made before other courses had them belong to the free course.
  const ofCourse = (ctx, cid) => (b) => b.course ? b.course === cid : !!(ctx.store.get('courses', cid) || {}).free;
  const words = (lessons, n) => lessons.filter(w => w.n <= n).flatMap(w => w.vocabulary.map(v => { const p = v.split(' — '); return { en: p[0], uz: p[1], n: w.n }; })).filter(x => x.uz);
  function questions(lessons, lesson) {
    const all = words(lessons, lesson), used = new Set();
    const take = (list) => { const x = shuffle(list.filter(y => !used.has(y.en)))[0]; used.add(x.en); return x; };
    // wrong answers come from the same lesson, so they are believable
    const wrong = (x, k) => shuffle(Array.from(new Set(words(lessons, 99).filter(y => y.n === x.n && y[k] !== x[k] && base(y.uz) !== base(x.uz)).map(y => y[k])))).slice(0, 3);
    const ask = (kind, list) => { const x = take(list), k = kind === 'uz' ? 'en' : 'uz'; return { kind, q: kind === 'uz' ? x.uz : x.en, o: shuffle([x[k]].concat(wrong(x, k))), a: x[k] }; };
    const heard = all.filter(x => voice[vkey(x.en)]);
    const gaps = shuffle(lessons.filter(w => w.n <= lesson).flatMap(w => w.bank)).slice(0, 2).map(g => ({ kind: 'gap', q: g.q, o: shuffle(g.options), a: g.a }));
    return shuffle([ask('en', all), ask('en', all), ask('uz', all), ask('uz', all), heard.some(x => !used.has(x.en)) ? ask('say', heard) : ask('en', all)].concat(gaps)).slice(0, N);
  }
  const busy = (b, sid) => b.hold && b.hold.sid !== sid && Date.now() - Date.parse(b.hold.at) < HOLD;
  const view = (ctx, b, sid) => ({ id: b.id, lesson: b.lesson, limit: LIMIT, qs: b.qs, rec: !!b.rec,
    rival: b.a && b.a.sid !== sid ? { name: short(ctx, b.a.sid), marks: b.a.marks, score: b.a.score } : null });
  const replay = (ctx, from, sid) => ({ id: core.uid('bt'), course: from.course, set: from.set, lesson: from.lesson, qs: from.qs, owner: from.a.sid, a: from.a, b: null, hold: { sid, at: ctx.now() }, rec: true, at: ctx.now() });

  // Live games (shared/live-arena.js) ask the same kind of questions.
  core.battleKit = { me, short, questions };

  api.battleStart = async (ctx, a) => {
    const { sid, max, cid, lessons } = await me(ctx), st = ctx.store, own = ofCourse(ctx, cid), all = st.all('battles').filter(own);
    const active = (b) => { const s = b.a && st.get('students', b.a.sid); return !!s && s.active !== false; };
    if (a && a.id) { // a friend's link
      const b = st.get('battles', String(a.id));
      if (!b || !b.a || !own(b)) throw fail('Bu battle topilmadi. Yangi battle boshlang.');
      if (b.a.sid === sid) throw fail('Bu sizning chaqiruvingiz. Havolani do‘stingizga yuboring.');
      if (all.some(x => x.set === b.set && x.b && x.b.sid === sid)) throw fail('Bu battle’ni o‘ynab bo‘lgansiz. Yangisini boshlang.');
      const x = b.b || busy(b, sid) ? replay(ctx, b, sid) : Object.assign({}, b, { hold: { sid, at: ctx.now() } });
      await st.put('battles', x); return view(ctx, x, sid);
    }
    for (const d of all.filter(b => b.owner === sid && !b.a)) await st.del('battles', d.id); // a battle that was left before the end
    for (const d of all.filter(b => b.rec && !b.b && b.hold && b.hold.sid === sid)) await st.del('battles', d.id);
    const played = new Set(all.filter(b => (b.a && b.a.sid === sid && !b.rec) || (b.b && b.b.sid === sid)).map(b => b.set));
    const fits = (b) => b.a && b.a.sid !== sid && !b.rec && b.lesson <= max && !played.has(b.set) && active(b);
    const only = Number(a && a.lesson) && lessons.some(w => w.n === Number(a.lesson) && w.n <= max) ? Number(a.lesson) : 0, topic = (b) => !only || b.lesson === only; // a battle on one topic
    const open = all.filter(b => fits(b) && topic(b) && !b.b && !busy(b, sid)).sort((x, y) => String(x.at).localeCompare(String(y.at)))[0];
    if (open) { const x = Object.assign({}, open, { hold: { sid, at: ctx.now() } }); await st.put('battles', x); return view(ctx, x, sid); }
    const old = shuffle(all.filter(b => fits(b) && topic(b) && b.b))[0];
    if (old) { const x = replay(ctx, old, sid); await st.put('battles', x); return view(ctx, x, sid); }
    if (all.filter(b => b.owner === sid && b.a && !b.b && !b.rec).length >= MAX_OPEN) throw fail('Sizda ' + MAX_OPEN + ' ta javobsiz chaqiruv bor. Havolani do‘stingizga yuboring yoki raqib javobini kuting.');
    const open1 = lessons.filter(w => w.n <= max).map(w => w.n), lesson = only || open1[Math.floor(Math.random() * open1.length)] || 1, id = core.uid('bt');
    const b = { id, course: cid, set: id, lesson, qs: questions(only ? lessons.filter(w => w.n === only) : lessons, lesson), owner: sid, a: null, b: null, hold: null, rec: false, at: ctx.now() };
    await st.put('battles', b); return view(ctx, b, sid);
  };

  // The score is counted here, not on the phone: 10 for a right answer and up to 5 more for speed.
  api.battleFinish = async (ctx, a) => {
    const { sid } = await me(ctx), old = ctx.store.get('battles', String((a && a.id) || ''));
    if (!old) throw fail('Bu battle topilmadi. Yangi battle boshlang.');
    const first = !old.a && old.owner === sid;
    if (!first && !(old.a && old.a.sid !== sid && !old.b && old.hold && old.hold.sid === sid)) throw fail('Bu battle tugagan.');
    const picks = Array.isArray(a.picks) ? a.picks : [];
    const marks = old.qs.map((q, i) => { const p = picks[i] || {}; const ms = Math.round(Math.max(400, Math.min(LIMIT, Number(p.ms) || LIMIT))); return { ok: p.p != null && String(p.p) === q.a, ms }; });
    const run = { sid, marks, right: marks.filter(m => m.ok).length, ms: marks.reduce((s, m) => s + m.ms, 0), score: marks.reduce((s, m) => s + (m.ok ? 10 + Math.round(5 * (1 - m.ms / LIMIT)) : 0), 0), at: ctx.now() };
    const b = Object.assign({}, old, first ? { a: run } : { b: run }, { hold: null });
    await ctx.store.put('battles', b);
    return { id: b.id, state: b.b ? side(b, sid) : 'open', me: run, rival: first ? null : { name: short(ctx, b.a.sid), score: b.a.score, right: b.a.right } };
  };

  api.battleHome = async (ctx) => {
    const { sid, cid } = await me(ctx), all = ctx.store.all('battles').filter(ofCourse(ctx, cid));
    const mine = all.filter(b => side(b, sid)).sort((x, y) => String((y.b || y.a).at).localeCompare(String((x.b || x.a).at)));
    const row = (b) => { const m = b.a.sid === sid && !b.rec ? b.a : b.b, r = m === b.a ? b.b : b.a; return { id: b.id, state: side(b, sid), score: m.score, rival: r ? { name: short(ctx, r.sid), score: r.score } : null, isNew: m === b.a && !!b.b && !b.seen }; };
    // this week's table, Monday 00:00 in Tashkent
    const tz = 5 * 3600e3, d = new Date(Date.now() + tz); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    const since = new Date(d.getTime() - tz).toISOString(), t = {};
    all.forEach(b => { if (!b.a || !b.b || b.b.at < since) return; [b.rec ? null : b.a, b.b].filter(Boolean).forEach(r => { const x = t[r.sid] || (t[r.sid] = { sid: r.sid, wins: 0, games: 0, points: 0 }); x.games++; x.points += r.score; if (side(b, r.sid) === 'win') x.wins++; }); });
    const table = Object.values(t).filter(x => { const s = ctx.store.get('students', x.sid); return s && s.active !== false; }).sort((x, y) => y.wins - x.wins || y.points - x.points)
      .map((x, i) => ({ place: i + 1, name: short(ctx, x.sid), wins: x.wins, games: x.games, points: x.points, me: x.sid === sid }));
    return { mine: mine.slice(0, 8).map(row), news: mine.filter(b => row(b).isNew).length, table: table.filter((x, i) => i < 10 || x.me),
      wins: mine.filter(b => side(b, sid) === 'win').length, games: mine.filter(b => b.b).length };
  };
  api.battleSeen = async (ctx) => {
    const { sid } = await me(ctx);
    for (const b of ctx.store.all('battles').filter(x => x.a && x.a.sid === sid && !x.rec && x.b && !x.seen)) await ctx.store.put('battles', Object.assign({}, b, { seen: true }));
    return true;
  };
}
module.exports = { install, N, shuffle };
