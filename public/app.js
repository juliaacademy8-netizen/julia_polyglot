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
    ['appstats', 'mic', 'Student app'],
    ['voice', 'sound', 'My voice'],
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
  // Path courses (free and paid): the student app sections right after Home. "My points" is replaced by the league.
  const FREE_NAV = [STUDENT_NAV[0], ['practice', 'spark', 'Word practice'], ['talk', 'mic', 'Speaking'], ['battle', 'swords', 'Battle'], ['live', 'game', 'Live game'], ['league', 'cup', 'League & awards']].concat(STUDENT_NAV.slice(1).filter(n => n[0] !== 'points'));
  App.nav = () => App.me && App.me.role === 'teacher' ? TEACHER_NAV : App.isFree && App.isFree() ? FREE_NAV : STUDENT_NAV;
  // The Instagram assistant needs the hosted server (it receives Meta webhooks).
  if (window.Platform && Platform.mode === 'server') TEACHER_NAV.splice(TEACHER_NAV.findIndex(n => n[0] === 'assistant'), 0, ['instagram', 'insta', 'Instagram']);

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
    const bt = new URLSearchParams(location.search).get('battle'); // a friend's challenge link
    if (bt) { try { localStorage.setItem('jp.battle', bt); } catch (e) { /* storage blocked */ } history.replaceState(null, '', location.pathname + (App.isFree() ? '#battle' : location.hash)); }
    window.addEventListener('hashchange', () => App.render());
    App.render();
  };
  App.loadMe = async function () {
    App.meta = await App.call('meta');
    App.me = await App.call('me');
    UI.loadVoices();
  };

  /* A student scanned the classroom QR code. */
  App.renderCheckin = async function (ci) {
    const root = $('#app');
    const [sid, code] = String(ci).split('.');
    const done = (html) => { root.innerHTML = '<div class="card checkin-card stack">' + html + '<button class="btn primary lg" id="cgo">' + esc(t('Go to my page')) + '</button></div>'; $('#cgo').onclick = () => { history.replaceState(null, '', location.pathname); location.hash = ''; location.reload(); }; };
    const hm = (d) => new Date(d).toTimeString().slice(0, 5);
    root.innerHTML = '<div class="empty" style="margin:40px auto;max-width:420px"><span class="spinner"></span></div>';
    try {
      const r = await App.call('qrCheckin', { s: sid, c: code });
      const ok = r.mark !== 'A';
      done('<h2>' + esc(r.name) + '</h2><p class="muted">' + esc(r.group) + '</p>' +
        '<div class="big ' + (ok ? 'P' : 'A') + '">' + (ok ? '✓ ' + esc(t('Present')) : 'NB') + '</div>' +
        '<p>' + esc(t('Arrival time')) + ': <b>' + hm(r.at) + '</b> · ' + esc(t('Lesson start')) + ': <b>' + hm(r.startAt) + '</b></p>' +
        (ok ? '' : '<p class="small muted">' + esc(t('You came more than {n} minutes after the start, so this lesson counts as NB.', { n: r.graceMin })) + '</p>') +
        (r.already ? '<p class="small muted">' + esc(t('You have already checked in for this lesson.')) + '</p>' : ''));
    } catch (e) {
      done('<h2>' + esc(t('Could not check in')) + '</h2><p>' + esc(t(e.message)) + '</p>');
    }
  };

  /* A student scanned the fixed group QR (works only around the timetabled lesson). */
  App.renderGroupCheckin = async function (gq) {
    const root = $('#app');
    const i = String(gq).lastIndexOf('.');
    const g = String(gq).slice(0, i), k = String(gq).slice(i + 1);
    const done = (html) => { root.innerHTML = '<div class="card checkin-card stack">' + html + '<button class="btn primary lg" id="cgo">' + esc(t('Go to my page')) + '</button></div>'; $('#cgo').onclick = () => { history.replaceState(null, '', location.pathname); location.hash = ''; location.reload(); }; };
    const hm = (d) => new Date(d).toTimeString().slice(0, 5);
    root.innerHTML = '<div class="empty" style="margin:40px auto;max-width:420px"><span class="spinner"></span></div>';
    try {
      const r = await App.call('groupCheckin', { g, k });
      if (r.closed) {
        done('<h2>' + esc(r.name) + '</h2><p class="muted">' + esc(r.group) + '</p><div class="big A">🔒 ' + esc(t('QR is closed now')) + '</div>' +
          '<p>' + (r.opensAt ? esc(t('It opens at {t} (lesson starts at {s}).', { t: r.opensAt, s: r.start })) : r.endedAt ? esc(t('Check-in for today\'s lesson closed at {t}.', { t: r.endedAt })) : esc(t('Your group has no lesson today.'))) + '</p>');
        return;
      }
      done('<h2>' + esc(r.name) + '</h2><p class="muted">' + esc(r.group) + '</p>' +
        '<div class="big P">✓ ' + esc(t('Present')) + '</div>' +
        '<p>' + esc(t('Arrival time')) + ': <b>' + hm(r.at) + '</b> · ' + esc(t('Lesson start')) + ': <b>' + esc(r.start) + '</b></p>' +
        (r.already ? '<p class="small muted">' + esc(t('You have already checked in for this lesson.')) + '</p>' : ''));
    } catch (e) {
      done('<h2>' + esc(t('Could not check in')) + '</h2><p>' + esc(t(e.message)) + '</p>');
    }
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
      '<label class="f">' + esc(t('Login')) + '<input class="i" name="username" required autocomplete="username" autocapitalize="off"><span class="tiny muted">' + esc(t('Free course: your phone number or Telegram name')) + '</span></label>' +
      '<label class="f">' + esc(t('Password')) + '<input class="i" type="password" name="password" required autocomplete="current-password"></label>' +
      (new URLSearchParams(location.search).get('checkin') || new URLSearchParams(location.search).get('gq') ? '<p class="small" style="color:var(--brand)"><b>' + esc(t('Log in to mark your attendance.')) + '</b></p>' : '') +
      '<p class="small" id="err" style="color:var(--bad)" role="alert"></p>' +
      '<button class="btn primary lg">' + esc(t('Log in')) + '</button>' +
      '<a class="btn lg" href="/kurslar" style="text-align:center">🎁 Bepul kurslar: xitoy va ingliz tili</a>' +
      '<a class="btn lg" href="/qr" style="text-align:center">📷 ' + esc(t('QR attendance')) + ' — ' + esc(t('Classroom computer')) + '</a>' +
      (window.PWA ? PWA.button('lg') : '') + '</form>');
    bindLangPicker();
    $('#f').onsubmit = async (e) => {
      e.preventDefault(); const f = UI.form(e.target);
      await UI.busy(e.submitter, async () => { try { await Platform.login(f.username, f.password); if (location.pathname === '/kirish') location.replace('/' + location.search); else location.reload(); } catch (er) { $('#err').textContent = t(er.message); } });
    };
  };
  function authShell(form) {
    return '<div class="auth"><div class="auth-side"><div><div class="row">' + '<div class="brand-mark jp" style="background:#fff;color:#1D4A86">' + App.logo('#fff', '#1D4A86') + '</div>' + '</div>' +
      '<h1 style="margin-top:28px">Julia Polyglot</h1><p class="tag">' + esc(t('Learn languages with Julia: courses, tasks, grades and games in one place.')) + '</p></div>' +
      '<ul><li>' + esc(t('Daily tasks and online quizzes')) + '</li><li>' + esc(t('Video, audio and worksheets')) + '</li><li>' + esc(t('Grades and progress you can follow')) + '</li><li>' + esc(t('Games for vocabulary and grammar')) + '</li></ul>' +
      authorLink('auth-author') + langPicker() + '</div><div class="auth-form">' + form + '</div></div>';
  }
  /* Link to the public "Muallif haqida" page (/muallif); hidden until Julia's photo and biography are in (Author.ready). */
  function authorLink(cls) {
    return window.Author && Author.ready ? '<a class="' + cls + '" href="/muallif">' + (Author.photoRound || Author.photo ? '<img src="' + esc(Author.photoRound || Author.photo) + '" alt="">' : '') + '<span>' + esc(t('About the author')) + '</span></a>' : '';
  }
  App.authorLink = authorLink;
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
    if (App.me.role === 'student' && !nav.some(n => n[0] === route) && !['dotask', 'play', 'week'].includes(route)) route = 'home';
    if (App.me.role === 'teacher' && FREE_NAV.some(n => n[0] === route) && !TEACHER_NAV.some(n => n[0] === route)) route = 'dashboard';
    App.route = route; if (App.look) App.look(App.isFree()); // burgundy student look
    UI.clearCharts();
    UI.hush();
    let badge = 0;
    if (App.me.role === 'teacher') { try { badge = (await App.call('submissions', { status: 'pending_review' })).length; } catch (e) { badge = 0; } }
    const active = nav.find(n => n[0] === route) || nav.find(n => (route === 'dotask' && n[0] === 'mytasks') || (route === 'play' && n[0] === 'games') || (route === 'week' && n[0] === 'mycourses')) || nav[0];
    $('#app').innerHTML =
      '<div class="app"><aside class="rail" id="rail"><div class="brand"><div class="brand-mark jp">' + App.logo('#1D4A86', '#fff') + '</div><div><div class="brand-name">Julia Polyglot</div><div class="brand-sub">' + esc(App.me.role === 'teacher' ? t('Teacher') : t('Student')) + '</div></div></div>' +
      '<nav class="nav" aria-label="' + esc(t('Main')) + '">' + nav.map(n => '<a href="#' + n[0] + '" class="' + (n === active ? 'on' : '') + '">' + icon(n[1]) + '<span>' + esc(t(n[2])) + '</span>' + (n[0] === 'grading' && badge ? '<span class="badge">' + badge + '</span>' : '') + '</a>').join('') + (App.me.role === 'teacher' && Platform.mode === 'server' ? '<a href="/crm">' + icon('users') + '<span>' + esc(t('Clients & sales')) + '</span></a><a href="/videolar">' + icon('play') + '<span>' + esc(t('Free lesson videos')) + '</span></a>' : '') + '</nav>' +
      '<div class="rail-foot"><div class="seg" id="lang" role="group" aria-label="Language">' + ['en', 'uz', 'ru'].map(l => '<button data-l="' + l + '" class="' + (UI.lang === l ? 'on' : '') + '">' + l.toUpperCase() + '</button>').join('') + '</div>' +
      '<div class="small"><b>' + esc(App.me.name) + '</b>' + (App.me.group ? '<div class="muted tiny">' + esc(App.me.group.name) + '</div>' : '') + '</div>' +
      authorLink('btn sm ghost rail-author') + (window.PWA ? PWA.button('sm') : '') +
      (Platform.mode === 'server' ? '<button class="btn sm ghost" id="logout" style="justify-content:flex-start">' + icon('logout') + esc(t('Log out')) + '</button>' : '') + '</div></aside>' +
      '<div class="main">' + (Platform.roleBar ? Platform.roleBar() : '') + '<header class="topbar"><button class="btn ghost sm menu-btn" id="menu" aria-label="Menu">' + icon('menu') + '</button><div class="title">' + esc(t(active[2])) + '</div><div class="grow"></div><div id="top-actions" class="row"></div></header>' +
      '<main class="content" id="view"></main></div>' + tabBar(nav, active) + '</div>';
    $$('#lang [data-l]').forEach(b => b.onclick = () => { UI.setLang(b.dataset.l); App.render(); });
    if ($('#logout')) $('#logout').onclick = async () => { await Platform.logout(); location.hash = ''; location.reload(); };
    if ($('#tab-menu')) $('#tab-menu').onclick = () => $('#menu').click();
    $('#menu').onclick = () => { $('#rail').classList.add('open'); const s = document.createElement('div'); s.className = 'scrim'; s.onclick = () => { $('#rail').classList.remove('open'); s.remove(); }; document.body.appendChild(s); };
    $$('#rail .nav a').forEach(a => a.addEventListener('click', () => { App.params = {}; $('#rail').classList.remove('open'); const s = $('.scrim'); if (s) s.remove(); }));
    if (Platform.bindRoleBar) Platform.bindRoleBar();
    const view = $('#view');
    try { await V[route](view); } catch (e) { UI.fail(e); view.innerHTML = '<div class="empty"><h3>' + esc(t('Something went wrong')) + '</h3><p>' + esc(e.message) + '</p></div>'; }
    window.scrollTo(0, 0);
  };

  /* Phone / tablet: app-style tab bar at the bottom with the 4 most used sections + Menu (all sections). */
  const TABS = { teacher: ['dashboard', 'attendance', 'grading', 'groups'], student: ['home', 'mytasks', 'games', 'points'] };
  const TAB_LABEL = { 'Groups & students': 'Groups', 'Points & participation': 'Points', 'My points': 'Points', 'My tasks': 'Tasks', 'Word practice': 'Practice' };
  function tabBar(nav, active) {
    const keys = App.isFree && App.isFree() ? ['home', 'practice', 'talk', 'battle'] : TABS[App.me.role === 'teacher' ? 'teacher' : 'student'];
    const items = keys.map(k => nav.find(n => n[0] === k)).filter(Boolean);
    const lbl = (n) => t(TAB_LABEL[n[2]] || n[2]);
    return '<nav class="tabbar" aria-label="' + esc(t('Main')) + '">' + items.map(n => '<a href="#' + n[0] + '" class="' + (n === active ? 'on' : '') + '">' + icon(n[1]) + '<span>' + esc(lbl(n)) + '</span></a>').join('') +
      '<button type="button" id="tab-menu">' + icon('menu') + '<span>' + esc(t('Menu')) + '</span></button></nav>';
  }

  /* The two open courses, as visitors see them (/kurslar). */
  App.openCourses = function () {
    const tile = (cls, href, img, name, sub, group) => '<div class="oc ' + cls + '"><img src="' + img + '" alt="" loading="lazy"><div class="oc-b"><h3>' + esc(name) + '</h3><p>' + esc(sub) + '</p><div class="row"><a class="btn sm" href="' + href + '" target="_blank" rel="noopener">' + esc(t('Open the page')) + '</a>' + group + '</div></div></div>';
    return '<section style="margin-bottom:22px"><div class="row between" style="margin-bottom:10px"><h2>' + esc(t('Free courses open to everyone')) + '</h2><a class="small" href="/kurslar" target="_blank" rel="noopener">' + esc(t('What visitors see')) + '</a></div><div class="oc-grid">' +
      tile('zh', '/hsk1', '/author/julia-xitoy.jpg', t('Chinese'), t('HSK 1 · 3 free lessons'), '<a class="btn sm" href="/speaking/leads" target="_blank" rel="noopener">' + esc(t('Who signed up')) + '</a>') +
      tile('en', '/bepul', '/author/julia-ingliz.jpg', t('English'), t('A1 from zero · 5 free lessons'), '<a class="btn sm" href="/bepul/royxat.csv">' + esc(t('Who signed up')) + '</a>') + '</div></section>';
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
      App.openCourses() +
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
        '<div class="grid-2 split-list"><div class="stack-sm">' + groups.map(x => '<div class="card click" data-g="' + x.id + '" style="padding:12px;' + (x.id === gid ? 'border-color:var(--brand);background:var(--brand-soft)' : '') + '"><div class="row between"><b>' + esc(x.name) + '</b><span class="pill num">' + x.count + '</span></div>' + (x.faculty || x.schedule ? '<div class="tiny muted">' + esc([x.faculty, x.schedule, x.room].filter(Boolean).join(' · ')) + '</div>' : '') + '</div>').join('') + '</div>' +
        '<div class="card stack"><div class="row between"><div><h2>' + esc(g.name) + '</h2><p class="muted small">' + esc([g.faculty, g.schedule, g.room].filter(Boolean).join(' · ')) + '</p></div><div class="row"><button class="btn sm" id="editg">' + icon('edit') + esc(t('Edit group')) + '</button>' + (g.free ? '<a class="btn sm primary" href="/bepul/royxat.csv">' + icon('down') + 'Excel: bepul kursga yozilganlar</a>' : '<button class="btn sm" id="cards">' + icon('down') + esc(t('Login cards (PDF)')) + '</button>') + '</div></div>' +
        (g.free ? '<div class="notice small">Bu guruhga odamlar o‘zlari yoziladi: <b>' + esc(location.origin) + '/bepul</b>. Ular faqat «Bepul start» kursini ko‘radi, boshqa kurslar yopiq. Login = telefon / Telegram, parolni o‘zlari tanlagan.</div>' : '') +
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
    if ($('#cards')) $('#cards').onclick = (e) => UI.busy(e.currentTarget, () => UI.exportPdf('Logins_' + g.name, t('Student logins') + ' — ' + g.name, (Platform.loginUrl ? Platform.loginUrl() + '  ·  ' : '') + t('Change the password after the first login.'),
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
