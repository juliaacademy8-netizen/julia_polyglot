/* Teacher screens: tasks & quizzes, grading, attendance, gradebook, analytics, AI assistant, settings. */
(function () {
  'use strict';
  const { esc, icon, $, $$ } = UI;
  const V = App.views;
  const QTYPES = [['mcq', 'Multiple choice'], ['tf', 'True / False'], ['gap', 'Fill the gap'], ['short', 'Short answer'], ['writing', 'Writing (teacher grades)'], ['speaking', 'Speaking (teacher grades)']];

  async function pickCourse(courses) {
    let id = App.params.courseId || App.cache.courseId;
    if (!courses.some(c => c.id === id)) id = courses[0] && courses[0].id;
    App.cache.courseId = id; return id;
  }

  /* =========================== TASKS =========================== */
  V.tasks = async function (el) {
    const courses = await App.call('courses');
    if (!courses.length) { el.innerHTML = App.head(t('Tasks & quizzes')) + App.empty(t('Create a course first'), t('Tasks belong to a course.'), '<button class="btn primary" onclick="App.go(\'courses\')">' + esc(t('Go to courses')) + '</button>'); return; }
    const cid = await pickCourse(courses);
    const list = await App.call('assignments', { courseId: cid });
    el.innerHTML = App.head(t('Tasks & quizzes'), t('Daily tasks, homework, quizzes, worksheets and exams. Objective questions are graded automatically.'),
      '<button class="btn ai-btn" id="aiq">' + icon('spark') + esc(t('Generate with AI')) + '</button><button class="btn primary" id="newt">' + icon('plus') + esc(t('New task')) + '</button>') +
      '<div class="row" style="margin-bottom:14px"><label class="f" style="min-width:260px">' + esc(t('Course')) + App.courseSelect(courses, cid) + '</label></div>' +
      (list.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>' + esc(t('Week')) + '</th><th>' + esc(t('Title')) + '</th><th>' + esc(t('Type')) + '</th><th class="n">' + esc(t('Points')) + '</th><th>' + esc(t('Due')) + '</th><th>' + esc(t('Status')) + '</th><th class="n">' + esc(t('Handed in')) + '</th><th></th></tr></thead><tbody>' +
        list.map(a => '<tr class="click" data-a="' + a.id + '"><td class="num">' + esc(a.week || '—') + '</td><td><b>' + esc(a.title) + '</b><div class="tiny muted">' + esc(t('{n} questions', { n: (a.questions || []).length })) + '</div></td><td>' + esc(App.catLabel(a.category)) + '</td><td class="n">' + esc(a.maxPoints) + '</td><td class="num">' + esc(a.due ? UI.fmtDate(a.due) : '—') + '</td><td><span class="pill ' + (a.published ? 'good' : 'warn') + '">' + esc(a.published ? t('Published') : t('Draft')) + '</span></td><td class="n">' + a.submitted + (a.toReview ? ' <span class="pill warn">' + a.toReview + '</span>' : '') + '</td><td class="n"><button class="btn sm ghost" data-pub="' + a.id + '">' + esc(a.published ? t('Unpublish') : t('Publish')) + '</button></td></tr>').join('') + '</tbody></table></div>'
        : App.empty(t('No tasks in this course yet'), t('Create a task, generate one with AI, or turn a planned week into tasks from the course page.')));
    $('[name=courseId]', el).onchange = (e) => App.go('tasks', { courseId: e.target.value });
    $('#newt').onclick = () => taskEditor({ courseId: cid, category: 'homework', questions: [] }, courses);
    $('#aiq').onclick = () => aiTaskModal(cid, courses);
    $$('[data-a]', el).forEach(r => r.onclick = (e) => { if (e.target.closest('[data-pub]')) return; taskEditor(list.find(a => a.id === r.dataset.a), courses); });
    $$('[data-pub]', el).forEach(b => b.onclick = (e) => UI.busy(e.currentTarget, async () => { const a = list.find(x => x.id === b.dataset.pub); await App.call('saveAssignment', Object.assign({}, a, { published: !a.published })); App.render(); }));
  };

  function aiTaskModal(cid, courses) {
    if (App.aiOff()) return;
    const c = courses.find(x => x.id === cid) || {};
    UI.modal({
      title: t('Generate a task with AI'),
      body: '<div class="fields"><label class="f wide">' + esc(t('Topic')) + '<input class="i" name="topic" placeholder="Past simple: irregular verbs; travel vocabulary"></label>' +
        '<label class="f">' + esc(t('Type')) + '<select class="i" name="category">' + App.meta.CATEGORIES.filter(k => k !== 'attendance' && k !== 'participation').map(k => UI.opt(k, App.catLabel(k), 'quiz')).join('') + '</select></label>' +
        '<label class="f">' + esc(t('Number of questions')) + '<input class="i" type="number" name="count" value="10" min="3" max="40"></label>' +
        '<label class="f">' + esc(t('Level')) + '<select class="i" name="level">' + App.meta.LEVELS.map(l => UI.opt(l, l, c.level || 'A2')).join('') + '</select></label>' +
        '<label class="f">' + esc(t('Week')) + '<input class="i" type="number" name="week" min="1" max="30"></label>' +
        '<label class="f wide">' + esc(t('Question types')) + '<input class="i" name="types" value="mcq, gap, tf"></label>' +
        '<label class="check wide"><input type="checkbox" name="withPassage"> ' + esc(t('Include a reading text')) + '</label></div>',
      buttons: [{ label: t('Cancel') }, { label: t('Generate'), cls: 'primary', busy: t('AI is writing…'), onClick: async ({ body }) => {
        const f = UI.form(body);
        const r = await App.call('aiQuiz', f);
        taskEditor({ courseId: cid, week: f.week, category: f.category, title: r.title || f.topic, instructions: r.instructions, passage: r.passage, questions: (r.questions || []).map(q => Object.assign({}, q, { id: undefined })) }, courses);
      } }]
    });
  }

  function qCard(q, i) {
    return '<div class="q-card" data-q="' + i + '"><div class="row"><b class="num">' + (i + 1) + '.</b><select class="i" data-f="type" style="width:auto">' + QTYPES.map(x => UI.opt(x[0], t(x[1]), q.type || 'mcq')).join('') + '</select><label class="row small">' + esc(t('Points')) + '<input class="i num" data-f="points" type="number" min="0" step="0.5" style="width:70px" value="' + esc(q.points || 1) + '"></label><div class="grow"></div><button class="btn sm ghost" data-up>↑</button><button class="btn sm ghost danger" data-rm aria-label="' + esc(t('Remove')) + '">' + icon('trash') + '</button></div>' +
      '<textarea class="i" data-f="q" rows="2" placeholder="' + esc(t('Question or sentence (use ____ for a gap)')) + '">' + esc(q.q || '') + '</textarea>' +
      '<div class="fields"><label class="f" data-opts>' + esc(t('Options (one per line)')) + '<textarea class="i" data-f="options" rows="3">' + esc((q.options || []).join('\n')) + '</textarea></label>' +
      '<label class="f" data-ans>' + esc(t('Correct answer (alternatives separated by /)')) + '<input class="i" data-f="answer" value="' + esc(q.answer || '') + '"></label></div></div>';
  }
  function syncQ(card) {
    const tp = card.querySelector('[data-f=type]').value;
    card.querySelector('[data-opts]').hidden = !(tp === 'mcq');
    card.querySelector('[data-ans]').hidden = (tp === 'writing' || tp === 'speaking');
    if (tp === 'tf') { const o = card.querySelector('[data-f=options]'); o.value = 'True\nFalse'; }
  }

  function taskEditor(a, courses) {
    let qs = (a.questions || []).map(q => Object.assign({}, q));
    const box = UI.modal({
      title: a.id ? t('Edit task') : t('New task'), wide: true, sticky: true,
      body: '<div class="fields"><label class="f wide">' + esc(t('Title')) + '<input class="i" name="title" value="' + esc(a.title || '') + '" required></label>' +
        '<label class="f">' + esc(t('Course')) + App.courseSelect(courses, a.courseId) + '</label>' +
        '<label class="f">' + esc(t('Type (counts towards)')) + '<select class="i" name="category">' + App.meta.CATEGORIES.filter(k => k !== 'attendance').map(k => UI.opt(k, App.catLabel(k), a.category)).join('') + '</select></label>' +
        '<label class="f">' + esc(t('Week')) + '<input class="i" type="number" name="week" min="1" max="30" value="' + esc(a.week || '') + '"></label>' +
        '<label class="f">' + esc(t('Due date')) + '<input class="i" type="date" name="due" value="' + esc(a.due || '') + '"></label>' +
        '<label class="f">' + esc(t('Time limit (minutes, optional)')) + '<input class="i" type="number" name="timeLimit" min="0" value="' + esc(a.timeLimit || '') + '"></label>' +
        '<label class="f">' + esc(t('Points if no questions')) + '<input class="i" type="number" name="maxPoints" min="1" value="' + esc(a.maxPoints || 10) + '"></label>' +
        '<label class="f wide">' + esc(t('Instructions for students')) + '<textarea class="i" name="instructions" rows="2">' + esc(a.instructions || '') + '</textarea></label>' +
        '<label class="f wide">' + esc(t('Reading text (optional)')) + '<textarea class="i" name="passage" rows="4">' + esc(a.passage || '') + '</textarea></label>' +
        '<label class="f wide">' + esc(t('Video or audio link (optional)')) + '<input class="i" name="mediaUrl" value="' + esc(a.mediaUrl || '') + '" placeholder="https://"></label>' +
        '<label class="check"><input type="checkbox" name="allowFile" ' + (a.allowFile ? 'checked' : '') + '> ' + esc(t('Students may attach a file / write free text')) + '</label>' +
        '<label class="check"><input type="checkbox" name="published" ' + (a.published ? 'checked' : '') + '> ' + esc(t('Published (students can see it)')) + '</label></div>' +
        '<div class="row between"><h3>' + esc(t('Questions')) + '</h3><button class="btn sm" id="addq">' + icon('plus') + esc(t('Add question')) + '</button></div><div id="qs" class="stack-sm"></div>',
      buttons: [a.id ? { label: t('Delete'), cls: 'danger', onClick: async ({ close }) => { if (!await UI.confirm(t('Delete this task and its submissions?'), t('Delete'), true)) return false; await App.call('removeAssignment', { id: a.id }); close(); App.render(); } } : null,
        a.id ? { label: t('Print version (PDF)'), closeAfter: false, onClick: () => taskPdf(Object.assign({}, a, { questions: readQs() })) } : null,
        { label: t('Cancel') }, { label: t('Save'), cls: 'primary', onClick: async ({ body }) => {
          const f = UI.form(body); const x = Object.assign({}, f, { id: a.id, questions: readQs(), week: Number(f.week) || '', maxPoints: Number(f.maxPoints) || 10, timeLimit: Number(f.timeLimit) || '' });
          await App.call('saveAssignment', x); UI.toast(t('Task saved')); App.go('tasks', { courseId: f.courseId });
        } }].filter(Boolean)
    });
    const wrap = $('#qs', box.body);
    function readQs() {
      return $$('.q-card', wrap).map((card, i) => {
        const g = (f) => card.querySelector('[data-f=' + f + ']').value;
        const type = g('type');
        return { id: qs[i] && qs[i].id, type, q: g('q').trim(), options: type === 'mcq' ? UI.lines(g('options')) : type === 'tf' ? ['True', 'False'] : [], answer: g('answer').trim(), points: Number(g('points')) || 1 };
      }).filter(q => q.q);
    }
    function draw() {
      wrap.innerHTML = qs.length ? qs.map(qCard).join('') : '<p class="muted small">' + esc(t('No questions: students hand in text or a file, and you grade it.')) + '</p>';
      $$('.q-card', wrap).forEach((card, i) => {
        syncQ(card);
        card.querySelector('[data-f=type]').onchange = () => syncQ(card);
        card.querySelector('[data-rm]').onclick = () => { qs = readQs(); qs.splice(i, 1); draw(); };
        card.querySelector('[data-up]').onclick = () => { qs = readQs(); if (i > 0) { const x = qs[i]; qs[i] = qs[i - 1]; qs[i - 1] = x; } draw(); };
      });
    }
    $('#addq', box.body).onclick = () => { qs = readQs(); qs.push({ type: 'mcq', points: 1 }); draw(); };
    draw();
  }

  function taskPdf(a) {
    const body = (a.questions || []).map((q, i) => [String(i + 1), q.q + (q.options && q.options.length ? '\n' + q.options.map((o, k) => String.fromCharCode(97 + k) + ') ' + o).join('    ') : '') + (q.type === 'writing' ? '\n\n\n\n' : '\n'), String(q.points || 1)]);
    const keys = (a.questions || []).map((q, i) => [String(i + 1), q.answer || '—']);
    return UI.exportPdf(a.title, a.title, (a.instructions || '') + (a.passage ? '' : ''), [].concat(a.passage ? [{ heading: t('Reading text'), head: [''], body: [[a.passage]] }] : []).concat([{ head: ['#', t('Question'), t('Points')], body }, { heading: t('Answer key'), head: ['#', t('Answer')], body: keys }]));
  }

  /* =========================== GRADING =========================== */
  V.grading = async function (el) {
    const tab = App.params.tab || 'pending_review';
    const [subs, groups] = await Promise.all([App.call('submissions', tab === 'all' ? {} : { status: tab }), App.call('groups')]);
    el.innerHTML = App.head(t('Grading'), t('Objective answers are scored automatically. Writing and speaking need your decision; AI can suggest a score, but you approve it.'), tab === 'pending_review' && subs.length ? '<button class="btn ai-btn" id="aiAll">' + icon('spark') + esc(t('AI: check all open answers')) + '</button>' : '') +
      '<div class="tabs">' + [['pending_review', t('To grade')], ['graded', t('Graded')], ['all', t('All')]].map(x => '<button data-tab="' + x[0] + '" class="' + (tab === x[0] ? 'on' : '') + '">' + esc(x[1]) + '</button>').join('') + '</div>' +
      (subs.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>' + esc(t('Student')) + '</th><th class="hide-sm">' + esc(t('Group')) + '</th><th>' + esc(t('Task')) + '</th><th class="hide-sm">' + esc(t('Handed in')) + '</th><th class="n">' + esc(t('Score')) + '</th></tr></thead><tbody>' +
        subs.map(s => '<tr class="click" data-s="' + s.id + '"><td>' + esc(s.studentName) + (s.late ? ' <span class="pill bad">' + esc(t('Late')) + '</span>' : '') + '</td><td class="hide-sm">' + esc(App.groupName(groups, s.groupId)) + '</td><td>' + esc(s.assignmentTitle) + '<div class="tiny muted">' + esc(App.catLabel(s.category)) + '</div></td><td class="hide-sm num">' + esc(UI.fmtDateTime(s.submittedAt)) + '</td><td class="n">' + App.statusPill(s) + (s.aiFeedback && s.status !== 'graded' ? ' <span class="pill info">AI ' + UI.n1(s.aiScore) + '/' + s.max + '</span>' : '') + '</td></tr>').join('') + '</tbody></table></div>'
        : App.empty(tab === 'pending_review' ? t('Nothing to grade') : t('No submissions yet'), t('Work appears here when students hand it in.')));
    $$('[data-tab]', el).forEach(b => b.onclick = () => App.go('grading', { tab: b.dataset.tab }));
    $$('[data-s]', el).forEach(r => r.onclick = () => reviewModal(subs.find(s => s.id === r.dataset.s)));
    if ($('#aiAll', el)) $('#aiAll', el).onclick = (e) => { if (App.aiOff()) return; UI.busy(e.currentTarget, async () => { const r = await App.call('aiCheckAll', { limit: 15 }); UI.toast(t('AI checked {n} answers. Open each one and press Use this to approve.', { n: r.done }) + (r.left ? ' ' + t('{n} left: press the button again.', { n: r.left }) : '')); App.render(); }, t('AI is reading…')); };
  };

  async function reviewModal(s) {
    const a = await App.call('assignment', { id: s.assignmentId });
    const ansHtml = (a.questions || []).map((q, i) => {
      const ans = (s.answers || {})[q.id]; const got = s.perQ ? s.perQ[q.id] : null;
      return '<div class="q-card"><div class="row between"><b>' + (i + 1) + '. ' + esc(q.q) + '</b><span class="pill ' + (got == null ? 'warn' : got > 0 ? 'good' : 'bad') + ' num">' + (got == null ? esc(t('to grade')) : got + ' / ' + (q.points || 1)) + '</span></div>' +
        ((s.answers || {})[q.id + '_audio'] ? '<audio controls src="' + esc(s.answers[q.id + '_audio']) + '" style="width:100%"></audio>' : '') +
        '<div class="prose-box small">' + esc(ans == null || ans === '' ? '—' : ans) + '</div>' + (q.answer ? '<div class="tiny muted">' + esc(t('Correct')) + ': ' + esc(q.answer) + '</div>' : '') + '</div>';
    }).join('');
    const m = UI.modal({
      title: s.studentName + ' — ' + s.assignmentTitle, wide: true,
      body: '<div class="row"><span class="pill info">' + esc(t('Auto score')) + ': ' + UI.n1(s.autoScore || 0) + ' / ' + s.max + '</span>' + (s.late ? '<span class="pill bad">' + esc(t('Late')) + '</span>' : '') + '<span class="tiny muted">' + esc(UI.fmtDateTime(s.submittedAt)) + '</span></div>' +
        ansHtml + (s.text ? '<div><h3>' + esc(t('Text')) + '</h3><div class="prose-box">' + esc(s.text) + '</div></div>' : '') +
        (s.fileUrl ? '<div><a class="btn sm" href="' + esc(s.fileUrl) + '" target="_blank" rel="noopener">' + icon('down') + esc(s.fileName || t('Open file')) + '</a></div>' : '') +
        '<div class="panel stack-sm" id="aiBox">' + (s.aiFeedback ? '<div class="row between"><b>' + esc(t('AI suggestion')) + ': ' + UI.n1(s.aiScore) + ' / ' + s.max + '</b><button class="btn sm" id="useAi">' + esc(t('Use this')) + '</button></div><div class="prose small">' + esc(s.aiFeedback) + '</div>' :
          '<div class="row between"><span class="small muted">' + esc(t('Let AI read the writing and suggest a score with feedback.')) + '</span><button class="btn sm ai-btn" id="askAi">' + icon('spark') + esc(t('AI feedback')) + '</button></div>') + '</div>' +
        '<div class="fields"><label class="f">' + esc(t('Final score')) + ' (/' + s.max + ')<input class="i num" type="number" name="score" min="0" max="' + s.max + '" step="0.5" value="' + esc(s.score != null ? s.score : (s.aiScore != null ? s.aiScore : s.autoScore || 0)) + '"></label>' +
        '<label class="f wide">' + esc(t('Feedback for the student')) + '<textarea class="i" name="feedback" rows="4">' + esc(s.teacherFeedback || '') + '</textarea></label></div>',
      buttons: [s.status === 'graded' ? { label: t('Reopen'), onClick: async () => { await App.call('reopen', { id: s.id }); App.render(); } } : null, { label: t('Cancel') },
        { label: t('Save grade'), cls: 'primary', onClick: async ({ body }) => { const f = UI.form(body); await App.call('grade', { id: s.id, score: Number(f.score), feedback: f.feedback, approvedAi: body.dataset.ai === '1' }); UI.toast(t('Grade saved')); App.render(); } }].filter(Boolean)
    });
    const b = m.body;
    if ($('#askAi', b)) $('#askAi', b).onclick = (e) => { if (App.aiOff()) return; UI.busy(e.currentTarget, async () => { const r = await App.call('aiFeedback', { id: s.id }); m.close(); reviewModal(Object.assign({}, s, r)); }, t('AI is reading…')); };
    if ($('#useAi', b)) $('#useAi', b).onclick = () => { $('[name=score]', b).value = s.aiScore; $('[name=feedback]', b).value = s.aiFeedback; b.dataset.ai = '1'; };
  }

  /* =========================== ATTENDANCE =========================== */
  V.attendance = async function (el) {
    const [groups, courses] = await Promise.all([App.call('groups'), App.call('courses')]);
    if (!groups.length) { el.innerHTML = App.head(t('Attendance')) + App.empty(t('Create a group first'), '', '<button class="btn primary" onclick="App.go(\'groups\')">' + esc(t('Go to groups')) + '</button>'); return; }
    const gid = App.params.groupId && groups.some(g => g.id === App.params.groupId) ? App.params.groupId : (App.cache.groupId && groups.some(g => g.id === App.cache.groupId) ? App.cache.groupId : groups[0].id);
    App.cache.groupId = gid;
    const date = App.params.date || UI.today();
    const tab = App.params.tab || 'mark';
    el.innerHTML = App.head(t('Attendance'), t('Mark each lesson. Late counts as half a presence; excused absences are not counted against the student.')) +
      '<div class="row" style="margin-bottom:12px"><label class="f">' + esc(t('Group')) + '<select class="i" id="ag">' + groups.map(g => UI.opt(g.id, g.name, gid)).join('') + '</select></label>' +
      '<label class="f">' + esc(t('Date')) + '<input class="i" type="date" id="ad" value="' + esc(date) + '"></label></div>' +
      '<div class="tabs">' + [['mark', t('Mark lesson')], ['register', t('Register & statistics')]].map(x => '<button data-tab="' + x[0] + '" class="' + (tab === x[0] ? 'on' : '') + '">' + esc(x[1]) + '</button>').join('') + '</div><div id="att"></div>';
    $('#ag').onchange = () => App.go('attendance', { groupId: $('#ag').value, date: $('#ad').value, tab });
    $('#ad').onchange = () => App.go('attendance', { groupId: gid, date: $('#ad').value, tab });
    $$('[data-tab]', el).forEach(b => b.onclick = () => App.go('attendance', { groupId: gid, date, tab: b.dataset.tab }));
    const box = $('#att');
    if (tab === 'register') return register(box, gid, groups);
    const [rec, studs] = await Promise.all([App.call('attendance', { groupId: gid, date }), App.call('students', { groupId: gid })]);
    if (!studs.length) { box.innerHTML = App.empty(t('No students in this group'), '', '<button class="btn primary" onclick="App.go(\'groups\',{groupId:\'' + gid + '\'})">' + esc(t('Add students')) + '</button>'); return; }
    const records = Object.assign({}, rec.records);
    const groupCourses = courses.filter(c => (c.groupIds || []).includes(gid));
    box.innerHTML = '<div class="row" style="margin-bottom:10px"><label class="f grow">' + esc(t('Lesson topic (optional)')) + '<input class="i" id="atopic" value="' + esc(rec.topic || '') + '"></label>' +
      (groupCourses.length ? '<label class="f">' + esc(t('Course')) + '<select class="i" id="acourse">' + UI.opt('', '—', rec.courseId) + groupCourses.map(c => UI.opt(c.id, c.name, rec.courseId || (groupCourses.length === 1 ? c.id : ''))).join('') + '</select></label>' : '') + '</div>' +
      '<div class="row" style="margin-bottom:10px"><button class="btn primary sm" id="qrA">' + esc(t('QR attendance')) + '</button><button class="btn sm" id="allP">' + esc(t('Everyone present')) + '</button><span class="small muted" id="acount"></span></div>' +
      '<div class="tbl-wrap"><table class="tbl"><tbody>' + studs.map((s, i) => '<tr><td class="num faint" style="width:36px">' + (i + 1) + '</td><td>' + esc(s.name) + '</td><td class="n"><div class="att" data-sid="' + s.id + '" role="group" aria-label="' + esc(s.name) + '">' +
        App.meta.ATT.map(k => '<button class="' + k + (records[s.id] === k ? ' on' : '') + '" data-k="' + k + '" title="' + esc(App.attLabel(k)) + '" aria-pressed="' + (records[s.id] === k) + '">' + esc(t(k === 'P' ? 'P' : k === 'A' ? 'A' : k === 'L' ? 'L' : 'E')) + '</button>').join('') + '</div></td></tr>').join('') + '</tbody></table></div>' +
      '<div class="row" style="margin-top:12px"><button class="btn primary" id="asave">' + esc(t('Save attendance')) + '</button><span class="tiny muted">' + esc(t('P = present · A = absent · L = late · E = excused')) + '</span></div>';
    const count = () => { const v = Object.values(records); $('#acount').textContent = t('Present {p}, absent {a}, late {l}, excused {e}', { p: v.filter(x => x === 'P').length, a: v.filter(x => x === 'A').length, l: v.filter(x => x === 'L').length, e: v.filter(x => x === 'E').length }); };
    const paint = () => $$('.att', box).forEach(g => $$('button', g).forEach(b => { const on = records[g.dataset.sid] === b.dataset.k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }));
    $$('.att button', box).forEach(b => b.onclick = () => { const sid = b.parentNode.dataset.sid; records[sid] = records[sid] === b.dataset.k ? undefined : b.dataset.k; if (!records[sid]) delete records[sid]; paint(); count(); });
    $('#allP').onclick = () => { studs.forEach(s => { records[s.id] = 'P'; }); paint(); count(); };
    $('#qrA').onclick = () => qrAttendance(gid, date, $('#acourse') ? $('#acourse').value : '', groups);
    count();
    $('#asave').onclick = (e) => UI.busy(e.currentTarget, async () => { await App.call('saveAttendance', { groupId: gid, date, records, topic: $('#atopic').value, courseId: $('#acourse') ? $('#acourse').value : '' }); UI.toast(t('Attendance saved')); });
  };

  /* QR attendance screen: show it on the classroom screen; students scan it with their phones. */
  function qrAttendance(gid, date, courseId, groups) {
    const g = groups.find(x => x.id === gid) || {};
    const pad = (n) => String(n).padStart(2, '0');
    const now = new Date();
    const hhmm = (d) => pad(d.getHours()) + ':' + pad(d.getMinutes());
    const body = document.createElement('div');
    body.innerHTML = '<p class="small muted">' + esc(t('Students scan the code with their phone camera while logged in. Scanned within the grace minutes after the lesson start = present; later = NB (absent), with the arrival time saved.')) + '</p>' +
      '<div class="fields"><label class="f">' + esc(t('Lesson starts at')) + '<input class="i" type="time" id="qst" value="' + hhmm(now) + '"></label>' +
      '<label class="f">' + esc(t('Present if scanned within (minutes)')) + '<input class="i" type="number" min="0" max="90" id="qgr" value="10"></label></div>';
    let timers = [];
    const stopTimers = () => { timers.forEach(clearInterval); timers = []; };
    const m = UI.modal({ title: t('QR attendance') + ' — ' + (g.name || ''), body, wide: true, sticky: true, onClose: stopTimers,
      buttons: [{ label: t('Cancel') }, { label: t('Show the QR code'), cls: 'primary', closeAfter: false, onClick: async () => {
        const [h, mi] = $('#qst', body).value.split(':').map(Number);
        const st = new Date(); st.setHours(h || 0, mi || 0, 0, 0);
        const sess = await App.call('qrStart', { groupId: gid, date, courseId, startAt: st.toISOString(), graceMin: Number($('#qgr', body).value) });
        live(sess);
        return false;
      } }] });
    function live(sess) {
      const foot = m.el.querySelector('.modal-foot'); if (foot) foot.remove();
      const until = new Date(Date.parse(sess.startAt) + sess.graceMin * 60000);
      body.innerHTML = '<div class="qr-wrap"><div class="qr-box"><div id="qimg" class="qr-img"><span class="spinner"></span></div>' +
        '<p class="small muted c">' + esc(t('Code changes every 20 seconds')) + ' · <b id="qcd"></b></p>' +
        '<p class="c"><b>' + esc(t('Start')) + ': ' + hhmm(new Date(sess.startAt)) + '</b> · ' + esc(t('present until {t}', { t: hhmm(until) })) + '</p></div>' +
        '<div class="qr-list"><div class="row between"><b id="qcount"></b><span class="tiny muted">P = ' + esc(t('present')) + ' · NB = ' + esc(t('absent')) + '</span></div><div id="qlist" class="stack" style="gap:4px;margin-top:8px"></div></div></div>' +
        '<div class="row" style="margin-top:14px;justify-content:flex-end"><button class="btn" id="qhide">' + esc(t('Hide (keep open)')) + '</button><button class="btn primary" id="qend">' + esc(t('End: mark the rest NB')) + '</button></div>';
      let nextAt = 0;
      const loadCode = async () => {
        const c = await App.call('qrCode', { id: sess.id });
        const url = location.origin + '/?checkin=' + encodeURIComponent(c.session) + '.' + c.code;
        const svg = await (await fetch('/api/qr.svg?t=' + encodeURIComponent(url), { credentials: 'same-origin' })).text();
        const box = $('#qimg', body); if (box) box.innerHTML = svg;
        nextAt = Date.now() + c.nextInMs;
        setTimeout(() => { if (m.el.isConnected) loadCode().catch(UI.fail); }, c.nextInMs + 200);
      };
      const loadList = async () => {
        const d = await App.call('qrLive', { id: sess.id });
        const came = d.students.filter(s => s.at);
        $('#qcount', body).textContent = t('Checked in: {n} of {m}', { n: came.length, m: d.students.length });
        $('#qlist', body).innerHTML = d.students.slice().sort((a, b) => (a.at ? 0 : 1) - (b.at ? 0 : 1) || String(a.at).localeCompare(String(b.at))).map(s =>
          '<div class="row between qr-row"><span>' + esc(s.name) + '</span><span>' + (s.at ? '<span class="muted small">' + hhmm(new Date(s.at)) + '</span> ' : '') +
          (s.mark ? '<span class="mk ' + s.mark + '">' + (s.mark === 'A' ? 'NB' : esc(s.mark)) + '</span>' : '<span class="faint">·</span>') + '</span></div>').join('');
      };
      App.call('qrDisplayKey', { id: sess.id }).then(r => {
        const link = location.origin + '/qr/' + encodeURIComponent(sess.id) + '/' + r.key;
        const p = document.createElement('div'); p.className = 'panel small'; p.style.marginTop = '12px';
        p.innerHTML = '<div style="font-size:18px">' + esc(t('Classroom computer')) + ': <b>' + esc(location.host) + '/qr</b> · PIN: <b style="font-size:26px;letter-spacing:3px">' + esc(r.pin) + '</b></div>' +
          '<div class="tiny muted" style="margin-top:4px">' + esc(t('Link for the classroom screen (no login needed)')) + ': <a href="' + esc(link) + '" target="_blank" rel="noopener">' + esc(link) + '</a></div>';
        body.appendChild(p);
      }).catch(() => {});
      loadCode().catch(UI.fail); loadList().catch(UI.fail);
      timers.push(setInterval(() => loadList().catch(() => {}), 4000));
      timers.push(setInterval(() => { const el = $('#qcd', body); if (el) el.textContent = Math.max(0, Math.ceil((nextAt - Date.now()) / 1000)) + ' s'; }, 500));
      $('#qhide', body).onclick = () => m.close();
      $('#qend', body).onclick = (e) => UI.busy(e.currentTarget, async () => {
        if (!await UI.confirm(t('Close QR attendance? Students who did not scan will be marked NB (absent).'), t('End'))) return;
        await App.call('qrStop', { id: sess.id, markAbsent: true }); m.close(); UI.toast(t('Attendance saved'));
        App.go('attendance', { groupId: gid, date });
      });
    }
  }

  async function register(box, gid, groups) {
    const r = await App.call('attendanceRegister', { groupId: gid });
    const g = groups.find(x => x.id === gid);
    if (!r.lessons.length) { box.innerHTML = App.empty(t('No lessons marked yet'), t('Mark a lesson first; statistics appear here.')); return; }
    box.innerHTML = '<div class="row between" style="margin-bottom:10px"><span class="small muted">' + esc(t('{n} lessons', { n: r.lessons.length })) + '</span><div class="row"><button class="btn sm" id="rx">' + icon('down') + 'Excel</button><button class="btn sm" id="rp">' + icon('down') + 'PDF</button></div></div>' +
      '<div class="card" style="margin-bottom:12px"><div class="chart-box sm"><canvas id="attChart"></canvas></div></div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th class="sticky">' + esc(t('Student')) + '</th>' + r.lessons.map(l => '<th class="c" title="' + esc(l.topic || '') + '">' + esc(l.date.slice(5).split('-').reverse().join('.')) + '</th>').join('') + '<th class="n">P</th><th class="n">A</th><th class="n">L</th><th class="n">E</th><th class="n">%</th></tr></thead><tbody>' +
      r.students.map(s => '<tr><td class="sticky">' + esc(s.name) + '</td>' + s.marks.map(m => '<td class="c"><span class="mk ' + m + '">' + esc(m || '·') + '</span></td>').join('') + '<td class="n">' + s.stats.P + '</td><td class="n">' + s.stats.A + '</td><td class="n">' + s.stats.L + '</td><td class="n">' + s.stats.E + '</td><td class="n">' + UI.scorePill(s.stats.pct) + '</td></tr>').join('') + '</tbody></table></div>';
    const p = UI.palette();
    UI.chart($('#attChart'), { type: 'bar', legend: false, data: { labels: r.students.map(s => s.name.split(' ')[0]), datasets: [{ data: r.students.map(s => s.stats.pct || 0), backgroundColor: r.students.map(s => (s.stats.pct || 0) >= 80 ? p.brand : p.warn), borderRadius: 4 }] }, options: { scales: { y: { min: 0, max: 100, ticks: { callback: (v) => v + '%' } } } } });
    const head = [t('Student')].concat(r.lessons.map(l => l.date)).concat(['P', 'A', 'L', 'E', '%']);
    const rows = r.students.map(s => [s.name].concat(s.marks).concat([s.stats.P, s.stats.A, s.stats.L, s.stats.E, s.stats.pct == null ? '' : s.stats.pct]));
    $('#rx').onclick = (e) => UI.busy(e.currentTarget, () => UI.exportExcel('Attendance_' + g.name, [{ name: t('Attendance'), rows: [head].concat(rows) }]));
    $('#rp').onclick = (e) => UI.busy(e.currentTarget, () => UI.exportPdf('Attendance_' + g.name, t('Attendance register') + ' — ' + g.name, t('{n} lessons', { n: r.lessons.length }), [{ head: head.map(x => String(x).length === 10 ? x.slice(5).split('-').reverse().join('.') : x), body: rows.map(x => x.map(String)) }], true));
  }

  /* =========================== GRADEBOOK =========================== */
  V.gradebook = async function (el) {
    const [courses, groups] = await Promise.all([App.call('courses'), App.call('groups')]);
    if (!courses.length) { el.innerHTML = App.head(t('Gradebook')) + App.empty(t('Create a course first'), '', '<button class="btn primary" onclick="App.go(\'courses\')">' + esc(t('Go to courses')) + '</button>'); return; }
    const cid = await pickCourse(courses);
    const c = courses.find(x => x.id === cid);
    const cg = groups.filter(g => (c.groupIds || []).includes(g.id));
    const gid = App.params.groupId && (App.params.groupId === 'all' || cg.some(g => g.id === App.params.groupId)) ? App.params.groupId : (cg.length > 1 ? 'all' : (cg[0] && cg[0].id));
    const all = gid === 'all';
    const gb = await App.call('gradebook', { courseId: cid, groupId: gid });
    const w = gb.course.weights || App.meta.DEFAULT_WEIGHTS;
    const cats = App.meta.CATEGORIES.filter(k => Number(w[k]) > 0 || gb.rows.some(r => r.pctBy[k] != null && k !== 'attendance'));
    const pts = (p) => UI.n1(p.got) + '<span class="faint"> / ' + p.max + '</span>';
    const un = (r) => r.units && r.units.total ? r.units.done + '<span class="faint"> / ' + r.units.total + '</span>' : '<span class="faint">—</span>';
    el.innerHTML = App.head(t('Gradebook'), t('Final grade = sum of each part × its weight. You can correct any final grade; every change is kept in the history.'),
      '<button class="btn" id="marks">' + icon('plus') + esc(t('Enter marks')) + '</button><button class="btn" id="hist">' + icon('history') + esc(t('History')) + '</button><button class="btn" id="gx">' + icon('down') + 'Excel</button><button class="btn" id="gp">' + icon('down') + 'PDF</button>') +
      '<div class="row" style="margin-bottom:12px"><label class="f" style="min-width:240px">' + esc(t('Course')) + App.courseSelect(courses, cid) + '</label>' +
      (cg.length ? '<label class="f">' + esc(t('Group')) + '<select class="i" id="gg">' + (cg.length > 1 ? UI.opt('all', t('All groups'), gid) : '') + cg.map(g => UI.opt(g.id, g.name, gid)).join('') + '</select></label>' : '') +
      '<label class="f" style="min-width:200px">' + esc(t('Search')) + '<input class="i" id="gq" placeholder="' + esc(t('Student name')) + '"></label>' +
      '<button class="btn sm ghost" id="wts" style="align-self:flex-end">' + icon('cog') + esc(t('Change weights')) + '</button></div>' +
      (!cg.length ? App.empty(t('No groups in this course'), t('Edit the course and tick the groups that take it.')) : !gb.rows.length ? App.empty(t('No students in this group')) :
        '<div class="tbl-wrap"><table class="tbl"><thead><tr><th class="sticky">' + esc(t('Student')) + '</th>' + (all ? '<th>' + esc(t('Group')) + '</th>' : '') +
        '<th class="n wrap">' + esc(t('Units done')) + '</th><th class="n">' + esc(t('Joriy')) + '</th><th class="n">' + esc(t('Midterm')) + '</th><th class="n">' + esc(t('Yakuniy')) + '</th>' +
        cats.map(k => '<th class="n wrap" title="' + esc(App.catLabel(k)) + '">' + esc(App.catLabel(k)) + '<div class="tiny faint">' + w[k] + '</div></th>').join('') + '<th class="n">' + esc(t('Total')) + '</th><th>' + esc(t('Grade')) + '</th></tr></thead><tbody>' +
        gb.rows.map(r => '<tr class="click" data-st="' + r.student.id + '" data-name="' + esc(r.student.name.toLowerCase()) + '"><td class="sticky">' + esc(r.student.name) + '</td>' + (all ? '<td class="small">' + esc(r.groupName) + '</td>' : '') +
          '<td class="n">' + un(r) + '</td><td class="n">' + pts(r.parts.joriy) + '</td><td class="n">' + pts(r.parts.midterm) + '</td><td class="n">' + pts(r.parts.final) + '</td>' +
          cats.map(k => '<td class="n faint-cell">' + (r.pctBy[k] == null ? '<span class="faint">—</span>' : UI.n1(r.pctBy[k]) + '%') + '</td>').join('') +
          '<td class="n"><b>' + UI.n1(r.final) + '</b>' + (r.override ? ' <span class="pill warn" title="' + esc(r.override.reason || '') + '">' + esc(t('corrected')) + '</span>' : '') + '</td><td>' + esc(r.letter) + '</td></tr>').join('') + '</tbody></table></div>' +
        '<p class="tiny muted" style="margin-top:8px">' + esc(t('Joriy grows as the student finishes Units 1–13 (test, speaking, project); a task not done yet counts 0. Yakuniy = final test + the 200 practice questions. The grade appears after the final test. Click a student to correct the final grade.')) + '</p>');
    if ($('#gq')) $('#gq').oninput = (e) => { const q = e.target.value.trim().toLowerCase(); $$('[data-name]', el).forEach(tr => { tr.style.display = !q || tr.dataset.name.includes(q) ? '' : 'none'; }); };
    $('[name=courseId]', el).onchange = (e) => App.go('gradebook', { courseId: e.target.value });
    if ($('#gg')) $('#gg').onchange = (e) => App.go('gradebook', { courseId: cid, groupId: e.target.value });
    $('#wts').onclick = () => App.go('courses', { courseId: cid, tab: 'weights' });
    $('#marks').onclick = () => marksModal(c, gb.rows);
    $('#hist').onclick = () => historyModal({ courseId: cid });
    $$('[data-st]', el).forEach(r => r.onclick = () => overrideModal(c, gb.rows.find(x => x.student.id === r.dataset.st)));
    const gname = all ? t('All groups') : ((cg.find(g => g.id === gid) || {}).name || '');
    const head = [t('Student')].concat(all ? [t('Group')] : []).concat([t('Units done'), t('Joriy') + ' (' + (gb.rows[0] ? gb.rows[0].parts.joriy.max : '') + ')', t('Midterm') + ' (' + (gb.rows[0] ? gb.rows[0].parts.midterm.max : '') + ')', t('Yakuniy') + ' (' + (gb.rows[0] ? gb.rows[0].parts.final.max : '') + ')'])
      .concat(cats.map(k => App.catLabel(k) + ' % (' + w[k] + ')')).concat([t('Total'), t('Grade')]);
    const rows = gb.rows.map(r => [r.student.name].concat(all ? [r.groupName] : []).concat([r.units && r.units.total ? r.units.done + '/' + r.units.total : '', r.parts.joriy.got, r.parts.midterm.got, r.parts.final.got])
      .concat(cats.map(k => r.pctBy[k] == null ? '' : r.pctBy[k])).concat([r.final, r.letter]));
    $('#gx').onclick = (e) => UI.busy(e.currentTarget, () => UI.exportExcel('Grades_' + c.name + '_' + gname, [{ name: t('Gradebook'), rows: [head].concat(rows) }, { name: t('Weights'), rows: [[t('Part'), t('Weight')]].concat(cats.map(k => [App.catLabel(k), w[k]])) }]));
    $('#gp').onclick = (e) => UI.busy(e.currentTarget, () => UI.exportPdf('Grades_' + c.name + '_' + gname, t('Academic report') + ' — ' + c.name, gname + ' · ' + (App.me.name || ''), [{ head, body: rows.map(r => r.map(x => String(x))) }], true));
  };

  function marksModal(c, rows) {
    UI.modal({
      title: t('Enter marks'), wide: true,
      body: '<p class="muted small">' + esc(t('For participation, oral exams or paper worksheets. Leave a box empty to skip a student.')) + '</p>' +
        '<div class="fields"><label class="f">' + esc(t('Counts towards')) + '<select class="i" name="category">' + App.meta.CATEGORIES.filter(k => k !== 'attendance').map(k => UI.opt(k, App.catLabel(k), 'participation')).join('') + '</select></label>' +
        '<label class="f">' + esc(t('Title')) + '<input class="i" name="title" value="' + esc(t('Participation') + ' ' + UI.today()) + '"></label>' +
        '<label class="f">' + esc(t('Out of')) + '<input class="i" type="number" name="max" value="10" min="1"></label>' +
        '<label class="f">' + esc(t('Date')) + '<input class="i" type="date" name="date" value="' + UI.today() + '"></label></div>' +
        '<div class="tbl-wrap"><table class="tbl"><tbody>' + rows.map(r => '<tr><td>' + esc(r.student.name) + '</td><td class="n"><input class="i num" style="width:90px;text-align:right" type="number" min="0" step="0.5" data-sid="' + r.student.id + '"></td></tr>').join('') + '</tbody></table></div>',
      buttons: [{ label: t('Cancel') }, { label: t('Save marks'), cls: 'primary', onClick: async ({ body }) => {
        const f = UI.form(body);
        const r = await App.call('saveMarks', { courseId: c.id, category: f.category, title: f.title, max: Number(f.max), date: f.date, rows: $$('[data-sid]', body).map(i => ({ studentId: i.dataset.sid, score: i.value })) });
        UI.toast(t('{n} marks saved', { n: r.length })); App.render();
      } }]
    });
  }
  function overrideModal(c, r) {
    UI.modal({
      title: r.student.name,
      body: '<div class="tbl-wrap"><table class="tbl"><tbody>' + App.meta.CATEGORIES.map(k => '<tr><td>' + esc(App.catLabel(k)) + '</td><td class="n">' + UI.pct(r.pctBy[k]) + '</td><td class="n faint">× ' + r.weights[k] + '</td></tr>').join('') + '<tr><td><b>' + esc(t('Calculated')) + '</b></td><td class="n"><b>' + UI.n1(r.points) + '</b></td><td></td></tr></tbody></table></div>' +
        '<div class="fields"><label class="f">' + esc(t('Corrected final grade (empty = automatic)')) + '<input class="i num" type="number" min="0" max="100" step="0.5" name="value" value="' + esc(r.override ? r.override.value : '') + '"></label>' +
        '<label class="f wide">' + esc(t('Reason')) + '<input class="i" name="reason" value="' + esc(r.override ? r.override.reason : '') + '"></label></div>',
      buttons: [{ label: t('Student report'), onClick: () => App.go('analytics', { studentId: r.student.id }) }, { label: t('Cancel') }, { label: t('Save'), cls: 'primary', onClick: async ({ body }) => { const f = UI.form(body); await App.call('setOverride', { courseId: c.id, studentId: r.student.id, value: f.value, reason: f.reason }); UI.toast(t('Saved')); App.render(); } }]
    });
  }
  async function historyModal(q) {
    const h = await App.call('history', q);
    UI.modal({ title: t('Grade history'), wide: true, body: h.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>' + esc(t('When')) + '</th><th>' + esc(t('Student')) + '</th><th>' + esc(t('Change')) + '</th><th class="n">' + esc(t('Before')) + '</th><th class="n">' + esc(t('After')) + '</th></tr></thead><tbody>' +
      h.map(x => '<tr><td class="num small">' + esc(UI.fmtDateTime(x.at)) + '</td><td>' + esc(x.studentName) + '</td><td class="small">' + esc(x.change) + '</td><td class="n">' + esc(typeof x.before === 'object' && x.before ? '…' : (x.before == null ? '' : x.before)) + '</td><td class="n">' + esc(typeof x.after === 'object' && x.after ? '…' : (x.after == null ? '' : x.after)) + '</td></tr>').join('') + '</tbody></table></div>' : App.empty(t('No changes yet')) });
  }
  App.historyModal = historyModal;

  /* =========================== ANALYTICS =========================== */
  V.analytics = async function (el) {
    if (App.params.studentId) return studentReport(el, App.params.studentId, true);
    const [courses, groups] = await Promise.all([App.call('courses'), App.call('groups')]);
    if (!courses.length) { el.innerHTML = App.head(t('Analytics')) + App.empty(t('Create a course first')); return; }
    const cid = await pickCourse(courses);
    const c = courses.find(x => x.id === cid);
    const cg = groups.filter(g => (c.groupIds || []).includes(g.id));
    const gid = App.params.groupId && cg.some(g => g.id === App.params.groupId) ? App.params.groupId : (cg[0] && cg[0].id);
    const d = await App.call('groupAnalytics', { courseId: cid, groupId: gid });
    el.innerHTML = App.head(t('Analytics'), t('Group performance, attendance, homework and weekly progress.'), '<button class="btn" id="ax">' + icon('down') + 'Excel</button><button class="btn" id="ap">' + icon('down') + 'PDF</button>') +
      '<div class="row" style="margin-bottom:14px"><label class="f" style="min-width:240px">' + esc(t('Course')) + App.courseSelect(courses, cid) + '</label>' + (cg.length ? '<label class="f">' + esc(t('Group')) + '<select class="i" id="gg">' + cg.map(g => UI.opt(g.id, g.name, gid)).join('') + '</select></label>' : '') + '</div>' +
      '<div class="kpis">' + App.kpi(t('Students'), d.rows.length) + App.kpi(t('Average final'), UI.n1(d.avgFinal), t('out of {n}', { n: d.total || 100 })) + App.kpi(t('Attendance'), UI.pct(d.avgAttendance)) + App.kpi(t('Homework handed in'), UI.pct(d.homeworkCompletion)) + App.kpi(t('Midterm average'), UI.pct(d.catAvg.midterm)) + App.kpi(t('Final exam average'), UI.pct(d.catAvg.final)) + '</div>' +
      '<div class="grid-2" style="margin-top:14px"><div class="card"><h3>' + esc(t('Average by part')) + '</h3><div class="chart-box"><canvas id="c1"></canvas></div></div>' +
      '<div class="card"><h3>' + esc(t('Weekly progress')) + '</h3><div class="chart-box"><canvas id="c2"></canvas></div></div>' +
      '<div class="card"><h3>' + esc(t('Final grades')) + '</h3><div class="chart-box"><canvas id="c3"></canvas></div></div>' +
      '<div class="card"><h3>' + esc(t('Students')) + '</h3><div class="tbl-wrap" style="margin-top:10px;max-height:300px;overflow:auto"><table class="tbl"><thead><tr><th>' + esc(t('Student')) + '</th><th class="n">' + esc(t('Attendance')) + '</th><th class="n">' + esc(t('Quizzes')) + '</th><th class="n">' + esc(t('Final')) + '</th></tr></thead><tbody>' +
      d.rows.map(r => '<tr class="click" data-st="' + r.student.id + '"><td>' + esc(r.student.name) + '</td><td class="n">' + UI.pct(r.attendance.pct) + '</td><td class="n">' + UI.pct(r.pctBy.quiz) + '</td><td class="n">' + UI.scorePill(r.final) + '</td></tr>').join('') + '</tbody></table></div></div></div>';
    $('[name=courseId]', el).onchange = (e) => App.go('analytics', { courseId: e.target.value });
    if ($('#gg')) $('#gg').onchange = (e) => App.go('analytics', { courseId: cid, groupId: e.target.value });
    $$('[data-st]', el).forEach(r => r.onclick = () => App.go('analytics', { studentId: r.dataset.st }));
    const p = UI.palette(); const cats = App.meta.CATEGORIES;
    UI.chart($('#c1'), { type: 'bar', legend: false, data: { labels: cats.map(App.catLabel), datasets: [{ data: cats.map(k => d.catAvg[k] || 0), backgroundColor: p.brand, borderRadius: 4 }] }, options: { indexAxis: 'y', scales: { x: { min: 0, max: 100 } } } });
    UI.chart($('#c2'), { type: 'line', legend: false, data: { labels: d.weekly.map(x => t('W{n}', { n: x.week })), datasets: [{ data: d.weekly.map(x => x.avg), borderColor: p.brand, backgroundColor: p.soft, fill: true, tension: .3, pointRadius: 3 }] }, options: { scales: { y: { min: 0, max: 100 } } } });
    UI.chart($('#c3'), { type: 'doughnut', data: { labels: ['A (86–100)', 'B (71–85)', 'C (56–70)', 'F (<56)'], datasets: [{ data: [d.dist.A, d.dist.B, d.dist.C, d.dist.F], backgroundColor: [p.good, p.brand, p.warn, p.bad], borderWidth: 0 }] }, options: { plugins: { legend: { position: 'right' } } } });
    const gname = all ? t('All groups') : ((cg.find(g => g.id === gid) || {}).name || '');
    const head = [t('Student'), t('Attendance'), t('Homework'), t('Weekly quizzes'), t('Midterm exam'), t('Final exam'), t('Final'), t('Grade')];
    const rows = d.rows.map(r => [r.student.name, r.attendance.pct, r.pctBy.homework, r.pctBy.quiz, r.pctBy.midterm, r.pctBy.final, r.final, r.letter].map(x => x == null ? '' : x));
    $('#ax').onclick = (e) => UI.busy(e.currentTarget, () => UI.exportExcel('Report_' + c.name + '_' + gname, [{ name: t('Students'), rows: [head].concat(rows) }, { name: t('Weekly progress'), rows: [[t('Week'), t('Average')]].concat(d.weekly.map(x => [x.week, x.avg])) }]));
    $('#ap').onclick = (e) => UI.busy(e.currentTarget, () => UI.exportPdf('Report_' + c.name + '_' + gname, t('Group report') + ' — ' + gname, c.name + ' · ' + t('Average final') + ': ' + UI.n1(d.avgFinal) + ' · ' + t('Attendance') + ': ' + UI.pct(d.avgAttendance), [{ head, body: rows.map(r => r.map(String)) }], true));
  };

  async function studentReport(el, sid, teacherView) {
    const d = await App.call('studentAnalytics', { studentId: sid });
    el.innerHTML = (teacherView ? '<button class="btn ghost sm" id="back" style="margin-bottom:10px">← ' + esc(t('Back')) + '</button>' : '') +
      App.head(teacherView ? d.student.name : t('Grades & progress'), (d.group ? d.group.name : '') + (teacherView ? ' · ' + d.student.username : ''), '<button class="btn" id="sp">' + icon('down') + 'PDF</button>' + (teacherView ? '<button class="btn" id="sh">' + icon('history') + esc(t('History')) + '</button>' : '')) +
      '<div class="kpis">' + App.kpi(t('Attendance'), UI.pct(d.attendance.pct), t('{p} present · {a} absent · {l} late', { p: d.attendance.P, a: d.attendance.A, l: d.attendance.L })) + App.kpi(t('Work handed in'), d.submissions.length) + App.kpi(t('Games played'), d.games) +
      d.courses.map(x => App.kpi(x.course.name, UI.n1(x.g.final), x.g.letter)).join('') + '</div>' +
      d.courses.map((x, i) => '<div class="card" style="margin-top:14px"><div class="row between"><h2>' + esc(x.course.name) + '</h2><span class="pill info">' + esc(x.g.letter) + '</span></div><div class="grid-2" style="margin-top:10px"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>' + esc(t('Part')) + '</th><th class="n">%</th><th class="n">' + esc(t('Weight')) + '</th><th class="n">' + esc(t('Points')) + '</th></tr></thead><tbody>' +
        App.meta.CATEGORIES.map(k => '<tr><td>' + esc(App.catLabel(k)) + '</td><td class="n">' + UI.pct(x.g.pctBy[k]) + '</td><td class="n faint">' + x.g.weights[k] + '</td><td class="n">' + (x.g.pctBy[k] == null ? '—' : UI.n1(x.g.pctBy[k] * x.g.weights[k] / 100)) + '</td></tr>').join('') +
        '<tr><td><b>' + esc(t('Total')) + '</b></td><td></td><td class="n">' + (x.g.total || 100) + '</td><td class="n"><b>' + UI.n1(x.g.final) + '</b></td></tr></tbody></table></div><div class="chart-box sm"><canvas id="sc' + i + '"></canvas></div></div></div>').join('') +
      '<div class="card" style="margin-top:14px"><h2>' + esc(t('Submitted work')) + '</h2>' + (d.submissions.length ? '<div class="tbl-wrap" style="margin-top:10px"><table class="tbl"><tbody>' + d.submissions.map(s => '<tr><td>' + esc(s.assignmentTitle) + '<div class="tiny muted">' + esc(App.catLabel(s.category)) + ' · ' + esc(UI.fmtDate(s.submittedAt)) + '</div>' + (s.teacherFeedback ? '<div class="small" style="margin-top:4px">' + esc(s.teacherFeedback) + '</div>' : '') + '</td><td class="n">' + App.statusPill(s) + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="muted small" style="margin-top:8px">' + esc(t('Nothing handed in yet.')) + '</p>') + '</div>';
    if ($('#back')) $('#back').onclick = () => history.back();
    if ($('#sh')) $('#sh').onclick = () => historyModal({ studentId: sid });
    const p = UI.palette();
    d.courses.forEach((x, i) => UI.chart($('#sc' + i), { type: 'line', legend: false, data: { labels: x.weekly.map(w => t('W{n}', { n: w.week })), datasets: [{ data: x.weekly.map(w => w.avg), borderColor: p.brand, backgroundColor: p.soft, fill: true, tension: .3 }] }, options: { scales: { y: { min: 0, max: 100 } } } }));
    $('#sp').onclick = (e) => UI.busy(e.currentTarget, () => UI.exportPdf('Report_' + d.student.name, t('Student report') + ' — ' + d.student.name, (d.group ? d.group.name : '') + ' · ' + t('Attendance') + ': ' + UI.pct(d.attendance.pct),
      d.courses.map(x => ({ heading: x.course.name + ' — ' + UI.n1(x.g.final) + ' / ' + (x.g.total || 100) + ' · ' + x.g.letter, head: [t('Part'), '%', t('Weight'), t('Points')], body: App.meta.CATEGORIES.map(k => [App.catLabel(k), UI.pct(x.g.pctBy[k]), String(x.g.weights[k]), x.g.pctBy[k] == null ? '-' : UI.n1(x.g.pctBy[k] * x.g.weights[k] / 100)]) }))
        .concat([{ heading: t('Submitted work'), head: [t('Task'), t('Date'), t('Score')], body: d.submissions.map(s => [s.assignmentTitle, UI.fmtDate(s.submittedAt), s.status === 'graded' ? UI.n1(s.score) + '/' + s.max : t('To grade')]) }])));
  }
  App.studentReport = studentReport;

  /* =========================== AI ASSISTANT =========================== */
  App.chatView = function (el, opts) {
    const key = opts.key; App.cache[key] = App.cache[key] || [];
    const msgs = App.cache[key];
    el.innerHTML = App.head(opts.title, opts.sub) +
      '<div class="card stack"><div class="chips">' + opts.chips.map(c => '<button class="chip" data-chip="' + esc(c) + '">' + esc(c) + '</button>').join('') + '</div>' +
      '<div class="chat" id="chat"></div><form id="cf" class="row" style="align-items:flex-end"><textarea class="i grow" id="ci" rows="3" placeholder="' + esc(opts.placeholder) + '"></textarea><button class="btn primary" id="cs">' + icon('send') + esc(t('Send')) + '</button></form></div>';
    const chat = $('#chat');
    const draw = () => {
      chat.innerHTML = msgs.length ? msgs.map((m, i) => '<div class="msg ' + (m.role === 'user' ? 'user' : 'ai') + '">' + esc(m.content) + (m.role !== 'user' && opts.saveable ? '<div class="row" style="margin-top:8px"><button class="btn sm" data-save="' + i + '">' + icon('folder') + esc(t('Save to library')) + '</button><button class="btn sm" data-copy="' + i + '">' + icon('copy') + esc(t('Copy')) + '</button></div>' : '') + '</div>').join('') : '<p class="muted small">' + esc(opts.emptyText) + '</p>';
      $$('[data-save]', chat).forEach(b => b.onclick = () => saveMaterialFromText(msgs[b.dataset.save].content));
      $$('[data-copy]', chat).forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(msgs[b.dataset.copy].content); UI.toast(t('Copied')); } catch (e) { UI.toast(t('Select the text and copy it')); } });
    };
    draw();
    const send = async (text) => {
      if (!text.trim() || App.aiOff()) return;
      msgs.push({ role: 'user', content: text.trim() }); $('#ci').value = ''; draw();
      const wait = document.createElement('div'); wait.className = 'msg ai'; wait.innerHTML = '<span class="spinner"></span> ' + esc(t('Thinking…')); chat.appendChild(wait);
      try { const r = await App.call('aiChat', { messages: msgs, lang: UI.lang, level: opts.level }); msgs.push({ role: 'assistant', content: r.text }); }
      catch (e) { UI.fail(e); msgs.pop(); }
      draw(); wait.remove();
    };
    $('#cf').onsubmit = (e) => { e.preventDefault(); send($('#ci').value); };
    $('#ci').onkeydown = (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send($('#ci').value); } };
    $$('[data-chip]', el).forEach(b => b.onclick = () => { $('#ci').value = b.dataset.chip; $('#ci').focus(); });
  };
  async function saveMaterialFromText(text) {
    const courses = await App.call('courses');
    UI.modal({ title: t('Save to library'), body: '<div class="fields"><label class="f wide">' + esc(t('Title')) + '<input class="i" name="title" value="' + esc(text.split('\n')[0].slice(0, 80)) + '"></label><label class="f">' + esc(t('Course')) + App.courseSelect(courses, App.cache.courseId, 'courseId', '—') + '</label><label class="f">' + esc(t('Week')) + '<input class="i" type="number" name="week"></label></div>',
      buttons: [{ label: t('Cancel') }, { label: t('Save'), cls: 'primary', onClick: async ({ body }) => { const f = UI.form(body); await App.call('saveMaterial', Object.assign(f, { type: 'reading', text, published: false })); UI.toast(t('Saved to library as a draft')); } }] });
  }
  V.assistant = async function (el) {
    App.chatView(el, {
      key: 'teacherChat', title: t('AI teaching assistant'), sub: t('Ask for exercises, worksheets, quizzes, games or activity ideas. Save good answers to the library.'), saveable: true,
      placeholder: t('For example: 10 gap-fill sentences on present perfect for A2 economics students, with answers'), emptyText: t('Pick a starter above or type your own request.'),
      chips: [t('Make a 15-minute warm-up for the topic "Travel" (A2)'), t('Write a worksheet on comparatives with an answer key'), t('Create a 10-question quiz on past simple irregular verbs'), t('Suggest 5 speaking activities for 25 students'), t('Write a short reading text about university life with 5 questions'), t('Ideas for a vocabulary game about food and cooking')]
    });
  };

  /* =========================== SETTINGS =========================== */
  /* Telegram bot for attendance codes */
  async function tgSettings(grid) {
    if (!grid) return;
    const box = document.createElement('div'); box.className = 'card stack'; grid.appendChild(box);
    const draw = (st) => {
      box.innerHTML = '<h2>📲 ' + esc(t('Telegram codes for QR attendance')) + '</h2>' +
        (st.on ? '<div class="notice"><b>' + esc(t('On')) + '</b> · @' + esc(st.botName) + ' · ' + esc(t('{n} of {m} students connected', { n: st.linked, m: st.students })) + '</div>' +
          '<p class="small">' + esc(t('After scanning the QR, a student gets a 4-digit code in Telegram, types it on the site and is marked Present. Students connect once: Profile → Connect Telegram (or right after their first scan).')) + '</p>' +
          '<div class="row"><button class="btn sm" id="tgref">' + esc(t('Refresh')) + '</button><button class="btn sm danger" id="tgoff">' + esc(t('Switch off')) + '</button></div>'
        : '<p class="small">' + esc(t('Free. 1) In Telegram open @BotFather → /newbot → choose a name and a username ending in “bot”. 2) Copy the token it gives you and paste it here.')) + '</p>' +
          '<label class="f">' + esc(t('Bot token')) + '<input class="i" id="tgtok" placeholder="123456789:AA…" autocomplete="off"></label><div><button class="btn primary" id="tgsave">' + esc(t('Connect the bot')) + '</button></div>' +
          '<p class="tiny muted">' + esc(t('Without a bot, the QR marks students Present at once (no code).')) + '</p>');
      if ($('#tgsave', box)) $('#tgsave', box).onclick = (e) => UI.busy(e.currentTarget, async () => { draw(await App.call('tgSetup', { token: $('#tgtok', box).value })); UI.toast(t('Telegram bot connected')); });
      if ($('#tgref', box)) $('#tgref', box).onclick = (e) => UI.busy(e.currentTarget, async () => draw(await App.call('tgStatus')));
      if ($('#tgoff', box)) $('#tgoff', box).onclick = async () => { if (!await UI.confirm(t('Switch off Telegram codes? The QR will mark students Present without a code.'), t('Switch off'))) return; draw(await App.call('tgOff')); };
    };
    try { draw(await App.call('tgStatus')); } catch (e) { box.remove(); }
  }

  V.preferences = async function (el) {
    const s = App.me.settings || {};
    el.innerHTML = App.head(t('Settings')) + '<div class="grid-2"><div class="card stack"><h2>' + esc(t('Profile')) + '</h2><div class="fields">' +
      '<label class="f wide">' + esc(t('Your name (shown to students)')) + '<input class="i" name="teacherName" value="' + esc(s.teacherName || App.me.name || '') + '"></label>' +
      '<label class="f wide">' + esc(t('Institution')) + '<input class="i" name="institution" value="' + esc(s.institution || '') + '"></label>' +
      '<label class="f wide">' + esc(t('Semester')) + '<input class="i" name="semester" value="' + esc(s.semester || '') + '" placeholder="2026–2027, Semester 1"></label></div><div><button class="btn primary" id="ss">' + esc(t('Save')) + '</button></div></div>' +
      (Platform.mode === 'server' ? '<div class="card stack"><h2>' + esc(t('Change password')) + '</h2>' + (App.me && App.me.username ? '<div class="panel small">' + esc(t('Login')) + ': <b>' + esc(App.me.username) + '</b></div>' : '') + '<label class="f">' + esc(t('Current password')) + '<input class="i" type="password" id="op" autocomplete="current-password"></label><label class="f">' + esc(t('New password')) + '<input class="i" type="password" id="np" autocomplete="new-password"></label><div><button class="btn" id="cp">' + esc(t('Change password')) + '</button></div></div>' : '') +
      '<div class="card stack"><h2>' + esc(t('Backup')) + '</h2><p class="small muted">' + esc(t('Download all groups, students, courses, tasks and grades as one Excel file.')) + '</p><div><button class="btn" id="bk">' + icon('down') + esc(t('Download backup (Excel)')) + '</button></div><hr class="sep"><p class="small muted">' + esc(t('Add groups and students from a roster file (.json) that Claude prepared.')) + '</p><div><label class="btn">' + icon('up') + esc(t('Import roster file')) + '<input type="file" id="rosterIn" accept=".json,application/json" hidden></label></div>' + (Platform.extraSettings ? Platform.extraSettings() : '') + '</div>' +
      '<div class="card stack"><h2>' + esc(t('AI')) + '</h2><p class="small">' + esc(Platform.aiEnabled === false ? t('AI is off. Add the free GROQ_API_KEY on the server to switch it on.') : Platform.aiProvider === 'groq' ? t('AI is on. It uses the free Groq service (no payment; a daily limit).') : t('AI is on. It uses Claude by Anthropic.')) + '</p><p class="tiny muted">' + esc(t('AI never publishes or grades by itself: every generated item stays a draft, and AI scores wait for your approval.')) + '</p></div></div>';
    $('#ss').onclick = (e) => UI.busy(e.currentTarget, async () => { const f = UI.form($('#view .card')); await App.call('saveSettings', f); await App.loadMe(); UI.toast(t('Saved')); App.render(); });
    if ($('#cp')) $('#cp').onclick = (e) => UI.busy(e.currentTarget, async () => { await Platform.changePassword($('#op').value, $('#np').value); UI.toast(t('Password changed')); $('#op').value = $('#np').value = ''; });
    if (Platform.bindExtraSettings) Platform.bindExtraSettings();
    if (Platform.mode === 'server') tgSettings($('#view .grid-2'));
    if ($('#rosterIn')) $('#rosterIn').onchange = async () => { const f = $('#rosterIn').files[0]; if (!f) return; try { const r = await App.call('importRoster', JSON.parse(await f.text())); UI.toast(t('Roster imported: {g} new groups, {a} students added, {s} already existed.', { g: r.groupsMade, a: r.added, s: r.skipped })); } catch (er) { UI.toast(er.message || String(er)); } $('#rosterIn').value = ''; };
    $('#bk').onclick = (e) => UI.busy(e.currentTarget, async () => {
      const [groups, studs, courses] = await Promise.all([App.call('groups'), App.call('students'), App.call('courses')]);
      const tasks = await App.call('assignments'); const subs = await App.call('submissions');
      await UI.exportExcel('JuliaPolyglot_backup_' + UI.today(), [
        { name: 'Groups', rows: [['Name', 'Faculty', 'Timetable', 'Room', 'Students']].concat(groups.map(g => [g.name, g.faculty || '', g.schedule || '', g.room || '', g.count])) },
        { name: 'Students', rows: [['Name', 'Group', 'Login', 'First password', 'Phone', 'Email']].concat(studs.map(s => [s.name, App.groupName(groups, s.groupId), s.username, s.initialPassword || '', s.phone || '', s.email || ''])) },
        { name: 'Courses', rows: [['Name', 'Level', 'Weeks', 'Groups']].concat(courses.map(c => [c.name, c.level, c.weeks, (c.groupIds || []).map(id => App.groupName(groups, id)).join(', ')])) },
        { name: 'Tasks', rows: [['Course', 'Week', 'Title', 'Type', 'Points', 'Published']].concat(tasks.map(a => [(courses.find(c => c.id === a.courseId) || {}).name || '', a.week || '', a.title, a.category, a.maxPoints, a.published ? 'yes' : 'no'])) },
        { name: 'Submissions', rows: [['Student', 'Task', 'Status', 'Score', 'Max', 'Handed in']].concat(subs.map(s => [s.studentName, s.assignmentTitle, s.status, s.score == null ? '' : s.score, s.max, s.submittedAt])) }
      ]);
    });
  };
  /* =========================== MY TIMETABLE + FIXED GROUP QR =========================== */
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  // Julia's official IUSI timetable (05.12.2026). Groups are matched by name; the teacher can change them.
  const IUSI_TIMETABLE = [
    [1, '18:00', '19:10', '209', [/yuris|law|26k-02/i]],
    [3, '18:00', '19:10', '111', [/arx|archit|26k-07/i]],
    [4, '10:00', '11:20', '309', [/turizm|touris/i, /26-01/]],
    [4, '11:30', '12:50', '413', [/iqtisod|econom/i, /26-01/]],
    [4, '18:00', '19:10', '216', [/iqtisod|econom/i, /26k/i]],
    [5, '11:30', '12:50', '312', [/iqtisod|econom/i, /26-01/]],
    [5, '13:30', '14:50', '104', [/turizm|touris/i, /26-01/]]
  ];
  function guessGroup(groups, res) {
    let best = '', score = 0;
    groups.forEach(g => { const nm = g.name || ''; if (!res[0].test(nm)) return; const n = res.filter(r => r.test(nm)).length; if (n > score) { score = n; best = g.id; } });
    return best;
  }
  function tashToday() { const d = new Date(Date.now() + 5 * 3600000); return d.getUTCDay() || 7; }
  async function groupQrUrl(gid) { const r = await App.call('groupQrKey', { groupId: gid }); return location.origin + '/?gq=' + encodeURIComponent(gid) + '.' + r.key; }
  async function qrSvg(url) { return (await fetch('/api/qr.svg?t=' + encodeURIComponent(url), { credentials: 'same-origin' })).text(); }

  V.schedule = async function (el) {
    const [groups, saved] = await Promise.all([App.call('groups'), App.call('schedule')]);
    let rows = saved.map(r => Object.assign({}, r));
    const gname = (id) => App.groupName(groups, id);
    const today = tashToday();
    const isToday = (g) => saved.some(r => r.groupId === g && r.day === today);
    el.innerHTML = App.head(t('My timetable & QR'), t('Each group has one fixed QR code. Students scan it with their phone (logged in) from 15 minutes before the lesson: up to 10 minutes after the start = present, later (until the lesson ends) = NB. At other times the QR is closed.'),
      '<button class="btn" id="fill">' + icon('cal') + esc(t('Fill with my IUSI timetable')) + '</button><button class="btn primary" id="save">' + esc(t('Save')) + '</button>') +
      '<div class="card"><h2>' + esc(t('My timetable')) + '</h2><div class="tbl-wrap" style="margin-top:10px"><table class="tbl" id="st"></table></div>' +
      '<div class="row" style="margin-top:10px"><button class="btn sm" id="add">' + icon('plus') + esc(t('Add a lesson')) + '</button></div></div>' +
      '<div class="card" style="margin-top:16px"><div class="row between"><h2>' + esc(t('Group QR codes')) + '</h2><span class="small muted">' + esc(t('Show on the screen or print and stick on the door. The code does not change.')) + '</span></div>' +
      '<div id="qrs" style="margin-top:12px;display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px"></div></div>';
    const tbl = $('#st', el);
    function draw() {
      tbl.innerHTML = '<thead><tr><th>' + esc(t('Day')) + '</th><th>' + esc(t('Starts')) + '</th><th>' + esc(t('Ends')) + '</th><th>' + esc(t('Group')) + '</th><th>' + esc(t('Room')) + '</th><th>' + esc(t('Present until (min after start)')) + '</th><th></th></tr></thead><tbody>' +
        (rows.length ? rows.map((r, i) => '<tr' + (r.day === today ? ' style="background:#eef3fa"' : '') + ' data-i="' + i + '"><td><select class="i" data-f="day">' + DAYS.map((d, k) => UI.opt(k + 1, t(d), r.day)).join('') + '</select></td>' +
          '<td><input class="i" type="time" data-f="start" value="' + esc(r.start || '') + '"></td><td><input class="i" type="time" data-f="end" value="' + esc(r.end || '') + '"></td>' +
          '<td><select class="i" data-f="groupId">' + UI.opt('', '—', r.groupId) + groups.map(g => UI.opt(g.id, g.name, r.groupId)).join('') + '</select></td>' +
          '<td><input class="i" data-f="room" value="' + esc(r.room || '') + '" style="width:80px"></td><td><input class="i" type="number" min="0" max="90" data-f="late" value="' + esc(r.late == null ? 10 : r.late) + '" style="width:80px"></td>' +
          '<td><button class="btn sm ghost" data-del="' + i + '">✕</button></td></tr>').join('') : '<tr><td colspan="7" class="muted">' + esc(t('No lessons yet. Press "Fill with my IUSI timetable".')) + '</td></tr>') + '</tbody>';
      $$('[data-f]', tbl).forEach(inp => inp.onchange = () => { const i = +inp.closest('tr').dataset.i; const f = inp.dataset.f; rows[i][f] = f === 'day' || f === 'late' ? Number(inp.value) : inp.value; });
      $$('[data-del]', tbl).forEach(b => b.onclick = () => { rows.splice(+b.dataset.del, 1); draw(); });
    }
    async function drawQrs() {
      const box = $('#qrs', el);
      const gids = Array.from(new Set(saved.map(r => r.groupId).filter(Boolean)));
      if (!gids.length) { box.innerHTML = '<p class="muted small">' + esc(t('Save the timetable first; then the QR codes appear here.')) + '</p>'; return; }
      gids.sort((a, b) => (isToday(a) ? 0 : 1) - (isToday(b) ? 0 : 1));
      box.innerHTML = gids.map(g => '<div class="card" style="text-align:center;padding:12px' + (isToday(g) ? ';border:2px solid #1D4A86' : '') + '"><b>' + esc(gname(g)) + '</b>' +
        '<div class="tiny muted">' + saved.filter(r => r.groupId === g).map(r => esc(t(DAYS[r.day - 1])) + ' ' + esc(r.start)).join(' · ') + '</div>' +
        (isToday(g) ? '<div class="pill good" style="margin-top:4px">' + esc(t('Today')) + '</div>' : '') +
        '<div class="qr-img" data-q="' + esc(g) + '" style="margin-top:8px"><span class="spinner"></span></div>' +
        '<div class="row" style="justify-content:center;margin-top:8px"><button class="btn sm primary" data-big="' + esc(g) + '">' + esc(t('Show big')) + '</button><button class="btn sm" data-print="' + esc(g) + '">' + esc(t('Print A4')) + '</button></div></div>').join('');
      $$('[data-big]', box).forEach(b => b.onclick = () => showBig(b.dataset.big, false));
      $$('[data-print]', box).forEach(b => b.onclick = () => showBig(b.dataset.print, true));
      for (const g of gids) { try { const url = await groupQrUrl(g); const q = $('[data-q="' + g + '"]', box); if (q) q.innerHTML = await qrSvg(url); } catch (e) { UI.fail(e); } }
    }
    function posterHtml(g) {
      const q = $('[data-q="' + g + '"]', el);
      const times = saved.filter(r => r.groupId === g).map(r => esc(t(DAYS[r.day - 1]) + ' ' + r.start + (r.end ? '–' + r.end : '') + (r.room ? ' · ' + r.room : ''))).join('<br>');
      return '<div style="font-family:Arial,sans-serif;color:#1D4A86;text-align:center;padding:16px"><div style="font-size:34px;font-weight:800">' + esc(gname(g)) + '</div>' +
        '<div style="font-size:22px;margin:6px 0 14px">Davomat uchun skanerlang · Scan to check in</div>' +
        '<div style="width:min(62vh,80vw);max-width:560px;margin:0 auto;border:4px solid #1D4A86;border-radius:20px;padding:14px;background:#fff">' + (q ? q.innerHTML : '') + '</div>' +
        '<div style="font-size:20px;margin-top:14px;font-weight:700">' + esc(t('Opens 15 min before the lesson · present until 30 min after the start')) + '</div>' +
        '<div style="font-size:18px;margin-top:8px;color:#444">' + times + '</div><div style="font-size:18px;margin-top:10px">julia-polyglot.onrender.com</div></div>';
    }
    function showBig(g, print) {
      if (print) {
        const w = window.open('', '_blank'); if (!w) { UI.toast(t('Allow pop-ups to print'), true); return; }
        w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>' + esc(gname(g)) + ' QR</title><style>@page{size:A4;margin:12mm}body{margin:0}svg{width:100%;height:auto;display:block}</style></head><body>' + posterHtml(g) + '<script>setTimeout(function(){print()},400)<\/script></body></html>');
        w.document.close(); return;
      }
      const body = document.createElement('div'); body.innerHTML = posterHtml(g);
      UI.modal({ title: t('Group QR code'), body, wide: true });
    }
    $('#add', el).onclick = () => { rows.push({ day: today <= 6 ? today : 1, start: '10:00', end: '11:20', groupId: '', room: '', late: 10 }); draw(); };
    $('#fill', el).onclick = () => {
      if (rows.length && !confirm(t('Replace the table with your IUSI timetable?'))) return;
      rows = IUSI_TIMETABLE.map(x => ({ day: x[0], start: x[1], end: x[2], room: x[3], groupId: guessGroup(groups, x[4]), late: 10 }));
      draw();
      if (rows.some(r => !r.groupId)) UI.toast(t('Some groups were not found by name. Choose them in the table, then Save.'), true);
      else UI.toast(t('Check the groups, then press Save.'));
    };
    $('#save', el).onclick = (e) => UI.busy(e.currentTarget, async () => {
      if (rows.some(r => !r.groupId)) { UI.toast(t('Choose a group for every lesson.'), true); return; }
      const out = await App.call('scheduleSave', { rows });
      saved.length = 0; out.forEach(r => saved.push(r));
      rows = saved.map(r => Object.assign({}, r)); draw(); await drawQrs(); UI.toast(t('Saved'));
    });
    draw(); drawQrs();
  };
})();
