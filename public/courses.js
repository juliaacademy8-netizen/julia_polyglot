/* Courses, AI semester curriculum builder, week editor and week renderer. */
(function () {
  'use strict';
  const { esc, icon, $, $$ } = UI;
  const V = App.views;

  /* ---------- render one week (teacher preview + student view) ---------- */
  App.renderWeek = function (w, opts) {
    opts = opts || {};
    const teacher = opts.teacher;
    const blk = (title, html) => html ? '<div class="blk"><h4>' + esc(title) + '</h4>' + html + '</div>' : '';
    const list = (arr) => arr && arr.length ? '<ul style="margin:0;padding-left:20px">' + arr.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '';
    const qa = (items, showA) => items && items.length ? '<ol style="margin:0;padding-left:20px" class="stack-sm">' + items.map(i => '<li>' + esc(i.q) + (showA && i.answer ? ' <span class="pill good">' + esc(i.answer) + '</span>' : '') + '</li>').join('') + '</ol>' : '';
    const vocab = Array.isArray(w.vocabulary) ? w.vocabulary.join(', ') : (w.vocabulary || '');
    let h = '';
    h += '<div class="row">' + (w.grammar ? '<span class="pill info">' + esc(t('Grammar')) + ': ' + esc(w.grammar) + '</span>' : '') + (w.exam && w.exam !== 'none' ? '<span class="pill warn">' + esc(w.exam === 'midterm' ? t('Midterm exam') : t('Final exam')) + '</span>' : '') + '</div>';
    // Path lessons (public/lesson.js) show the topic and the homework as two parts, with exercises and games between them.
    const part = opts.part, goals = blk(t('Objectives'), list(Array.isArray(w.objectives) ? w.objectives : UI.lines(w.objectives)));
    if (part === 'learn') h = goals;
    const vArr = Array.isArray(w.vocabulary) ? w.vocabulary : [];
    h += blk(t('Vocabulary') + (vArr.length > 10 ? ' (' + vArr.length + ')' : ''), vArr.length > 10 ? '<div class="vocab-grid">' + vArr.map(x => { const p = String(x).split(' — '); return '<div class="vocab-item"><button class="btn sm ghost" data-say="' + esc(p[0]) + '" aria-label="' + esc(t('Read aloud')) + '">' + icon('sound') + '</button><b>' + esc(p[0]) + '</b>' + (p[1] ? '<span class="muted"> — ' + esc(p[1]) + '</span>' : '') + '</div>'; }).join('') + '</div>' : (vocab ? '<p>' + esc(vocab) + '</p>' : ''));
    if (w.phrases && w.phrases.length) h += blk('Real hayot iboralari', '<div class="vocab-grid">' + w.phrases.map(x => '<div class="vocab-item"><button class="btn sm ghost" data-say="' + esc(x.en) + '" aria-label="' + esc(t('Read aloud')) + '">' + icon('sound') + '</button><b>' + esc(x.en) + '</b><span class="muted"> — ' + esc(x.uz) + '</span></div>').join('') + '</div>');
    if (w.grammarNotes) h += blk(t('Grammar') + (w.grammar ? ': ' + w.grammar : ''), '<div class="prose-box">' + esc(w.grammarNotes) + '</div>');
    if (w.mnemo && w.mnemo.length) h += blk('Mnemonika: so‘zni rasm bilan eslang', '<div class="stack-sm">' + w.mnemo.map(m => '<div class="prose-box small"><b>' + esc(m[0]) + '</b> ≈ ' + esc(m[1]) + '. ' + esc(m[2]) + '</div>').join('') + '</div>');
    if (w.chain) h += blk('Zanjir hikoya', '<div class="prose-box">' + esc(w.chain).replace(/\*(.+?)\*/g, '<b>$1</b>') + '</div>');
    if (!part) h += goals;
    if (teacher) h += blk(t('Lesson plan'), w.lessonPlan ? '<div class="prose-box">' + esc(w.lessonPlan) + '</div>' : '');
    (w.days || []).forEach(d => {
      h += blk((d.day || '') + (d.title ? ' — ' + d.title : ''), (d.activities || []).map(a => '<div class="act"><div class="row"><b>' + esc(a.title || a.type) + '</b><span class="pill">' + esc(a.type || '') + '</span>' + (a.minutes ? '<span class="tiny muted">' + esc(a.minutes) + ' min</span>' : '') + '</div><div class="prose small" style="margin-top:4px">' + esc(a.content || '') + '</div></div>').join(''));
    });
    if (w.grammarExercise && (w.grammarExercise.items || []).length) h += blk(t('Grammar practice'), '<p class="small muted">' + esc(w.grammarExercise.instructions || '') + '</p>' + qa(w.grammarExercise.items, teacher));
    if (w.vocabularyExercise && (w.vocabularyExercise.items || []).length) h += blk(t('Vocabulary practice'), '<p class="small muted">' + esc(w.vocabularyExercise.instructions || '') + '</p>' + qa(w.vocabularyExercise.items, teacher));
    if (w.reading && w.reading.text) h += blk(t('Reading') + (w.reading.title ? ': ' + w.reading.title : ''), '<div class="prose-box">' + esc(w.reading.text) + '</div>' + qa(w.reading.questions, teacher));
    if (w.listening && w.listening.script) h += blk(t('Listening'), '<button class="btn sm" data-say="' + esc(w.listening.script) + '">' + icon('sound') + esc(t('Play the recording')) + '</button>' + (teacher || opts.showScript ? '<details style="margin-top:8px"><summary class="small">' + esc(t('Show the script')) + '</summary><div class="prose-box small" style="margin-top:6px">' + esc(w.listening.script) + '</div></details>' : '') + '<div style="margin-top:8px">' + qa(w.listening.questions, teacher) + '</div>');
    if (part === 'learn') return h;
    if (part === 'home') h = blk(t('Homework'), w.homework ? '<div class="prose-box">' + esc(w.homework) + '</div>' : '');
    h += blk(t('Speaking'), list(w.speaking));
    if (w.speakingTemplate) h += blk(t('1-minute speech template'), '<div class="prose-box">' + esc(w.speakingTemplate) + '</div>');
    if (w.writing && w.writing.task) h += blk(t('Writing'), '<p>' + esc(w.writing.task) + (w.writing.words ? ' <span class="pill">' + esc(w.writing.words) + ' ' + esc(t('words')) + '</span>' : '') + '</p>');
    if (w.worksheet) h += blk(t('Worksheet'), '<div class="prose-box">' + esc(w.worksheet) + '</div>');
    if (teacher && w.quiz && w.quiz.length) h += blk(t('Weekly quiz'), '<ol style="margin:0;padding-left:20px" class="stack-sm">' + w.quiz.map(q => '<li>' + esc(q.q) + (q.options && q.options.length ? '<div class="tiny muted">' + q.options.map(esc).join(' · ') + '</div>' : '') + ' <span class="pill good">' + esc(q.answer || '') + '</span></li>').join('') + '</ol>');
    if (!part) h += blk(t('Homework'), w.homework ? '<div class="prose-box">' + esc(w.homework) + '</div>' : '');
    if (teacher && w.game && (w.game.items || []).length) h += blk(t('Classroom game'), '<p class="small">' + esc(w.game.type) + ': ' + w.game.items.map(i => esc(i.q)).join(', ') + '</p>');
    if (opts.materials && opts.materials.length) h += blk(t('Materials'), '<div class="stack-sm">' + opts.materials.map(App.materialRow).join('') + '</div>');
    return h;
  };
  App.bindSay = function (el) { $$('[data-say]', el).forEach(b => b.onclick = () => UI.speak(b.dataset.say)); };

  /* ---------- course list ---------- */
  V.courses = async function (el) {
    if (App.params.courseId) return courseDetail(el, App.params.courseId);
    const [all, groups] = await Promise.all([App.call('courses', { archived: true }), App.call('groups')]);
    const courses = all.filter(c => c.status !== 'archived'), gone = all.filter(c => c.status === 'archived');
    const who = (c) => c.path && c.status === 'draft' ? '<span class="pill warn">🔒 Yopiq: faqat siz ko‘rasiz</span>' : c.free ? '<span class="pill good">' + esc(t('Free, open to everyone')) + '</span>' : '<span class="pill">🔒 ' + esc(t('Only for these groups')) + '</span>';
    el.innerHTML = App.head(t('Courses & curriculum'), t('Create a course, then build the semester plan with AI or by hand.'), '<div class="row"><label class="btn">' + icon('down') + esc(t('Load a course file')) + '<input type="file" id="loadCourse" accept=".json,application/json" hidden></label><button class="btn" id="loadA1">' + icon('down') + esc(t('Add the ready A1 course (IUSI)')) + '</button><button class="btn primary" id="newc">' + icon('plus') + esc(t('New course')) + '</button></div>') +
      App.openCourses() + (courses.length ? '<h2 style="margin-bottom:10px">' + esc(t('Your courses')) + '</h2><div class="grid">' + courses.map(c => '<div class="card click stack-sm" data-c="' + c.id + '"><div class="row between"><span class="pill info">' + esc(c.level || '—') + '</span><span class="pill ' + (c.status === 'draft' ? 'warn' : 'good') + '">' + esc(c.status === 'draft' ? t('Draft') : t('Active')) + '</span></div><h3>' + esc(c.name) + '</h3><div>' + who(c) + '</div>' +
        '<p class="small muted">' + esc(t('{n} of {m} weeks planned', { n: c.weekCount, m: c.weeks || 16 })) + '</p><div class="bar"><i style="width:' + Math.min(100, (c.weekCount / (c.weeks || 16)) * 100) + '%"></i></div>' +
        '<p class="tiny muted">' + esc((c.groupIds || []).map(id => App.groupName(groups, id)).join(', ') || t('No groups yet')) + '</p></div>').join('') + '</div>'
        : App.empty(t('No courses yet'), t('A course holds the weekly plan, tasks, grades and materials for one or more groups.'), '<button class="btn primary" id="newc2">' + esc(t('Create a course')) + '</button>')) +
      (gone.length ? '<details style="margin-top:18px"><summary class="small muted">' + esc(t('Removed courses')) + ' (' + gone.length + ')</summary><div class="stack-sm" style="margin-top:8px">' + gone.map(c => '<div class="row"><span>' + esc(c.name) + '</span><button class="btn sm" data-back="' + c.id + '">' + esc(t('Restore')) + '</button></div>').join('') + '</div></details>' : '');
    $$('[data-back]', el).forEach(b => b.onclick = async () => { const c = gone.find(x => x.id === b.dataset.back); await App.call('saveCourse', { id: c.id, name: c.name, status: 'active' }); App.render(); });
    const nc = () => courseModal(null, groups);
    if ($('#loadA1')) $('#loadA1').onclick = async (e) => { const b = e.currentTarget; if (all.some(c => c.name === 'A1 English — IUSI') && !await UI.confirm(t('This puts the IUSI course texts back to the ready template. Texts you changed by hand in weeks 1–16 will be lost. Continue?'), t('Yes, reset'), true)) return; UI.busy(b, async () => { if (!(await App.call('groups')).length) { UI.toast(t('Add your groups first (Groups page), then add the course.')); return; } const r = await App.call('loadA1Course', {}); UI.toast(t('A1 course ready: {w} weeks, {k} tasks, {m} materials.', { w: r.weeks, k: r.tasks, m: r.materials })); App.go('courses', { courseId: r.courseId }); }); };
    if ($('#loadCourse')) $('#loadCourse').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return; const label = e.target.closest('label'); label.style.opacity = .5;
      try {
        let d; try { d = JSON.parse(await f.text()); } catch (x) { throw new Error('Bu kurs fayli emas'); }
        const old = all.find(c => c.key === d.key), had = old ? (await App.call('course', { id: old.id })).weeks : [];
        const say = (a) => { const n = label.lastChild; if (n && n.nodeType === 3) n.nodeValue = a; else label.append(a); };
        for (const l of d.lessons || []) for (const p of l.files || []) { // PDFs travel inside the course file; unchanged ones are not uploaded again
          say(' · Slaydlar: ' + l.n + ' / ' + d.lessons.length); const same = ((had.find(w => w.n === Number(l.n)) || {}).files || []).find(x => x.sig && x.sig === p.sig);
          if (same) p.url = same.url; else { const bin = Uint8Array.from(atob(p.data), ch => ch.charCodeAt(0)); p.url = (await Platform.upload(new File([bin], p.name, { type: 'application/pdf' }))).url; }
          delete p.data;
        }
        const clips = await App.call('voiceClips'), snd = (d.lessons || []).flatMap(l => l.sounds || []); let k = 0; // MP3s: the file name is its fingerprint
        for (const s of snd) {
          say(' · Ovozlar: ' + (++k) + ' / ' + snd.length);
          const own = clips[UI.voiceKey(s.text)], same = Object.values(clips).find(u => u.endsWith('/' + s.name));
          if (same) s.url = same; else if (!own || /-pc\.mp3$/.test(own)) s.url = (await Platform.upload(new File([Uint8Array.from(atob(s.data), ch => ch.charCodeAt(0))], s.name, { type: 'audio/mpeg' }))).url;
          delete s.data;
        }
        const r = await App.call('importCourse', { file: d });
        UI.loadVoices().catch(() => null); UI.toast('Kurs yuklandi: ' + r.lessons + ' dars, ' + r.tasks + ' topshiriq, ' + r.games + ' o‘yin' + (r.status === 'draft' ? '. Hozir faqat siz ko‘rasiz.' : '')); App.go('courses', { courseId: r.courseId });
      } catch (x) { UI.toast(x.message || String(x), 'bad'); label.style.opacity = 1; e.target.value = ''; }
    };
    if ($('#newc')) $('#newc').onclick = nc; if ($('#newc2')) $('#newc2').onclick = nc;
    $$('[data-c]', el).forEach(c => c.onclick = () => App.go('courses', { courseId: c.dataset.c }));
  };

  function courseModal(c, groups) {
    const m = App.meta;
    UI.modal({
      title: c ? t('Edit course') : t('New course'), wide: true,
      body: '<div class="fields"><label class="f wide">' + esc(t('Course name')) + '<input class="i" name="name" value="' + esc(c ? c.name : '') + '" placeholder="General English, Semester 1" required></label>' +
        '<label class="f">' + esc(t('Student level')) + '<select class="i" name="level">' + m.LEVELS.map(l => UI.opt(l, l, c ? c.level : 'A2')).join('') + '</select></label>' +
        '<label class="f">' + esc(t('Number of weeks')) + '<input class="i" type="number" min="1" max="30" name="weeks" value="' + esc(c ? c.weeks : 16) + '"></label>' +
        '<label class="f">' + esc(t('Start date')) + '<input class="i" type="date" name="startDate" value="' + esc(c ? c.startDate || '' : '') + '"></label>' +
        '<label class="f">' + esc(t('Status')) + '<select class="i" name="status">' + UI.opt('active', t('Active (students see it)'), c ? c.status : 'active') + UI.opt('draft', t('Draft (hidden from students)'), c ? c.status : '') + UI.opt('archived', t('Removed (hidden everywhere)'), c ? c.status : '') + '</select></label>' +
        '<div class="f wide">' + esc(t('Groups taking this course')) + '<div class="row" style="margin-top:4px">' + (groups.length ? groups.map(g => '<label class="check"><input type="checkbox" data-gid="' + g.id + '" ' + (c && (c.groupIds || []).includes(g.id) ? 'checked' : '') + '> ' + esc(g.name) + '</label>').join('') : '<span class="muted small">' + esc(t('Create groups first.')) + '</span>') + '</div></div>' +
        '<label class="f wide">' + esc(t('Weekly topics (one per line, optional)')) + '<textarea class="i" name="topics" rows="5" placeholder="Week 1: People and places&#10;Week 2: Daily life">' + esc(c ? c.topics || '' : '') + '</textarea></label>' +
        '<label class="f wide">' + esc(t('Learning objectives')) + '<textarea class="i" name="objectives" rows="3">' + esc(c ? c.objectives || '' : '') + '</textarea></label>' +
        '<label class="f wide">' + esc(t('Required competencies')) + '<textarea class="i" name="competencies" rows="2" placeholder="Speaking about daily life, writing short emails…">' + esc(c ? c.competencies || '' : '') + '</textarea></label>' +
        '<label class="f wide">' + esc(t('Description')) + '<textarea class="i" name="description" rows="2">' + esc(c ? c.description || '' : '') + '</textarea></label></div>',
      buttons: [c ? { label: t('Delete course'), cls: 'danger', onClick: async ({ close }) => { if (!await UI.confirm(t('Delete this course and its weekly plan?'), t('Delete'), true)) return false; await App.call('removeCourse', { id: c.id }); close(); App.go('courses'); } } : null,
        { label: t('Cancel') }, { label: t('Save'), cls: 'primary', onClick: async ({ body }) => {
          const f = UI.form(body); f.weeks = Number(f.weeks) || 16; f.groupIds = $$('[data-gid]', body).filter(x => x.checked).map(x => x.dataset.gid);
          if (c) f.id = c.id; const r = await App.call('saveCourse', f); App.go('courses', { courseId: r.id });
        } }].filter(Boolean)
    });
  }

  /* ---------- course detail ---------- */
  async function courseDetail(el, id) {
    const [{ course: c, weeks }, groups, mats, games, tasks] = await Promise.all([App.call('course', { id }), App.call('groups'), App.call('materials', { courseId: id }), App.call('games', { courseId: id }), App.call('assignments', { courseId: id }).catch(() => [])]);
    const tab = App.params.tab || 'plan';
    el.innerHTML = '<button class="btn ghost sm" id="back" style="margin-bottom:10px">← ' + esc(t('All courses')) + '</button>' +
      App.head(c.name, [c.level, t('{n} weeks', { n: c.weeks || 16 }), (c.groupIds || []).map(g => App.groupName(groups, g)).join(', ')].filter(Boolean).join(' · '),
        '<button class="btn" id="editc">' + icon('edit') + esc(t('Edit course')) + '</button><button class="btn primary ai-btn" id="aib">' + icon('spark') + esc(t('AI curriculum builder')) + '</button>') +
      '<div class="tabs" role="tablist">' + [['plan', t('Semester plan')], ['weights', t('Grading scheme')], ['about', t('About')]].map(x => '<button data-tab="' + x[0] + '" class="' + (tab === x[0] ? 'on' : '') + '">' + esc(x[1]) + '</button>').join('') + '</div><div id="tabc"></div>';
    if (c.path) { const b = document.createElement('button'); b.className = 'btn'; b.innerHTML = icon('star') + 'Natijalar va sertifikat'; $('#editc').before(b); b.onclick = () => pathResults(c); }
    if (c.path) App.call('lessonTimes', { id: c.id }).then(ts => {
      const last = ts[ts.length - 1], n = document.createElement('div'); n.className = 'notice' + (last ? '' : ' warn'); n.style.marginBottom = '14px';
      n.innerHTML = last ? '⏰ <b>Taymer:</b> darslar dushanba, chorshanba, juma kunlari 08:00 da ochiladi. 1-dars: <b>' + esc(App.lessonDate(ts[0])) + '</b>. ' + ts.length + '-dars: <b>' + esc(App.lessonDate(last)) + '</b>. Keyingi dars faqat oldingisining vazifalarini bajarganlarga ochiladi.'
        : '⏰ <b>Taymer kutmoqda:</b> «Edit course» ichida boshlanish sanasini (Start date) tanlang. Sana bo‘lmaguncha birorta dars ochilmaydi.';
      if ($('#tabc')) $('#tabc').before(n);
    }).catch(() => {});
    $('#back').onclick = () => App.go('courses');
    $('#editc').onclick = () => courseModal(c, groups);
    $('#aib').onclick = () => builder(c, weeks);
    $$('[data-tab]', el).forEach(b => b.onclick = () => { App.params.tab = b.dataset.tab; courseDetail(el, id); });
    const tc = $('#tabc');
    if (tab === 'weights') return weightsTab(tc, c);
    if (tab === 'about') {
      tc.innerHTML = '<div class="card stack">' + [[t('Weekly topics'), c.topics], [t('Learning objectives'), c.objectives], [t('Required competencies'), c.competencies], [t('Description'), c.description]].map(x => '<div><h3>' + esc(x[0]) + '</h3><p class="prose muted" style="margin-top:4px">' + esc(x[1] || '—') + '</p></div>').join('') + '</div>';
      return;
    }
    const n = c.weeks || 16;
    const byN = {}; weeks.forEach(w => { byN[w.n] = w; });
    let html = '<div class="row between" style="margin-bottom:12px"><p class="muted small">' + esc(t('Click a week to see it. Generated weeks are drafts until you publish them.')) + '</p><div class="row"><button class="btn sm" id="pubAll">' + icon('eye') + esc(t('Publish all weeks')) + '</button><button class="btn sm" id="expPlan">' + icon('down') + esc(t('Export plan (Excel)')) + '</button></div></div><div class="stack-sm">';
    for (let i = 1; i <= n; i++) {
      const w = byN[i];
      html += '<div class="week" data-wn="' + i + '"><div class="week-head"><div class="week-n ' + (w && w.exam && w.exam !== 'none' ? 'exam' : '') + '">' + i + '</div><div class="grow"><b>' + esc(w ? w.title : t('Week {n} — not planned yet', { n: i })) + '</b>' +
        (w ? '<div class="tiny muted">' + esc([w.grammar, Array.isArray(w.vocabulary) ? w.vocabulary.slice(0, 6).join(', ') : w.vocabulary].filter(Boolean).join(' · ')) + '</div>' : '') + '</div>' +
        (w ? '<span class="pill ' + (w.published ? 'good' : 'warn') + '">' + esc(w.published ? t('Published') : t('Draft')) + '</span>' : '<button class="btn sm" data-add="' + i + '">' + icon('plus') + esc(t('Add')) + '</button>') + '</div></div>';
    }
    tc.innerHTML = html + '</div>';
    $$('[data-add]', tc).forEach(b => b.onclick = (e) => { e.stopPropagation(); weekEditor(c, { courseId: c.id, n: Number(b.dataset.add), title: '' }); });
    $$('.week', tc).forEach(wEl => wEl.querySelector('.week-head').onclick = () => {
      const w = byN[wEl.dataset.wn]; if (!w) return;
      const open = wEl.querySelector('.week-body'); if (open) { open.remove(); return; }
      const body = document.createElement('div'); body.className = 'week-body';
      const wMats = mats.filter(m => Number(m.week) === w.n), wGames = games.filter(g => Number(g.week) === w.n), wTasks = tasks.filter(a => Number(a.week) === w.n);
      const slides = wMats.filter(m => m.type === 'slides'), videos = wMats.filter(m => m.type === 'video' || m.type === 'audio'), others = wMats.filter(m => m.type !== 'slides' && m.type !== 'video' && m.type !== 'audio');
      const big = (attr, id, ic, label, cls) => '<button class="btn lg ' + (cls || '') + '" ' + attr + '="' + id + '">' + icon(ic) + esc(label) + '</button>';
      const staged = c.path || c.free;
      const lesson = staged ? '' : '<div class="blk lesson-panel"><h4>' + esc(t('Teach this lesson')) + '</h4>' +
        (slides.length ? '<div class="row" style="margin-bottom:8px">' + slides.map(m => big('data-open', m.id, 'eye', t('Slides') + (slides.length > 1 ? ': ' + m.title : ''), 'primary')).join('') + '</div>' : '') +
        (wGames.length ? '<div class="tiny muted" style="margin:6px 0 4px">' + esc(t('Classroom games')) + '</div><div class="row" style="margin-bottom:8px">' + wGames.map(g => big('data-play', g.id, 'game', g.title.replace(/^Unit \d+: /, ''))).join('') + '</div>' : '') +
        (videos.length ? '<div class="tiny muted" style="margin:6px 0 4px">' + esc(t('Videos')) + '</div><div class="row" style="margin-bottom:8px">' + videos.map(m => big('data-open', m.id, 'play', m.title)).join('') + '</div>' : '') +
        (others.length ? '<div class="row" style="margin-bottom:8px">' + others.map(m => big('data-open', m.id, 'link', m.title)).join('') + '</div>' : '') +
        (wTasks.length ? '<div class="tiny muted" style="margin:6px 0 4px">' + esc(t('Tasks for students')) + '</div><div class="row">' + wTasks.map(a => '<button class="btn sm" data-tasks>' + icon('task') + esc(a.title) + '</button>').join('') + '</div>' : '') +
        '</div>';
      body.innerHTML = lesson + '<details style="margin:6px 0 10px"><summary class="small muted">' + esc(t('Settings (edit, publish, PDF)')) + '</summary>' + '<div class="row"><button class="btn sm primary" data-pub>' + icon('eye') + esc(w.published ? t('Unpublish') : t('Publish to students')) + '</button><button class="btn sm" data-edit>' + icon('edit') + esc(t('Edit')) + '</button>' +
        '<button class="btn sm" data-items>' + icon('task') + esc(t('Create tasks & game from this week')) + '</button><button class="btn sm ai-btn" data-regen>' + icon('spark') + esc(t('Regenerate with AI')) + '</button><button class="btn sm" data-doc>' + icon('down') + esc(t('Download (PDF)')) + '</button><button class="btn sm ghost danger" data-del>' + icon('trash') + '</button></div>' + '</details>' +
        (staged ? App.lessonHtml(w, { teacher: true, tasks: wTasks, games: wGames }) : App.renderWeek(w, { teacher: true, materials: mats.filter(m => Number(m.week) === w.n) }));
      wEl.appendChild(body); App.bindSay(body); App.bindDecks(body); App.bindMaterials(body, mats);
      $$('[data-play]', body).forEach(b => b.onclick = () => App.go('play', { gameId: b.dataset.play }));
      $$('[data-tasks]', body).forEach(b => b.onclick = () => App.go('tasks', { courseId: c.id }));
      body.querySelector('[data-pub]').onclick = (e) => UI.busy(e.currentTarget, async () => { await App.call('publishWeek', { id: w.id, published: !w.published }); courseDetail(el, id); });
      body.querySelector('[data-edit]').onclick = () => weekEditor(c, w);
      body.querySelector('[data-regen]').onclick = (e) => { if (App.aiOff()) return; UI.busy(e.currentTarget, async () => { await App.call('aiWeek', { courseId: c.id, outline: { n: w.n, title: w.title, grammar: w.grammar, vocabulary: Array.isArray(w.vocabulary) ? w.vocabulary.join(', ') : w.vocabulary, exam: w.exam } }); UI.toast(t('Week regenerated')); courseDetail(el, id); }, t('AI is writing…')); };
      body.querySelector('[data-items]').onclick = () => itemsModal(w, () => courseDetail(el, id));
      body.querySelector('[data-doc]').onclick = (e) => UI.busy(e.currentTarget, () => weekPdf(c, w));
      body.querySelector('[data-del]').onclick = async () => { if (!await UI.confirm(t('Delete week {n}?', { n: w.n }), t('Delete'), true)) return; await App.call('removeWeek', { id: w.id }); courseDetail(el, id); };
    });
    $('#pubAll').onclick = (e) => UI.busy(e.currentTarget, async () => { for (const w of weeks) if (!w.published) await App.call('publishWeek', { id: w.id, published: true }); UI.toast(t('All weeks published')); courseDetail(el, id); });
    $('#expPlan').onclick = (e) => UI.busy(e.currentTarget, () => UI.exportExcel('Plan_' + c.name, [{ name: 'Plan', rows: [[t('Week'), t('Title'), t('Grammar'), t('Vocabulary'), t('Objectives'), t('Homework'), t('Exam')]].concat(weeks.map(w => [w.n, w.title, w.grammar || '', Array.isArray(w.vocabulary) ? w.vocabulary.join(', ') : (w.vocabulary || ''), Array.isArray(w.objectives) ? w.objectives.join('; ') : (w.objectives || ''), w.homework || '', w.exam || ''])) }]));
  }

  // Paid course: totals of all students, the winner and the certificates.
  async function pathResults(c) {
    const list = await App.call('pathResults', { id: c.id }), n = (v) => v == null ? '–' : UI.n1(v), over = list.length > 0 && list.some(x => x.final != null);
    const m = UI.modal({ title: 'Natijalar: ' + c.name, wide: true, body: '<p class="small muted">Jami 100 ball: joriy 50 (dars vazifalari) + oraliq imtihon 20 + yakuniy imtihon 30. Sertifikat: 70 balldan va ikkala imtihon topshirilgan bo‘lsa. Tekshirilmagan vazifa to‘liq ball bilan turadi, siz baho qo‘ysangiz o‘zgaradi.</p>' +
      (list.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>O‘quvchi</th><th class="n">Joriy</th><th class="n">Oraliq</th><th class="n">Yakuniy</th><th class="n">Jami</th><th>Sertifikat</th></tr></thead><tbody>' + list.map((x, i) => '<tr><td><b>' + (over && i === 0 && x.total > 0 ? '🏆 ' : '') + esc(x.name) + '</b></td><td class="n num">' + n(x.lessons) + '</td><td class="n num">' + n(x.midterm) + '</td><td class="n num">' + n(x.final) + '</td><td class="n num"><b>' + n(x.total) + '</b></td><td>' + (x.passed ? '<button class="btn sm primary" data-cert="' + x.id + '">Sertifikat</button>' : x.finished ? '<span class="pill bad">Ball yetmadi</span>' : '<span class="pill">Kurs davom etmoqda</span>') + '</td></tr>').join('') + '</tbody></table></div>' : App.empty('Hali o‘quvchi yo‘q', 'O‘quvchilarni «' + c.name + '» guruhiga qo‘shing.')), buttons: [{ label: t('Close') }] });
    $$('[data-cert]', m.body).forEach(b => b.onclick = () => certificate(c, list.find(x => x.id === b.dataset.cert)));
  }
  function certificate(c, x) {
    const w = window.open('', '_blank'); if (!w) { UI.toast('Brauzer yangi oynani to‘sdi. Ruxsat bering.', 'bad'); return; }
    w.document.write('<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Certificate ' + esc(x.name) + '</title><style>@page{size:A4 landscape;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Georgia,serif;color:#132347}.c{width:297mm;height:209mm;padding:22mm 26mm;display:flex;flex-direction:column;justify-content:space-between;text-align:center;background:#fff;border:10mm solid #1d4b87}h1{font-size:46pt;margin:0;letter-spacing:2px;color:#1d4b87}h2{font-size:36pt;margin:8mm 0 4mm}p{font-size:15pt;margin:2mm 0}.f{display:flex;justify-content:space-between;font-size:13pt;text-align:left}.f b{display:block;font-size:15pt}@media print{.np{display:none}}.np{position:fixed;top:12px;right:12px;font:16px sans-serif;padding:10px 18px}</style></head><body><button class="np" onclick="print()">Chop etish / PDF</button><div class="c"><div><p style="letter-spacing:3px">JULIA POLYGLOT</p><h1>CERTIFICATE</h1><p>of course completion</p></div><div><p>This is to certify that</p><h2>' + esc(x.name) + '</h2><p>has completed the online English course <b>' + esc(c.name) + '</b> (' + esc(String(c.weeks)) + ' lessons)</p><p>with a total score of <b>' + UI.n1(x.total) + ' / 100</b></p></div><div class="f"><span><b>' + UI.fmtDate(UI.today()) + '</b>Date</span><span style="text-align:right"><b>Zulayho Ashurova</b>Course author and teacher</span></div></div></body></html>'); w.document.close();
  }

  function weekPdf(c, w) {
    const rows = [];
    const add = (k, v) => { if (v) rows.push([k, v]); };
    add(t('Grammar'), w.grammar); add(t('Vocabulary'), Array.isArray(w.vocabulary) ? w.vocabulary.join(', ') : w.vocabulary);
    add(t('Objectives'), Array.isArray(w.objectives) ? w.objectives.join('\n') : w.objectives); add(t('Lesson plan'), w.lessonPlan);
    (w.days || []).forEach(d => (d.activities || []).forEach(a => add((d.day || '') + ' · ' + (a.title || a.type), (a.minutes ? a.minutes + ' min. ' : '') + (a.content || ''))));
    if (w.grammarExercise) add(t('Grammar practice'), (w.grammarExercise.items || []).map((i, k) => (k + 1) + '. ' + i.q + '  [' + i.answer + ']').join('\n'));
    if (w.vocabularyExercise) add(t('Vocabulary practice'), (w.vocabularyExercise.items || []).map((i, k) => (k + 1) + '. ' + i.q + '  [' + i.answer + ']').join('\n'));
    if (w.reading) add(t('Reading'), (w.reading.title || '') + '\n' + (w.reading.text || '') + '\n' + (w.reading.questions || []).map((i, k) => (k + 1) + '. ' + i.q + '  [' + i.answer + ']').join('\n'));
    if (w.listening) add(t('Listening'), (w.listening.script || '') + '\n' + (w.listening.questions || []).map((i, k) => (k + 1) + '. ' + i.q + '  [' + i.answer + ']').join('\n'));
    add(t('Speaking'), (w.speaking || []).join('\n')); if (w.writing) add(t('Writing'), w.writing.task);
    add(t('Worksheet'), w.worksheet); add(t('Weekly quiz'), (w.quiz || []).map((q, k) => (k + 1) + '. ' + q.q + (q.options ? '  (' + q.options.join(' / ') + ')' : '') + '  [' + q.answer + ']').join('\n'));
    add(t('Homework'), w.homework);
    return UI.exportPdf('Week' + w.n + '_' + c.name, t('Week {n}', { n: w.n }) + ': ' + w.title, c.name + ' · ' + (c.level || ''), [{ head: [t('Part'), t('Content')], body: rows }]);
  }

  function itemsModal(w, done) {
    UI.modal({
      title: t('Create tasks & game from week {n}', { n: w.n }),
      body: '<p class="muted small">' + esc(t('These become real tasks students can complete online. They start as drafts so you can check them first.')) + '</p>' +
        '<label class="check"><input type="checkbox" name="quiz" checked> ' + esc(w.exam === 'midterm' ? t('Midterm exam') : w.exam === 'final' ? t('Final exam') : t('Weekly quiz')) + ' (' + ((w.quiz || []).length) + ')</label>' +
        '<label class="check"><input type="checkbox" name="exercises" checked> ' + esc(t('Grammar, vocabulary and reading exercises')) + '</label>' +
        '<label class="check"><input type="checkbox" name="homework" checked> ' + esc(t('Homework (writing)')) + '</label>' +
        '<label class="check"><input type="checkbox" name="game" checked> ' + esc(t('Classroom game')) + '</label>',
      buttons: [{ label: t('Cancel') }, { label: t('Create'), cls: 'primary', onClick: async ({ body }) => { const f = UI.form(body); f.weekId = w.id; const r = await App.call('weekToItems', f); UI.toast(t('{n} items created as drafts in Tasks and Games', { n: r.length })); if (done) done(); } }]
    });
  }

  /* ---------- grading weights ---------- */
  function weightsTab(tc, c) {
    const m = App.meta; const w = Object.assign({}, m.DEFAULT_WEIGHTS, c.weights || {});
    tc.innerHTML = '<div class="card stack" style="max-width:640px"><div><h2>' + esc(t('Grading scheme (100 points)')) + '</h2><p class="muted small">' + esc(t('Set how many points each part is worth (up to 100 in total). A part you have not decided yet, such as the final, can stay 0. Grades are calculated automatically.')) + '</p></div>' +
      '<div class="stack-sm">' + m.CATEGORIES.map(k => '<div class="row"><label class="grow" for="w_' + k + '">' + esc(App.catLabel(k)) + '</label><input class="i num" style="width:90px;text-align:right" type="number" min="0" max="100" id="w_' + k + '" data-w="' + k + '" value="' + esc(w[k]) + '"></div>').join('') + '</div>' +
      '<div class="row between"><b>' + esc(t('Total')) + ': <span id="wsum" class="num"></span></b><button class="btn primary" id="wsave">' + esc(t('Save scheme')) + '</button></div>' +
      '<p class="tiny muted">' + esc(t('Scale: 86–100 = A (5), 71–85 = B (4), 56–70 = C (3), below 56 = F (2).')) + '</p></div>';
    const sum = () => { const s = $$('[data-w]', tc).reduce((a, i) => a + (Number(i.value) || 0), 0); $('#wsum').textContent = s + ' / 100'; $('#wsum').style.color = s > 0 && s <= 100 ? 'var(--good)' : 'var(--bad)'; };
    $$('[data-w]', tc).forEach(i => i.oninput = sum); sum();
    $('#wsave').onclick = (e) => UI.busy(e.currentTarget, async () => { const weights = {}; $$('[data-w]', tc).forEach(i => { weights[i.dataset.w] = Number(i.value) || 0; }); await App.call('saveCourse', { id: c.id, name: c.name, weights }); UI.toast(t('Grading scheme saved')); });
  }

  /* ---------- AI curriculum builder ---------- */
  function builder(c, weeks) {
    if (App.aiOff()) return;
    const box = UI.modal({
      title: t('AI curriculum builder'), wide: true, sticky: true,
      body: '<p class="muted small">' + esc(t('Step 1: AI drafts the outline of all weeks. Step 2: you check and edit it. Step 3: AI writes full materials for each week (lesson plans, exercises, reading, listening, speaking, writing, worksheet, quiz, homework, game). Everything stays editable and unpublished until you publish it.')) + '</p>' +
        '<div class="fields"><label class="f">' + esc(t('Course name')) + '<input class="i" name="name" value="' + esc(c.name) + '"></label>' +
        '<label class="f">' + esc(t('Student level')) + '<select class="i" name="level">' + App.meta.LEVELS.map(l => UI.opt(l, l, c.level || 'A2')).join('') + '</select></label>' +
        '<label class="f">' + esc(t('Number of weeks')) + '<input class="i" type="number" name="weeks" min="1" max="30" value="' + esc(c.weeks || 16) + '"></label>' +
        '<label class="f wide">' + esc(t('Weekly topics')) + '<textarea class="i" name="topics" rows="4">' + esc(c.topics || '') + '</textarea></label>' +
        '<label class="f wide">' + esc(t('Learning objectives')) + '<textarea class="i" name="objectives" rows="2">' + esc(c.objectives || '') + '</textarea></label>' +
        '<label class="f wide">' + esc(t('Required competencies')) + '<textarea class="i" name="competencies" rows="2">' + esc(c.competencies || '') + '</textarea></label></div>' +
        '<div class="row"><button class="btn primary" id="mkOutline">' + icon('spark') + esc(t('1. Draft the outline')) + '</button></div><div id="outline"></div>'
    });
    const body = box.body;
    $('#mkOutline', body).onclick = (e) => UI.busy(e.currentTarget, async () => {
      const f = UI.form(body);
      await App.call('saveCourse', { id: c.id, name: f.name, level: f.level, weeks: Number(f.weeks), topics: f.topics, objectives: f.objectives, competencies: f.competencies });
      Object.assign(c, f, { weeks: Number(f.weeks) });
      const outline = await App.call('aiOutline', f);
      showOutline(outline);
    }, t('AI is planning the semester…'));
    function showOutline(outline) {
      const done = new Set(weeks.map(w => w.n));
      $('#outline', body).innerHTML = '<h3 style="margin-top:6px">' + esc(t('2. Check and edit the outline')) + '</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>' + esc(t('Title')) + '</th><th>' + esc(t('Grammar')) + '</th><th>' + esc(t('Vocabulary')) + '</th><th>' + esc(t('Exam')) + '</th><th class="c">' + esc(t('Write')) + '</th></tr></thead><tbody>' +
        outline.map((o, i) => '<tr data-o="' + i + '"><td class="num">' + esc(o.n) + '</td><td><input class="i" data-k="title" value="' + esc(o.title) + '"></td><td><input class="i" data-k="grammar" value="' + esc(o.grammar) + '"></td><td><input class="i" data-k="vocabulary" value="' + esc(o.vocabulary) + '"></td><td><select class="i" data-k="exam">' + ['none', 'midterm', 'final'].map(x => UI.opt(x, x === 'none' ? '—' : t(x === 'midterm' ? 'Midterm exam' : 'Final exam'), o.exam)).join('') + '</select></td><td class="c"><input type="checkbox" data-pick ' + (done.has(Number(o.n)) ? '' : 'checked') + ' aria-label="' + esc(t('Write week {n}', { n: o.n })) + '"></td></tr>').join('') + '</tbody></table></div>' +
        '<p class="tiny muted">' + esc(t('Weeks that already exist are unticked so your edits are kept. Tick them to rewrite.')) + '</p>' +
        '<div class="row"><button class="btn primary" id="mkWeeks">' + icon('spark') + esc(t('3. Write the full materials for ticked weeks')) + '</button><span id="prog" class="small muted"></span></div>';
      $('#mkWeeks', body).onclick = async (e) => {
        const btn = e.currentTarget; btn.disabled = true;
        const rows = $$('tr[data-o]', body).filter(r => r.querySelector('[data-pick]').checked);
        let ok = 0;
        for (let k = 0; k < rows.length; k++) {
          const r = rows[k]; const o = Object.assign({}, outline[Number(r.dataset.o)]);
          $$('[data-k]', r).forEach(i => { o[i.dataset.k] = i.value; });
          $('#prog', body).innerHTML = '<span class="spinner"></span> ' + esc(t('Writing week {n} ({k} of {m})…', { n: o.n, k: k + 1, m: rows.length }));
          try { await App.call('aiWeek', { courseId: c.id, outline: o }); ok++; r.querySelector('[data-pick]').checked = false; r.style.opacity = '.55'; }
          catch (er) { UI.toast(t('Week {n}: {e}', { n: o.n, e: er.message }), true); }
        }
        $('#prog', body).textContent = t('{n} weeks written. Close this window to review them.', { n: ok });
        btn.disabled = false;
        box.el.querySelector('[data-x]').addEventListener('click', () => App.go('courses', { courseId: c.id }), { once: true });
      };
    }
  }

  /* ---------- week editor (plain form, no code) ---------- */
  function weekEditor(c, w) {
    const qaLines = (items) => (items || []).map(i => i.q + ' | ' + (i.answer || '')).join('\n');
    const quizLines = (items) => (items || []).map(q => q.q + ' | ' + (q.options || []).join('; ') + ' | ' + (q.answer || '')).join('\n');
    const parseQa = (s) => UI.lines(s).map(l => { const p = l.split('|'); return { q: p[0].trim(), answer: (p[1] || '').trim() }; });
    const days = (w.days && w.days.length ? w.days : [{ day: 'Lesson 1', title: '', activities: [] }, { day: 'Lesson 2', title: '', activities: [] }]);
    const actText = (d) => (d.activities || []).map(a => '## ' + (a.type || 'activity') + ' | ' + (a.title || '') + ' | ' + (a.minutes || '') + '\n' + (a.content || '')).join('\n\n');
    const parseActs = (s) => String(s || '').split(/\n(?=## )/).map(b => b.trim()).filter(Boolean).map(b => { const lines = b.split('\n'); const head = lines[0].replace(/^##\s*/, '').split('|'); return { type: (head[0] || '').trim(), title: (head[1] || '').trim(), minutes: Number((head[2] || '').trim()) || '', content: lines.slice(1).join('\n').trim() }; });
    const ta = (name, label, val, rows, hint) => '<label class="f wide">' + esc(label) + (hint ? '<span class="tiny faint">' + esc(hint) + '</span>' : '') + '<textarea class="i" name="' + name + '" rows="' + (rows || 3) + '">' + esc(val || '') + '</textarea></label>';
    UI.modal({
      title: t('Week {n}', { n: w.n }) + (w.title ? ': ' + w.title : ''), wide: true, sticky: true,
      body: '<div class="fields"><label class="f wide">' + esc(t('Title')) + '<input class="i" name="title" value="' + esc(w.title || '') + '"></label>' +
        '<label class="f">' + esc(t('Grammar')) + '<input class="i" name="grammar" value="' + esc(w.grammar || '') + '"></label>' +
        '<label class="f">' + esc(t('Exam')) + '<select class="i" name="exam">' + ['none', 'midterm', 'final'].map(x => UI.opt(x, x === 'none' ? '—' : t(x === 'midterm' ? 'Midterm exam' : 'Final exam'), w.exam || 'none')).join('') + '</select></label>' +
        '<label class="f wide">' + esc(t('Vocabulary (comma separated)')) + '<input class="i" name="vocabulary" value="' + esc(Array.isArray(w.vocabulary) ? w.vocabulary.join(', ') : (w.vocabulary || '')) + '"></label>' +
        ta('objectives', t('Objectives (one per line)'), Array.isArray(w.objectives) ? w.objectives.join('\n') : w.objectives, 3) +
        ta('lessonPlan', t('Lesson plan (teacher only)'), w.lessonPlan, 6) +
        days.map((d, i) => ta('day' + i, (d.day || ('Lesson ' + (i + 1))) + ' — ' + t('activities'), actText(d), 8, t('Start each activity with: ## type | title | minutes'))).join('') +
        ta('grammarEx', t('Grammar practice (question | answer)'), qaLines(w.grammarExercise && w.grammarExercise.items), 5) +
        ta('vocabEx', t('Vocabulary practice (question | answer)'), qaLines(w.vocabularyExercise && w.vocabularyExercise.items), 5) +
        '<label class="f wide">' + esc(t('Reading title')) + '<input class="i" name="readingTitle" value="' + esc((w.reading || {}).title || '') + '"></label>' +
        ta('readingText', t('Reading text'), (w.reading || {}).text, 6) + ta('readingQ', t('Reading questions (question | answer)'), qaLines((w.reading || {}).questions), 4) +
        ta('listeningScript', t('Listening script (read aloud by the computer)'), (w.listening || {}).script, 5) + ta('listeningQ', t('Listening questions (question | answer)'), qaLines((w.listening || {}).questions), 4) +
        ta('speaking', t('Speaking prompts (one per line)'), (w.speaking || []).join('\n'), 3) + ta('writing', t('Writing task'), (w.writing || {}).task, 2) +
        ta('worksheet', t('Worksheet'), w.worksheet, 6) + ta('quiz', t('Quiz (question | option; option; option | answer)'), quizLines(w.quiz), 6) +
        ta('homework', t('Homework'), w.homework, 3) +
        ta('game', t('Game items (word | definition)'), ((w.game || {}).items || []).map(i => i.q + ' | ' + (i.a || '')).join('\n'), 4) + '</div>',
      buttons: [{ label: t('Cancel') }, { label: t('Save week'), cls: 'primary', onClick: async ({ body }) => {
        const f = UI.form(body);
        const nw = Object.assign({}, w, {
          title: f.title, grammar: f.grammar, exam: f.exam, vocabulary: f.vocabulary.split(',').map(x => x.trim()).filter(Boolean), objectives: UI.lines(f.objectives), lessonPlan: f.lessonPlan,
          days: days.map((d, i) => Object.assign({}, d, { activities: parseActs(f['day' + i]) })),
          grammarExercise: Object.assign({}, w.grammarExercise || {}, { items: parseQa(f.grammarEx) }), vocabularyExercise: Object.assign({}, w.vocabularyExercise || {}, { items: parseQa(f.vocabEx) }),
          reading: { title: f.readingTitle, text: f.readingText, questions: parseQa(f.readingQ) }, listening: { script: f.listeningScript, questions: parseQa(f.listeningQ) },
          speaking: UI.lines(f.speaking), writing: Object.assign({}, w.writing || {}, { task: f.writing }), worksheet: f.worksheet,
          quiz: UI.lines(f.quiz).map(l => { const p = l.split('|'); return { type: 'mcq', q: (p[0] || '').trim(), options: (p[1] || '').split(';').map(x => x.trim()).filter(Boolean), answer: (p[2] || '').trim() }; }),
          homework: f.homework, game: { type: (w.game || {}).type || 'matching', items: UI.lines(f.game).map(l => { const p = l.split('|'); return { q: p[0].trim(), a: (p[1] || '').trim() }; }) }
        });
        await App.call('saveWeek', nw); UI.toast(t('Week saved')); App.go('courses', { courseId: c.id });
      } }]
    });
  }
})();
