/* Julia Polyglot (formerly IRMM Education) — core business logic.
 * The same file runs on the Node server and inside the browser demo.
 * Every API function has the shape  fn(ctx, args) -> Promise<result>.
 * ctx = { user, store, ai, hash, now }
 *   user  = { role: 'teacher' | 'student', id, studentId?, groupId? }
 *   store = { all(coll), get(coll,id), put(coll,obj), del(coll,id) }
 *   ai(system, prompt, {json, maxTokens}) -> Promise<string|object>
 */
(function (root) {
  'use strict';

  const CATEGORIES = ['attendance', 'participation', 'daily', 'homework', 'quiz', 'worksheet', 'midterm', 'practice', 'final'];
  const DEFAULT_WEIGHTS = { attendance: 10, participation: 10, daily: 10, homework: 15, quiz: 15, worksheet: 10, midterm: 15, practice: 0, final: 15 };
  const BEST_OF = ['midterm', 'final']; // exams: the best attempt counts (students take one variant)
  const YAKUNIY = ['practice', 'final'];  // the final part = final test + the 200 practice questions
  const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  const GAME_TYPES = ['matching', 'grammar', 'wordbuild', 'sentence', 'listening', 'spelling', 'wheel', 'team', 'memory', 'association', 'battle', 'speaking', 'rain', 'swipe', 'flash'];
  const ATT = ['P', 'A', 'L', 'E'];

  function uid(p) { return (p || '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function err(msg, code) { const e = new Error(msg); e.code = code || 'bad_request'; return e; }
  function teacher(ctx) { if (!ctx.user || ctx.user.role !== 'teacher') throw err('Teacher only', 'forbidden'); }
  function authed(ctx) { if (!ctx.user) throw err('Please log in', 'unauthorized'); }
  function pick(o, keys) { const r = {}; keys.forEach(k => { if (o[k] !== undefined) r[k] = o[k]; }); return r; }
  function norm(s) { return String(s == null ? '' : s).trim().toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').replace(/[.!?]+$/, ''); }
  function clamp(n, a, b) { n = Number(n); if (!isFinite(n)) n = 0; return Math.max(a, Math.min(b, n)); }
  function round1(n) { return Math.round(n * 10) / 10; }
  function today() { return new Date().toISOString().slice(0, 10); }

  const translit = { 'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo', 'ж': 'j', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'x', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'sh', 'ъ': '', 'ы': 'i', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya', 'ў': 'o', 'қ': 'q', 'ғ': 'g', 'ҳ': 'h' };
  function slug(name) {
    return String(name).toLowerCase().split('').map(c => translit[c] != null ? translit[c] : c).join('')
      .replace(/[^a-z0-9 ]/g, '').trim().split(/\s+/).slice(0, 2).join('.') || 'student';
  }
  function randomPassword() { let s = ''; for (let i = 0; i < 6; i++) s += Math.floor(Math.random() * 10); return s; }

  /* ---------- grading helpers ---------- */
  function autoGradeQuestion(q, ans) {
    const pts = Number(q.points) || 1;
    if (q.type === 'writing' || q.type === 'speaking') return null; // needs teacher
    if (ans == null || ans === '') return 0;
    const accepted = String(q.answer == null ? '' : q.answer).split('/').map(norm).filter(Boolean);
    if (q.type === 'mcq' || q.type === 'tf') return norm(ans) === norm(q.answer) ? pts : 0;
    return accepted.includes(norm(ans)) ? pts : 0;
  }

  function scoreSubmission(a, answers) {
    let auto = 0, max = 0, needsReview = false;
    const perQ = {};
    (a.questions || []).forEach(q => {
      const pts = Number(q.points) || 1; max += pts;
      const g = autoGradeQuestion(q, answers ? answers[q.id] : null);
      if (g === null) needsReview = true; else { auto += g; }
      perQ[q.id] = g;
    });
    if (!(a.questions || []).length) { needsReview = true; max = Number(a.maxPoints) || 100; }
    return { auto, max, needsReview, perQ };
  }

  function attendanceStats(store, groupId, studentId, courseId) {
    const rows = store.all('attendance').filter(r => r.groupId === groupId && (!courseId || !r.courseId || r.courseId === courseId));
    let P = 0, A = 0, L = 0, E = 0;
    rows.forEach(r => { const s = r.records && r.records[studentId]; if (s === 'P') P++; else if (s === 'A') A++; else if (s === 'L') L++; else if (s === 'E') E++; });
    const counted = P + A + L;
    const pct = counted ? round1(((P + L * 0.5) / counted) * 100) : null;
    const presence = (P + A + L + E) ? round1(((P + L) / (P + A + L + E)) * 100) : null;
    return { P, A, L, E, lessons: rows.length, pct, presence };
  }

  function computeGrades(store, course, student) {
    const weights = Object.assign({}, DEFAULT_WEIGHTS, course.weights || {});
    const cat = {};
    CATEGORIES.forEach(c => { cat[c] = { got: 0, max: 0, items: [], done: 0, required: 0 }; });
    const assigns = store.all('assignments').filter(a => a.courseId === course.id);
    const subs = store.all('submissions').filter(s => s.studentId === student.id);
    const best = {}; // best attempt per exam category
    const units = {}; // unit number -> { need, done }
    assigns.forEach(a => {
      const k = cat[a.category] ? a.category : 'homework'; const c = cat[k];
      const s = subs.find(x => x.assignmentId === a.id);
      const graded = s && s.score != null && s.status === 'graded';
      if (!a.published && !graded) return; // hidden tasks count only for students who already did them
      const amax = Number((s && s.max) || a.maxPoints || (a.questions || []).reduce((n, q) => n + (Number(q.points) || 1), 0) || 0);
      const um = /^Unit (\d+)\b/.exec(a.title || '');
      if (um && !a.extra) { const u = units[um[1]] || (units[um[1]] = { need: 0, done: 0 }); u.need++; if (s) u.done++; }
      if (BEST_OF.includes(k)) {
        if (!graded || !amax) return;
        const p = Number(s.score) / amax;
        if (!best[k] || p > best[k].p) best[k] = { p, got: Number(s.score), max: amax };
        c.items.push({ title: a.title, score: s.score, max: amax, date: s.gradedAt });
        return;
      }
      // Every published task counts: a task not done yet gives 0, so the points grow as the student does Units 1–13.
      // Extra tasks (e.g. the revision test) count only when the student has done them.
      if (a.extra && !graded) return;
      c.required++; c.max += amax;
      if (s) c.done++;
      if (graded) { c.got += Number(s.score); c.items.push({ title: a.title, score: s.score, max: amax, date: s.gradedAt }); }
    });
    BEST_OF.forEach(k => { if (best[k]) { cat[k].got = best[k].got; cat[k].max = best[k].max; cat[k].done = 1; } });
    store.all('marks').filter(m => m.courseId === course.id && m.studentId === student.id).forEach(m => {
      const c = cat[m.category]; if (!c) return;
      c.got += Number(m.score); c.max += Number(m.max) || 0;
      c.items.push({ title: m.title, score: m.score, max: m.max, date: m.date, mark: true });
    });
    const att = attendanceStats(store, student.groupId, student.id, course.id);
    const pctBy = {};
    CATEGORIES.forEach(c => {
      if (c === 'attendance') pctBy[c] = att.pct;
      else pctBy[c] = cat[c].max ? Math.min(100, round1(cat[c].got / cat[c].max * 100)) : null;
    });
    let earned = 0, wAvail = 0, wTotal = 0;
    CATEGORIES.forEach(c => { const w = Number(weights[c]) || 0; wTotal += w; if (pctBy[c] != null) { earned += w * pctBy[c] / 100; wAvail += w; } });
    const points = round1(earned); // points earned so far, out of wTotal
    const part = (keys) => { let got = 0, max = 0; keys.forEach(k => { const w = Number(weights[k]) || 0; max += w; if (pctBy[k] != null) got += w * pctBy[k] / 100; }); return { got: round1(got), max }; };
    const parts = { joriy: part(CATEGORIES.filter(k => k !== 'midterm' && !YAKUNIY.includes(k))), midterm: part(['midterm']), final: part(YAKUNIY) };
    const current = wAvail ? round1(earned / wAvail * 100) : null; // % on what has been assessed so far
    const ov = store.get('overrides', course.id + '_' + student.id);
    const hasOv = ov && ov.value != null && ov.value !== '';
    const final = hasOv ? Number(ov.value) : points;
    // The letter grade is given on the whole course (out of 100) once the final exam is taken (or when there is no final).
    const finalSet = (Number(weights.final) || 0) > 0;
    const letterOn = hasOv || !finalSet || pctBy.final != null;
    const ul = Object.keys(units).map(Number).sort((a, b) => a - b);
    const unitsInfo = { total: ul.length, done: ul.filter(u => units[u].done >= units[u].need).length, next: ul.find(u => units[u].done < units[u].need) || null };
    return { weights, pctBy, cat, attendance: att, points, current, final, total: wTotal, parts, units: unitsInfo, override: ov || null, letter: letterOn && wTotal ? letter(final / wTotal * 100) : '—' };
  }

  function letter(n) {
    if (n == null) return '—';
    if (n >= 86) return 'A (5)';
    if (n >= 71) return 'B (4)';
    if (n >= 56) return 'C (3)';
    return 'F (2)';
  }

  function logHistory(ctx, entry) {
    const h = Object.assign({ id: uid('h'), at: ctx.now(), by: ctx.user && ctx.user.role }, entry);
    return ctx.store.put('history', h);
  }

  /* ---------- AI prompt helpers ---------- */
  const AI_SYSTEM = 'You are an expert university English-language instructional designer (CEFR-aligned). ' +
    'Students are about 20 years old, at a university in Uzbekistan; they have no coursebook, so every task must be self-contained, with all texts, sentences and answer keys written out in full. ' +
    'Write original material (never copy published coursebooks). Keep English clear and level-appropriate.';

  function jsonOnly(shape) { return '\n\nReturn ONLY valid JSON (no markdown fences, no comments) with exactly this shape:\n' + shape; }

  const WEEK_SHAPE = '{"title":"","grammar":"","vocabulary":["word"],"objectives":["..."],' +
    '"lessonPlan":"step-by-step plan with timings for a 80-minute lesson",' +
    '"days":[{"day":"Lesson 1","title":"","activities":[{"type":"warm-up|grammar|vocabulary|reading|listening|speaking|writing|game","title":"","minutes":10,"content":"full student-facing instructions and all material"}]}],' +
    '"grammarExercise":{"instructions":"","items":[{"q":"","answer":""}]},' +
    '"vocabularyExercise":{"instructions":"","items":[{"q":"","answer":""}]},' +
    '"reading":{"title":"","text":"150-300 word original text","questions":[{"q":"","answer":""}]},' +
    '"listening":{"script":"a short dialogue or monologue to be read aloud by the teacher or text-to-speech","questions":[{"q":"","answer":""}]},' +
    '"speaking":["prompt"],"writing":{"task":"","words":120},' +
    '"worksheet":"a printable worksheet in plain text with numbered tasks",' +
    '"quiz":[{"type":"mcq","q":"","options":["","","",""],"answer":""}],' +
    '"homework":"","game":{"type":"matching","items":[{"q":"","a":""}]}}';

  /* ---------- API ---------- */
  const api = {};

  api.meta = async () => ({ CATEGORIES, DEFAULT_WEIGHTS, LEVELS, GAME_TYPES, ATT });

  api.me = async (ctx) => {
    authed(ctx);
    const settings = ctx.store.get('settings', 'main') || {};
    if (ctx.user.role === 'teacher') { const auth = ctx.store.get('auth', 'teacher'); return { role: 'teacher', name: settings.teacherName || 'Teacher', username: auth ? auth.username : null, settings }; }
    const s = ctx.store.get('students', ctx.user.studentId);
    const g = s && ctx.store.get('groups', s.groupId);
    return { role: 'student', name: s ? s.name : 'Student', student: s && pick(s, ['id', 'name', 'username', 'groupId', 'wantsFull']), group: g || null, settings: pick(settings, ['institution', 'teacherName']) };
  };

  api.saveSettings = async (ctx, a) => {
    teacher(ctx);
    const cur = ctx.store.get('settings', 'main') || { id: 'main' };
    const next = Object.assign(cur, pick(a, ['teacherName', 'institution', 'semester', 'lang']));
    await ctx.store.put('settings', next); return next;
  };

  /* groups */
  api.groups = async (ctx) => {
    authed(ctx);
    const list = ctx.store.all('groups').sort((a, b) => String(a.name).localeCompare(b.name));
    if (ctx.user.role === 'student') return list.filter(g => g.id === ctx.user.groupId);
    const studs = ctx.store.all('students');
    return list.map(g => Object.assign({}, g, { count: studs.filter(s => s.groupId === g.id).length }));
  };
  api.saveGroup = async (ctx, a) => {
    teacher(ctx);
    if (!a.name) throw err('Group name is required');
    const cur = a.id ? ctx.store.get('groups', a.id) : null;
    const g = Object.assign(cur || { id: uid('g'), createdAt: ctx.now() }, pick(a, ['name', 'code', 'faculty', 'schedule', 'room']));
    await ctx.store.put('groups', g); return g;
  };
  api.removeGroup = async (ctx, a) => {
    teacher(ctx);
    if (ctx.store.all('students').some(s => s.groupId === a.id)) throw err('Move or remove the students in this group first');
    await ctx.store.del('groups', a.id); return true;
  };

  /* students */
  function publicStudent(s) { return pick(s, ['id', 'name', 'username', 'groupId', 'email', 'phone', 'notes', 'initialPassword', 'active', 'createdAt', 'source', 'wantsFull']); }
  api.students = async (ctx, a) => {
    teacher(ctx);
    let list = ctx.store.all('students');
    if (a && a.groupId) list = list.filter(s => s.groupId === a.groupId);
    return list.sort((x, y) => x.name.localeCompare(y.name)).map(publicStudent);
  };
  async function uniqueUsername(ctx, base) {
    const taken = new Set(ctx.store.all('students').map(s => s.username));
    let u = base, i = 1; while (taken.has(u)) { i++; u = base + i; } return u;
  }
  api.saveStudent = async (ctx, a) => {
    teacher(ctx);
    if (!a.name || !a.groupId) throw err('Name and group are required');
    const cur = a.id ? ctx.store.get('students', a.id) : null;
    const s = Object.assign(cur || { id: uid('s'), createdAt: ctx.now(), active: true }, pick(a, ['name', 'groupId', 'email', 'phone', 'notes', 'active']));
    if (a.username && a.username !== s.username) {
      if (ctx.store.all('students').some(x => x.username === a.username && x.id !== s.id)) throw err('That login is already taken');
      s.username = a.username;
    }
    if (!s.username) s.username = await uniqueUsername(ctx, slug(s.name));
    if (!cur) { s.initialPassword = randomPassword(); s.pwHash = await ctx.hash(s.initialPassword); }
    await ctx.store.put('students', s); return publicStudent(s);
  };
  api.addStudentsBulk = async (ctx, a) => {
    teacher(ctx);
    const names = String(a.names || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    const out = [];
    for (const n of names) out.push(await api.saveStudent(ctx, { name: n, groupId: a.groupId }));
    return out;
  };
  api.resetPassword = async (ctx, a) => {
    teacher(ctx);
    const s = ctx.store.get('students', a.id); if (!s) throw err('Student not found');
    s.initialPassword = randomPassword(); s.pwHash = await ctx.hash(s.initialPassword);
    await ctx.store.put('students', s); return publicStudent(s);
  };
  api.removeStudent = async (ctx, a) => {
    teacher(ctx);
    await ctx.store.del('students', a.id);
    for (const sub of ctx.store.all('submissions').filter(x => x.studentId === a.id)) await ctx.store.del('submissions', sub.id);
    return true;
  };

  /* Real voices: recordings the teacher makes herself (page "My voice"). key = the text in lower case without the final mark. */
  const voiceKey = (s) => String(s || '').replace(/[’‘ʻʼ`]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase().replace(/[.!?…]+$/, '').trim();
  api.voiceClips = async (ctx) => { authed(ctx); const o = {}; ctx.store.all('voice').forEach(v => { const c = v.courseId && ctx.store.get('courses', v.courseId); if (!v.courseId || (c && courseVisible(ctx, c))) o[v.key] = v.url; }); return o; }; // sounds of a course file only for its students
  api.voiceTexts = async (ctx) => {
    teacher(ctx); const out = new Map(); const st = ctx.store;
    const add = (text, where) => { const k = voiceKey(text); if (k && /[a-z]/.test(k) && !out.has(k)) out.set(k, { key: k, text: String(text).trim(), where }); };
    st.all('courses').filter(c => c.status !== 'archived').sort((a, b) => (b.free ? 1 : 0) - (a.free ? 1 : 0)).forEach(c => {
      st.all('weeks').filter(w => w.courseId === c.id).sort((a, b) => a.n - b.n).forEach(w => {
        const where = c.name + ' · ' + w.n; const voc = Array.isArray(w.vocabulary) ? w.vocabulary : [];
        (w.ask || []).forEach(q => { add(q.q, where + ' · Mrs Julia savoli'); });
        if (w.talk) (w.talk.lines || []).filter(l => l[0] !== w.talk.you).forEach(l => add(l[1], where + ' · Dialog, sizning gapingiz'));
        if (w.listening) add(w.listening.script, where);
        st.all('assignments').filter(x => x.courseId === c.id && Number(x.week) === w.n).forEach(x => add(x.passage, where));
        if (voc.length > 10) voc.forEach(v => add(String(v).split(' — ')[0], where));
        st.all('games').filter(g => g.courseId === c.id && Number(g.week) === w.n && (g.type === 'spelling' || g.type === 'listening')).forEach(g => (g.items || []).forEach(i => add(i.q, where)));
      });
    });
    return Array.from(out.values());
  };
  api.saveVoice = async (ctx, a) => {
    teacher(ctx); const key = voiceKey(a.text); if (!key || !/^\/files\/[\w-]+\//.test(String(a.url || ''))) throw err('Recording is missing');
    const cur = ctx.store.all('voice').find(v => v.key === key);
    return ctx.store.put('voice', { id: cur ? cur.id : uid('v'), key, url: a.url, at: ctx.now() });
  };
  const courseVoice = (ctx, courseId, x) => { // a computer voice from a course file; it never replaces the teacher's own recording
    const key = voiceKey(x.text), cur = ctx.store.all('voice').find(v => v.key === key); if (!key || !/^\/files\/[\w-]+\/[\w-]+-pc\.mp3$/.test(String(x.url || '')) || (cur && !cur.courseId)) return null;
    return ctx.store.put('voice', { id: cur ? cur.id : uid('v'), key, url: x.url, courseId, at: ctx.now() });
  };
  api.removeVoice = async (ctx, a) => { teacher(ctx); const v = ctx.store.all('voice').find(x => x.key === voiceKey(a.text)); if (v) await ctx.store.del('voice', v.id); return true; };

  /* free sign-up student asks for the full course (shown to the teacher in the free group's list) */
  api.wantFullCourse = async (ctx) => {
    authed(ctx); if (ctx.user.role !== 'student') return false;
    const s = ctx.store.get('students', ctx.user.studentId); if (!s) return false;
    if (!s.wantsFull) { s.wantsFull = ctx.now(); await ctx.store.put('students', s); }
    return true;
  };

  /* courses */
  /* Free (Instagram sign-up) students: only courses marked free are open to them, whatever groups a course lists. */
  function isFreeStudent(ctx) { if (!ctx.user || ctx.user.role !== 'student') return false; const g = ctx.store.get('groups', ctx.user.groupId); return !!(g && g.free); }
  function courseVisible(ctx, c) {
    if (ctx.user.role === 'teacher') return true;
    if (isFreeStudent(ctx) && !c.free) return false;
    return (c.groupIds || []).includes(ctx.user.groupId) && c.status !== 'draft' && c.status !== 'archived';
  }
  /* Free course as a path: lesson 2 opens when every task of lesson 1 is handed in, and so on.
   * XP: 10 per correct point in a task, up to 20 for the best result in a game, 50 for a finished lesson.
   * Stars for a finished lesson: 3 = 90%+, 2 = 70%+, 1 = finished. */
  const XP = { point: 10, game: 20, lesson: 50 };
  // Daily practice, speaking and Mrs Julia (shared/practice.js) add points, active days and awards. The server puts the function in.
  let practice = () => ({ xp: 0, days: [], known: 0, talks: 0, byHeart: 0, voices: 0, chests: 0, medals: 0 });
  const usePractice = (fn) => { practice = fn; };
  /* Battles (shared/free-battle.js): 10 for playing, +20 for a win, +10 for a draw; the first 5 battles of a day count. */
  const BATTLE = { played: 10, win: 20, draw: 10, perDay: 5 };
  function battleSide(b, sid) { // 'win' | 'lose' | 'draw' | 'open' for this student, null if the battle is not theirs
    const m = b.a && b.a.sid === sid && !b.rec ? b.a : b.b && b.b.sid === sid ? b.b : null; if (!m) return null;
    const r = m === b.a ? b.b : b.a; return !r ? 'open' : m.score > r.score ? 'win' : m.score < r.score ? 'lose' : 'draw';
  }
  /* Paid path courses (shared/path-course.js) use the same path; their group has path: true. */
  function isPathStudent(ctx) { if (!ctx.user || ctx.user.role !== 'student') return false; const g = ctx.store.get('groups', ctx.user.groupId); return !!(g && g.path); }
  /* Timer of a paid path course: lesson 1 opens on the start date (or the next lesson day after it), then 3 lessons a week:
   * Monday, Wednesday, Friday at 08:00 Tashkent time. No start date = nothing opens yet. */
  const LESSON_DAYS = [1, 3, 5], LESSON_HOUR = 8;
  function lessonTime(c, n) {
    const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(c.startDate || '')); if (!m) return null;
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], LESSON_HOUR - 5)); let left = n;
    for (let i = 0; i < 1000; i++) { if (LESSON_DAYS.includes(d.getUTCDay()) && --left <= 0) return d.toISOString(); d.setUTCDate(d.getUTCDate() + 1); }
    return null;
  }
  /* In a paid course a task counts as done with 50% or more (best try); a speaking task when there is a voice recording. */
  const PASS = 0.5;
  function taskPassed(x, s) {
    if (!s) return false;
    if (x.category === 'midterm' || x.category === 'final') return true; // an exam is taken once; its score goes to the total
    if (x.photo) return !!s.fileUrl;
    const talk = (x.questions || []).filter(q => q.type === 'speaking');
    if (talk.length) return talk.every(q => (s.answers || {})[q.id + '_audio']);
    return s.status !== 'graded' || !s.max || Math.max(s.best || 0, s.score / s.max) >= PASS;
  }
  /* Total of a paid path course, 100 points: lessons 50, midterm exam 20, final exam 30.
   * Certificate: 70 or more and both exams taken. Homework that waits for a check counts in full until it is graded. */
  const TOTAL = { lessons: 50, midterm: 20, final: 30, pass: 70 };
  function pathScore(st, c, sid) {
    const subs = st.all('submissions').filter(s => s.studentId === sid && s.courseId === c.id), tasks = st.all('assignments').filter(x => x.courseId === c.id && x.published);
    const val = (x) => { const s = subs.find(m => m.assignmentId === x.id); if (!s) return null; if (s.status !== 'graded' || !s.max) return taskPassed(x, s) ? 1 : 0; return clamp(Math.max(s.best || 0, (s.score || 0) / s.max), 0, 1); };
    const isExam = (x) => x.category === 'midterm' || x.category === 'final', by = {};
    tasks.filter(x => !isExam(x)).forEach(x => { (by[x.week] = by[x.week] || []).push(val(x) || 0); });
    const plan = Math.max(1, Object.keys(by).length, (Number(c.weeks) || 24) - 2); // two of the lessons are exams
    const sum = Object.keys(by).reduce((m, k) => m + by[k].reduce((a, b) => a + b, 0) / by[k].length, 0);
    const exam = (cat) => { const v = tasks.filter(x => x.category === cat).map(val).filter(x => x != null); return v.length ? Math.max.apply(null, v) : null; };
    const m = exam('midterm'), f = exam('final'), r1 = (x) => Math.round(x * 10) / 10;
    const o = { lessons: r1(sum / plan * TOTAL.lessons), midterm: m == null ? null : r1(m * TOTAL.midterm), final: f == null ? null : r1(f * TOTAL.final), max: TOTAL };
    o.total = r1(o.lessons + (o.midterm || 0) + (o.final || 0)); o.finished = m != null && f != null; o.passed = o.finished && o.total >= TOTAL.pass;
    return o;
  }
  /* All students of the course, best first (equal totals: the one with more voice homework first). */
  function pathTable(st, c) {
    const voices = (sid) => st.all('submissions').filter(s => s.studentId === sid && s.courseId === c.id && Object.keys(s.answers || {}).some(k => /_audio$/.test(k) && s.answers[k])).length;
    return st.all('students').filter(s => s.active !== false && (c.groupIds || []).includes(s.groupId)).map(s => Object.assign({ id: s.id, name: s.name, voices: voices(s.id) }, pathScore(st, c, s.id))).sort((a, b) => b.total - a.total || b.voices - a.voices);
  }
  api.pathResults = async (ctx, a) => { teacher(ctx); const c = ctx.store.get('courses', a.id); if (!c || !c.path) throw err('Course not found'); return pathTable(ctx.store, c); };
  // A lesson's video for the student: on the server ctx.videoUrl turns a Bunny Stream id into a signed, short-lived link
  // (server/video.js); the free course's own videos come from server/free-lesson-videos.js (ctx.freeLessonVideo).
  function lessonVideo(ctx, w, open, free) {
    if (!open) return '';
    const v = w.video || (free && ctx.freeLessonVideo ? ctx.freeLessonVideo(w.n) : '') || '';
    return ctx.videoUrl ? ctx.videoUrl(v) : v;
  }
  function freePath(ctx) {
    const free = isFreeStudent(ctx); if (!free && !isPathStudent(ctx)) return null;
    const st = ctx.store, sid = ctx.user.studentId;
    const c = st.all('courses').find(x => (free ? x.free : x.path) && courseVisible(ctx, x)); if (!c) return null;
    const subs = st.all('submissions').filter(s => s.studentId === sid), res = st.all('gameResults').filter(r => r.studentId === sid);
    const tasks = st.all('assignments').filter(x => x.courseId === c.id && x.published), games = st.all('games').filter(x => x.courseId === c.id && x.published);
    let open = true, xp = 0, perfect = false; const played = new Set();
    const lessons = st.all('weeks').filter(w => w.courseId === c.id && w.published).sort((a, b) => a.n - b.n).map(w => {
      const ts = tasks.filter(x => Number(x.week) === w.n).sort((x, y) => String(x.createdAt).localeCompare(String(y.createdAt))).map(x => {
        const s = subs.find(m => m.assignmentId === x.id); const pct = s && s.status === 'graded' && s.max ? s.score / s.max : null;
        if (pct != null) xp += Math.round(s.score * XP.point); if (pct === 1) perfect = true;
        return { id: x.id, title: x.title, done: c.path ? taskPassed(x, s) : !!s, pct, sent: !!s };
      });
      const gs = games.filter(g => Number(g.week) === w.n).map(g => {
        const rs = res.filter(r => r.gameId === g.id); if (!rs.length) return { id: g.id, title: g.title, done: false };
        played.add(g.id); const best = Math.max.apply(null, rs.map(r => Number(r.total) ? Math.min(1, r.score / r.total) : 0)); xp += Math.round(best * XP.game);
        return { id: g.id, title: g.title, done: true, pct: best };
      });
      const done = ts.length > 0 && ts.every(x => x.done); if (done) xp += XP.lesson;
      const ps = ts.filter(x => x.pct != null); const avg = ps.length ? ps.reduce((m, x) => m + x.pct, 0) / ps.length : 0;
      const opensAt = c.path ? lessonTime(c, w.n) : null, prevDone = open;
      if (c.path) open = open && !!opensAt && Date.parse(opensAt) <= Date.parse(ctx.now());
      const started = ts.some(x => x.sent); // work handed in before lessons were locked stays open
      const l = { id: w.id, n: w.n, title: w.title, tasks: ts, games: gs, done, stars: !done ? 0 : avg >= 0.9 ? 3 : avg >= 0.7 ? 2 : 1, open: open || started };
      if (w.speech && w.speech.en) l.cover = { en: w.speech.en, uz: w.speech.uz || '' }; // the lesson as a magazine cover on Home
      if (!c.path) l.video = lessonVideo(ctx, w, true, true);
      if (c.path) { l.opensAt = opensAt; l.prevDone = prevDone; l.timed = true; l.files = l.open ? w.files || [] : []; l.video = lessonVideo(ctx, w, l.open); l.cheer = done ? w.cheer || '' : ''; }
      open = done; return l;
    });
    const pr = practice(st, sid); xp += pr.xp;
    const day = (d) => Math.floor((Date.parse(d) + 5 * 3600e3) / 864e5); // days in Tashkent time
    const fights = st.all('battles').map(b => ({ r: battleSide(b, sid), at: b.a && b.a.sid === sid && !b.rec ? b.a.at : b.b && b.b.at })).filter(f => f.r).sort((a, b) => String(a.at).localeCompare(String(b.at)));
    const perDay = {}; fights.forEach(f => { const k = day(f.at); perDay[k] = (perDay[k] || 0) + 1; if (perDay[k] <= BATTLE.perDay) xp += BATTLE.played + (BATTLE[f.r] || 0); });
    const days = new Set(subs.map(s => day(s.submittedAt)).concat(res.map(r => day(r.at)), fights.map(f => day(f.at)), pr.days).filter(Number.isFinite));
    // One missed day in 7 does not break the row of days (a rest day); the missed day itself is not counted.
    let d = day(ctx.now()); if (!days.has(d)) d--; let streak = 0, rest = -9; while (days.has(d) || (streak && days.has(d - 1) && (rest < 0 || rest - d >= 7))) { if (days.has(d)) streak++; else rest = d; d--; }
    let run = 0, best = 0, prev = null; Array.from(days).sort((a, b) => a - b).forEach(x => { run = prev === x - 1 ? run + 1 : 1; best = Math.max(best, run); prev = x; });
    const n = lessons.filter(l => l.done).length;
    const wins = fights.filter(f => f.r === 'win').length;
    const badges = [['first', n >= 1], ['perfect', perfect], ['player', played.size >= 5], ['half', n > 0 && n >= Math.ceil(lessons.length / 2)], ['streak', best >= 3], ['week', Math.max(best, streak) >= 7], ['month', Math.max(best, streak) >= 30],
      ['voice', pr.voices >= 1], ['partner', pr.talks >= 3], ['heart', pr.byHeart >= 1], ['brave', pr.voices >= 5], ['words50', pr.known >= 50], ['words200', pr.known >= 200], ['chest', pr.chests >= 7],
      ['fighter', wins >= 3], ['gladiator', wins >= 15], ['league', pr.medals >= 1], ['arena', pr.live >= 1], ['star', pr.liveWins >= 1], ['champion', lessons.length > 0 && n === lessons.length]].map(b => ({ id: b[0], got: !!b[1] }));
    const battleNews = st.all('battles').filter(b => b.a && b.a.sid === sid && !b.rec && b.b && !b.seen).length; // answers to my challenges
    let score = null, top = null;
    if (c.path) { score = pathScore(st, c, sid); const tb = pathTable(st, c).filter(x => x.total > 0); score.place = tb.findIndex(x => x.id === sid) + 1; score.of = tb.length;
      top = tb.slice(0, 5).map(x => { const p = String(x.name).trim().split(/\s+/); return { name: p[0] + (p[1] ? ' ' + p[1][0] + '.' : ''), total: x.total, me: x.id === sid }; }); }
    return { courseId: c.id, score, top, lessons, xp, streak, badges, done: n, total: lessons.length, battleNews };
  }
  function weekOpen(ctx, courseId, week) {
    const p = freePath(ctx); if (!p || p.courseId !== courseId) return true;
    const l = p.lessons.find(x => x.n === Number(week)); return !l || l.open;
  }
  api.lessonTimes = async (ctx, a) => { teacher(ctx); const c = ctx.store.get('courses', a.id); if (!c || !c.path) return []; return Array.from({ length: Number(c.weeks) || 24 }, (_, i) => lessonTime(c, i + 1)); };
  api.freePath = async (ctx) => { authed(ctx); return freePath(ctx); };
  api.courses = async (ctx, a) => {
    authed(ctx);
    return ctx.store.all('courses').filter(c => courseVisible(ctx, c) && (c.status !== 'archived' || (a && a.archived && ctx.user.role === 'teacher'))).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .map(c => Object.assign({}, c, { weekCount: ctx.store.all('weeks').filter(w => w.courseId === c.id).length }));
  };
  api.course = async (ctx, a) => {
    authed(ctx);
    const c = ctx.store.get('courses', a.id); if (!c || !courseVisible(ctx, c)) throw err('Course not found', 'not_found');
    let weeks = ctx.store.all('weeks').filter(w => w.courseId === c.id).sort((x, y) => x.n - y.n);
    if (ctx.user.role === 'student') weeks = weeks.filter(w => w.published).map(w => { const x = Object.assign({}, w); delete x.lessonPlan; return x; });
    const path = freePath(ctx);
    if (path) weeks = weeks.map(w => { const l = path.lessons.find(x => x.id === w.id); return !l || l.open ? w : { id: w.id, n: w.n, title: w.title, courseId: w.courseId, locked: true, opensAt: l.opensAt, prevDone: l.prevDone, timed: l.timed }; });
    return { course: c, weeks };
  };
  api.saveCourse = async (ctx, a) => {
    teacher(ctx);
    if (!a.name) throw err('Course name is required');
    const cur = a.id ? ctx.store.get('courses', a.id) : null;
    const c = Object.assign(cur || { id: uid('c'), createdAt: ctx.now(), status: 'active', weights: Object.assign({}, DEFAULT_WEIGHTS) },
      pick(a, ['name', 'level', 'weeks', 'groupIds', 'startDate', 'description', 'topics', 'objectives', 'competencies', 'status', 'weights']));
    if (a.weights) {
      const sum = CATEGORIES.reduce((s, k) => s + (Number(a.weights[k]) || 0), 0);
      if (sum <= 0 || Math.round(sum) > 100) throw err('Grade weights must add up to 100 or less (now ' + sum + ')');
      if (cur) await logHistory(ctx, { entity: 'weights', courseId: c.id, change: 'Grade weights changed', before: cur.weights, after: a.weights });
    }
    await ctx.store.put('courses', c); return c;
  };
  api.removeCourse = async (ctx, a) => {
    teacher(ctx);
    for (const w of ctx.store.all('weeks').filter(x => x.courseId === a.id)) await ctx.store.del('weeks', w.id);
    await ctx.store.del('courses', a.id); return true;
  };

  /* weeks / curriculum */
  api.saveWeek = async (ctx, a) => {
    teacher(ctx);
    const cur = a.id ? ctx.store.get('weeks', a.id) : null;
    const w = Object.assign(cur || { id: uid('w'), createdAt: ctx.now(), published: false }, a);
    if (!w.courseId) throw err('courseId missing');
    w.n = Number(w.n) || 1; w.updatedAt = ctx.now();
    await ctx.store.put('weeks', w); return w;
  };
  api.removeWeek = async (ctx, a) => { teacher(ctx); await ctx.store.del('weeks', a.id); return true; };
  api.publishWeek = async (ctx, a) => {
    teacher(ctx);
    const w = ctx.store.get('weeks', a.id); if (!w) throw err('Week not found');
    w.published = !!a.published; await ctx.store.put('weeks', w); return w;
  };

  api.aiOutline = async (ctx, a) => {
    teacher(ctx);
    const weeks = clamp(a.weeks || 16, 1, 30);
    const prompt = 'Design a ' + weeks + '-week university English course.\n' +
      'Course: ' + (a.name || 'General English') + '\nCEFR level: ' + (a.level || 'A2') +
      '\nWeekly topics given by the teacher (use them in order where provided; invent sensible ones for missing weeks):\n' + (a.topics || '(none — choose a coherent progression)') +
      '\nLearning objectives: ' + (a.objectives || '—') + '\nRequired competencies: ' + (a.competencies || '—') +
      '\nWeek ' + Math.ceil(weeks / 2) + ' must be a revision + MIDTERM exam week and week ' + weeks + ' a revision + FINAL exam week.' +
      jsonOnly('{"weeks":[{"n":1,"title":"","grammar":"","vocabulary":"topic words, comma separated","objectives":"one sentence","exam":"none|midterm|final"}]}');
    const r = await ctx.ai(AI_SYSTEM, prompt, { json: true, maxTokens: 8000 });
    return (r && r.weeks) || [];
  };

  api.aiWeek = async (ctx, a) => {
    teacher(ctx);
    const c = ctx.store.get('courses', a.courseId); if (!c) throw err('Course not found');
    const o = a.outline || {};
    const prompt = 'Course: ' + c.name + ' (CEFR ' + (c.level || 'A2') + '). Course objectives: ' + (c.objectives || '—') + '. Competencies: ' + (c.competencies || '—') + '.\n' +
      'Write the complete materials for WEEK ' + o.n + ': "' + (o.title || '') + '". Grammar focus: ' + (o.grammar || 'choose') + '. Vocabulary: ' + (o.vocabulary || 'choose') + '. Objective: ' + (o.objectives || '') + '.\n' +
      'There are 2 lessons of 80 minutes this week. Include 10 grammar items, 10 vocabulary items, a reading with 5 questions, a listening script with 5 questions, ' +
      '4 speaking prompts, a writing task, a worksheet, a 10-question quiz (mcq with 4 options, answer = exact option text), homework, and a game with 8 items.' +
      (o.exam === 'midterm' ? ' This is the MIDTERM week: the quiz must be a 20-question midterm exam covering all previous weeks.' : '') +
      (o.exam === 'final' ? ' This is the FINAL week: the quiz must be a 25-question final exam covering the whole course.' : '') +
      jsonOnly(WEEK_SHAPE);
    const r = await ctx.ai(AI_SYSTEM, prompt, { json: true, maxTokens: 16000 });
    const existing = ctx.store.all('weeks').find(w => w.courseId === c.id && w.n === Number(o.n));
    const w = Object.assign(existing || { id: uid('w'), courseId: c.id, createdAt: ctx.now(), published: false }, r || {}, { n: Number(o.n), exam: o.exam || 'none', courseId: c.id, aiGenerated: true, updatedAt: ctx.now() });
    if (!w.title) w.title = o.title || ('Week ' + o.n);
    await ctx.store.put('weeks', w); return w;
  };

  /* turn a generated week into real, publishable items */
  api.weekToItems = async (ctx, a) => {
    teacher(ctx);
    const w = ctx.store.get('weeks', a.weekId); if (!w) throw err('Week not found');
    const made = [];
    const qid = () => uid('q');
    if (a.quiz && w.quiz && w.quiz.length) {
      const cat = w.exam === 'midterm' ? 'midterm' : w.exam === 'final' ? 'final' : 'quiz';
      const qs = w.quiz.map(q => ({ id: qid(), type: q.options && q.options.length ? (q.options.length === 2 ? 'tf' : 'mcq') : 'gap', q: q.q, options: q.options || [], answer: q.answer, points: 1 }));
      made.push(await api.saveAssignment(ctx, { courseId: w.courseId, week: w.n, category: cat, title: 'Week ' + w.n + (cat === 'quiz' ? ' quiz: ' : ' ' + cat + ': ') + (w.title || ''), instructions: 'Choose the correct answer.', questions: qs, maxPoints: qs.length }));
    }
    if (a.exercises) {
      const items = [];
      if (w.grammarExercise && w.grammarExercise.items) w.grammarExercise.items.forEach(i => items.push({ id: qid(), type: 'gap', q: i.q, answer: i.answer, points: 1 }));
      if (w.vocabularyExercise && w.vocabularyExercise.items) w.vocabularyExercise.items.forEach(i => items.push({ id: qid(), type: 'gap', q: i.q, answer: i.answer, points: 1 }));
      if (items.length) made.push(await api.saveAssignment(ctx, { courseId: w.courseId, week: w.n, category: 'daily', title: 'Week ' + w.n + ' grammar & vocabulary practice', instructions: ((w.grammarExercise || {}).instructions || '') + ' ' + ((w.vocabularyExercise || {}).instructions || ''), questions: items, maxPoints: items.length }));
      if (w.reading && w.reading.text) {
        const rq = (w.reading.questions || []).map(i => ({ id: qid(), type: 'short', q: i.q, answer: i.answer, points: 2 }));
        made.push(await api.saveAssignment(ctx, { courseId: w.courseId, week: w.n, category: 'worksheet', title: 'Week ' + w.n + ' reading: ' + (w.reading.title || ''), instructions: 'Read the text and answer the questions.', passage: w.reading.text, questions: rq, maxPoints: rq.length * 2 }));
      }
    }
    if (a.homework && (w.homework || w.writing)) {
      const qs = [{ id: qid(), type: 'writing', q: (w.writing && w.writing.task) || w.homework, points: 10 }];
      made.push(await api.saveAssignment(ctx, { courseId: w.courseId, week: w.n, category: 'homework', title: 'Week ' + w.n + ' homework', instructions: w.homework || '', questions: qs, maxPoints: 10 }));
    }
    if (a.game && w.game && w.game.items && w.game.items.length) {
      made.push(await api.saveGame(ctx, { courseId: w.courseId, week: w.n, type: w.game.type && GAME_TYPES.includes(w.game.type) ? w.game.type : 'matching', title: 'Week ' + w.n + ': ' + (w.title || 'game'), items: w.game.items.map(i => ({ q: i.q, a: i.a, options: i.options || [] })), published: false }));
    }
    return made;
  };

  /* assignments */
  function assignmentVisible(ctx, a) {
    if (ctx.user.role === 'teacher') return true;
    if (!a.published) return false;
    const c = ctx.store.get('courses', a.courseId);
    return c && courseVisible(ctx, c) && weekOpen(ctx, a.courseId, a.week);
  }
  function stripAnswers(a) {
    const x = Object.assign({}, a);
    x.questions = (a.questions || []).map(q => { const y = Object.assign({}, q); delete y.answer; return y; });
    return x;
  }
  api.assignments = async (ctx, a) => {
    authed(ctx);
    let list = ctx.store.all('assignments').filter(x => assignmentVisible(ctx, x));
    if (a && a.courseId) list = list.filter(x => x.courseId === a.courseId);
    list.sort((x, y) => (x.week || 0) - (y.week || 0) || String(x.createdAt).localeCompare(String(y.createdAt)));
    if (ctx.user.role === 'teacher') {
      const subs = ctx.store.all('submissions');
      return list.map(x => Object.assign({}, x, { submitted: subs.filter(s => s.assignmentId === x.id).length, toReview: subs.filter(s => s.assignmentId === x.id && s.status !== 'graded').length }));
    }
    const mine = ctx.store.all('submissions').filter(s => s.studentId === ctx.user.studentId);
    return list.map(x => { const s = mine.find(m => m.assignmentId === x.id); const y = stripAnswers(x); y.mySubmission = s ? pick(s, ['status', 'score', 'max', 'submittedAt']) : null; return y; });
  };
  api.assignment = async (ctx, a) => {
    authed(ctx);
    const x = ctx.store.get('assignments', a.id); if (!x || !assignmentVisible(ctx, x)) throw err('Task not found', 'not_found');
    if (ctx.user.role === 'teacher') return x;
    const s = ctx.store.all('submissions').find(m => m.assignmentId === x.id && m.studentId === ctx.user.studentId);
    const out = s && s.status === 'graded' ? x : stripAnswers(x);
    // Opening a test counts as "joined" on the teacher's live screen (works even on phones with the old page).
    if (!s && (x.questions || []).length) {
      const lid = x.id + '_' + ctx.user.studentId; const lv = ctx.store.get('live', lid);
      try { await ctx.store.put('live', Object.assign({ id: lid, assignmentId: x.id, studentId: ctx.user.studentId, answered: 0, total: x.questions.length, openedAt: ctx.now() }, lv || {}, { at: ctx.now() })); } catch (e) { /* live view is optional */ }
    }
    return Object.assign({}, out, { mySubmission: s || null });
  };
  api.saveAssignment = async (ctx, a) => {
    teacher(ctx);
    if (!a.title || !a.courseId) throw err('Title and course are required');
    const cur = a.id ? ctx.store.get('assignments', a.id) : null;
    const x = Object.assign(cur || { id: uid('a'), createdAt: ctx.now(), published: false }, pick(a, ['courseId', 'week', 'category', 'title', 'instructions', 'passage', 'mediaUrl', 'questions', 'maxPoints', 'due', 'published', 'allowFile', 'timeLimit', 'practice', 'extra', 'listen', 'photo']));
    x.questions = (x.questions || []).map(q => Object.assign({ id: uid('q'), points: 1 }, q));
    const qMax = x.questions.reduce((s, q) => s + (Number(q.points) || 1), 0);
    x.maxPoints = x.questions.length ? qMax : (Number(x.maxPoints) || 10);
    if (!CATEGORIES.includes(x.category) || x.category === 'attendance') x.category = 'homework';
    await ctx.store.put('assignments', x); return x;
  };
  api.removeAssignment = async (ctx, a) => {
    teacher(ctx);
    for (const s of ctx.store.all('submissions').filter(x => x.assignmentId === a.id)) await ctx.store.del('submissions', s.id);
    await ctx.store.del('assignments', a.id); return true;
  };
  api.aiQuiz = async (ctx, a) => {
    teacher(ctx);
    const n = clamp(a.count || 10, 3, 40);
    const types = a.types || 'mcq, gap, tf';
    const prompt = 'Create ' + n + ' assessment questions for CEFR ' + (a.level || 'A2') + ' learners on: ' + (a.topic || 'general English') + '. Purpose: ' + (a.category || 'quiz') + '.\n' +
      'Mix these question types: ' + types + '. mcq = 4 options, answer = exact option text; tf = options ["True","False"]; gap = sentence with ____ and answer (alternatives separated by /); short = short answer; writing = open writing task (no answer).' +
      (a.withPassage ? ' Also write an original reading passage (150-250 words) that the questions are based on.' : '') +
      jsonOnly('{"title":"","instructions":"","passage":"","questions":[{"type":"mcq","q":"","options":["","","",""],"answer":"","points":1}]}');
    return ctx.ai(AI_SYSTEM, prompt, { json: true, maxTokens: 8000 });
  };

  /* ready A1 course for IUSI (shared/a1-course.js) */
  api.loadA1Course = async (ctx, a) => {
    teacher(ctx);
    const A1 = (typeof root !== 'undefined' && root.A1Course) || (typeof require === 'function' ? require('./a1-course.js') : null);
    if (!A1) throw err('A1 course data is missing');
    const r = await A1.seed(api, ctx, a || {});
    try { const UG = unitGamesData(); if (UG) r.games = (await UG.seed(api, ctx, { courseId: r.courseId })).added; } catch (e) { /* games are optional */ }
    try { const FX = (typeof root !== 'undefined' && root.FinalExam) || (typeof require === 'function' ? require('./final-exam.js') : null); if (FX) r.tasks += (await FX.seed(api, ctx, { courseId: r.courseId })).added; } catch (e) { /* final variants are optional */ }
    await api.upgradeA1Grading(ctx);
    return r;
  };
  /* A1 grading, Dec 2026: joriy grows as students finish Units 1–13 (test + speaking + project);
     yakuniy = final test 40 + the 200 practice questions 10. Runs once per A1 course (safe to call again). */
  const PRACTICE_TITLE = /^Final preparation — 200 practice questions/;
  const PRACTICE_TEXT = 'Practice for the final exam: all 200 questions of Units 1–13. Your best result here gives up to 10 points of the final part — solve all 200 correctly to get the full 10. After you hand in, you see your mistakes; change your answers and send again as many times as you like.\n' +
    '🇺🇿 Finalga tayyorgarlik: Unit 1–13 bo‘yicha 200 ta savol. Shu yerdagi natijangiz yakuniy qismdan 10 ballgacha beradi — 200 tasini to‘g‘ri yechsangiz, to‘liq 10 ball. Topshirgach xatolaringizni ko‘rasiz, xohlagancha qayta yechishingiz mumkin.';
  api.upgradeA1Grading = async (ctx) => {
    teacher(ctx);
    let changed = 0;
    for (const c of ctx.store.all('courses').filter(x => /A1 English/.test(x.name || ''))) {
      const w = Object.assign({}, DEFAULT_WEIGHTS, c.weights || {});
      if (!(c.weights && c.weights.practice != null)) {
        const others = CATEGORIES.filter(k => k !== 'final' && k !== 'practice').reduce((n, k) => n + (Number(w[k]) || 0), 0);
        if (!Number(w.final) && others <= 50) { w.final = 40; w.practice = 10; } else w.practice = 0;
        const desc = String(c.description || '').replace('final not set yet', 'final 50 (final test 40 + 200 practice questions 10)');
        await ctx.store.put('courses', Object.assign({}, c, { weights: w, description: desc }));
        await logHistory(ctx, { entity: 'weights', courseId: c.id, change: 'A1 grading: final test + 200 practice questions', before: c.weights, after: w });
        changed++;
      }
      for (const a of ctx.store.all('assignments').filter(x => x.courseId === c.id)) {
        if (PRACTICE_TITLE.test(a.title || '') && a.category !== 'practice') { await ctx.store.put('assignments', Object.assign({}, a, { category: 'practice', instructions: PRACTICE_TEXT })); changed++; }
        else if (/^Revision test/.test(a.title || '') && a.extra == null) { await ctx.store.put('assignments', Object.assign({}, a, { extra: true })); changed++; }
      }
    }
    return { changed };
  };
  function unitGamesData() { return (typeof root !== 'undefined' && root.UnitGames) || (typeof require === 'function' ? require('./unit-games.js') : null); }
  /* 6 individual phone games per unit (Units 1–13), each saves points per student */
  api.loadUnitGames = async (ctx, a) => {
    teacher(ctx);
    const UG = unitGamesData(); if (!UG) throw err('Unit games data is missing');
    const r = await UG.seed(api, ctx, a || {});
    if (!r.course) throw err('Add the ready A1 course first (Courses page).');
    return r;
  };
  /* AI pre-checks every open answer that is waiting; the teacher still approves each score */
  api.aiCheckAll = async (ctx, a) => {
    teacher(ctx);
    const list = ctx.store.all('submissions').filter(s => s.status === 'pending_review' && !s.aiFeedback).slice(0, clamp((a && a.limit) || 15, 1, 40));
    let done = 0, failed = 0;
    for (const s of list) {
      try {
        const x = ctx.store.get('assignments', s.assignmentId);
        // Speaking tasks are graded by AI straight away (score + feedback); the teacher can still change it later.
        if (x && (x.questions || []).some(q => q.type === 'speaking')) await speakingReview(ctx, s, x);
        else await api.aiFeedback(ctx, { id: s.id });
        done++;
      } catch (e) { failed++; }
    }
    const left = ctx.store.all('submissions').filter(s => s.status === 'pending_review' && !s.aiFeedback).length;
    return { done, failed, left };
  };

  /* roster file import: groups + students with given logins/passwords + past attendance.
     file = { groups: [{ name, students: [{ name, username, password }], attendance: [{ date, records: { username: 'P'|'A' } }] }] } */
  api.importRoster = async (ctx, a) => {
    teacher(ctx);
    const groups = (a && a.groups) || []; if (!groups.length) throw err('The file has no groups');
    let added = 0, skipped = 0, groupsMade = 0; const gids = [];
    for (const g of groups) {
      if (!g.name) continue;
      let grp = ctx.store.all('groups').find(x => x.name === g.name);
      if (!grp) { grp = await api.saveGroup(ctx, { name: g.name }); groupsMade++; }
      gids.push(grp.id);
      const byLogin = {};
      for (const st of g.students || []) {
        const u = String(st.username || '').trim().toLowerCase(); if (!st.name || !u) continue;
        const ex = ctx.store.all('students').find(x => String(x.username).toLowerCase() === u);
        if (ex) { skipped++; byLogin[u] = ex.id; continue; }
        const pw = String(st.password || randomPassword());
        const s = { id: uid('s'), createdAt: ctx.now(), active: true, name: String(st.name), groupId: grp.id, username: u, initialPassword: pw, pwHash: await ctx.hash(pw) };
        await ctx.store.put('students', s); byLogin[u] = s.id; added++;
      }
      for (const at of g.attendance || []) {
        const records = {}; Object.keys(at.records || {}).forEach(u => { const id = byLogin[u.toLowerCase()]; if (id && ATT.includes(at.records[u])) records[id] = at.records[u]; });
        const id = grp.id + '_' + at.date;
        if (!ctx.store.get('attendance', id)) await ctx.store.put('attendance', { id, groupId: grp.id, date: at.date, courseId: '', topic: '', records });
      }
    }
    for (const c of ctx.store.all('courses')) { // students see only courses linked to their group
      const ids = new Set(c.groupIds || []); const n = ids.size; gids.forEach(id => ids.add(id));
      if (ids.size !== n) await ctx.store.put('courses', Object.assign({}, c, { groupIds: Array.from(ids) }));
    }
    return { groupsMade, added, skipped };
  };

  /* submissions */
  api.submit = async (ctx, a) => {
    authed(ctx);
    if (ctx.user.role !== 'student') throw err('Only students submit work');
    const x = ctx.store.get('assignments', a.assignmentId); if (!x || !assignmentVisible(ctx, x)) throw err('Task not found');
    let s = ctx.store.all('submissions').find(m => m.assignmentId === x.id && m.studentId === ctx.user.studentId);
    if (s && s.status === 'graded' && s.gradedBy !== 'ai' && !x.practice) throw err('This task is already graded');
    const sc = scoreSubmission(x, a.answers || {});
    s = Object.assign(s || { id: uid('sub'), assignmentId: x.id, studentId: ctx.user.studentId, courseId: x.courseId }, {
      answers: a.answers || {}, text: a.text || '', fileUrl: a.fileUrl || '', fileName: a.fileName || '', submittedAt: ctx.now(),
      autoScore: sc.auto, perQ: sc.perQ, max: sc.max, late: !!(x.due && today() > x.due)
    });
    if (sc.needsReview || a.text || a.fileUrl) { s.status = 'pending_review'; s.score = null; }
    else { s.status = 'graded'; s.score = sc.auto; s.gradedAt = ctx.now(); s.gradedBy = 'auto'; if (s.max) s.best = Math.max(s.best || 0, s.score / s.max); }
    await ctx.store.put('submissions', s);
    if (s.status === 'graded') await logHistory(ctx, { entity: 'submission', studentId: s.studentId, courseId: x.courseId, change: 'Auto-graded: ' + x.title, after: s.score + '/' + s.max });
    // Speaking tasks: AI checks the transcript at once, gives the score and feedback; the teacher can change it later.
    if ((x.questions || []).some(q => q.type === 'speaking') && ctx.ai && ctx.ai.enabled) {
      try { await speakingReview(ctx, s, x); } catch (e) { s.aiError = String(e.message || e); await ctx.store.put('submissions', s); }
    }
    // Progress for the "Well done!" screen: units finished, joriy points, what is next.
    let progress = null;
    try {
      const c = ctx.store.get('courses', x.courseId); const me = ctx.store.get('students', ctx.user.studentId);
      if (c && me) { const g = computeGrades(ctx.store, c, me); progress = { units: g.units, joriy: g.parts.joriy, final: g.parts.final, points: g.points, total: g.total, category: x.category, practice: !!x.practice }; }
    } catch (e) { /* progress is optional */ }
    return Object.assign({}, s, { progress });
  };
  async function speakingReview(ctx, s, x) {
    const c = ctx.store.get('courses', x.courseId);
    // The AI listens to the real recording: the server turns the voice file into text (free Groq Whisper).
    // The browser's live text is only a fallback (it does not work on iPhone and some phones).
    if (ctx.transcribeFile) {
      s.answers = s.answers || {};
      for (const q of (x.questions || []).filter(q => q.type === 'speaking')) {
        const au = s.answers[q.id + '_audio'];
        if (!au || s.answers[q.id + '_heard']) continue;
        try { const txt = await ctx.transcribeFile(au); if (txt) { s.answers[q.id] = txt; s.answers[q.id + '_heard'] = 1; } } catch (e) { /* keep the browser text */ }
      }
    }
    const parts = (x.questions || []).filter(q => q.type === 'speaking').map(q => {
      const tr = String((s.answers || {})[q.id] || '').trim(); const au = (s.answers || {})[q.id + '_audio'];
      return 'TASK: ' + q.q + '\nTRANSCRIPT OF THE STUDENT\'S VOICE (automatic speech recognition, no punctuation): ' + (tr || '(empty)') + (au ? '\n(Audio recorded: ' + ((s.answers || {})[q.id + '_sec'] || '?') + ' seconds)' : '');
    }).join('\n\n');
    const prompt = 'You check a 1-minute speaking task of a CEFR ' + ((c && c.level) || 'A1') + ' university English student in Uzbekistan. Task: ' + x.title + '.\n\n' + parts +
      '\n\nThe transcript comes from speech recognition: ignore punctuation and capital letters, and do not punish one odd word that is probably a recognition mistake. Check grammar, vocabulary, sentence building, how much the student said (about 1 minute = 80–120 words at A1/A2) and whether they answered the task.' +
      ' If the transcript is empty or much too short, say so kindly and give a low score.' +
      ' Write feedback in simple English (A1–A2 words), friendly and short: 1–2 strengths, then up to 5 corrections (quote the error, give the correct sentence, short why), then one tip. Add one short line in Uzbek at the end (\'Xulosa: …\').' +
      ' Score out of ' + s.max + '.' + jsonOnly('{"score":0,"feedback":"","corrections":[{"error":"","correction":"","why":""}]}');
    const r = await ctx.ai(AI_SYSTEM, prompt, { json: true, maxTokens: 3000, effort: 'low' });
    const fb = String(r.feedback || '') + ((r.corrections || []).length ? '\n\n' + r.corrections.map(k => '• "' + k.error + '" → "' + k.correction + '"' + (k.why ? ' (' + k.why + ')' : '')).join('\n') : '');
    Object.assign(s, { aiScore: clamp(r.score, 0, s.max), aiFeedback: fb, score: clamp(r.score, 0, s.max), teacherFeedback: fb, status: 'graded', gradedAt: ctx.now(), gradedBy: 'ai' });
    delete s.aiError;
    await ctx.store.put('submissions', s);
    await logHistory(ctx, { entity: 'submission', studentId: s.studentId, courseId: x.courseId, change: 'Speaking checked by AI: ' + x.title, after: s.score + '/' + s.max });
    return s;
  }
  api.submissions = async (ctx, a) => {
    authed(ctx);
    let list = ctx.store.all('submissions');
    if (ctx.user.role === 'student') list = list.filter(s => s.studentId === ctx.user.studentId);
    if (a && a.assignmentId) list = list.filter(s => s.assignmentId === a.assignmentId);
    if (a && a.status) list = list.filter(s => s.status === a.status);
    if (a && a.courseId) list = list.filter(s => s.courseId === a.courseId);
    const studs = ctx.store.all('students');
    return list.sort((x, y) => String(y.submittedAt).localeCompare(String(x.submittedAt))).map(s => {
      const st = studs.find(z => z.id === s.studentId); const as = ctx.store.get('assignments', s.assignmentId);
      const o = Object.assign({}, s, { studentName: st ? st.name : '?', groupId: st && st.groupId, assignmentTitle: as ? as.title : '?', category: as && as.category });
      if (ctx.user.role === 'student' && s.status !== 'graded') { delete o.aiScore; delete o.aiFeedback; }
      return o;
    });
  };
  api.grade = async (ctx, a) => {
    teacher(ctx);
    const s = ctx.store.get('submissions', a.id); if (!s) throw err('Submission not found');
    const before = s.score;
    s.score = clamp(a.score, 0, s.max || 100); s.status = 'graded'; s.teacherFeedback = a.feedback != null ? a.feedback : s.teacherFeedback;
    s.gradedAt = ctx.now(); s.gradedBy = 'teacher'; if (a.approvedAi) s.aiApproved = true;
    await ctx.store.put('submissions', s);
    const as = ctx.store.get('assignments', s.assignmentId);
    await logHistory(ctx, { entity: 'submission', studentId: s.studentId, courseId: s.courseId, change: (a.approvedAi ? 'AI score approved: ' : 'Graded by teacher: ') + (as ? as.title : ''), before: before == null ? '—' : before + '/' + s.max, after: s.score + '/' + s.max });
    return s;
  };
  api.reopen = async (ctx, a) => {
    teacher(ctx);
    const s = ctx.store.get('submissions', a.id); if (!s) throw err('Submission not found');
    s.status = 'pending_review'; await ctx.store.put('submissions', s); return s;
  };
  api.aiFeedback = async (ctx, a) => {
    teacher(ctx);
    const s = ctx.store.get('submissions', a.id); if (!s) throw err('Submission not found');
    const x = ctx.store.get('assignments', s.assignmentId);
    const c = x && ctx.store.get('courses', x.courseId);
    const writing = (x.questions || []).filter(q => q.type === 'writing' || q.type === 'short' || q.type === 'speaking')
      .map(q => 'TASK: ' + q.q + '\nSTUDENT ANSWER: ' + ((s.answers || {})[q.id] || '')).join('\n\n') + (s.text ? '\n\nSUBMITTED TEXT:\n' + s.text : '');
    const prompt = 'Assess this student work for a CEFR ' + ((c && c.level) || 'A2') + ' university English course. Task title: ' + x.title + '. Instructions: ' + (x.instructions || '') + '.\n' +
      'Maximum points for the open part: ' + (s.max - (s.autoScore || 0) > 0 ? s.max - (s.autoScore || 0) : s.max) + '. Auto-graded part already earned: ' + (s.autoScore || 0) + '.\n\n' + writing +
      '\n\nGive balanced, encouraging feedback for a 20-year-old learner: strengths, 3 specific corrections (quote the error and give the correction), and one next step. Suggest a TOTAL score out of ' + s.max + ' (including the auto-graded part).' +
      jsonOnly('{"score":0,"feedback":"","corrections":[{"error":"","correction":"","why":""}]}');
    const r = await ctx.ai(AI_SYSTEM, prompt, { json: true, maxTokens: 4000 });
    s.aiScore = clamp(r.score, 0, s.max); s.aiFeedback = r.feedback + ((r.corrections || []).length ? '\n\n' + r.corrections.map(k => '• "' + k.error + '" → "' + k.correction + '"' + (k.why ? ' (' + k.why + ')' : '')).join('\n') : '');
    s.status = 'pending_review'; // AI scores always wait for the teacher
    await ctx.store.put('submissions', s); return s;
  };

  /* manual marks (participation, offline worksheets, oral exams...) */
  api.marks = async (ctx, a) => {
    authed(ctx);
    let list = ctx.store.all('marks');
    if (ctx.user.role === 'student') list = list.filter(m => m.studentId === ctx.user.studentId);
    if (a && a.courseId) list = list.filter(m => m.courseId === a.courseId);
    if (a && a.studentId) list = list.filter(m => m.studentId === a.studentId);
    return list.sort((x, y) => String(y.date).localeCompare(String(x.date)));
  };
  api.saveMarks = async (ctx, a) => {
    teacher(ctx);
    const out = [];
    for (const r of a.rows || []) {
      if (r.score === '' || r.score == null) continue;
      const m = { id: r.id || uid('m'), courseId: a.courseId, studentId: r.studentId, category: a.category, title: a.title || a.category, score: clamp(r.score, 0, a.max || 10), max: Number(a.max) || 10, date: a.date || today() };
      await ctx.store.put('marks', m); out.push(m);
      await logHistory(ctx, { entity: 'mark', studentId: r.studentId, courseId: a.courseId, change: a.category + ': ' + m.title, after: m.score + '/' + m.max });
    }
    return out;
  };
  api.removeMark = async (ctx, a) => { teacher(ctx); await ctx.store.del('marks', a.id); return true; };

  /* attendance */
  api.attendance = async (ctx, a) => {
    teacher(ctx);
    const id = a.groupId + '_' + a.date + (a.slot ? '_' + a.slot : '');
    return ctx.store.get('attendance', id) || { id, groupId: a.groupId, date: a.date, courseId: a.courseId || '', records: {} };
  };
  api.saveAttendance = async (ctx, a) => {
    teacher(ctx);
    const id = a.groupId + '_' + a.date + (a.slot ? '_' + a.slot : '');
    const prev = ctx.store.get('attendance', id);
    const rec = { id, groupId: a.groupId, date: a.date, courseId: a.courseId || '', topic: a.topic || '', records: {}, times: (prev && prev.times) || {} };
    Object.keys(a.records || {}).forEach(k => { if (ATT.includes(a.records[k])) rec.records[k] = a.records[k]; });
    await ctx.store.put('attendance', rec); return rec;
  };
  /* QR attendance: the teacher shows a QR that changes every 20 s; a logged-in student scans it.
     Scan within `graceMin` minutes after the lesson start = present (P); later = absent (A, "NB"), with the time kept. */
  const QR_STEP = 20000, QR_VALID = 6; // a code is accepted for 6 steps (2 minutes) so a student can log in first
  function qrHash(str) { let h1 = 0x811c9dc5, h2 = 0x1234567; for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = Math.imul(h2 ^ c, 2246822519) >>> 0; } return (h1.toString(36) + h2.toString(36)).slice(0, 10); }
  function qrCode(sess, step) { return qrHash(sess.secret + ':' + step); }
  function attTimes(rec) { if (!rec.times) rec.times = {}; return rec.times; }
  api.qrStart = async (ctx, a) => {
    teacher(ctx);
    if (!a.groupId || !a.date || !a.startAt) throw err('Choose the group, date and lesson start time');
    const startMs = Date.parse(a.startAt); if (!isFinite(startMs)) throw err('Wrong lesson start time');
    const id = a.groupId + '_' + a.date;
    const cur = ctx.store.get('qrsessions', id);
    const sess = Object.assign(cur || { id, secret: uid('k') + Math.random().toString(36).slice(2) }, { groupId: a.groupId, date: a.date, courseId: a.courseId || '', startAt: new Date(startMs).toISOString(), graceMin: Math.max(0, Math.min(90, Number(a.graceMin) || 10)), open: true, openedAt: ctx.now() });
    await ctx.store.put('qrsessions', sess);
    const attId = a.groupId + '_' + a.date;
    if (!ctx.store.get('attendance', attId)) await ctx.store.put('attendance', { id: attId, groupId: a.groupId, date: a.date, courseId: a.courseId || '', topic: '', records: {}, times: {} });
    return { id: sess.id, startAt: sess.startAt, graceMin: sess.graceMin };
  };
  api.qrCode = async (ctx, a) => {
    teacher(ctx);
    const sess = ctx.store.get('qrsessions', a.id); if (!sess || !sess.open) throw err('QR attendance is closed', 'not_found');
    const step = Math.floor(Date.now() / QR_STEP);
    return { session: sess.id, code: qrCode(sess, step), nextInMs: QR_STEP - (Date.now() % QR_STEP) };
  };
  api.qrLive = async (ctx, a) => {
    teacher(ctx);
    const sess = ctx.store.get('qrsessions', a.id); if (!sess) throw err('Not found', 'not_found');
    const rec = ctx.store.get('attendance', sess.groupId + '_' + sess.date) || { records: {}, times: {} };
    const studs = ctx.store.all('students').filter(s => s.groupId === sess.groupId && s.active !== false).sort((x, y) => x.name.localeCompare(y.name));
    return { session: pick(sess, ['id', 'groupId', 'date', 'startAt', 'graceMin', 'open']), students: studs.map(s => ({ id: s.id, name: s.name, mark: rec.records[s.id] || '', at: (rec.times || {})[s.id] || null })) };
  };
  // Public display link for a classroom screen (no teacher login): shows only the rotating QR.
  function qrPin(sess) { let n = 0; const h = qrHash(sess.secret + ':pin'); for (let i = 0; i < h.length; i++) n = (n * 31 + h.charCodeAt(i)) % 9000; return String(1000 + n); }
  api.qrDisplayKey = async (ctx, a) => { teacher(ctx); const sess = ctx.store.get('qrsessions', a.id); if (!sess) throw err('Not found', 'not_found'); return { key: qrHash(sess.secret + ':display'), pin: qrPin(sess) }; };
  api.qrByPin = async (ctx, a) => {
    const pin = String(a.pin || '').trim();
    const sess = ctx.store.all('qrsessions').filter(x => x.open).find(x => qrPin(x) === pin);
    if (!sess) throw err('Not found', 'not_found');
    return { s: sess.id, k: qrHash(sess.secret + ':display') };
  };
  api.qrDisplay = async (ctx, a) => {
    const sess = ctx.store.get('qrsessions', String(a.s || ''));
    if (!sess || qrHash(sess.secret + ':display') !== String(a.k || '')) throw err('Not found', 'not_found');
    const g = ctx.store.get('groups', sess.groupId);
    const step = Math.floor(Date.now() / QR_STEP);
    const rec = ctx.store.get('attendance', sess.groupId + '_' + sess.date) || { times: {} };
    return { open: !!sess.open, group: g ? g.name : '', startAt: sess.startAt, graceMin: sess.graceMin, code: sess.open ? qrCode(sess, step) : '', nextInMs: QR_STEP - (Date.now() % QR_STEP), checked: Object.keys(rec.times || {}).length };
  };
  api.qrStop = async (ctx, a) => {
    teacher(ctx);
    const sess = ctx.store.get('qrsessions', a.id); if (!sess) return null;
    sess.open = false; sess.closedAt = ctx.now(); await ctx.store.put('qrsessions', sess);
    if (a.markAbsent) {
      const attId = sess.groupId + '_' + sess.date;
      const rec = ctx.store.get('attendance', attId) || { id: attId, groupId: sess.groupId, date: sess.date, courseId: sess.courseId || '', topic: '', records: {}, times: {} };
      ctx.store.all('students').filter(s => s.groupId === sess.groupId && s.active !== false).forEach(s => { if (!rec.records[s.id]) rec.records[s.id] = 'A'; });
      await ctx.store.put('attendance', rec);
    }
    return true;
  };
  api.qrCheckin = async (ctx, a) => {
    authed(ctx);
    if (ctx.user.role !== 'student') throw err('Log in with your student login to check in');
    const sess = ctx.store.get('qrsessions', String(a.s || ''));
    if (!sess || !sess.open) throw err('This QR code is no longer active. Ask your teacher.');
    const s = ctx.store.get('students', ctx.user.studentId);
    if (!s || s.groupId !== sess.groupId) throw err('This QR code is for another group.');
    const step = Math.floor(Date.now() / QR_STEP); let ok = false;
    for (let k = 0; k < QR_VALID && !ok; k++) ok = qrCode(sess, step - k) === String(a.c || '');
    if (!ok) throw err('This QR code has expired. Scan the code on the screen again.');
    const attId = sess.groupId + '_' + sess.date;
    const rec = ctx.store.get('attendance', attId) || { id: attId, groupId: sess.groupId, date: sess.date, courseId: sess.courseId || '', topic: '', records: {}, times: {} };
    const times = attTimes(rec);
    const g = ctx.store.get('groups', sess.groupId);
    if (times[s.id]) return { already: true, mark: rec.records[s.id] || 'P', at: times[s.id], startAt: sess.startAt, graceMin: sess.graceMin, name: s.name, group: g ? g.name : '' };
    const now = Date.now();
    const late = now > Date.parse(sess.startAt) + sess.graceMin * 60000;
    times[s.id] = new Date(now).toISOString();
    if (!rec.records[s.id] || rec.records[s.id] === 'A') rec.records[s.id] = late ? 'A' : 'P';
    await ctx.store.put('attendance', rec);
    return { mark: rec.records[s.id], at: times[s.id], startAt: sess.startAt, graceMin: sess.graceMin, name: s.name, group: g ? g.name : '' };
  };
  /* Fixed QR per group + the teacher's weekly timetable.
     One printable QR per group (it never changes). A logged-in student of that group who scans it
     from OPEN_BEFORE minutes before a timetabled lesson until `late` minutes after its start is marked present.
     Outside that window the QR does nothing. Time zone: Tashkent (UTC+5, no daylight saving). */
  const TZ_MIN = 5 * 60, OPEN_BEFORE = 15;
  function tashNow(ms) { const d = new Date(ms + TZ_MIN * 60000); return { day: d.getUTCDay() || 7, min: d.getUTCHours() * 60 + d.getUTCMinutes(), date: d.toISOString().slice(0, 10) }; }
  const hm2min = (s) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '').trim()); return m ? (+m[1]) * 60 + (+m[2]) : NaN; };
  const min2hm = (n) => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
  const lateOf = (r) => (r.late == null ? 30 : r.late);
  async function groupQrSecret(ctx) {
    let m = ctx.store.get('sysmeta', 'groupqr');
    if (!m) { m = { id: 'groupqr', secret: uid('g') + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2) }; await ctx.store.put('sysmeta', m); }
    return m.secret;
  }
  function schedRows(ctx) { const d = ctx.store.get('schedule', 'main'); return (d && d.rows) || []; }
  api.schedule = async (ctx) => { teacher(ctx); return schedRows(ctx).slice().sort((a, b) => a.day - b.day || hm2min(a.start) - hm2min(b.start)); };
  api.scheduleSave = async (ctx, a) => {
    teacher(ctx);
    const rows = (a.rows || []).map(r => ({
      id: r.id || uid('l'), day: Math.max(1, Math.min(7, Number(r.day) || 1)), start: String(r.start || '').trim(), end: String(r.end || '').trim(),
      groupId: String(r.groupId || ''), room: String(r.room || '').slice(0, 30), title: String(r.title || '').slice(0, 80),
      late: Math.max(0, Math.min(90, r.late === '' || r.late == null || !isFinite(Number(r.late)) ? 30 : Number(r.late)))
    }));
    rows.forEach(r => { if (!isFinite(hm2min(r.start))) throw err('Write the start time like 10:00'); if (r.end && !isFinite(hm2min(r.end))) throw err('Write the end time like 11:20'); });
    await ctx.store.put('schedule', { id: 'main', rows, updatedAt: ctx.now() });
    return api.schedule(ctx);
  };
  api.groupQrKey = async (ctx, a) => { teacher(ctx); return { key: qrHash((await groupQrSecret(ctx)) + ':g:' + String(a.groupId || '')) }; };
  api.groupCheckin = async (ctx, a) => {
    authed(ctx);
    if (ctx.user.role !== 'student') throw err('Log in with your student login to check in');
    const gid = String(a.g || '');
    if (qrHash((await groupQrSecret(ctx)) + ':g:' + gid) !== String(a.k || '')) throw err('This QR code is not valid.');
    const s = ctx.store.get('students', ctx.user.studentId);
    if (!s || s.groupId !== gid) throw err('This QR code is for another group.');
    const g = ctx.store.get('groups', gid);
    const now = Date.now(), tn = tashNow(now);
    const today = schedRows(ctx).filter(r => r.groupId === gid && r.day === tn.day).sort((x, y) => hm2min(x.start) - hm2min(y.start));
    const row = today.find(r => { const st = hm2min(r.start); return tn.min >= st - OPEN_BEFORE && tn.min <= st + lateOf(r); });
    const base = { name: s.name, group: g ? g.name : '' };
    if (!row) {
      const nxt = today.find(r => hm2min(r.start) - OPEN_BEFORE > tn.min);
      if (nxt) return Object.assign(base, { closed: true, opensAt: min2hm(hm2min(nxt.start) - OPEN_BEFORE), start: nxt.start });
      if (today.length) { const l = today[today.length - 1]; return Object.assign(base, { closed: true, endedAt: min2hm(hm2min(l.start) + lateOf(l)), start: l.start }); }
      return Object.assign(base, { closed: true, noLesson: true });
    }
    const attId = gid + '_' + tn.date;
    const rec = ctx.store.get('attendance', attId) || { id: attId, groupId: gid, date: tn.date, courseId: '', topic: '', records: {}, times: {} };
    const times = attTimes(rec);
    Object.assign(base, { start: row.start, late: lateOf(row) });
    if (times[s.id]) return Object.assign(base, { already: true, mark: rec.records[s.id] || 'P', at: times[s.id] });
    times[s.id] = new Date(now).toISOString();
    if (!rec.records[s.id] || rec.records[s.id] === 'A') rec.records[s.id] = 'P';
    await ctx.store.put('attendance', rec);
    return Object.assign(base, { mark: rec.records[s.id], at: times[s.id] });
  };
  api.attendanceRegister = async (ctx, a) => {
    teacher(ctx);
    const rows = ctx.store.all('attendance').filter(r => r.groupId === a.groupId).sort((x, y) => x.date.localeCompare(y.date));
    const studs = ctx.store.all('students').filter(s => s.groupId === a.groupId).sort((x, y) => x.name.localeCompare(y.name));
    return { lessons: rows.map(r => ({ id: r.id, date: r.date, topic: r.topic })), students: studs.map(s => ({ id: s.id, name: s.name, marks: rows.map(r => r.records[s.id] || ''), stats: attendanceStats(ctx.store, a.groupId, s.id) })) };
  };

  /* gradebook */
  api.gradebook = async (ctx, a) => {
    teacher(ctx);
    const c = ctx.store.get('courses', a.courseId); if (!c) throw err('Course not found');
    let studs = ctx.store.all('students').filter(s => (c.groupIds || []).includes(s.groupId));
    if (a.groupId && a.groupId !== 'all') studs = studs.filter(s => s.groupId === a.groupId);
    const gname = (id) => (ctx.store.get('groups', id) || {}).name || '';
    studs.sort((x, y) => a.groupId === 'all' ? (gname(x.groupId).localeCompare(gname(y.groupId)) || x.name.localeCompare(y.name)) : x.name.localeCompare(y.name));
    return { course: c, rows: studs.map(s => Object.assign({ student: publicStudent(s), groupName: gname(s.groupId) }, computeGrades(ctx.store, c, s))) };
  };
  api.setOverride = async (ctx, a) => {
    teacher(ctx);
    const id = a.courseId + '_' + a.studentId;
    const cur = ctx.store.get('overrides', id);
    const before = cur && cur.value != null ? cur.value : 'auto';
    if (a.value === '' || a.value == null) { await ctx.store.del('overrides', id); }
    else await ctx.store.put('overrides', { id, courseId: a.courseId, studentId: a.studentId, value: clamp(a.value, 0, 100), reason: a.reason || '', at: ctx.now() });
    await logHistory(ctx, { entity: 'final', studentId: a.studentId, courseId: a.courseId, change: 'Final grade correction' + (a.reason ? ': ' + a.reason : ''), before, after: a.value === '' || a.value == null ? 'auto' : a.value });
    return true;
  };
  api.history = async (ctx, a) => {
    authed(ctx);
    let list = ctx.store.all('history');
    if (ctx.user.role === 'student') list = list.filter(h => h.studentId === ctx.user.studentId);
    if (a && a.studentId) list = list.filter(h => h.studentId === a.studentId);
    if (a && a.courseId) list = list.filter(h => h.courseId === a.courseId);
    const studs = ctx.store.all('students');
    return list.sort((x, y) => String(y.at).localeCompare(String(x.at))).slice(0, a && a.limit || 300)
      .map(h => Object.assign({}, h, { studentName: (studs.find(s => s.id === h.studentId) || {}).name || '' }));
  };

  /* materials */
  api.materials = async (ctx, a) => {
    authed(ctx);
    let list = ctx.store.all('materials');
    if (ctx.user.role === 'student') list = list.filter(m => m.published !== false && ((!m.courseId && !isFreeStudent(ctx)) || courseVisible(ctx, ctx.store.get('courses', m.courseId) || { groupIds: [] })));
    if (a && a.courseId) list = list.filter(m => m.courseId === a.courseId);
    return list.sort((x, y) => (x.week || 0) - (y.week || 0) || String(y.createdAt).localeCompare(String(x.createdAt)));
  };
  api.saveMaterial = async (ctx, a) => {
    teacher(ctx);
    if (!a.title) throw err('Title is required');
    const cur = a.id ? ctx.store.get('materials', a.id) : null;
    const m = Object.assign(cur || { id: uid('mat'), createdAt: ctx.now(), published: true }, pick(a, ['title', 'type', 'url', 'fileName', 'courseId', 'week', 'description', 'text', 'published', 'size']));
    await ctx.store.put('materials', m); return m;
  };
  api.removeMaterial = async (ctx, a) => { teacher(ctx); await ctx.store.del('materials', a.id); return true; };

  /* games */
  api.games = async (ctx, a) => {
    authed(ctx);
    let list = ctx.store.all('games');
    if (ctx.user.role === 'student') list = list.filter(g => g.published && ((!g.courseId && !isFreeStudent(ctx)) || courseVisible(ctx, ctx.store.get('courses', g.courseId) || { groupIds: [] })));
    if (a && a.courseId) list = list.filter(g => g.courseId === a.courseId);
    if (isFreeStudent(ctx) || isPathStudent(ctx)) list = list.filter(g => weekOpen(ctx, g.courseId, g.week));
    if (ctx.user.role === 'student') { // the student's own best score and number of plays on each game
      const mine = ctx.store.all('gameResults').filter(r => r.studentId === ctx.user.studentId);
      list = list.map(g => { const rs = mine.filter(r => r.gameId === g.id); if (!rs.length) return g; const b = rs.reduce((m, r) => Number(r.score) > Number(m.score) ? r : m, rs[0]); return Object.assign({}, g, { myBest: Number(b.score) || 0, myOf: Number(b.total) || 0, myPlays: rs.length }); });
    }
    // unit games in unit order (week, then their order), other games newest first
    const order = (g) => g.key ? (Number(g.week) || 0) * 100 + ['words', 'clues', 'gaps', 'grammar', 'sentences', 'spell'].indexOf(String(g.key).split('-')[1]) : -1;
    return list.sort((x, y) => (x.key || y.key) ? (x.key && y.key ? order(x) - order(y) : x.key ? 1 : -1) : String(y.createdAt).localeCompare(String(x.createdAt)));
  };
  api.saveGame = async (ctx, a) => {
    teacher(ctx);
    if (!a.title) throw err('Title is required');
    if (!GAME_TYPES.includes(a.type)) throw err('Unknown game type');
    const cur = a.id ? ctx.store.get('games', a.id) : null;
    const g = Object.assign(cur || { id: uid('gm'), createdAt: ctx.now(), published: false, plays: 0 }, pick(a, ['title', 'type', 'courseId', 'week', 'items', 'published', 'topic', 'level', 'key', 'unit', 'perPlay']));
    if (g.perPlay !== undefined) g.perPlay = Number(g.perPlay) > 0 ? clamp(g.perPlay, 1, 100) : '';
    g.items = (g.items || []).filter(i => i && i.q);
    await ctx.store.put('games', g); return g;
  };
  api.removeGame = async (ctx, a) => { teacher(ctx); await ctx.store.del('games', a.id); return true; };
  api.gameResult = async (ctx, a) => {
    authed(ctx);
    const g = ctx.store.get('games', a.gameId); if (!g) return false;
    if (ctx.user.role !== 'student') return { saved: false };
    if (g.courseId ? !courseVisible(ctx, ctx.store.get('courses', g.courseId) || { groupIds: [] }) : isFreeStudent(ctx)) return { saved: false };
    if (!weekOpen(ctx, g.courseId, g.week)) return { saved: false };
    const st = ctx.store.get('students', ctx.user.studentId);
    const total = clamp(a.total, 0, 200), score = clamp(a.score, 0, total || 200);
    const prev = ctx.store.all('gameResults').filter(r => r.gameId === g.id && r.studentId === ctx.user.studentId);
    const best0 = prev.reduce((m, r) => Math.max(m, Number(r.score) || 0), 0);
    const r = { id: uid('gr'), gameId: g.id, studentId: ctx.user.studentId, groupId: st ? st.groupId : ctx.user.groupId, courseId: g.courseId || '', week: g.week || '', unit: g.unit || '', type: g.type, score, total, at: ctx.now() };
    await ctx.store.put('gameResults', r);
    return { saved: true, points: score, best: Math.max(best0, score), improved: score > best0, attempts: prev.length + 1 };
  };
  /* Live test in class: the student's phone tells how many questions are answered; the teacher sees every
   * student of the group: not joined / working (k of N) / finished (score, grade). */
  api.liveProgress = async (ctx, a) => {
    authed(ctx); if (ctx.user.role !== 'student') return { ok: false };
    const x = ctx.store.get('assignments', a && a.assignmentId); if (!x || !assignmentVisible(ctx, x)) return { ok: false };
    const id = x.id + '_' + ctx.user.studentId;
    const old = ctx.store.get('live', id);
    const answered = clamp(Number(a.answered) || 0, 0, (x.questions || []).length);
    await ctx.store.put('live', { id, assignmentId: x.id, studentId: ctx.user.studentId, answered, total: (x.questions || []).length, openedAt: old ? old.openedAt : ctx.now(), at: ctx.now() });
    return { ok: true };
  };
  api.liveStatus = async (ctx, a) => {
    teacher(ctx); a = a || {};
    // one test, or several (e.g. the 4 final-exam variants: each student takes one of them)
    const xs = [].concat(a.assignmentIds || a.assignmentId || []).map(id => ctx.store.get('assignments', id)).filter(Boolean);
    if (!xs.length) throw err('Task not found');
    const x = xs[0]; const total = (x.questions || []).length;
    const xIds = new Set(xs.map(t => t.id));
    const subsAll = ctx.store.all('submissions');
    const activeIds = new Set(subsAll.filter(m => xIds.has(m.assignmentId)).map(m => m.studentId).concat(ctx.store.all('live').filter(l => xIds.has(l.assignmentId)).map(l => l.studentId)));
    // the chosen group + anybody from another group (or with no group) who is doing this test now
    const studs = ctx.store.all('students').filter(s => s.active !== false && (!a.groupId || s.groupId === a.groupId || activeIds.has(s.id)));
    const gName = (id) => (ctx.store.get('groups', id) || {}).name || '';
    const rows = studs.map(s => {
      let state = 'none', answered = 0, score = null, max = total, at = '', tot = total, test = '';
      for (const t of xs) {
        const sub = subsAll.find(m => m.assignmentId === t.id && m.studentId === s.id);
        const n = (t.questions || []).length;
        if (sub) { state = sub.status === 'graded' ? 'done' : 'sent'; tot = n; answered = n; score = sub.score; max = sub.max || n; at = sub.submittedAt; test = t.title; break; }
        const lv = ctx.store.get('live', t.id + '_' + s.id);
        if (lv && String(lv.at) > at) { state = 'working'; tot = n; answered = lv.answered || 0; at = lv.at; test = t.title; }
      }
      const pct = score != null && max ? score / max * 100 : null;
      return { id: s.id, name: s.name, other: !!a.groupId && s.groupId !== a.groupId, group: gName(s.groupId), state, answered, total: tot, score, max, test, pct: pct == null ? null : round1(pct), grade: pct == null ? null : pct >= 92 ? 5 : pct >= 72 ? 4 : pct >= 60 ? 3 : 2, at };
    }).sort((p, q) => String(p.name).localeCompare(String(q.name)));
    const count = (st) => rows.filter(r => r.state === st && !r.other).length;
    return { task: { id: x.id, title: x.title, category: x.category, total, published: !!x.published }, tasks: xs.map(t => ({ id: t.id, title: t.title, published: !!t.published })), rows, counts: { students: rows.filter(r => !r.other).length, others: rows.filter(r => r.other).length, none: count('none'), working: count('working'), done: count('done') + count('sent') }, now: ctx.now() };
  };
  /* Live unit games in class: each phone reports the game it is playing (k of N); the teacher's board shows
   * not joined / playing now / finished games with points, for the chosen group and unit (today, Tashkent time). */
  api.liveGameProgress = async (ctx, a) => {
    authed(ctx); if (ctx.user.role !== 'student') return { ok: false };
    const g = ctx.store.get('games', a && a.gameId); if (!g) return { ok: false };
    const id = 'g_' + g.id + '_' + ctx.user.studentId;
    const total = clamp(a.total, 0, 200);
    await ctx.store.put('live', { id, gameId: g.id, studentId: ctx.user.studentId, answered: clamp(a.answered, 0, total || 200), score: clamp(a.score, 0, 200), total, at: ctx.now() });
    return { ok: true };
  };
  api.liveGameStatus = async (ctx, a) => {
    teacher(ctx); a = a || {};
    const games = [].concat(a.gameIds || []).map(id => ctx.store.get('games', id)).filter(Boolean);
    if (!games.length) throw err('Game not found');
    const gIds = new Set(games.map(g => g.id));
    const tz = 5 * 3600e3; const d0 = new Date(Date.now() + tz); d0.setUTCHours(0, 0, 0, 0);
    const since = a.since || new Date(d0.getTime() - tz).toISOString();
    const fresh = new Date(Date.now() - 3 * 60e3).toISOString(); // a phone that reported in the last 3 minutes is "playing now"
    const res = ctx.store.all('gameResults').filter(r => gIds.has(r.gameId) && String(r.at) >= since);
    const lives = ctx.store.all('live').filter(l => l.gameId && gIds.has(l.gameId) && String(l.at) >= since);
    const activeIds = new Set(res.map(r => r.studentId).concat(lives.map(l => l.studentId)));
    const studs = ctx.store.all('students').filter(s => s.active !== false && (!a.groupId || s.groupId === a.groupId || activeIds.has(s.id)));
    const gName = (id) => (ctx.store.get('groups', id) || {}).name || '';
    const title = (id) => String((ctx.store.get('games', id) || {}).title || '').replace(/^Unit \d+: /, '');
    const rows = studs.map(s => {
      const best = {}; let plays = 0, last = '';
      res.filter(r => r.studentId === s.id).forEach(r => { plays++; best[r.gameId] = Math.max(best[r.gameId] || 0, Number(r.score) || 0); if (String(r.at) > last) last = r.at; });
      const lv = lives.filter(l => l.studentId === s.id && String(l.at) >= fresh).sort((p, q) => String(q.at).localeCompare(String(p.at)))[0];
      const now = lv && !(lv.total && lv.answered >= lv.total) && !(res.some(r => r.studentId === s.id && r.gameId === lv.gameId && String(r.at) >= String(lv.at))) ? { game: title(lv.gameId), answered: lv.answered, total: lv.total, score: lv.score } : null;
      const finished = Object.keys(best).length; const points = Object.values(best).reduce((x, y) => x + y, 0);
      const state = now ? 'playing' : finished ? 'done' : (lives.some(l => l.studentId === s.id) ? 'playing' : 'none');
      return { id: s.id, name: s.name, other: !!a.groupId && s.groupId !== a.groupId, group: gName(s.groupId), state, now, finished, plays, points, last: (lv && String(lv.at) > last) ? lv.at : last };
    }).sort((p, q) => q.points - p.points || String(p.name).localeCompare(String(q.name)));
    const mine = rows.filter(r => !r.other);
    return { games: games.map(g => ({ id: g.id, title: g.title, max: g.perPlay || (g.items || []).length })), rows, since,
      counts: { students: mine.length, none: mine.filter(r => r.state === 'none').length, playing: mine.filter(r => r.now).length, done: mine.filter(r => r.finished).length } };
  };
  /* Points & participation: games (best score of each game) + graded tasks, per student.
   * Teacher: any group. Student: only their own group (names and points only). */
  api.points = async (ctx, a) => {
    authed(ctx); a = a || {};
    const isT = ctx.user.role === 'teacher';
    const groupId = isT ? a.groupId : ctx.user.groupId;
    const courseId = a.courseId || '';
    const week = a.week ? Number(a.week) : null;
    let since = '';
    if (a.period === 'today' || a.period === 'week') {
      const tz = 5 * 3600e3; const d = new Date(Date.now() + tz); d.setUTCHours(0, 0, 0, 0); // days in Tashkent time
      if (a.period === 'week') d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
      since = new Date(d.getTime() - tz).toISOString();
    }
    const studs = ctx.store.all('students').filter(s => s.active !== false && (!groupId || s.groupId === groupId));
    const ids = new Set(studs.map(s => s.id));
    const seen = (cid) => isT || (cid ? (() => { const c = ctx.store.get('courses', cid); return !!c && courseVisible(ctx, c); })() : !isFreeStudent(ctx));
    const games = ctx.store.all('games').filter(g => (!courseId || g.courseId === courseId) && (week == null || Number(g.week) === week) && (isT || g.published) && seen(g.courseId));
    const gIds = new Set(games.map(g => g.id));
    const tasks = ctx.store.all('assignments').filter(x => x.published && (!courseId || x.courseId === courseId) && (week == null || Number(x.week) === week) && seen(x.courseId));
    const tIds = new Set(tasks.map(x => x.id));
    const res = ctx.store.all('gameResults').filter(r => ids.has(r.studentId) && gIds.has(r.gameId) && (!since || String(r.at) >= since));
    const subs = ctx.store.all('submissions').filter(s => ids.has(s.studentId) && tIds.has(s.assignmentId) && (!since || String(s.submittedAt) >= since));
    const rows = studs.map(s => {
      const acts = {}; let gp = 0, att = 0, played = 0, tp = 0, done = 0, last = '';
      res.filter(r => r.studentId === s.id).forEach(r => {
        const k = acts[r.gameId] || (acts[r.gameId] = { best: 0, of: 0, n: 0 });
        k.n++; att++; if (Number(r.score) >= k.best) { k.best = Number(r.score) || 0; k.of = Number(r.total) || 0; }
        if (String(r.at) > last) last = r.at;
      });
      Object.keys(acts).forEach(k => { gp += acts[k].best; played++; });
      subs.filter(x => x.studentId === s.id).forEach(x => {
        done++; if (String(x.submittedAt) > last) last = x.submittedAt;
        const sc = x.status === 'graded' && x.score != null ? Number(x.score) : null;
        acts[x.assignmentId] = { best: sc, of: Number(x.max) || 0, n: 1, task: true, pending: sc == null };
        if (sc != null) tp += sc;
      });
      return { id: s.id, name: s.name, groupId: s.groupId, games: played, attempts: att, gamePoints: round1(gp), tasks: done, taskPoints: round1(tp), total: round1(gp + tp), last, acts };
    }).sort((x, y) => y.total - x.total || String(x.name).localeCompare(String(y.name)));
    let place = 0, prevTotal = null;
    rows.forEach((r, i) => { if (r.total !== prevTotal) { place = i + 1; prevTotal = r.total; } r.place = r.total > 0 ? place : null; });
    const activities = games.map(g => ({ id: g.id, kind: 'game', title: g.title, week: g.week, type: g.type, max: g.perPlay || (g.items || []).length }))
      .concat(tasks.map(x => ({ id: x.id, kind: 'task', title: x.title, week: x.week, category: x.category, max: x.maxPoints })))
      .sort((x, y) => (Number(x.week) || 0) - (Number(y.week) || 0) || (x.kind === y.kind ? 0 : x.kind === 'task' ? -1 : 1));
    const out = { groupId, period: a.period || 'all', week, rows, activities, participated: rows.filter(r => r.games + r.tasks > 0).length, students: rows.length };
    if (!isT) {
      out.me = ctx.user.studentId;
      out.rows = rows.map(r => r.id === ctx.user.studentId ? r : { id: r.id, name: r.name, place: r.place, total: r.total, games: r.games, tasks: r.tasks });
    }
    return out;
  };
  const GAME_ITEM_HINT = {
    matching: 'q = English word or phrase, a = short definition', memory: 'q = word, a = its matching definition or picture-word',
    wordbuild: 'q = target word (single word), a = short clue/definition', spelling: 'q = word to spell, a = example sentence using it',
    listening: 'q = word or short sentence to be spoken aloud, a = the same text (what students must type)',
    sentence: 'q = a correct sentence of 6-10 words (students rebuild the word order), a = translation-free hint',
    grammar: 'q = grammar question, options = 4 choices, a = correct option text', wheel: 'q = discussion or quiz question, a = model answer',
    team: 'q = quiz question, options = 4 choices, a = correct option text', battle: 'q = quick-fire question, options = 4 choices, a = correct option',
    association: 'q = cue word, a = the most closely associated word, options = 4 choices including a',
    speaking: 'q = 1-minute speaking prompt, a = 3 useful phrases separated by ;'
  };
  api.aiGame = async (ctx, a) => {
    teacher(ctx);
    const n = clamp(a.count || 10, 4, 30);
    const prompt = 'Create ' + n + ' items for a classroom "' + a.type + '" game for CEFR ' + (a.level || 'A2') + ' university students. Topic: ' + (a.topic || 'general') + '.\nItem format: ' + (GAME_ITEM_HINT[a.type] || 'q and a') + '.' +
      jsonOnly('{"title":"","items":[{"q":"","a":"","options":[]}]}');
    return ctx.ai(AI_SYSTEM, prompt, { json: true, maxTokens: 6000 });
  };

  /* AI assistant chat (teacher: materials; student: explanations only) */
  const FREE_AI_PER_DAY = 10;
  api.aiChat = async (ctx, a) => {
    authed(ctx);
    if (isFreeStudent(ctx)) { // public sign-ups share the free AI limit with the class: a small daily cap each
      const id = 'ai_' + ctx.user.studentId + '_' + today(); const u = ctx.store.get('aiUse', id) || { id, n: 0 };
      if (u.n >= FREE_AI_PER_DAY) throw err('Bugungi bepul AI savollar soni tugadi (' + FREE_AI_PER_DAY + ' ta). Ertaga yana so‘rang!');
      u.n++; await ctx.store.put('aiUse', u);
    }
    const history = (a.messages || []).slice(-12).map(m => (m.role === 'user' ? 'USER: ' : 'ASSISTANT: ') + m.content).join('\n\n');
    let sys;
    if (ctx.user.role === 'teacher') sys = AI_SYSTEM + ' You are the teaching assistant inside the Julia Polyglot learning platform. Produce ready-to-use materials (exercises with answer keys, worksheets, games, activity ideas). Use plain text with clear headings and numbered items; no markdown tables.';
    else sys = 'You are a friendly English tutor for a university student (CEFR ' + (a.level || 'A2') + '). Explain simply in English, and add a short explanation in ' + (a.lang === 'ru' ? 'Russian' : a.lang === 'uz' ? 'Uzbek' : 'simple English') + ' when it helps. ' +
      'Never write a whole homework or essay for the student; guide them with hints, examples and questions instead. Keep answers short.';
    return { text: await ctx.ai(sys, history || a.prompt, { json: false, maxTokens: 6000 }) };
  };

  /* analytics */
  api.dashboard = async (ctx) => {
    authed(ctx);
    const st = ctx.store;
    if (ctx.user.role === 'teacher') {
      const studs = st.all('students');
      const subs = st.all('submissions');
      const att = st.all('attendance');
      let P = 0, T = 0; att.forEach(r => Object.values(r.records || {}).forEach(v => { T++; if (v === 'P' || v === 'L') P++; }));
      const graded = subs.filter(s => s.status === 'graded' && s.max);
      return {
        groups: st.all('groups').length, students: studs.length, courses: st.all('courses').filter(c => c.status !== 'archived').length,
        toReview: subs.filter(s => s.status === 'pending_review').length,
        attendancePct: T ? round1(P / T * 100) : null,
        avgScore: graded.length ? round1(graded.reduce((s, x) => s + x.score / x.max * 100, 0) / graded.length) : null,
        recent: (await api.submissions(ctx, {})).slice(0, 8),
        tasks: st.all('assignments').length, materials: st.all('materials').length, games: st.all('games').length
      };
    }
    const me = st.get('students', ctx.user.studentId);
    const courses = await api.courses(ctx);
    const tasks = await api.assignments(ctx, {});
    return {
      courses, todo: tasks.filter(t => !t.mySubmission).slice(0, 10), done: tasks.filter(t => t.mySubmission).length, total: tasks.length,
      grades: courses.map(c => ({ course: c.name, courseId: c.id, g: computeGrades(st, c, me) })),
      attendance: attendanceStats(st, me.groupId, me.id)
    };
  };

  function weeklySeries(store, studentIds, courseId) {
    const subs = store.all('submissions').filter(s => studentIds.includes(s.studentId) && s.status === 'graded' && s.max);
    const byWeek = {};
    subs.forEach(s => { const a = store.get('assignments', s.assignmentId); if (!a || (courseId && a.courseId !== courseId)) return; const w = a.week || 0; (byWeek[w] = byWeek[w] || []).push(s.score / s.max * 100); });
    return Object.keys(byWeek).map(Number).sort((a, b) => a - b).map(w => ({ week: w, avg: round1(byWeek[w].reduce((a, b) => a + b, 0) / byWeek[w].length), n: byWeek[w].length }));
  }

  api.groupAnalytics = async (ctx, a) => {
    teacher(ctx);
    const c = ctx.store.get('courses', a.courseId); if (!c) throw err('Course not found');
    const gb = await api.gradebook(ctx, { courseId: c.id, groupId: a.groupId });
    const ids = gb.rows.map(r => r.student.id);
    const assigns = ctx.store.all('assignments').filter(x => x.courseId === c.id && x.published);
    const subs = ctx.store.all('submissions').filter(s => ids.includes(s.studentId));
    const hw = assigns.filter(x => x.category === 'homework');
    const completion = hw.length && ids.length ? round1(subs.filter(s => hw.some(h => h.id === s.assignmentId)).length / (hw.length * ids.length) * 100) : null;
    const avg = (f) => { const v = gb.rows.map(f).filter(x => x != null); return v.length ? round1(v.reduce((p, q) => p + q, 0) / v.length) : null; };
    const catAvg = {}; CATEGORIES.forEach(k => { catAvg[k] = avg(r => r.pctBy[k]); });
    const dist = { A: 0, B: 0, C: 0, F: 0 }; gb.rows.forEach(r => { dist[r.letter[0]] = (dist[r.letter[0]] || 0) + 1; });
    return { course: c, total: gb.rows[0] ? gb.rows[0].total : null, rows: gb.rows, catAvg, avgFinal: avg(r => r.final), avgAttendance: avg(r => r.attendance.pct), homeworkCompletion: completion, weekly: weeklySeries(ctx.store, ids, c.id), dist };
  };

  api.studentAnalytics = async (ctx, a) => {
    authed(ctx);
    const sid = ctx.user.role === 'teacher' ? a.studentId : ctx.user.studentId;
    const s = ctx.store.get('students', sid); if (!s) throw err('Student not found');
    const courses = ctx.store.all('courses').filter(c => (c.groupIds || []).includes(s.groupId) && (ctx.user.role === 'teacher' || courseVisible(ctx, c)));
    const subs = (await api.submissions(ctx, {})).filter(x => x.studentId === sid);
    return {
      student: publicStudent(s), group: ctx.store.get('groups', s.groupId),
      courses: courses.map(c => ({ course: c, g: computeGrades(ctx.store, c, s), weekly: weeklySeries(ctx.store, [sid], c.id) })),
      submissions: subs, attendance: attendanceStats(ctx.store, s.groupId, sid),
      games: ctx.store.all('gameResults').filter(r => r.studentId === sid).length,
      history: (await api.history(ctx, { studentId: sid, limit: 100 }))
    };
  };

  const exportsObj = { courseVoice, api, CATEGORIES, YAKUNIY, DEFAULT_WEIGHTS, LEVELS, GAME_TYPES, ATT, computeGrades, scoreSubmission, slug, uid, letter, battleSide, usePractice };
  if (typeof module !== 'undefined' && module.exports) module.exports = exportsObj;
  else root.IRMMCore = exportsObj;
})(typeof window !== 'undefined' ? window : globalThis);
