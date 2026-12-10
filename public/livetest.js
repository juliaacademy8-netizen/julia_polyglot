/* Live test in class (teacher): pick a group and a test (or all 4 final-exam variants).
 * Board: the test on the big screen (questions one by one, site link + QR), and every student of the group:
 * NOT JOINED (red) / working k of N / finished with score and grade. Refreshes every 4 seconds. */
(function () {
  'use strict';
  const { esc, $, $$ } = UI;
  const V = App.views;
  const SITE = location.origin;
  let timer = null;
  const AUTO = ['quiz', 'final', 'midterm', 'daily', 'worksheet'];
  const autoGraded = (x) => (x.questions || []).length && (x.questions || []).every(q => ['mcq', 'tf', 'gap', 'short'].includes(q.type));

  V.livetest = async function (el) {
    clearInterval(timer);
    const [courses, groups] = await Promise.all([App.call('courses'), App.call('groups')]);
    const cid = App.params.courseId || App.cache.courseId || ((courses.find(c => /A1 English/.test(c.name)) || courses[0] || {}).id) || '';
    const all = cid ? await App.call('assignments', { courseId: cid }) : [];
    const tests = all.filter(x => AUTO.includes(x.category) && autoGraded(x) && x.published).sort((p, q) => (Number(q.week) || 0) - (Number(p.week) || 0) || String(p.title).localeCompare(String(q.title)));
    const finals = tests.filter(x => x.category === 'final' && /Variant/.test(x.title)).sort((p, q) => String(p.title).localeCompare(String(q.title)));
    const gid = App.params.groupId && groups.some(g => g.id === App.params.groupId) ? App.params.groupId : (App.cache.liveGroup && groups.some(g => g.id === App.cache.liveGroup) ? App.cache.liveGroup : (groups[0] || {}).id);
    if (gid) App.cache.liveGroup = gid;
    const pick = App.params.test || App.cache.liveTest || (finals.length ? 'finals' : (tests[0] || {}).id || '');
    App.cache.liveTest = pick;
    const ids = pick === 'finals' ? finals.map(x => x.id) : [pick].filter(Boolean);
    const shown = (App.params.show && tests.find(x => x.id === App.params.show)) || tests.find(x => x.id === ids[0]);
    const go = (ch) => App.go('livetest', Object.assign({ courseId: cid, groupId: gid, test: pick }, ch));

    if (!tests.length) { el.innerHTML = App.head(t('Live test in class')) + App.empty(t('No published tests yet'), t('Publish a test first (Tasks & quizzes).')); return; }

    el.innerHTML = App.head(t('Live test in class'), t('Students do the test on their phones; you see who has not joined, who is working and who has finished.'),
      '<button class="btn primary" id="lt-full">⛶ ' + esc(t('Full screen (board)')) + '</button>') +
      '<div class="row" style="flex-wrap:wrap;gap:10px;margin-bottom:12px">' +
      '<label class="f">' + esc(t('Group')) + '<select class="i" id="lt-g">' + groups.map(g => UI.opt(g.id, g.name, gid)).join('') + '</select></label>' +
      '<label class="f" style="min-width:280px">' + esc(t('Test')) + '<select class="i" id="lt-t">' +
      (finals.length ? UI.opt('finals', t('Final exam — all {n} variants', { n: finals.length }), pick) : '') +
      tests.map(x => UI.opt(x.id, x.title, pick)).join('') + '</select></label></div>' +
      '<div id="lt-board" class="lt-board">' +
      '<div class="lt-top"><div><div class="lt-k">' + esc(t('Open on your phone')) + '</div><div class="lt-url">' + esc(SITE.replace(/^https?:\/\//, '')) + '</div>' +
      '<div class="lt-how">' + esc(t('Log in → My tasks →')) + ' <b>' + esc(pick === 'finals' ? t('Final exam — Variant 1, 2, 3 or 4 (your teacher tells you which)') : (shown || {}).title || '') + '</b></div></div>' +
      '<div id="lt-qr" class="lt-qr"></div></div>' +
      '<div class="lt-counts" id="lt-c"></div>' +
      '<div class="lt-grid"><div class="lt-q card" id="lt-q"></div><div class="lt-list card" id="lt-l"></div></div></div>';

    $('#lt-g').onchange = (e) => go({ groupId: e.target.value });
    $('#lt-t').onchange = (e) => go({ test: e.target.value, show: '' });
    $('#lt-full').onclick = () => { const b = $('#lt-board'); (b.requestFullscreen ? b.requestFullscreen() : Promise.reject()).catch(() => b.classList.toggle('lt-fs')); };
    fetch('/api/qr.svg?t=' + encodeURIComponent(SITE), { credentials: 'same-origin' }).then(r => r.ok ? r.text() : '').then(svg => { const q = $('#lt-qr'); if (q && svg) q.innerHTML = svg; }).catch(() => {});

    // the test on the board: one question at a time (answers hidden until the teacher shows them)
    let qi = 0, showAns = false;
    const qs = (shown && shown.questions) || [];
    const drawQ = () => {
      const q = qs[qi]; const box = $('#lt-q'); if (!box) return;
      box.innerHTML = '<div class="row between" style="margin-bottom:8px;flex-wrap:wrap;gap:6px">' +
        (pick === 'finals' ? '<select class="i" id="lt-v" style="max-width:260px">' + finals.map(x => UI.opt(x.id, x.title, shown.id)).join('') + '</select>' : '<b>' + esc(shown.title) + '</b>') +
        '<span class="lt-n">' + (qi + 1) + ' / ' + qs.length + '</span></div>' +
        (q ? '<div class="lt-qt">' + esc(q.q) + '</div><div class="lt-ops">' + (q.type === 'tf' ? ['True', 'False'] : (q.options || [])).map((o, k) =>
          '<div class="lt-op' + (showAns && String(o).trim().toLowerCase() === String(q.answer || '').trim().toLowerCase() ? ' ok' : '') + '"><b>' + 'ABCDEF'[k] + ')</b> ' + esc(o) + '</div>').join('') + '</div>' : '') +
        '<div class="row" style="margin-top:12px;gap:8px;flex-wrap:wrap"><button class="btn" id="lt-p">← ' + esc(t('Back')) + '</button><button class="btn primary" id="lt-nx">' + esc(t('Next')) + ' →</button>' +
        '<button class="btn ghost" id="lt-a">' + esc(showAns ? t('Hide answer') : t('Show answer')) + '</button></div>';
      $('#lt-p').onclick = () => { qi = Math.max(0, qi - 1); showAns = false; drawQ(); };
      $('#lt-nx').onclick = () => { qi = Math.min(qs.length - 1, qi + 1); showAns = false; drawQ(); };
      $('#lt-a').onclick = () => { showAns = !showAns; drawQ(); };
      if ($('#lt-v')) $('#lt-v').onchange = (e) => go({ show: e.target.value });
    };
    drawQ();
    document.onkeydown = (e) => { if (location.hash.slice(1) !== 'livetest' || /input|select|textarea/i.test((e.target || {}).tagName)) return; if (e.key === 'ArrowRight') $('#lt-nx') && $('#lt-nx').click(); if (e.key === 'ArrowLeft') $('#lt-p') && $('#lt-p').click(); };

    const draw = async () => {
      if (location.hash.slice(1) !== 'livetest' || !$('#lt-l')) { clearInterval(timer); return; }
      let d; try { d = await App.call('liveStatus', { assignmentIds: ids, groupId: gid }); } catch (e) { return; }
      const c = d.counts;
      $('#lt-c').innerHTML =
        '<div class="lt-cnt bad"><b>' + c.none + '</b><span>' + esc(t('Not joined')) + '</span></div>' +
        '<div class="lt-cnt warn"><b>' + c.working + '</b><span>' + esc(t('Working now')) + '</span></div>' +
        '<div class="lt-cnt good"><b>' + c.done + '</b><span>' + esc(t('Finished')) + '</span></div>' +
        '<div class="lt-cnt"><b>' + c.students + '</b><span>' + esc(t('Students in the group')) + '</span></div>';
      const none = d.rows.filter(r => r.state === 'none');
      const work = d.rows.filter(r => r.state === 'working').sort((p, q) => q.answered - p.answered);
      const done = d.rows.filter(r => r.state === 'done' || r.state === 'sent').sort((p, q) => (q.score || 0) - (p.score || 0));
      const vshort = (r) => (pick === 'finals' && r.test ? ' <span class="tiny muted">' + esc((r.test.match(/Variant \d/) || [''])[0]) + '</span>' : '') + (r.other ? ' <span class="pill warn tiny">' + esc(r.group || t('no group')) + '</span>' : '');
      $('#lt-l').innerHTML =
        '<h3 class="lt-h bad">' + esc(t('Not joined')) + ' (' + none.length + ')</h3>' +
        (none.length ? '<div class="lt-chips">' + none.map(r => '<span class="lt-chip bad">' + esc(r.name) + '</span>').join('') + '</div>' : '<p class="muted">' + esc(t('Everybody has joined.')) + '</p>') +
        '<h3 class="lt-h warn">' + esc(t('Working now')) + ' (' + work.length + ')</h3>' +
        work.map(r => '<div class="lt-row"><span>' + esc(r.name) + vshort(r) + '</span><span class="lt-bar"><i style="width:' + Math.round(r.answered / (r.total || 1) * 100) + '%"></i></span><span class="num">' + r.answered + ' / ' + r.total + '</span></div>').join('') +
        '<h3 class="lt-h good">' + esc(t('Finished')) + ' (' + done.length + ')</h3>' +
        done.map(r => '<div class="lt-row"><span>' + esc(r.name) + vshort(r) + '</span><span class="num"><b>' + (r.score == null ? esc(t('waiting')) : UI.n1(r.score) + ' / ' + r.max) + '</b>' + (r.grade ? ' · ' + r.pct + '% · ' + esc(t('Grade')) + ' ' + r.grade : '') + '</span></div>').join('') +
        '<p class="tiny muted" style="margin-top:8px">' + esc(t('Updates every 4 seconds.')) + ' ' + new Date().toTimeString().slice(0, 8) + '</p>';
    };
    await draw();
    timer = setInterval(draw, 4000);
  };
})();
