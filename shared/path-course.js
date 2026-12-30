/* Paid courses that work as a path, like the free course: lessons open one by one, points, awards, battles.
 * The lessons are not in this repository. The teacher loads a course file (JSON) on the Courses page; loading a newer
 * file updates the same lessons, tasks and games (matched by key), so students keep their work and points.
 * A new course starts as a draft: no student sees it until the teacher sets it to Active. */
'use strict';
function install(core) {
  const api = core.api;
  const fail = (m) => { const e = new Error(m); e.code = 'bad_request'; return e; };
  api.importCourse = async (ctx, a) => {
    if (!ctx.user || ctx.user.role !== 'teacher') { const e = new Error('Only the teacher can do this'); e.code = 'forbidden'; throw e; }
    const f = a && a.file, st = ctx.store;
    if (!f || f.format !== 'julia-path-course' || !/^[a-z0-9-]{3,40}$/.test(String(f.key || '')) || !f.course || !f.course.name || !Array.isArray(f.lessons) || !f.lessons.length) throw fail('Bu kurs fayli emas');
    if (f.lessons.some(l => !(Number(l.n) > 0) || !l.title || !Array.isArray(l.tasks) || !Array.isArray(l.games))) throw fail('Kurs fayli to‘liq emas');
    const old = st.all('courses').find(c => c.key === f.key);
    if (old && !old.path) throw fail('Bu nomdagi boshqa kurs bor');
    const gid = 'g_' + f.key;
    if (!st.get('groups', gid)) await st.put('groups', { id: gid, name: f.course.name, faculty: 'Pullik onlayn kurs', path: true, createdAt: ctx.now() });
    const c = { name: f.course.name, level: f.course.level, weeks: f.course.lessons || f.lessons.length, description: f.course.description };
    let course = await api.saveCourse(ctx, Object.assign(c, old ? { id: old.id } : Object.assign({ groupIds: [gid], status: 'draft' }, /^\d{4}-\d\d-\d\d$/.test(String(f.course.startDate || '')) ? { startDate: f.course.startDate } : {})));
    if (!course.path) { course = Object.assign({}, course, { key: f.key, path: true }); await st.put('courses', course); }
    const n = { lessons: 0, tasks: 0, games: 0 };
    for (const l of f.lessons) {
      const w = Object.assign({}, l, { n: Number(l.n), courseId: course.id, published: true }); delete w.id; delete w.tasks; delete w.games; delete w.sounds;
      const ow = st.all('weeks').find(x => x.courseId === course.id && x.n === w.n); if (ow) w.id = ow.id;
      await api.saveWeek(ctx, w); n.lessons++;
      for (const x of l.sounds || []) await core.courseVoice(ctx, course.id, x);
      for (const t of l.tasks) {
        const key = f.key + '-' + w.n + '-' + t.key, cur = st.all('assignments').find(x => x.courseId === course.id && x.key === key) || st.all('assignments').find(x => x.courseId === course.id && !x.key && x.title === t.title);
        const qs = (t.questions || []).map((q, i) => Object.assign({ id: key + '-' + i }, q));
        const x = await api.saveAssignment(ctx, Object.assign({}, t, { id: cur ? cur.id : undefined, courseId: course.id, week: w.n, published: true, questions: qs }));
        if (x.key !== key) await st.put('assignments', Object.assign({}, x, { key })); n.tasks++;
      }
      for (const g of l.games) {
        const key = f.key + '-' + w.n + '-' + g.key, cur = st.all('games').find(x => x.courseId === course.id && x.key === key);
        await api.saveGame(ctx, Object.assign({}, g, { key, id: cur ? cur.id : undefined, courseId: course.id, week: w.n, published: cur ? cur.published : true })); n.games++;
      }
    }
    return Object.assign({ courseId: course.id, groupId: gid, status: course.status }, n);
  };
}
module.exports = { install };
