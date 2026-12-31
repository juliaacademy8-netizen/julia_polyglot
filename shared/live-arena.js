/* Live games of the student app ("Jonli o'yin"): everybody plays the same 10 questions at the same moment.
 * The timetable is made by itself (default: every day at 21:00 Tashkent time); the teacher can change the days, the hour or switch it off,
 * and add an extra game. Students sign up before; whoever is in the app at the start can still join.
 * One record per game: collection 'arena' = { id, cid, at, title, signed: { sid: 1 }, in: { sid: 1 }, qs, ans: { sid: { i: { ok, pts } } }, scores }.
 * No open connections are needed: every phone knows the start time, so the server only answers short requests. The server's clock decides. */
'use strict';
const TZ = 5 * 3600e3, N = 10, ASK = 12000, SHOW = 6000, STEP = ASK + SHOW, LATE = 1500, OPEN = 10 * 60e3, SCHED = { on: true, hour: 21, minute: 0, days: [0, 1, 2, 3, 4, 5, 6] };
const XP = [0, 50, 35, 25], JOINED = 15;

function install(core) {
  const api = core.api, fail = (m, code) => { const e = new Error(m); e.code = code || 'bad_request'; return e; };
  const kit = () => core.battleKit, now = (ctx) => Date.parse(ctx.now()), start = (e) => Date.parse(e.at), end = (e) => start(e) + N * STEP;
  const conf = (st) => Object.assign({}, SCHED, st.get('settings', 'arena') || {});
  function nextAt(st, from) { // the next start by the timetable
    const c = conf(st); if (!c.on || !c.days.length) return null;
    for (let i = 0; i < 9; i++) { const d = new Date(from + TZ + i * 864e5); d.setUTCHours(c.hour, c.minute, 0, 0); const t = d.getTime() - TZ; if (t + N * STEP > from && c.days.includes(d.getUTCDay())) return t; }
    return null;
  }
  async function current(ctx, cid) { // the game that is running or comes next
    const st = ctx.store, t = now(ctx), c = conf(st), auto = nextAt(st, t), hand = st.all('arena').filter(e => e.cid === cid && e.extra && end(e) > t).sort((a, b) => start(a) - start(b))[0];
    if (hand && (auto == null || start(hand) <= auto)) return hand; if (auto == null) return null;
    const id = 'ar_' + cid + '_' + Math.round(auto / 60e3), old = st.get('arena', id); if (old) return old;
    return st.put('arena', { id, cid, at: new Date(auto).toISOString(), title: c.title || 'Kechki jonli o‘yin', signed: {}, in: {}, ans: {} });
  }
  const show = (ctx, e, sid) => ({ id: e.id, at: e.at, title: e.title, signed: !!e.signed[sid], count: Object.keys(e.signed).length, names: Object.keys(e.signed).slice(-6).map(x => kit().short(ctx, x)), now: ctx.now(), open: now(ctx) >= start(e) - OPEN, live: now(ctx) >= start(e) && now(ctx) < end(e) });
  function table(ctx, e, sid) {
    const l = Object.keys(e.in).map(x => ({ sid: x, pts: Object.values(e.ans[x] || {}).reduce((m, a) => m + a.pts, 0), right: Object.values(e.ans[x] || {}).filter(a => a.ok).length })).sort((a, b) => b.pts - a.pts || String(a.sid).localeCompare(String(b.sid)));
    return l.map((x, i) => ({ sid: x.sid, place: i > 0 && l[i - 1].pts === x.pts ? null : i + 1, name: kit().short(ctx, x.sid), pts: x.pts, right: x.right, me: x.sid === sid })).map((x, i, a) => { if (x.place == null) x.place = a[i - 1].place; return x; });
  }
  async function close(ctx, e) { // points once the game is over
    if (e.scores || now(ctx) < end(e)) return e; const t = table(ctx, e), scores = {};
    t.forEach(x => { if (Object.keys(e.ans[x.sid] || {}).length) scores[x.sid] = { place: x.pts ? x.place : null, pts: x.pts, xp: JOINED + x.right * 3 + (x.pts && t.length > 1 ? XP[x.place] || 0 : 0) }; });
    return ctx.store.put('arena', Object.assign({}, e, { scores }));
  }
  const load = (ctx, id, cid) => { const e = ctx.store.get('arena', String(id || '')); if (!e || e.cid !== cid) throw fail('Bu jonli o‘yin topilmadi'); return e; };

  api.arenaNext = async (ctx) => { const m = await kit().me(ctx), e = await current(ctx, m.cid); return e ? show(ctx, e, m.sid) : null; };
  api.arenaHome = async (ctx) => {
    const m = await kit().me(ctx), st = ctx.store, e = await current(ctx, m.cid);
    for (const x of st.all('arena').filter(x => x.cid === m.cid && !x.scores && end(x) <= now(ctx))) { if (Object.keys(x.in).length) await close(ctx, x); else await st.del('arena', x.id); }
    const last = st.all('arena').filter(x => x.cid === m.cid && x.scores && Object.keys(x.scores).length).sort((a, b) => start(b) - start(a)).slice(0, 3);
    return { next: e ? show(ctx, e, m.sid) : null, last: last.map(x => ({ at: x.at, title: x.title, players: Object.keys(x.scores).length, mine: x.scores[m.sid] || null, top: table(ctx, x, m.sid).slice(0, 3) })) };
  };
  api.arenaSign = async (ctx, a) => { const m = await kit().me(ctx), e = load(ctx, a.id, m.cid), signed = Object.assign({}, e.signed); if (a.off) delete signed[m.sid]; else signed[m.sid] = 1; const x = Object.assign({}, e, { signed }); await ctx.store.put('arena', x); return show(ctx, x, m.sid); };
  /* What a phone needs right now: the waiting room, the question (without the answer), or the answer with the table. */
  api.arenaState = async (ctx, a) => {
    const m = await kit().me(ctx), st = ctx.store; let e = load(ctx, a.id, m.cid); const t = now(ctx), s = start(e);
    if (t < s - OPEN) return { phase: 'early', at: e.at, now: ctx.now() };
    if (!e.in[m.sid] && t < end(e)) { e = Object.assign({}, e, { in: Object.assign({}, e.in, { [m.sid]: 1 }), signed: Object.assign({}, e.signed, { [m.sid]: 1 }), max: Object.assign({}, e.max, { [m.sid]: m.max }) }); await st.put('arena', e); }
    if (t < s) return { phase: 'wait', at: e.at, now: ctx.now(), players: Object.keys(e.in).map(x => kit().short(ctx, x)).slice(-24), count: Object.keys(e.in).length };
    if (!e.qs) { // the first phone after the start makes the questions: from the lessons that are open for this course
      const low = Math.max(1, Math.min.apply(null, Object.values(e.max))) /* fair for everybody: only lessons that all players have opened */; let qs = [];
      for (let k = 0; k < 6 && qs.length < N; k++) kit().questions(m.lessons, low).forEach(q => { if (qs.length < N && !qs.some(x => x.q === q.q && x.kind === q.kind)) qs.push(q); });
      const cur = st.get('arena', e.id); if (!cur.qs) await st.put('arena', Object.assign({}, cur, { qs })); e = st.get('arena', e.id);
    }
    if (t >= end(e)) { e = await close(ctx, e); return { phase: 'end', table: table(ctx, e, m.sid).filter((x, i) => i < 10 || x.me), count: Object.keys(e.in).length, mine: (e.scores || {})[m.sid] || null }; }
    const i = Math.floor((t - s) / STEP), into = (t - s) % STEP, q = e.qs[i], my = ((e.ans[m.sid] || {})[i]) || null, base = { i, n: N, now: ctx.now(), next: new Date(s + (i + 1) * STEP).toISOString(), asked: new Date(s + i * STEP).toISOString(), ask: ASK };
    if (!q) return Object.assign(base, { phase: 'show', a: '', my, table: [] });
    if (into < ASK) return Object.assign(base, { phase: 'ask', q: { kind: q.kind, q: q.q, o: q.o }, sent: !!my, done: Object.keys(e.ans).filter(x => e.ans[x][i]).length, count: Object.keys(e.in).length });
    const tb = table(ctx, e, m.sid); return Object.assign(base, { phase: 'show', q: { kind: q.kind, q: q.q, o: q.o }, a: q.a, my, table: tb.filter((x, k) => k < 5 || x.me), count: tb.length });
  };
  api.arenaAnswer = async (ctx, a) => {
    const m = await kit().me(ctx), e = load(ctx, a.id, m.cid), i = Math.round(Number(a.i)), into = now(ctx) - start(e) - i * STEP, q = (e.qs || [])[i];
    if (!q || !e.in[m.sid] || into < 0 || into > ASK + LATE) throw fail('Vaqt tugadi'); if ((e.ans[m.sid] || {})[i]) return true;
    const ok = String(a.p) === q.a, pts = ok ? 100 + Math.round(50 * Math.max(0, 1 - into / ASK)) : 0;
    await ctx.store.put('arena', Object.assign({}, e, { ans: Object.assign({}, e.ans, { [m.sid]: Object.assign({}, e.ans[m.sid], { [i]: { ok, pts } }) }) })); return true;
  };

  /* Teacher: the timetable and extra games. */
  const teacherOnly = (ctx) => { if (!ctx.user || ctx.user.role !== 'teacher') throw fail('Only the teacher can do this', 'forbidden'); };
  const courses = (st) => st.all('courses').filter(c => (c.free || c.path) && c.status !== 'archived' && c.status !== 'draft');
  api.arenaAdmin = async (ctx) => {
    teacherOnly(ctx); const st = ctx.store, list = [];
    for (const c of courses(st)) { const e = await current(ctx, c.id); if (e) list.push({ id: e.id, course: c.name, at: e.at, title: e.title, extra: !!e.extra, signed: Object.keys(e.signed).map(x => kit().short(ctx, x)) }); }
    return { conf: conf(st), courses: courses(st).map(c => ({ id: c.id, name: c.name })), next: list };
  };
  api.arenaSave = async (ctx, a) => {
    teacherOnly(ctx); const st = ctx.store, h = Math.round(Number(a.hour)), mi = Math.round(Number(a.minute) || 0), days = (Array.isArray(a.days) ? a.days : []).map(Number).filter(x => x >= 0 && x <= 6); if (!(h >= 0 && h <= 23 && mi >= 0 && mi <= 59)) throw fail('Soatni to‘g‘ri yozing');
    await st.put('settings', { id: 'arena', on: !!a.on && days.length > 0, hour: h, minute: mi, days });
    for (const e of st.all('arena').filter(e => !e.extra && start(e) > now(ctx))) await st.del('arena', e.id); // games of the old timetable
    return true;
  };
  api.arenaAdd = async (ctx, a) => {
    teacherOnly(ctx); const t = Date.parse(a.at); if (!courses(ctx.store).some(c => c.id === a.courseId)) throw fail('Kursni tanlang'); if (!(t > now(ctx))) throw fail('Kelajakdagi vaqtni tanlang');
    return ctx.store.put('arena', { id: core.uid('ax'), cid: a.courseId, at: new Date(t).toISOString(), title: String(a.title || 'Jonli o‘yin').slice(0, 60), extra: true, signed: {}, in: {}, ans: {} });
  };
  api.arenaRemove = async (ctx, a) => { teacherOnly(ctx); const e = ctx.store.get('arena', String(a.id)); if (e && e.extra) await ctx.store.del('arena', e.id); return true; };
}
module.exports = { install, N, STEP, ASK };
