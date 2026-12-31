/* Student screens: home, courses & weeks, tasks (online exercises), grades, AI tutor, profile. */
(function () {
  'use strict';
  const { esc, icon, $, $$ } = UI;
  const V = App.views;

  /* Motivation: a short line that depends on how far the student is in Units 1–13. */
  function cheerLine(u) {
    if (!u || !u.total) return t('Keep going — every task makes your English stronger!');
    const left = u.total - u.done;
    if (left <= 0) return t('All {n} units are done! Now get ready for the final test. 🏆', { n: u.total });
    if (left <= 3) return t('Only {n} more units — you are almost there! Don’t stop now! 💪', { n: left });
    if (u.done >= u.total / 2) return t('More than half is done! A little more is left — keep going to the next step! 🚀');
    return t('A little more is left — go on to the next step and don’t stop trying! 🚀');
  }
  App.cheerLine = cheerLine;
  function celebrate(r) {
    const p = r.progress || {}; const u = p.units;
    const graded = r.status === 'graded' && r.score != null && r.max;
    const pct = graded ? r.score / r.max : null;
    const title = pct == null ? t('Well done!') : pct >= 0.86 ? t('Excellent! Well done!') : pct >= 0.56 ? t('Well done!') : t('Good try!');
    const emoji = pct == null ? '🎉' : pct >= 0.86 ? '🏆' : pct >= 0.56 ? '🎉' : '💪';
    const lines = [];
    if (pct == null) lines.push(t('Handed in. Your teacher will check it.'));
    else if (pct < 0.56) lines.push(t('Every attempt makes you stronger. Look at your mistakes and try again!'));
    if (p.practice && graded) lines.push(r.score >= r.max ? t('You solved all {m} questions! You get the full points. 🌟', { m: r.max }) : t('Solve all {m} questions correctly to get the full points. You can try again!', { m: r.max }));
    if (u && u.total) lines.push(t('Units finished: {d} of {n}', { d: u.done, n: u.total }) + (u.next ? ' · ' + t('Next step: Unit {u}', { u: u.next }) : ''));
    if (p.joriy && p.joriy.max) lines.push(t('Joriy') + ': ' + UI.n1(p.joriy.got) + ' / ' + p.joriy.max);
    UI.celebrate({ emoji, title, score: graded ? t('Your score: {s} / {m}', { s: UI.n1(r.score), m: r.max }) : '', bar: u && u.total ? u.done / u.total * 100 : null, lines, cheer: cheerLine(u), fireworks: pct == null || pct >= 0.4 });
  }

  V.home = async function (el) {
    if (App.isFree()) { // free sign-ups: the lesson path (public/path.js)
      try { if (!localStorage.getItem('irmm.lang')) { UI.setLang('uz'); return App.render(); } } catch (e) { /* storage blocked */ }
      if (await App.freeHome(el)) { if (window.Tour && Tour.shouldAutoStart()) setTimeout(() => Tour.start(), 400); return; }
    }
    const d = await App.call('dashboard');
    el.innerHTML = App.head(t('Hello, {name}!', { name: App.me.name.split(' ').slice(-1)[0] }), (App.me.group ? App.me.group.name + ' · ' : '') + UI.fmtDate(new Date())) +
      '<div class="kpis">' + App.kpi(t('Tasks to do'), d.todo.length, t('{n} of {m} done', { n: d.done, m: d.total })) + App.kpi(t('Attendance'), UI.pct(d.attendance.pct), t('{p} present · {a} absent', { p: d.attendance.P, a: d.attendance.A })) +
      d.grades.map(g => App.kpi(g.course, UI.n1(g.g.final) + ' / ' + (g.g.total || 100), g.g.letter + ' · ' + t('Joriy') + ' ' + UI.n1(g.g.parts.joriy.got) + '/' + g.g.parts.joriy.max + (g.g.parts.midterm.max ? ' · Midterm ' + UI.n1(g.g.parts.midterm.got) + '/' + g.g.parts.midterm.max : '') + (g.g.parts.final.max ? ' · Final ' + UI.n1(g.g.parts.final.got) + '/' + g.g.parts.final.max : ''))).join('') + '</div>' +
      d.grades.filter(g => g.g.units && g.g.units.total).map(g => '<div class="card progress-card" style="margin-top:16px"><div class="row between"><h2>' + esc(t('My progress')) + ' — ' + esc(g.course) + '</h2><b>' + esc(t('Units finished: {d} of {n}', { d: g.g.units.done, n: g.g.units.total })) + '</b></div>' +
        '<div class="celebrate-bar"><i style="width:' + Math.max(3, g.g.units.done / g.g.units.total * 100) + '%"></i></div>' +
        '<p class="small">' + esc(t('Joriy') + ': ' + UI.n1(g.g.parts.joriy.got) + ' / ' + g.g.parts.joriy.max) + (g.g.units.next ? ' · ' + esc(t('Next step: Unit {u}', { u: g.g.units.next })) : '') + '</p>' +
        '<p class="small" style="font-weight:600;color:var(--brand)">' + esc(cheerLine(g.g.units)) + '</p></div>').join('') +
      '<div class="grid-2" style="margin-top:16px"><div class="card"><div class="row between"><h2>' + esc(t('To do')) + '</h2><button class="btn sm" data-go="mytasks">' + esc(t('All tasks')) + '</button></div>' +
      (d.todo.length ? '<div class="stack-sm" style="margin-top:10px">' + d.todo.map(a => '<button class="card click" style="text-align:left;padding:12px" data-task="' + a.id + '"><div class="row between"><b>' + esc(a.title) + '</b><span class="pill info">' + esc(App.catLabel(a.category)) + '</span></div><div class="tiny muted">' + esc(a.due ? t('Due {d}', { d: UI.fmtDate(a.due) }) : t('No deadline')) + '</div></button>').join('') + '</div>' : '<p class="muted small" style="margin-top:10px">' + esc(t('All done. Well done!')) + '</p>') + '</div>' +
      '<div class="card"><h2>' + esc(t('My courses')) + '</h2><div class="stack-sm" style="margin-top:10px">' + (d.courses.length ? d.courses.map(c => '<button class="btn" style="justify-content:flex-start" data-course="' + c.id + '">' + icon('book') + esc(c.name) + '</button>').join('') : '<p class="muted small">' + esc(t('You are not in a course yet.')) + '</p>') + '</div>' +
      '<div class="row" style="margin-top:14px"><button class="btn" data-go="games">' + icon('game') + esc(t('Play a game')) + '</button><button class="btn" data-go="tutor">' + icon('spark') + esc(t('Ask the AI tutor')) + '</button></div></div></div>';
    $$('[data-go]', el).forEach(b => b.onclick = () => App.go(b.dataset.go));
    $$('[data-task]', el).forEach(b => b.onclick = () => App.go('dotask', { id: b.dataset.task }));
    $$('[data-course]', el).forEach(b => b.onclick = () => App.go('mycourses', { courseId: b.dataset.course }));
  };
  V.mycourses = async function (el) {
    if (App.isPaid() && !App.path) App.path = await App.call('freePath');
    const courses = await App.call('courses');
    if (!courses.length) { el.innerHTML = App.head(t('My courses')) + App.empty(t('You are not in a course yet.')); return; }
    const cid = App.params.courseId && courses.some(c => c.id === App.params.courseId) ? App.params.courseId : courses[0].id;
    const [{ course: c, weeks }, mats, tasks, games] = await Promise.all([App.call('course', { id: cid }), App.call('materials', { courseId: cid }), App.call('assignments', { courseId: cid }), App.call('games', { courseId: cid })]);
    el.innerHTML = App.head(c.name, [c.level, c.description].filter(Boolean).join(' · ')) +
      (courses.length > 1 ? '<div class="row" style="margin-bottom:12px"><label class="f">' + esc(t('Course')) + App.courseSelect(courses, cid) + '</label></div>' : '') +
      (weeks.length ? '<div class="stack-sm">' + weeks.map(w => w.locked ? '<div class="week"><div class="week-head" style="cursor:default"><div class="week-n">🔒</div><div class="grow"><b>' + esc(w.title) + '</b><div class="tiny muted">' + esc(App.lockText(w)) + '</div></div></div></div>' : '<div class="week" data-w="' + w.id + '"><div class="week-head"><div class="week-n ' + (w.exam && w.exam !== 'none' ? 'exam' : '') + '">' + w.n + '</div><div class="grow"><b>' + esc(w.title) + '</b><div class="tiny muted">' + esc(w.grammar || '') + '</div></div>' +
        '<span class="tiny muted">' + esc(t('{n} tasks', { n: tasks.filter(a => Number(a.week) === w.n).length })) + '</span></div></div>').join('') + '</div>'
        : App.empty(t('No weeks published yet'), t('Your teacher will publish the weekly lessons here.')));
    if ($('[name=courseId]', el)) $('[name=courseId]', el).onchange = (e) => App.go('mycourses', { courseId: e.target.value });
    const goWeek = App.params.week; if (goWeek) setTimeout(() => { const w = weeks.find(x => x.n === goWeek && !x.locked), h = w && $('.week[data-w="' + w.id + '"] .week-head', el); if (h && !h.parentNode.querySelector('.week-body')) { h.click(); h.scrollIntoView({ block: 'start' }); } }, 60);
    $$('.week[data-w]', el).forEach(wEl => wEl.querySelector('.week-head').onclick = () => {
      const open = wEl.querySelector('.week-body'); if (open) { open.remove(); return; }
      const w = weeks.find(x => x.id === wEl.dataset.w);
      const wt = tasks.filter(a => Number(a.week) === w.n); const wg = games.filter(g => Number(g.week) === w.n);
      const body = document.createElement('div'); body.className = 'week-body';
      body.innerHTML = App.isFree() ? App.lessonHtml(w, { tasks: wt, games: wg, video: App.freeVideoHtml(w.n) }) : (wt.length || wg.length ? '<div class="blk"><h4>' + esc(t('This week\'s tasks')) + '</h4><div class="row">' + wt.map(a => '<button class="btn sm ' + (a.mySubmission ? '' : 'primary') + '" data-task="' + a.id + '">' + icon(a.mySubmission ? 'check' : 'task') + esc(a.title) + '</button>').join('') + wg.map(g => '<button class="btn sm" data-play="' + g.id + '">' + icon('game') + esc(g.title) + '</button>').join('') + '</div></div>' : '') +
        App.renderWeek(w, { materials: mats.filter(m => Number(m.week) === w.n) });
      wEl.appendChild(body); App.bindSay(body); App.bindMaterials(body, mats); App.bindDecks(body);
      App.bindFreeVideos(body);
      App.bindTopic(body);
      $$('[data-task]', body).forEach(b => b.onclick = () => App.go('dotask', { id: b.dataset.task }));
      $$('[data-play]', body).forEach(b => b.onclick = () => App.go('play', { gameId: b.dataset.play }));
    });
  };

  V.mytasks = async function (el) {
    const list = await App.call('assignments');
    const todo = list.filter(a => !a.mySubmission), done = list.filter(a => a.mySubmission);
    const row = (a) => '<tr class="click" data-task="' + a.id + '"><td><b>' + esc(a.title) + '</b><div class="tiny muted">' + esc(App.catLabel(a.category)) + (a.week ? ' · ' + esc(t('Week {n}', { n: a.week })) : '') + '</div></td><td class="hide-sm num">' + esc(a.due ? UI.fmtDate(a.due) : '—') + '</td><td class="n">' +
      (a.mySubmission ? (a.mySubmission.status === 'graded' ? '<span class="pill good num">' + UI.n1(a.mySubmission.score) + ' / ' + a.mySubmission.max + '</span>' : '<span class="pill warn">' + esc(t('Waiting for the teacher')) + '</span>') : (a.due && a.due < UI.today() ? '<span class="pill bad">' + esc(t('Overdue')) + '</span>' : '<span class="pill info">' + esc(t('To do')) + '</span>')) + '</td></tr>';
    el.innerHTML = App.head(t('My tasks'), t('Daily tasks, homework, quizzes and exams.')) +
      (list.length ? '<h2 style="margin-bottom:8px">' + esc(t('To do')) + ' (' + todo.length + ')</h2>' + (todo.length ? '<div class="tbl-wrap"><table class="tbl"><tbody>' + todo.map(row).join('') + '</tbody></table></div>' : '<p class="muted small">' + esc(t('All done. Well done!')) + '</p>') +
        '<h2 style="margin:18px 0 8px">' + esc(t('Done')) + ' (' + done.length + ')</h2>' + (done.length ? '<div class="tbl-wrap"><table class="tbl"><tbody>' + done.map(row).join('') + '</tbody></table></div>' : '') : App.empty(t('No tasks yet'), t('Your teacher has not published tasks yet.')));
    $$('[data-task]', el).forEach(r => r.onclick = () => App.go('dotask', { id: r.dataset.task }));
  };

  V.dotask = async function (el) {
    const a = await App.call('assignment', { id: App.params.id });
    const s = a.mySubmission;
    // The lesson got new questions after this student handed it in: show a clean test, with the old score in a note.
    const stale = !!(s && a.practice && (a.questions || []).length && !a.questions.some(q => Object.prototype.hasOwnProperty.call(s.perQ || s.answers || {}, q.id)));
    const graded = s && s.status === 'graded' && !stale;
    const locked = graded && s.gradedBy !== 'ai' && !a.practice;
    const answers = Object.assign({}, s ? s.answers : {});
    const qHtml = (q, i) => {
      const val = answers[q.id] == null ? '' : answers[q.id];
      let inner = '';
      if (q.type === 'mcq' || q.type === 'tf') {
        const opts = q.type === 'tf' ? ['True', 'False'] : (q.options || []);
        inner = '<div class="stack-sm">' + opts.map((o, k) => {
          const cls = graded ? (UI.$ && String(o).trim().toLowerCase() === String(q.answer || '').trim().toLowerCase() ? 'right' : (val === o ? 'wrong' : '')) : '';
          return '<label class="opt ' + cls + '"><input type="radio" name="q_' + q.id + '" value="' + esc(o) + '" ' + (val === o ? 'checked' : '') + (locked ? ' disabled' : '') + '><span>' + esc(q.type === 'tf' ? t(o) : o) + '</span></label>';
        }).join('') + '</div>';
      } else if (q.type === 'speaking') {
        const au = answers[q.id + '_audio'];
        inner = '<div class="rec stack-sm" data-rec="' + q.id + '">' +
          (locked ? '' : '<div class="row"><button type="button" class="btn primary" data-recbtn>' + icon('play') + esc(t('Record (1 minute)')) + '</button><b class="num" data-rectime>1:00</b><span class="tiny muted" data-recmsg>' + esc(t('Press, then speak English for about 1 minute. Press again to stop.')) + '</span></div>') +
          '<audio controls data-recaudio ' + (au ? 'src="' + esc(au) + '"' : 'hidden') + ' style="width:100%"></audio>' +
          '<input type="hidden" name="q_' + q.id + '_audio" value="' + esc(au || '') + '"><input type="hidden" name="q_' + q.id + '_sec" value="' + esc(answers[q.id + '_sec'] || '') + '">' +
          '<div class="tiny muted">' + esc(t('What the computer heard (AI checks this text):')) + '</div>' +
          '<textarea class="i" name="q_' + q.id + '" rows="4" readonly placeholder="' + esc(t('Your words will appear here while you speak.')) + '">' + esc(val) + '</textarea></div>';
      } else if (q.type === 'writing') {
        inner = '<textarea class="i" name="q_' + q.id + '" rows="' + (q.type === 'writing' ? 8 : 4) + '" ' + (locked ? 'disabled' : '') + ' placeholder="' + esc(q.type === 'speaking' ? t('Write what you will say, or the link to your video') : t('Write your answer here')) + '">' + esc(val) + '</textarea>' + (q.type === 'writing' ? '<div class="tiny muted" data-wc="' + q.id + '"></div>' : '');
      } else {
        inner = '<input class="i" name="q_' + q.id + '" value="' + esc(val) + '" autocomplete="off" ' + (locked ? 'disabled' : '') + '>' + (graded && q.answer ? '<div class="tiny" style="color:var(--good)">' + esc(t('Correct')) + ': ' + esc(q.answer) + '</div>' : '');
      }
      const got = s && s.perQ ? s.perQ[q.id] : null;
      return '<div class="q-card"><div class="row between"><b>' + (i + 1) + '. ' + esc(q.q) + '</b><span class="tiny muted num">' + (graded && got != null ? got + ' / ' : '') + esc(q.points || 1) + ' ' + esc(t('pts')) + '</span></div>' + inner + '</div>';
    };
    // Final exam: show the grade 5/4/3/2 (scale of the yakuniy nazorat: 46–50 = 5, 36–45 = 4, 30–35 = 3) and the percent.
    const examGrade = (a, s) => {
      if (a.category !== 'final' || !s.max) return '';
      const p = s.score / s.max * 100; const g = p >= 92 ? 5 : p >= 72 ? 4 : p >= 60 ? 3 : 2;
      return ' · ' + Math.round(p) + '% · <b>' + esc(t('Grade')) + ': ' + g + '</b>';
    };
    el.innerHTML = '<button class="btn ghost sm" id="back" style="margin-bottom:10px">← ' + esc(t('My tasks')) + '</button>' +
      App.head(a.title, [App.catLabel(a.category), a.week ? t('Week {n}', { n: a.week }) : '', a.due ? t('Due {d}', { d: UI.fmtDate(a.due) }) : '', t('{n} points', { n: a.maxPoints })].filter(Boolean).join(' · ')) +
      (stale ? '<div class="notice" style="margin-bottom:14px">' + esc(t('This lesson has new questions. Your earlier score is saved: {s} / {m}. Try the new test!', { s: UI.n1(s.score || 0), m: s.max })) + '</div>' : s ? '<div class="notice ' + (graded ? '' : 'warn') + '" style="margin-bottom:14px">' + (graded ? '<b>' + esc(t('Your score')) + ': ' + UI.n1(s.score) + ' / ' + s.max + '</b>' + examGrade(a, s) + (a.practice ? '<div class="small">' + esc(t('Practice test: green = correct answer, red = your mistake. Change your answers and press Send again as many times as you like.')) + '</div>' : '') + (s.teacherFeedback ? '<div class="prose" style="margin-top:6px">' + esc(s.teacherFeedback) + '</div>' : '') : esc(t('Handed in. Your teacher will check it. You can still change your answers and send again.'))) + '</div>' : '') +
      (a.timeLimit && !s ? '<div class="notice" style="margin-bottom:14px">' + esc(t('Time limit: {n} minutes.', { n: a.timeLimit })) + ' <b id="clock"></b></div>' : '') +
      '<form id="tf" class="stack">' + (a.instructions ? '<p class="prose">' + esc(a.instructions) + '</p>' : '') +
      (a.mediaUrl ? '<div>' + (/\.(mp3|wav|m4a|ogg)(\?|$)/i.test(a.mediaUrl) ? '<audio controls src="' + esc(a.mediaUrl) + '" style="width:100%"></audio>' : /\.(mp4|webm)(\?|$)/i.test(a.mediaUrl) ? '<video controls src="' + esc(a.mediaUrl) + '" style="width:100%;border-radius:10px"></video>' : '<a class="btn" href="' + esc(a.mediaUrl) + '" target="_blank" rel="noopener">' + icon('play') + esc(t('Open the video / audio')) + '</a>') + '</div>' : '') +
      (a.listen ? '<div><button type="button" class="btn" data-say="' + esc(a.listen) + '">' + icon('sound') + esc(t('Play the recording')) + '</button></div>' : '') +
      (a.passage ? '<div class="prose-box">' + esc(a.passage) + '</div><div><button type="button" class="btn sm" data-say="' + esc(a.passage) + '">' + icon('sound') + esc(t('Read aloud')) + '</button></div>' : '') +
      (a.questions || []).map(qHtml).join('') +
      (a.photo ? '<div class="q-card stack-sm"><b>Daftaringiz surati</b><p class="small muted">Daftarga chiroyli yozing, yorug‘ joyda suratga oling va shu yerga yuklang.</p><img data-photo alt="Daftar surati" style="max-width:100%;max-height:420px;border-radius:10px" ' + (s && s.fileUrl ? 'src="' + esc(s.fileUrl) + '"' : 'hidden') + '>' + (locked ? '' : '<div><label class="btn primary">' + icon('plus') + 'Suratni tanlash<input type="file" id="tfile" accept="image/*" hidden></label></div>') + '</div>' : (a.allowFile || !(a.questions || []).length) ? '<div class="q-card"><b>' + esc(t('Your work')) + '</b><textarea class="i" name="text" rows="6" ' + (locked ? 'disabled' : '') + ' placeholder="' + esc(t('Write here, or attach a file below')) + '">' + esc(s ? s.text || '' : '') + '</textarea>' +
        (locked ? (s && s.fileUrl ? '<a href="' + esc(s.fileUrl) + '" target="_blank" rel="noopener">' + esc(s.fileName || t('Open file')) + '</a>' : '') : '<div class="row"><input type="file" id="tfile"><span class="tiny muted">' + esc(s && s.fileName ? s.fileName : '') + '</span></div>') + '</div>' : '') +
      (locked ? '' : '<div class="row"><button class="btn primary lg" id="send">' + icon('send') + esc(s ? t('Send again') : t('Hand in')) + '</button><span class="tiny muted">' + esc(t('Answers are saved when you hand in.')) + '</span></div>') + '</form>';
    $('#back').onclick = () => App.go('mytasks');
    App.bindSay(el);
    // Live test: tell the teacher's screen that this student opened the test and how many questions are answered.
    if (!s && (a.questions || []).length) {
      const answered = () => (a.questions || []).filter(q => { const f = $('[name="q_' + q.id + '"]:checked', el) || $('[name="q_' + q.id + '"]:not([type=radio])', el); return f && String(f.value || '').trim(); }).length;
      let last = -1, tm = null;
      const ping = () => { const n = answered(); if (n === last) return; last = n; App.call('liveProgress', { assignmentId: a.id, answered: n }).catch(() => {}); };
      ping();
      $('#tf').addEventListener('change', () => { clearTimeout(tm); tm = setTimeout(ping, 1500); });
    }
    $$('[data-wc]', el).forEach(d => { const ta = $('[name=q_' + d.dataset.wc + ']', el); const upd = () => { d.textContent = t('{n} words', { n: (ta.value.trim().match(/\S+/g) || []).length }); }; ta.addEventListener('input', upd); upd(); });
    if ($('#clock')) {
      let left = a.timeLimit * 60; const tick = () => { if (!$('#clock')) return clearInterval(iv); left--; $('#clock').textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'); if (left <= 0) { clearInterval(iv); UI.toast(t('Time is up. Your answers are being handed in.')); $('#send').click(); } };
      const iv = setInterval(tick, 1000); tick();
    }
    if (locked) return;
    let photo = null; // phone photos are made smaller before they are sent
    if (a.photo && $('#tfile')) $('#tfile').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const bmp = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
        const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(bmp, 0, 0, cv.width, cv.height);
        photo = new File([await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.8))], 'daftar.jpg', { type: 'image/jpeg' });
      } catch (x) { if (!/^image\/(jpeg|png|webp|gif)$/.test(f.type)) { UI.toast('Bu surat ochilmadi. Boshqa surat tanlang.', 'bad'); return; } photo = f; }
      const im = $('[data-photo]', el); im.src = URL.createObjectURL(photo); im.hidden = false;
    };
    const recBlobs = {};
    $$('[data-rec]', el).forEach(box => {
      const qid = box.dataset.rec, btn = $('[data-recbtn]', box), tm = $('[data-rectime]', box), msg = $('[data-recmsg]', box), audio = $('[data-recaudio]', box), ta = $('[name=q_' + qid + ']', box);
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      let rec = null, sr = null, timer = null, started = 0, finalText = '', running = false;
      const stop = () => { if (!running) return; running = false; clearInterval(timer); try { rec && rec.state !== 'inactive' && rec.stop(); } catch (e) {} try { sr && sr.stop(); } catch (e) {} btn.innerHTML = icon('play') + esc(t('Record again')); btn.classList.remove('danger'); };
      btn.onclick = async () => {
        if (running) return stop();
        if (!navigator.mediaDevices || !window.MediaRecorder) { UI.toast(t('This browser cannot record. Please open the site in Google Chrome.')); return; }
        let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } }); } catch (e) { UI.toast(t('Please allow the microphone.')); return; }
        const chunks = []; try { rec = new MediaRecorder(stream, { audioBitsPerSecond: 24000 }); } catch (e) { rec = new MediaRecorder(stream); } // small voice files upload fast
        rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
        rec.onstop = () => { stream.getTracks().forEach(x => x.stop()); const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' }); recBlobs[qid] = blob; audio.src = URL.createObjectURL(blob); audio.hidden = false; $('[name=q_' + qid + '_sec]', box).value = Math.round((Date.now() - started) / 1000); };
        finalText = ''; ta.value = '';
        if (SR) {
          sr = new SR(); sr.lang = 'en-US'; sr.continuous = true; sr.interimResults = true;
          sr.onresult = (e) => { let interim = ''; for (let i = e.resultIndex; i < e.results.length; i++) { if (e.results[i].isFinal) finalText += e.results[i][0].transcript.trim() + ' '; else interim += e.results[i][0].transcript; } ta.value = (finalText + interim).trim(); };
          sr.onend = () => { if (running) { try { sr.start(); } catch (e) {} } };
          try { sr.start(); } catch (e) {}
        } else msg.textContent = t('Just speak. AI will listen to your recording and check it.');
        rec.start(); running = true; started = Date.now(); btn.classList.add('danger'); btn.innerHTML = '■ ' + esc(t('Stop'));
        timer = setInterval(() => { const left = Math.max(0, 60 - Math.floor((Date.now() - started) / 1000)); tm.textContent = '0:' + String(left).padStart(2, '0'); if (left <= 0) stop(); }, 250);
      };
    });
    $('#tf').onsubmit = (e) => {
      e.preventDefault();
      UI.busy($('#send'), async () => {
        const f = UI.form($('#tf')); const ans = {};
        for (const q of (a.questions || [])) {
          if (f['q_' + q.id] != null) ans[q.id] = f['q_' + q.id];
          if (q.type === 'speaking') {
            if (recBlobs[q.id]) { const ext = /mp4/.test(recBlobs[q.id].type) ? 'm4a' : 'webm'; const up = await Platform.upload(new File([recBlobs[q.id]], 'speaking-' + q.id + '.' + ext, { type: recBlobs[q.id].type })); ans[q.id + '_audio'] = up.url; }
            else if (f['q_' + q.id + '_audio']) ans[q.id + '_audio'] = f['q_' + q.id + '_audio'];
            if (f['q_' + q.id + '_sec']) ans[q.id + '_sec'] = f['q_' + q.id + '_sec'];
            if (!ans[q.id + '_audio'] && !(ans[q.id] || '').trim()) { UI.toast(t('Please record your speaking first.')); return; }
          }
        }
        if (a.photo && !photo && !(s && s.fileUrl)) { UI.toast('Avval daftaringiz suratini tanlang.', 'bad'); return; }
        const unanswered = (a.questions || []).filter(q => !ans[q.id]).length;
        if (unanswered && !await UI.confirm(t('{n} questions have no answer. Hand in anyway?', { n: unanswered }), t('Hand in'))) return;
        const payload = { assignmentId: a.id, answers: ans, text: f.text || '' };
        const file = photo || ($('#tfile') && $('#tfile').files[0]);
        if (file) { const up = await Platform.upload(file); payload.fileUrl = up.url; payload.fileName = up.name; }
        else if (s && s.fileUrl) { payload.fileUrl = s.fileUrl; payload.fileName = s.fileName; }
        if (App.isFree() && !App.path) App.path = await App.call('freePath');
        const r = await App.call('submit', payload);
        App.go('dotask', { id: a.id });
        if (!(App.isFree() && await App.freeCelebrate(r))) celebrate(r);
      }, t('Sending…'));
    };
  };

  V.mygrades = async function (el) { await App.studentReport(el, App.me.student.id, false); };

  V.tutor = async function (el) {
    const courses = await App.call('courses');
    App.chatView(el, {
      key: 'studentChat', title: t('AI tutor'), sub: t('Ask about grammar, words or your homework. The tutor explains and gives hints, but will not do the homework for you.'),
      level: (courses[0] || {}).level, placeholder: t('For example: When do I use "has been" and "was"?'), emptyText: t('Ask anything about English.'),
      chips: [t('Explain present perfect with examples'), t('What is the difference between "make" and "do"?'), t('Check my sentence: "I am agree with you"'), t('Give me 5 practice questions on articles')]
    });
  };

  V.profile = async function (el) {
    el.innerHTML = App.head(t('Profile')) + '<div class="grid-2"><div class="card stack"><h2>' + esc(App.me.name) + '</h2><p class="muted">' + esc((App.me.group || {}).name || '') + '</p><p class="small">' + esc(t('Login')) + ': <b>' + esc(App.me.student.username) + '</b></p>' +
      '<p class="small"><a href="/ovozlar.html" target="_blank" rel="noopener">' + esc(t('Who reads the words')) + '</a></p><p class="small muted">' + esc(t('Teacher')) + ': ' + esc((App.me.settings || {}).teacherName || '') + '</p></div>' +
      (Platform.mode === 'server' ? '<div class="card stack"><h2>' + esc(t('Change password')) + '</h2><label class="f">' + esc(t('Current password')) + '<input class="i" type="password" id="op" autocomplete="current-password"></label><label class="f">' + esc(t('New password')) + '<input class="i" type="password" id="np" autocomplete="new-password"></label><div><button class="btn primary" id="cp">' + esc(t('Change password')) + '</button></div></div>' : '') + '</div>';
    if ($('#cp')) $('#cp').onclick = (e) => UI.busy(e.currentTarget, async () => { await Platform.changePassword($('#op').value, $('#np').value); UI.toast(t('Password changed')); $('#op').value = $('#np').value = ''; });
  };
})();
