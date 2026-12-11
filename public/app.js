/* Julia Polyglot (formerly IRMM Education) — app shell, login, routing, and the teacher's core screens. */
(function () {
  'use strict';
  const { esc, icon, $, $$ } = UI;
  const App = window.App = { me: null, meta: null, params: {}, cache: {}, views: {} };
  const V = App.views;
  App.call = (fn, args) => Platform.call(fn, args || {});

  const CAT_LABEL = { attendance: 'Attendance', participation: 'Participation', daily: 'Daily tasks', homework: 'Homework', quiz: 'Weekly quizzes', worksheet: 'Worksheets', midterm: 'Midterm exam', practice: 'Final practice (200 questions)', final: 'Final exam' };
  App.catLabel = (c) => t(CAT_LABEL[c] || c);
  const ATT_LABEL = { P: 'Present', A: 'Absent', L: 'Late', E: 'Excused' };
  App.attLabel = (c) => t(ATT_LABEL[c] || c);

  const TEACHER_NAV = [
    ['dashboard', 'home', 'Dashboard'],
    ['groups', 'users', 'Groups & students'],
    ['courses', 'book', 'Courses & curriculum'],
    ['tasks', 'task', 'Tasks & quizzes'],
    ['grading', 'check', 'Grading'],
    ['attendance', 'cal', 'Attendance'],
    ['schedule', 'cal', 'My timetable & QR'],
    ['gradebook', 'grid', 'Gradebook'],
    ['library', 'folder', 'Library'],
    ['games', 'game', 'Games'],
    ['points', 'star', 'Points & participation'],
    ['livetest', 'task', 'Live test in class'],
    ['livegame', 'game', 'Live games in class'],
    ['videos', 'play', 'Videos'],
    ['analytics', 'chart', 'Analytics'],
    ['assistant', 'spark', 'AI assistant'],
    ['preferences', 'cog', 'Settings']
  ];
  const STUDENT_NAV = [
    ['home', 'home', 'Home'],
    ['mycourses', 'book', 'My courses'],
    ['mytasks', 'task', 'My tasks'],
    ['library', 'folder', 'Library'],
    ['games', 'game', 'Games'],
    ['points', 'star', 'My points'],
    ['videos', 'play', 'Videos'],
    ['mygrades', 'chart', 'Grades & progress'],
    ['tutor', 'spark', 'AI tutor'],
    ['profile', 'user', 'Profile']
  ];
  App.nav = () => App.me && App.me.role === 'teacher' ? TEACHER_NAV : STUDENT_NAV;

  App.go = function (route, params) {
    App.params = params || {};
    if (location.hash.slice(1) === route) App.render(); else location.hash = route;
  };

  /* ---------- boot ---------- */
  App.start = async function () {
    document.documentElement.lang = UI.lang;
    const root = $('#app');
    root.innerHTML = '<div class="empty" style="margin:40px auto;max-width:420px"><span class="spinner"></span><p>' + esc(t('Loading Julia Polyglot…')) + '</p></div>';
    let status;
    try { status = await Platform.init(); } catch (e) { root.innerHTML = '<div class="empty" style="margin:40px"><h3>' + esc(t('Could not reach the server')) + '</h3><p>' + esc(e.message) + '</p></div>'; return; }
    App.status = status;
    if (Platform.mode === 'server' && !status.setup) return App.renderSetup();
    if (Platform.mode === 'server' && !status.user) return App.renderLogin();
    await App.loadMe();
    const ci = new URLSearchParams(location.search).get('checkin');
    if (ci && App.me.role === 'student') return App.renderCheckin(ci);
    if (ci) history.replaceState(null, '', location.pathname + location.hash);
    const gq = new URLSearchParams(location.search).get('gq');
    if (gq && App.me.role === 'student') return App.renderGroupCheckin(gq);
    if (gq) history.replaceState(null, '', location.pathname + location.hash);
    window.addEventListener('hashchange', () => App.render());
    App.render();
  };
  App.loadMe = async function () {
    App.meta = await App.call('meta');
    App.me = await App.call('me');
  };

  /* Telegram code step after a QR scan: connect Telegram, or type the 4-digit code that came to Telegram. */
  function tgStep(r, retry, done) {
    const root = $('#app');
    const card = (html) => { root.innerHTML = '<div class="card checkin-card stack">' + html + '</div>'; };
    if (r.needTelegram) {
      card('<h2>' + esc(r.name || '') + '</h2><p class="muted">' + esc(r.group || '') + '</p><div class="big" style="font-size:44px">📲</div>' +
        '<p><b>' + esc(t('Connect Telegram first')) + '</b></p><p class="small">' + esc(t('The attendance code comes to your Telegram. Press the button, then press START in the bot. Come back here and press “I connected”.')) + '</p>' +
        '<a class="btn primary lg" href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(t('Connect Telegram')) + ' (@' + esc(r.botName || '') + ')</a>' +
        '<button class="btn lg" id="tgagain">' + esc(t('I connected — send the code')) + '</button>');
      $('#tgagain').onclick = (e) => UI.busy(e.currentTarget, () => retry({}));
      return true;
    }
    if (r.needCode) {
      card('<h2>' + esc(r.name || '') + '</h2><p class="muted">' + esc(r.group || '') + '</p><div class="big" style="font-size:44px">🔐</div>' +
        '<p><b>' + esc(t('We sent a 4-digit code to your Telegram')) + '</b>' + (r.botName ? ' (@' + esc(r.botName) + ')' : '') + '</p>' +
        '<input class="i" id="tgc" inputmode="numeric" autocomplete="one-time-code" maxlength="4" placeholder="••••" style="font-size:34px;text-align:center;letter-spacing:12px">' +
        '<button class="btn primary lg" id="tgok">' + esc(t('Confirm')) + '</button><button class="btn sm ghost" id="tgre">' + esc(t('Send the code again')) + '</button><p class="small" id="tgerr" style="color:var(--bad)"></p>');
      const go = () => UI.busy($('#tgok'), async () => { const v = $('#tgc').value.trim(); if (!/^\d{4}$/.test(v)) { $('#tgerr').textContent = t('Type the 4 digits from Telegram.'); return; } try { await retry({ code: v }, true); } catch (e) { $('#tgerr').textContent = t(e.message); } });
      $('#tgok').onclick = go; $('#tgc').onkeydown = (e) => { if (e.key === 'Enter') go(); }; setTimeout(() => $('#tgc').focus(), 50);
      $('#tgre').onclick = (e) => UI.busy(e.currentTarget, async () => { await retry({}); UI.toast(t('Code sent again')); });
      return true;
    }
    return false;
  }

  /* A student scanned the classroom QR code. */
  App.renderCheckin = async function (ci) {
    const root = $('#app');
    const [sid, code] = String(ci).split('.');
    const done = (html) => { root.innerHTML = '<div class="card checkin-card stack">' + html + '<button class="btn primary lg" id="cgo">' + esc(t('Go to my page')) + '</button></div>'; $('#cgo').onclick = () => { history.replaceState(null, '', location.pathname); location.hash = ''; location.reload(); }; };
    const hm = (d) => new Date(d).toTimeString().slice(0, 5);
    root.innerHTML = '<div class="empty" style="margin:40px auto;max-width:420px"><span class="spinner"></span></div>';
    const run = async (extra, throwErr) => {
    try {
      const r = await App.call('qrCheckin', Object.assign({ s: sid, c: code }, extra));
      if (tgStep(r, run, done)) return;
      const ok = r.mark !== 'A';
      done('<h2>' + esc(r.name) + '</h2><p class="muted">' + esc(r.group) + '</p>' +
        '<div class="big ' + (ok ? 'P' : 'A') + '">' + (ok ? '✓ ' + esc(t('Present')) : 'NB') + '</div>' +
        '<p>' + esc(t('Arrival time')) + ': <b>' + hm(r.at) + '</b> · ' + esc(t('Lesson start')) + ': <b>' + hm(r.startAt) + '</b></p>' +
        (ok ? '' : '<p class="small muted">' + esc(t('You came more than {n} minutes after the start, so this lesson counts as NB.', { n: r.graceMin })) + '</p>') +
        (r.already ? '<p class="small muted">' + esc(t('You have already checked in for this lesson.')) + '</p>' : ''));
    } catch (e) {
      if (throwErr) throw e;
      done('<h2>' + esc(t('Could not check in')) + '</h2><p>' + esc(t(e.message)) + '</p>');
    }
    };
    await run({});
  };

  /* A student scanned the fixed group QR (works only around the timetabled lesson). */
  App.renderGroupCheckin = async function (gq) {
    const root = $('#app');
    const i = String(gq).lastIndexOf('.');
    const g = String(gq).slice(0, i), k = String(gq).slice(i + 1);
    const done = (html) => { root.innerHTML = '<div class="card checkin-card stack">' + html + '<button class="btn primary lg" id="cgo">' + esc(t('Go to my page')) + '</button></div>'; $('#cgo').onclick = () => { history.replaceState(null, '', location.pathname); location.hash = ''; location.reload(); }; };
    const hm = (d) => new Date(d).toTimeString().slice(0, 5);
    root.innerHTML = '<div class="empty" style="margin:40px auto;max-width:420px"><span class="spinner"></span></div>';
    const run = async (extra, throwErr) => {
    try {
      const r = await App.call('groupCheckin', Object.assign({ g, k }, extra));
      if (tgStep(r, run, done)) return;
      if (r.closed) {
        done('<h2>' + esc(r.name) + '</h2><p class="muted">' + esc(r.group) + '</p><div class="big A">🔒 ' + esc(t('QR is closed now')) + '</div>' +
          '<p>' + (r.opensAt ? esc(t('It opens at {t} (lesson starts at {s}).', { t: r.opensAt, s: r.start })) : r.endedAt ? esc(t('Check-in for today\'s lesson closed at {t}.', { t: r.endedAt })) : esc(t('Your group has no lesson today.'))) + '</p>');
        return;
      }
      const ok = r.mark !== 'A';
      done('<h2>' + esc(r.name) + '</h2><p class="muted">' + esc(r.group) + '</p>' +
        '<div class="big ' + (ok ? 'P' : 'A') + '">' + (ok ? '✓ ' + esc(t('Present')) : 'NB') + '</div>' +
        '<p>' + esc(t('Arrival time')) + ': <b>' + hm(r.at) + '</b> · ' + esc(t('Lesson start')) + ': <b>' + esc(r.start) + '</b></p>' +
        (ok ? '' : '<p class="small muted">' + esc(t('You came more than {n} minutes after the start, so this lesson counts as NB.', { n: r.late })) + '</p>') +
        (r.already ? '<p class="small muted">' + esc(t('You have already checked in for this lesson.')) + '</p>' : ''));
    } catch (e) {
      if (throwErr) throw e;
      done('<h2>' + esc(t('Could not check in')) + '</h2><p>' + esc(t(e.message)) + '</p>');
    }
    };
    await run({});
  };

  App.renderSetup = function () {
    $('#app').innerHTML = authShell('<form id="f"><div><h2>' + esc(t('Create the owner account')) + '</h2><p class="muted small" style="margin-top:4px">' + esc(t('This is a one-time step. You will be the administrator.')) + '</p></div>' +
      '<label class="f">' + esc(t('Your full name')) + '<input class="i" name="name" required autocomplete="name"></label>' +
      '<label class="f">' + esc(t('Login')) + '<input class="i" name="username" required autocomplete="username"></label>' +
      '<label class="f">' + esc(t('Password (at least 8 characters)')) + '<input class="i" type="password" name="password" minlength="8" required autocomplete="new-password"></label>' +
      '<button class="btn primary lg">' + esc(t('Create account')) + '</button></form>');
    bindLangPicker();
    $('#f').onsubmit = async (e) => { e.preventDefault(); const f = UI.form(e.target); await UI.busy(e.submitter, async () => { await Platform.setup(f.name, f.username, f.password); location.reload(); }); };
  };
  App.renderLogin = function () {
    $('#app').innerHTML = authShell('<form id="f"><div><h2>' + esc(t('Log in')) + '</h2><p class="muted small" style="margin-top:4px">' + esc(t('Students: use the login and password your teacher gave you.')) + '</p></div>' +
      '<label class="f">' + esc(t('Login')) + '<input class="i" name="username" required autocomplete="username" autocapitalize="off"></label>' +
      '<label class="f">' + esc(t('Password')) + '<input class="i" type="password" name="password" required autocomplete="current-password"></label>' +
      (new URLSearchParams(location.search).get('checkin') || new URLSearchParams(location.search).get('gq') ? '<p class="small" style="color:var(--brand)"><b>' + esc(t('Log in to mark your attendance.')) + '</b></p>' : '') +
      '<p class="small" id="err" style="color:var(--bad)" role="alert"></p>' +
      '<button class="btn primary lg">' + esc(t('Log in')) + '</button>' +
      '<a class="btn lg" href="/qr" style="text-align:center">📷 ' + esc(t('QR attendance')) + ' — ' + esc(t('Classroom computer')) + '</a></form>');
    bindLangPicker();
    $('#f').onsubmit = async (e) => {
      e.preventDefault(); const f = UI.form(e.target);
      await UI.busy(e.submitter, async () => { try { await Platform.login(f.username, f.password); location.reload(); } catch (er) { $('#err').textContent = t(er.message); } });
    };
  };
  function authShell(form) {
    return '<div class="auth"><div class="auth-side"><div><div class="row">' + '<div class="brand-mark jp" style="background:#fff;color:#1D4A86">' + App.logo('#fff', '#1D4A86') + '</div>' + '</div>' +
      '<h1 style="margin-top:28px">Julia Polyglot</h1><p class="tag">' + esc(t('Learn languages with Julia: courses, tasks, grades and games in one place.')) + '</p></div>' +
      '<ul><li>' + esc(t('Daily tasks and online quizzes')) + '</li><li>' + esc(t('Video, audio and worksheets')) + '</li><li>' + esc(t('Grades and progress you can follow')) + '</li><li>' + esc(t('Games for vocabulary and grammar')) + '</li></ul>' +
      langPicker() + '</div><div class="auth-form">' + form + '</div></div>';
  }
  function langPicker() {
    return '<div class="seg" id="langpick" style="align-self:flex-start;border-color:rgba(255,255,255,.4)">' + ['en', 'uz', 'ru'].map(l => '<button type="button" data-l="' + l + '" class="' + (UI.lang === l ? 'on' : '') + '" style="' + (UI.lang === l ? '' : 'background:transparent;color:inherit') + '">' + l.toUpperCase() + '</button>').join('') + '</div>';
  }
  function bindLangPicker() { $$('#langpick [data-l]').forEach(b => b.onclick = () => { UI.setLang(b.dataset.l); location.reload(); }); }

  /* Julia Polyglot mark: speech bubble with JP monogram. bg = bubble colour, fg = letters. */
  App.logo = function (bg, fg) {
    return '<svg viewBox="0 0 40 40" width="100%" height="100%" aria-label="Julia Polyglot" role="img"><path d="M20 3C10.6 3 3 9.9 3 18.4c0 4.6 2.2 8.7 5.8 11.5L7 37l8.1-3.7c1.6.4 3.2.6 4.9.6 9.4 0 17-6.9 17-15.5S29.4 3 20 3z" fill="' + bg + '"/><text x="20" y="23.6" text-anchor="middle" font-family="Unbounded,Arial,sans-serif" font-weight="700" font-size="12" fill="' + fg + '">JP</text></svg>';
  };
  /* ---------- shell ---------- */
  App.render = async function () {
    const nav = App.nav();
    let route = location.hash.slice(1) || nav[0][0];
    if (!nav.some(n => n[0] === route) && !V[route]) route = nav[0][0];
    if (App.me.role === 'student' && !STUDENT_NAV.some(n => n[0] === route) && !['dotask', 'play', 'week'].includes(route)) route = 'home';
    if (App.me.role === 'teacher' && STUDENT_NAV.some(n => n[0] === route) && !TEACHER_NAV.some(n => n[0] === route)) route = 'dashboard';
    App.route = route;
    UI.clearCharts();
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    let badge = 0;
    if (App.me.role === 'teacher') { try { badge = (await App.call('submissions', { status: 'pending_review' })).length; } catch (e) { badge = 0; } }
    const active = nav.find(n => n[0] === route) || nav.find(n => (route === 'dotask' && n[0] === 'mytasks') || (route === 'play' && n[0] === 'games') || (route === 'week' && n[0] === 'mycourses')) || nav[0];
    $('#app').innerHTML =
      '<div class="app"><aside class="rail" id="rail"><div class="brand"><div class="brand-mark jp">' + App.logo('#1D4A86', '#fff') + '</div><div><div class="brand-name">Julia Polyglot</div><div class="brand-sub">' + esc(App.me.role === 'teacher' ? t('Teacher') : t('Student')) + '</div></div></div>' +
      '<nav class="nav" aria-label="' + esc(t('Main')) + '">' + nav.map(n => '<a href="#' + n[0] + '" class="' + (n === active ? 'on' : '') + '">' + icon(n[1]) + '<span>' + esc(t(n[2])) + '</span>' + (n[0] === 'grading' && badge ? '<span class="badge">' + badge + '</span>' : '') + '</a>').join('') + '</nav>' +
      '<div class="rail-foot"><div class="seg" id="lang" role="group" aria-label="Language">' + ['en', 'uz', 'ru'].map(l => '<button data-l="' + l + '" class="' + (UI.lang === l ? 'on' : '') + '">' + l.toUpperCase() + '</button>').join('') + '</div>' +
      '<div class="small"><b>' + esc(App.me.name) + '</b>' + (App.me.group ? '<div class="muted tiny">' + esc(App.me.group.name) + '</div>' : '') + '</div>' +
      (Platform.mode === 'server' ? '<button class="btn sm ghost" id="logout" style="justify-content:flex-start">' + icon('logout') + esc(t('Log out')) + '</button>' : '') + '</div></aside>' +
      '<div class="main">' + (Platform.roleBar ? Platform.roleBar() : '') + '<header class="topbar"><button class="btn ghost sm menu-btn" id="menu" aria-label="Menu">' + icon('menu') + '</button><div class="title">' + esc(t(active[2])) + '</div><div class="grow"></div><div id="top-actions" class="row"></div></header>' +
      '<main class="content" id="view"></main></div></div>';
    $$('#lang [data-l]').forEach(b => b.onclick = () => { UI.setLang(b.dataset.l); App.render(); });
    if ($('#logout')) $('#logout').onclick = async () => { await Platform.logout(); location.hash = ''; location.reload(); };
    $('#menu').onclick = () => { $('#rail').classList.add('open'); const s = document.createElement('div'); s.className = 'scrim'; s.onclick = () => { $('#rail').classList.remove('open'); s.remove(); }; document.body.appendChild(s); };
    $$('#rail .nav a').forEach(a => a.addEventListener('click', () => { App.params = {}; $('#rail').classList.remove('open'); const s = $('.scrim'); if (s) s.remove(); }));
    if (Platform.bindRoleBar) Platform.bindRoleBar();
    const view = $('#view');
    try { await V[route](view); } catch (e) { UI.fail(e); view.innerHTML = '<div class="empty"><h3>' + esc(t('Something went wrong')) + '</h3><p>' + esc(e.message) + '</p></div>'; }
    window.scrollTo(0, 0);
  };

  App.head = function (title, sub, actions) {
    return '<div class="page-head"><div><h1>' + esc(title) + '</h1>' + (sub ? '<p class="muted">' + esc(sub) + '</p>' : '') + '</div><div class="row">' + (actions || '') + '</div></div>';
  };
  App.empty = function (title, text, action) { return '<div class="empty"><h3>' + esc(title) + '</h3>' + (text ? '<p>' + esc(text) + '</p>' : '') + (action || '') + '</div>'; };
  App.courseSelect = function (courses, sel, name, allLabel) {
    return '<select class="i" name="' + (name || 'courseId') + '">' + (allLabel ? UI.opt('', allLabel, sel) : '') + courses.map(c => UI.opt(c.id, c.name + (c.level ? ' · ' + c.level : ''), sel)).join('') + '</select>';
  };
  App.groupName = (groups, id) => (groups.find(g => g.id === id) || {}).name || '—';
  App.aiOff = function () {
    if (Platform.aiEnabled === false) { UI.toast(t('AI is not switched on yet. Ask the administrator to add the AI key.'), true); return true; }
    return false;
  };

  /* =====================================================================
     TEACHER: Dashboard
     ===================================================================== */
  V.dashboard = async function (el) {
    const d = await App.call('dashboard');
    const s = App.me.settings || {};
    const empty = !d.groups && !d.courses;
    el.innerHTML = App.head(t('Welcome, {name}', { name: App.me.name }), ((!s.institution || s.institution === 'IRMM Education') ? 'Julia Polyglot' : s.institution) + ' · ' + UI.fmtDate(new Date()),
      '<button class="btn" data-go="assistant">' + icon('spark') + esc(t('Ask AI')) + '</button><button class="btn primary" data-go="courses">' + icon('plus') + esc(t('New course')) + '</button>') +
      (empty ? '<div class="card pad-lg stack" style="margin-bottom:16px"><h2>' + esc(t('Start here')) + '</h2><p class="muted">' + esc(t('Your platform is empty. Follow these steps, or load your IUSI groups to begin.')) + '</p>' +
        '<ol class="stack-sm" style="margin:0;padding-left:20px"><li>' + esc(t('Create groups and add students (each gets a login).')) + '</li><li>' + esc(t('Create a course and let AI build the 16-week plan.')) + '</li><li>' + esc(t('Publish weeks, tasks and games for students.')) + '</li><li>' + esc(t('Mark attendance and grade work; the gradebook adds everything up.')) + '</li></ol>' +
        (Platform.starter ? '<div class="row"><button class="btn primary" id="starter">' + icon('plus') + esc(t('Load my IUSI groups and an example course')) + '</button></div>' : '') + '</div>' : '') +
      '<div class="kpis">' +
      kpi(t('Students'), d.students, t('{n} groups', { n: d.groups })) + kpi(t('Courses'), d.courses, t('{n} tasks', { n: d.tasks })) +
      kpi(t('To grade'), d.toReview, t('waiting for you')) + kpi(t('Attendance'), UI.pct(d.attendancePct), t('all lessons')) + kpi(t('Average score'), UI.pct(d.avgScore), t('graded work')) +
      '</div>' +
      '<div class="grid-2" style="margin-top:16px"><div class="card"><div class="row between"><h2>' + esc(t('Latest submissions')) + '</h2><button class="btn sm" data-go="grading">' + esc(t('Open grading')) + '</button></div>' +
      (d.recent.length ? '<div class="tbl-wrap" style="margin-top:10px"><table class="tbl"><tbody>' + d.recent.map(r => '<tr><td>' + esc(r.studentName) + '<div class="tiny muted">' + esc(r.assignmentTitle) + '</div></td><td class="n">' + statusPill(r) + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="muted small" style="margin-top:10px">' + esc(t('No submissions yet. They appear here when students hand in work.')) + '</p>') + '</div>' +
      '<div class="card"><h2>' + esc(t('Quick actions')) + '</h2><div class="stack-sm" style="margin-top:10px">' +
      qa('attendance', 'cal', t('Mark today\'s attendance')) + qa('tasks', 'task', t('Create a quiz or homework')) + qa('games', 'game', t('Make a classroom game')) + qa('library', 'folder', t('Upload a video, audio or worksheet')) + qa('gradebook', 'grid', t('Open the gradebook and export')) + '</div></div></div>';
    $$('[data-go]', el).forEach(b => b.onclick = () => App.go(b.dataset.go));
    if ($('#starter')) $('#starter').onclick = (e) => UI.busy(e.currentTarget, async () => { await Platform.starter(); UI.toast(t('Groups and example course added')); App.render(); });
  };
  function kpi(label, val, sub) { return '<div class="kpi"><div class="k-label">' + esc(label) + '</div><div class="k-val">' + esc(val == null ? '—' : val) + '</div><div class="k-sub">' + esc(sub || '') + '</div></div>'; }
  App.kpi = kpi;
  function qa(go, ic, label) { return '<button class="btn" style="justify-content:flex-start" data-go="' + go + '">' + icon(ic) + esc(label) + '</button>'; }
  function statusPill(s) {
    if (s.status === 'graded') return '<span class="pill good num">' + UI.n1(s.score) + ' / ' + s.max + '</span>';
    if (s.aiScore != null) return '<span class="pill warn">' + esc(t('AI suggested')) + ' ' + UI.n1(s.aiScore) + '</span>';
    return '<span class="pill warn">' + esc(t('To grade')) + '</span>';
  }
  App.statusPill = statusPill;

  /* =====================================================================
     TEACHER: Groups & students
     ===================================================================== */
  V.groups = async function (el) {
    const groups = await App.call('groups');
    const gid = App.params.groupId || (groups[0] && groups[0].id);
    const students = gid ? await App.call('students', { groupId: gid }) : [];
    const g = groups.find(x => x.id === gid);
    el.innerHTML = App.head(t('Groups & students'), t('Each student gets a personal login and password.'), '<button class="btn primary" id="newg">' + icon('plus') + esc(t('New group')) + '</button>') +
      (!groups.length ? App.empty(t('No groups yet'), t('Create your first group, for example 26K-02 Law.'), '<button class="btn primary" id="newg2">' + esc(t('Create a group')) + '</button>') :
        '<div class="grid-2" style="grid-template-columns:minmax(0,300px) minmax(0,1fr)"><div class="stack-sm">' + groups.map(x => '<div class="card click" data-g="' + x.id + '" style="padding:12px;' + (x.id === gid ? 'border-color:var(--brand);background:var(--brand-soft)' : '') + '"><div class="row between"><b>' + esc(x.name) + '</b><span class="pill num">' + x.count + '</span></div>' + (x.faculty || x.schedule ? '<div class="tiny muted">' + esc([x.faculty, x.schedule, x.room].filter(Boolean).join(' · ')) + '</div>' : '') + '</div>').join('') + '</div>' +
        '<div class="card stack"><div class="row between"><div><h2>' + esc(g.name) + '</h2><p class="muted small">' + esc([g.faculty, g.schedule, g.room].filter(Boolean).join(' · ')) + '</p></div><div class="row"><button class="btn sm" id="editg">' + icon('edit') + esc(t('Edit group')) + '</button><button class="btn sm" id="cards">' + icon('down') + esc(t('Login cards (PDF)')) + '</button></div></div>' +
        '<div class="row"><button class="btn primary sm" id="adds">' + icon('plus') + esc(t('Add student')) + '</button><button class="btn sm" id="bulk">' + icon('users') + esc(t('Add a list of students')) + '</button></div>' +
        (students.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>' + esc(t('Name')) + '</th><th>' + esc(t('Login')) + '</th><th class="hide-sm">' + esc(t('First password')) + '</th><th></th></tr></thead><tbody>' +
          students.map(s => '<tr><td><a href="#" data-stu="' + s.id + '">' + esc(s.name) + '</a>' + (s.active === false ? ' <span class="pill bad">' + esc(t('Blocked')) + '</span>' : '') + '</td><td class="num">' + esc(s.username) + '</td><td class="num hide-sm">' + (s.initialPassword ? esc(s.initialPassword) : '<span class="faint">' + esc(t('changed by student')) + '</span>') + '</td><td class="n"><button class="btn sm ghost" data-ed="' + s.id + '" aria-label="' + esc(t('Edit')) + '">' + icon('edit') + '</button></td></tr>').join('') + '</tbody></table></div>'
          : App.empty(t('No students in this group'), t('Add students one by one or paste a list of names.'))) + '</div></div>');
    const newGroup = () => groupModal(null);
    if ($('#newg')) $('#newg').onclick = newGroup; if ($('#newg2')) $('#newg2').onclick = newGroup;
    $$('[data-g]', el).forEach(c => c.onclick = () => App.go('groups', { groupId: c.dataset.g }));
    if (!g) return;
    $('#editg').onclick = () => groupModal(g);
    $('#adds').onclick = () => studentModal(null, groups, gid);
    $('#bulk').onclick = () => UI.modal({
      title: t('Add a list of students'), body: '<p class="muted small">' + esc(t('Paste one full name per line. Logins and passwords are created automatically.')) + '</p><textarea class="i" name="names" rows="10" placeholder="Aliyeva Malika&#10;Karimov Jasur"></textarea>',
      buttons: [{ label: t('Cancel') }, { label: t('Add students'), cls: 'primary', onClick: async ({ body }) => { const r = await App.call('addStudentsBulk', { groupId: gid, names: UI.form(body).names }); UI.toast(t('{n} students added', { n: r.length })); App.render(); } }]
    });
    $$('[data-ed]', el).forEach(b => b.onclick = () => studentModal(students.find(s => s.id === b.dataset.ed), groups, gid));
    $$('[data-stu]', el).forEach(a => a.onclick = (e) => { e.preventDefault(); App.go('analytics', { studentId: a.dataset.stu }); });
    $('#cards').onclick = (e) => UI.busy(e.currentTarget, () => UI.exportPdf('Logins_' + g.name, t('Student logins') + ' — ' + g.name, (Platform.loginUrl ? Platform.loginUrl() + '  ·  ' : '') + t('Change the password after the first login.'),
      [{ head: ['#', t('Name'), t('Login'), t('Password')], body: students.map((s, i) => [String(i + 1), s.name, s.username, s.initialPassword || '(' + t('changed by student') + ')']) }]));
  };
  function groupModal(g) {
    UI.modal({
      title: g ? t('Edit group') : t('New group'),
      body: '<div class="fields"><label class="f">' + esc(t('Group name')) + '<input class="i" name="name" value="' + esc(g ? g.name : '') + '" placeholder="26K-02 Law" required></label>' +
        '<label class="f">' + esc(t('Faculty / programme')) + '<input class="i" name="faculty" value="' + esc(g ? g.faculty || '' : '') + '"></label>' +
        '<label class="f">' + esc(t('Timetable')) + '<input class="i" name="schedule" value="' + esc(g ? g.schedule || '' : '') + '" placeholder="Mon 18:00"></label>' +
        '<label class="f">' + esc(t('Room')) + '<input class="i" name="room" value="' + esc(g ? g.room || '' : '') + '"></label></div>',
      buttons: [g ? { label: t('Delete group'), cls: 'danger', onClick: async ({ close }) => { if (!await UI.confirm(t('Delete this group?'), t('Delete'), true)) return false; await App.call('removeGroup', { id: g.id }); close(); App.go('groups'); } } : null, { label: t('Cancel') },
        { label: t('Save'), cls: 'primary', onClick: async ({ body }) => { const f = UI.form(body); if (g) f.id = g.id; const r = await App.call('saveGroup', f); App.go('groups', { groupId: r.id }); } }].filter(Boolean)
    });
  }
  function studentModal(s, groups, gid) {
    UI.modal({
      title: s ? s.name : t('Add student'),
      body: '<div class="fields"><label class="f wide">' + esc(t('Full name')) + '<input class="i" name="name" value="' + esc(s ? s.name : '') + '" required></label>' +
        '<label class="f">' + esc(t('Group')) + '<select class="i" name="groupId">' + groups.map(g => UI.opt(g.id, g.name, s ? s.groupId : gid)).join('') + '</select></label>' +
        (s ? '<label class="f">' + esc(t('Login')) + '<input class="i" name="username" value="' + esc(s.username) + '"></label>' : '') +
        '<label class="f">' + esc(t('Phone')) + '<input class="i" name="phone" value="' + esc(s ? s.phone || '' : '') + '"></label>' +
        '<label class="f">' + esc(t('Email')) + '<input class="i" name="email" type="email" value="' + esc(s ? s.email || '' : '') + '"></label>' +
        '<label class="f wide">' + esc(t('Notes')) + '<input class="i" name="notes" value="' + esc(s ? s.notes || '' : '') + '"></label>' +
        (s ? '<label class="check wide"><input type="checkbox" name="active" ' + (s.active === false ? '' : 'checked') + '> ' + esc(t('Can log in')) + '</label>' : '') + '</div>' +
        (s ? '<div class="panel small">' + esc(t('Login')) + ': <b>' + esc(s.username) + '</b> · ' + esc(t('First password')) + ': <b>' + esc(s.initialPassword || t('changed by student')) + '</b></div>' : ''),
      buttons: [s ? { label: t('Remove'), cls: 'danger', onClick: async ({ close }) => { if (!await UI.confirm(t('Remove {name} and all their work?', { name: s.name }), t('Remove'), true)) return false; await App.call('removeStudent', { id: s.id }); close(); App.render(); } } : null,
        s ? { label: t('New password'), onClick: async () => { const r = await App.call('resetPassword', { id: s.id }); UI.toast(t('New password: {p}', { p: r.initialPassword })); App.render(); } } : null,
        { label: t('Cancel') },
        { label: t('Save'), cls: 'primary', onClick: async ({ body }) => { const f = UI.form(body); if (s) f.id = s.id; const r = await App.call('saveStudent', f); if (!s) UI.toast(t('Login: {u} · password: {p}', { u: r.username, p: r.initialPassword })); App.go('groups', { groupId: f.groupId }); } }].filter(Boolean)
    });
  }
})();
