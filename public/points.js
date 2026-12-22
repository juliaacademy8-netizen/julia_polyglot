/* Points & participation: every game a student finishes and every graded task gives points.
 * Teacher: table per group (who took part, points, places) with a live view for today's lesson and Excel export.
 * Student: my points, my place and my group's leaderboard. */
(function () {
  'use strict';
  const { esc, icon, $, $$ } = UI;
  const V = App.views;
  const ON = 'border-color:var(--brand);color:var(--brand)';
  const PERIODS = [['today', 'Today'], ['week', 'This week'], ['all', 'All time']];
  const when = (iso) => { if (!iso) return '—'; const d = new Date(iso); const today = new Date().toDateString() === d.toDateString(); return today ? d.toTimeString().slice(0, 5) : d.toLocaleDateString(UI.lang === 'en' ? 'en-GB' : UI.lang, { day: 'numeric', month: 'short' }) + ' ' + d.toTimeString().slice(0, 5); };
  const medal = (p) => p === 1 ? '🥇' : p === 2 ? '🥈' : p === 3 ? '🥉' : (p ? p : '—');
  let timer = null;

  V.points = async function (el) {
    clearInterval(timer);
    const teacher = App.me.role === 'teacher';
    const [courses, groups] = await Promise.all([App.call('courses'), teacher ? App.call('groups') : Promise.resolve([])]);
    const prm = App.params;
    const cid = prm.courseId || App.cache.courseId || ((courses.find(c => /A1 English/.test(c.name)) || courses[0] || {}).id) || '';
    if (cid) App.cache.courseId = cid;
    const course = courses.find(c => c.id === cid);
    const weeks = cid ? ((await App.call('course', { id: cid }).catch(() => null)) || {}).weeks || [] : [];
    const gid = teacher ? (prm.groupId && groups.some(g => g.id === prm.groupId) ? prm.groupId : (App.cache.pointsGroup && groups.some(g => g.id === App.cache.pointsGroup) ? App.cache.pointsGroup : (groups[0] || {}).id)) : '';
    if (teacher && gid) App.cache.pointsGroup = gid;
    const period = prm.period || (teacher ? 'today' : 'all');
    const week = prm.week || '';
    const go = (ch) => App.go('points', Object.assign({ courseId: cid, groupId: gid, period, week }, ch));
    const d = await App.call('points', { courseId: cid, groupId: gid, period, week });

    const filters = '<div class="row" style="margin-bottom:12px;flex-wrap:wrap;gap:10px">' +
      (courses.length > 1 ? '<label class="f" style="min-width:200px">' + esc(t('Course')) + App.courseSelect(courses, cid) + '</label>' : '') +
      (teacher ? '<label class="f">' + esc(t('Group')) + '<select class="i" id="pg">' + groups.map(g => UI.opt(g.id, g.name, gid)).join('') + '</select></label>' : '') +
      '<label class="f">' + esc(t('Unit / week')) + '<select class="i" id="pw">' + UI.opt('', t('All units'), week) + weeks.map(w => UI.opt(w.n, w.title || t('Week {n}', { n: w.n }), week)).join('') + '</select></label>' +
      '<div class="chips" style="align-self:flex-end">' + PERIODS.map(p => '<button class="chip" data-per="' + p[0] + '" style="' + (period === p[0] ? ON : '') + '">' + esc(t(p[1])) + '</button>').join('') + '</div></div>';

    if (!teacher) return renderStudent(el, d, filters, go);

    const rows = d.rows;
    const none = rows.filter(r => r.games + r.tasks + (r.teamGames || 0) === 0);
    const gname = (groups.find(g => g.id === gid) || {}).name || '';
    el.innerHTML = App.head(t('Points & participation'), t('Each student plays on their own phone. Every finished game gives points (best score of each game counts) and graded tasks add their score. Use "Today" during the lesson to see who has taken part.'),
      '<button class="btn" id="px">' + icon('down') + 'Excel</button><button class="btn" id="pr">' + icon('history') + esc(t('Refresh')) + '</button>') + filters +
      (!groups.length ? App.empty(t('No groups yet')) : !rows.length ? App.empty(t('No students in this group')) :
        '<div class="row" style="gap:12px;margin-bottom:12px;flex-wrap:wrap">' +
        '<div class="card stat"><div class="tiny muted">' + esc(t('Took part')) + '</div><div class="big">' + d.participated + ' / ' + d.students + '</div></div>' +
        '<div class="card stat"><div class="tiny muted">' + esc(t('Games finished')) + '</div><div class="big">' + rows.reduce((s, r) => s + r.attempts, 0) + '</div></div>' +
        '<div class="card stat"><div class="tiny muted">' + esc(t('Top student')) + '</div><div class="big" style="font-size:18px">' + esc(rows[0] && rows[0].total ? rows[0].name + ' · ' + rows[0].total : '—') + '</div></div>' +
        (period === 'today' ? '<div class="card stat"><div class="tiny muted">' + esc(t('Live')) + '</div><div class="small">' + esc(t('Updates every 20 seconds')) + '</div></div>' : '') + '</div>' +
        (none.length ? '<div class="panel" style="margin-bottom:12px"><b>' + esc(t('Not taken part yet ({n})', { n: none.length })) + ':</b> ' + none.map(r => esc(r.name)).join(', ') + '</div>' : '<div class="panel" style="margin-bottom:12px">✅ ' + esc(t('Everyone has taken part.')) + '</div>') +
        '<div class="tbl-wrap"><table class="tbl"><thead><tr><th class="n">#</th><th class="sticky">' + esc(t('Student')) + '</th><th class="n">' + esc(t('Games played')) + '</th><th class="n">' + esc(t('Plays')) + '</th><th class="n">' + esc(t('Game points')) + '</th><th class="n">' + esc(t('Tasks done')) + '</th><th class="n">' + esc(t('Task points')) + '</th><th class="n">' + esc(t('Team games')) + '</th><th class="n">' + esc(t('Total points')) + '</th><th>' + esc(t('Last activity')) + '</th></tr></thead><tbody>' +
        rows.map(r => '<tr class="click" data-st="' + r.id + '"' + (r.games + r.tasks + (r.teamGames || 0) === 0 ? ' style="opacity:.6"' : '') + '><td class="n">' + medal(r.place) + '</td><td class="sticky">' + esc(r.name) + '</td><td class="n">' + r.games + '</td><td class="n">' + r.attempts + '</td><td class="n">' + r.gamePoints + '</td><td class="n">' + r.tasks + '</td><td class="n">' + r.taskPoints + '</td><td class="n">' + (r.teamPoints || 0) + '</td><td class="n"><b>' + r.total + '</b></td><td class="small">' + esc(when(r.last)) + '</td></tr>').join('') +
        '</tbody></table></div><p class="tiny muted" style="margin-top:8px">' + esc(t('Click a student to see each game and task. A student can replay a game; only the best score counts, so points cannot be collected twice.')) + '</p>');

    bindFilters(el, go);
    $('#pr').onclick = () => App.render();
    $$('[data-st]', el).forEach(tr => tr.onclick = () => detailModal(rows.find(r => r.id === tr.dataset.st), d.activities));
    $('#px').onclick = (e) => UI.busy(e.currentTarget, () => {
      const head = ['#', t('Student'), t('Games played'), t('Plays'), t('Game points'), t('Tasks done'), t('Task points'), t('Team games'), t('Total points'), t('Last activity')];
      const sum = rows.map(r => [r.place || '', r.name, r.games, r.attempts, r.gamePoints, r.tasks, r.taskPoints, r.teamPoints || 0, r.total, r.last ? when(r.last) : '']);
      const acts = d.activities;
      const mat = [[t('Student')].concat(acts.map(a => a.title + (a.max ? ' (' + a.max + ')' : '')))].concat(rows.map(r => [r.name].concat(acts.map(a => { const x = r.acts[a.id]; return !x ? '' : x.pending ? t('to check') : x.best; }))));
      const per = (PERIODS.find(p => p[0] === period) || [0, ''])[1];
      return UI.exportExcel('Points_' + gname + '_' + period + (week ? '_week' + week : ''), [{ name: t('Points'), rows: [[gname + ' · ' + t(per) + (week ? ' · ' + t('Week {n}', { n: week }) : '') + ' · ' + new Date().toLocaleString()], []].concat([head], sum) }, { name: t('Each game and task'), rows: mat }]);
    });
    if (period === 'today') timer = setInterval(() => { if (location.hash.slice(1) !== 'points' || !document.body.contains(el) || $('.modal')) return; App.render(); }, 20000);
  };

  function bindFilters(el, go) {
    const cs = $('[name=courseId]', el); if (cs) cs.onchange = (e) => go({ courseId: e.target.value, week: '' });
    const pg = $('#pg', el); if (pg) pg.onchange = (e) => go({ groupId: e.target.value });
    $('#pw', el).onchange = (e) => go({ week: e.target.value });
    $$('[data-per]', el).forEach(b => b.onclick = () => go({ period: b.dataset.per }));
  }

  function actList(r, acts) {
    const list = (acts || []).map(a => ({ a, x: r.acts[a.id] }));
    const done = list.filter(z => z.x), todo = list.filter(z => !z.x && z.a.kind === 'game');
    return '<div class="stack-sm">' + (done.length ? done.map(({ a, x }) => '<div class="row between" style="border-bottom:1px solid var(--line);padding:6px 0"><span>' + (a.kind === 'game' ? '🎮 ' : a.kind === 'team' ? '' : '📝 ') + esc(a.title) + (x.teamName ? ' <span class="tiny muted">' + esc(x.teamName) + (x.place ? ' · ' + x.place + '-' + esc(t('place')) : '') + '</span>' : '') + (x.n > 1 ? ' <span class="tiny muted">' + esc(t('played {n} times', { n: x.n })) + '</span>' : '') + '</span><b>' + (x.pending ? '<span class="pill warn">' + esc(t('to check')) + '</span>' : esc(x.best + (x.of ? ' / ' + x.of : ''))) + '</b></div>').join('') : '<p class="muted">' + esc(t('Nothing yet.')) + '</p>') +
      (todo.length ? '<details style="margin-top:8px"><summary class="small">' + esc(t('Not played yet ({n})', { n: todo.length })) + '</summary><p class="small muted">' + todo.map(z => esc(z.a.title)).join(' · ') + '</p></details>' : '') + '</div>';
  }
  function detailModal(r, acts) {
    if (!r) return;
    UI.modal({ title: r.name + ' — ' + r.total + ' ' + t('points'), wide: true, noFocus: true, body: actList(r, acts) });
  }

  function renderStudent(el, d, filters, go) {
    const me = d.rows.find(r => r.id === d.me) || { total: 0, games: 0, attempts: 0, tasks: 0, acts: {} };
    el.innerHTML = App.head(t('My points'), t('Play the unit games on your phone and do your tasks. Every finished game gives points; your best score in each game counts. Your teacher sees your points.'), '<button class="btn primary" id="tog">' + icon('game') + esc(t('Play games')) + '</button>') + filters +
      '<div class="row" style="gap:12px;margin-bottom:14px;flex-wrap:wrap">' +
      '<div class="card stat"><div class="tiny muted">' + esc(t('My points')) + '</div><div class="big">⭐ ' + me.total + '</div></div>' +
      '<div class="card stat"><div class="tiny muted">' + esc(t('My place in the group')) + '</div><div class="big">' + (me.place ? medal(me.place) + ' <span class="small muted">/ ' + d.rows.length + '</span>' : '—') + '</div></div>' +
      '<div class="card stat"><div class="tiny muted">' + esc(t('Games played')) + '</div><div class="big">' + me.games + '</div></div>' +
      '<div class="card stat"><div class="tiny muted">' + esc(t('Tasks done')) + '</div><div class="big">' + me.tasks + '</div></div></div>' +
      '<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))"><div class="card"><h3>' + esc(t('Group leaderboard')) + '</h3><div class="stack-sm">' +
      d.rows.filter(r => r.total > 0).slice(0, 15).map(r => '<div class="row between" style="padding:6px 8px;border-radius:8px;' + (r.id === d.me ? 'background:var(--brand-soft);font-weight:700' : '') + '"><span>' + medal(r.place) + ' &nbsp;' + esc(r.name) + '</span><b>' + r.total + '</b></div>').join('') +
      (d.rows.some(r => r.total > 0) ? '' : '<p class="muted">' + esc(t('No points yet. Be the first!')) + '</p>') + '</div></div>' +
      '<div class="card"><h3>' + esc(t('My games and tasks')) + '</h3>' + actList(me, d.activities) + '</div></div>';
    bindFilters(el, go);
    $('#tog').onclick = () => App.go('games');
  }
})();
