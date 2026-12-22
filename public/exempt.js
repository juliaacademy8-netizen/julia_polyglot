/* Exam exemption list (teacher): for each group, who attended and took part well.
 * Attendance %, points (games + graded tasks), tasks done and joriy; a suggestion from adjustable thresholds;
 * the teacher ticks the final decision (saved on the site). Excel and black-and-white print per group. */
(function () {
  'use strict';
  const { esc, icon, $, $$ } = UI;
  const V = App.views;

  const eff = (r) => r.decision != null ? r.decision : r.suggest;
  const pct = (v) => v == null ? '—' : v + '%';
  const jor = (r) => r.joriy && r.joriy.max ? r.joriy.got + ' / ' + r.joriy.max : '—';

  V.exempt = async function (el) {
    const [courses, groups] = await Promise.all([App.call('courses'), App.call('groups')]);
    const prm = App.params;
    const cid = prm.courseId || App.cache.courseId || ((courses.find(c => /A1 English/.test(c.name)) || courses[0] || {}).id) || '';
    if (cid) App.cache.courseId = cid;
    const gid = prm.groupId || App.cache.exGroup || 'all';
    App.cache.exGroup = gid;
    const go = (ch) => App.go('exempt', Object.assign({ courseId: cid, groupId: gid }, ch));
    const d = await App.call('exemption', { courseId: cid, groupId: gid });
    const R = d.rules;

    const filters = '<div class="row" style="margin-bottom:12px;flex-wrap:wrap;gap:10px;align-items:flex-end">' +
      (courses.length > 1 ? '<label class="f" style="min-width:200px">' + esc(t('Course')) + App.courseSelect(courses, cid) + '</label>' : '') +
      '<label class="f">' + esc(t('Group')) + '<select class="i" id="eg">' + UI.opt('all', t('All groups'), gid) + groups.map(g => UI.opt(g.id, g.name, gid)).join('') + '</select></label></div>' +
      '<div class="panel" style="margin-bottom:14px"><b>' + esc(t('Suggestion rule')) + '</b> <span class="small muted">' + esc(t('(you can change it; your ticks are the final decision)')) + '</span>' +
      '<div class="row" style="gap:10px;flex-wrap:wrap;margin-top:8px;align-items:flex-end">' +
      '<label class="f">' + esc(t('Attendance at least, %')) + '<input class="i" type="number" min="0" max="100" id="ra" value="' + R.minAtt + '" style="width:110px"></label>' +
      '<label class="f">' + esc(t('Points at least, % of the group’s best')) + '<input class="i" type="number" min="0" max="100" id="rp" value="' + R.minPointsPct + '" style="width:110px"></label>' +
      '<label class="f">' + esc(t('Tasks done at least')) + '<input class="i" type="number" min="0" id="rt" value="' + R.minTasks + '" style="width:110px"></label>' +
      '<button class="btn" id="rs">' + esc(t('Apply rule')) + '</button></div></div>';

    const total = d.groups.reduce((s, g) => s + g.rows.length, 0);
    const yes = d.groups.reduce((s, g) => s + g.rows.filter(eff).length, 0);
    el.innerHTML = App.head(t('Exam exemption list'), t('Students who attended and took part well. The site suggests names from attendance and points; tick or untick to make your final list, then download or print it.'),
      '<button class="btn primary" id="pl">📋 ' + esc(t('Paste my list')) + '</button><button class="btn" id="ex">' + icon('down') + 'Excel</button><button class="btn" id="pa">🖨 ' + esc(t('Print: exempt only')) + '</button><button class="btn" id="pf">🖨 ' + esc(t('Print: full list')) + '</button>') + filters +
      (!d.groups.length ? App.empty(t('No groups yet')) :
        '<div class="row" style="gap:12px;margin-bottom:12px;flex-wrap:wrap"><div class="card stat"><div class="tiny muted">' + esc(t('Exempt')) + '</div><div class="big">' + yes + ' / ' + total + '</div></div></div>' +
        d.groups.map(groupBlock).join(''));

    const cs = $('[name=courseId]', el); if (cs) cs.onchange = (e) => go({ courseId: e.target.value });
    $('#eg').onchange = (e) => go({ groupId: e.target.value });
    $('#rs').onclick = (e) => UI.busy(e.currentTarget, async () => {
      await App.call('saveExemptionRules', { courseId: cid, minAtt: $('#ra').value, minPointsPct: $('#rp').value, minTasks: $('#rt').value });
      App.render();
    });
    const find = (id) => { for (const g of d.groups) { const r = g.rows.find(x => x.id === id); if (r) return r; } return null; };
    $$('[data-ex]', el).forEach(cb => cb.onchange = async () => {
      const r = find(cb.dataset.ex); const v = cb.checked;
      try { await App.call('setExemption', { courseId: cid, studentId: r.id, value: v }); r.decision = v; cb.closest('tr').classList.toggle('ex-yes', v); updateCounts(el, d); }
      catch (er) { cb.checked = !v; UI.fail(er); }
    });
    $$('[data-acc]', el).forEach(b => b.onclick = (e) => UI.busy(e.currentTarget, async () => {
      const g = d.groups.find(x => x.id === b.dataset.acc);
      await App.call('setExemption', { courseId: cid, items: g.rows.map(r => ({ studentId: r.id, value: r.suggest })) });
      App.render();
    }));
    $$('[data-clr]', el).forEach(b => b.onclick = async (e) => {
      if (!await UI.confirm(t('Remove your ticks in this group and go back to the suggestion?'))) return;
      const g = d.groups.find(x => x.id === b.dataset.clr);
      await UI.busy(e.currentTarget, async () => { await App.call('setExemption', { courseId: cid, items: g.rows.map(r => ({ studentId: r.id, value: null })) }); App.render(); });
    });
    $('#ex').onclick = (e) => UI.busy(e.currentTarget, () => excel(d));
    $('#pl').onclick = () => pasteModal(d, cid);
    $('#pa').onclick = () => printList(d, true);
    $('#pf').onclick = () => printList(d, false);
  };

  function updateCounts(el, d) {
    d.groups.forEach(g => { const c = $('[data-cnt="' + g.id + '"]', el); if (c) c.textContent = g.rows.filter(eff).length + ' / ' + g.rows.length; });
    const big = $('.stat .big', el); if (big) big.textContent = d.groups.reduce((s, g) => s + g.rows.filter(eff).length, 0) + ' / ' + d.groups.reduce((s, g) => s + g.rows.length, 0);
  }

  function groupBlock(g) {
    const head = '<div class="row between" style="margin:18px 0 8px;flex-wrap:wrap;gap:8px"><h2 style="margin:0">' + esc(g.name) + ' <span class="small muted">· ' + esc(t('Exempt')) + ': <b data-cnt="' + g.id + '">' + g.rows.filter(eff).length + ' / ' + g.rows.length + '</b> · ' + esc(t('Lessons marked: {n}', { n: g.lessons })) + '</span></h2>' +
      '<div class="row" style="gap:6px"><button class="btn sm" data-acc="' + g.id + '">✓ ' + esc(t('Tick as suggested')) + '</button><button class="btn sm ghost" data-clr="' + g.id + '">' + esc(t('Reset')) + '</button></div></div>';
    if (!g.rows.length) return head + '<p class="muted">' + esc(t('No students in this group')) + '</p>';
    return head + (g.lessons ? '' : '<p class="small muted">' + esc(t('No attendance marked yet in this group, so only points are used.')) + '</p>') +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th class="n">' + esc(t('Exempt')) + '</th><th class="n">#</th><th class="sticky">' + esc(t('Student')) + '</th><th class="n">' + esc(t('Attendance')) + '</th><th class="n">' + esc(t('Present / absent')) + '</th><th class="n">' + esc(t('Total points')) + '</th><th class="n">' + esc(t('Games played')) + '</th><th class="n">' + esc(t('Tasks done')) + '</th><th class="n">Joriy</th><th>' + esc(t('Suggestion')) + '</th></tr></thead><tbody>' +
      g.rows.map((r, i) => '<tr class="' + (eff(r) ? 'ex-yes' : '') + '"><td class="n"><input type="checkbox" data-ex="' + r.id + '" style="width:20px;height:20px"' + (eff(r) ? ' checked' : '') + '></td><td class="n">' + (i + 1) + '</td><td class="sticky">' + esc(r.name) + '</td>' +
        '<td class="n"' + (r.okAtt ? '' : ' style="color:var(--danger,#b42318)"') + '>' + pct(r.att.pct) + '</td><td class="n small">' + r.att.P + ' / ' + r.att.A + (r.att.L ? ' <span class="muted">(' + esc(t('late')) + ' ' + r.att.L + ')</span>' : '') + '</td>' +
        '<td class="n"' + (r.okPts ? '' : ' style="color:var(--danger,#b42318)"') + '><b>' + r.total + '</b> <span class="tiny muted">' + r.ptsPct + '%</span></td><td class="n">' + r.games + '</td><td class="n"' + (r.okTasks ? '' : ' style="color:var(--danger,#b42318)"') + '>' + r.tasks + '</td><td class="n">' + esc(jor(r)) + '</td>' +
        '<td class="small">' + (r.suggest ? '<span class="pill good">' + esc(t('Suggested')) + '</span>' : '<span class="muted">' + esc(reason(r)) + '</span>') + (r.decision != null && r.decision !== r.suggest ? ' <span class="pill warn">' + esc(t('your choice')) + '</span>' : '') + '</td></tr>').join('') +
      '</tbody></table></div>';
  }

  function reason(r) {
    const a = []; if (!r.okAtt) a.push(t('low attendance')); if (!r.okPts) a.push(t('few points')); if (!r.okTasks) a.push(t('few tasks'));
    return a.join(', ') || t('no activity');
  }

  function excel(d) {
    const head = ['#', t('Student'), t('Exempt'), t('Attendance') + ' %', t('Present'), t('Absent'), t('Late'), t('Total points'), t('Games played'), t('Tasks done'), 'Joriy', t('Suggestion')];
    const sheets = d.groups.map(g => ({ name: g.name, rows: [[t('Exam exemption list') + ' — ' + g.name], [new Date().toLocaleDateString('en-GB') + (d.teacherName ? ' · ' + d.teacherName : '')], [], head]
      .concat(g.rows.map((r, i) => [i + 1, r.name, eff(r) ? t('Yes') : t('No'), r.att.pct == null ? '' : r.att.pct, r.att.P, r.att.A, r.att.L, r.total, r.games, r.tasks, jor(r), r.suggest ? t('Suggested') : reason(r)])) }));
    if (d.groups.length > 1) sheets.unshift({ name: t('Exempt'), rows: [[t('Group'), t('Student'), t('Attendance') + ' %', t('Total points')]].concat(...d.groups.map(g => g.rows.filter(eff).map(r => [g.name, r.name, r.att.pct == null ? '' : r.att.pct, r.total]))) });
    return UI.exportExcel('Imtihondan_ozod_' + (d.groups.length === 1 ? d.groups[0].name : 'barcha_guruhlar').replace(/[^\w\-]+/g, '_'), sheets);
  }

  /* Paste a list of names (any order, group titles allowed): matched students are ticked, spelling may differ a little. */
  const norm = (x) => String(x || '').toLowerCase().replace(/[ʻʼ‘’'`ʹ-]/g, '').replace(/[^a-zа-яёўқғҳ\s]/g, ' ')
    .replace(/kh/g, 'x').replace(/sh/g, 'w').replace(/ch/g, 'c').replace(/yo/g, 'e').replace(/ye/g, 'e').replace(/ii/g, 'i').replace(/\s+/g, ' ').trim();
  function lev(a, b) {
    const m = a.length, n = b.length; if (!m || !n) return Math.max(m, n);
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
    return prev[n];
  }
  const sim = (a, b) => 1 - lev(a, b) / Math.max(a.length, b.length, 1);
  function score(line, name) {
    const A = norm(line).split(' ').filter(w => w.length > 1), B = norm(name).split(' ').filter(w => w.length > 1);
    if (A.length < 2 || !B.length) return 0;
    let tot = 0; const used = new Set();
    for (const w of A.slice(0, 3)) { let best = 0, bi = -1; B.forEach((v, i) => { if (used.has(i)) return; const x = sim(w, v); if (x > best) { best = x; bi = i; } }); if (best < 0.7) return 0; used.add(bi); tot += best; }
    return tot / Math.min(A.length, 3);
  }
  function pasteModal(d, cid) {
    const all = []; d.groups.forEach(g => g.rows.forEach(r => all.push({ r, g })));
    const m = UI.modal({ title: t('Paste my list'), wide: true, sticky: true,
      body: '<p class="small muted">' + esc(t('Paste the names of the students you exempt (from Telegram or Word). Group titles may stay in the text. Small spelling differences are fine.')) + '</p>' +
        '<textarea class="i" id="plt" rows="10" style="width:100%"></textarea><label class="row small" style="gap:8px;margin-top:8px"><input type="checkbox" id="plo" checked> ' + esc(t('Students not on my list = not exempt')) + '</label><div id="plr" style="margin-top:10px"></div>',
      buttons: [{ label: t('Cancel') }, { label: t('Check names'), cls: '', closeAfter: false, onClick: () => { check(); return false; } },
        { label: t('Tick these students'), cls: 'primary', onClick: async () => {
          const found = check(); if (!found.length) { UI.toast(t('No names matched'), true); return false; }
          const ids = new Set(found.map(f => f.r.id)); const other = $('#plo').checked;
          const items = all.filter(x => ids.has(x.r.id) || other).map(x => ({ studentId: x.r.id, value: ids.has(x.r.id) }));
          await App.call('setExemption', { courseId: cid, items }); UI.toast(t('{n} students ticked', { n: ids.size })); App.render();
        } }] });
    function check() {
      const lines = $('#plt', m.body).value.split(/\r?\n|,|;/).map(x => x.trim()).filter(Boolean);
      const found = [], miss = [];
      lines.forEach(l => {
        let best = null; all.forEach(x => { const sc = score(l, x.r.name); if (sc > (best ? best.sc : 0)) best = { sc, x }; });
        if (best && best.sc >= 0.78) { if (!found.some(f => f.r.id === best.x.r.id)) found.push(Object.assign({ line: l, exact: best.sc > 0.97 }, best.x)); }
        else if (norm(l).split(' ').filter(w => w.length > 2 && !/^\d+$/.test(w)).length >= 2) miss.push(l);
      });
      $('#plr', m.body).innerHTML = '<b>' + esc(t('Found: {n}', { n: found.length })) + '</b><div class="small">' + found.map(f => '✓ ' + esc(f.r.name) + ' — ' + esc(f.g.name) + (f.exact ? '' : ' <span class="muted">(' + esc(t('you wrote')) + ': ' + esc(f.line) + ')</span>')).join('<br>') + '</div>' +
        (miss.length ? '<p class="small" style="margin-top:8px"><b>' + esc(t('Not found on the site (check, or it is a group title)')) + ':</b> ' + miss.map(esc).join(', ') + '</p>' : '');
      return found;
    }
  }

  /* Black-and-white print (A4): one page per group, signature line. */
  function printList(d, onlyYes) {
    const date = new Date().toLocaleDateString('en-GB');
    const pages = d.groups.map(g => {
      const list = onlyYes ? g.rows.filter(eff) : g.rows;
      return '<section><div class="top">' + esc(d.institution || '') + '</div><h1>' + esc(onlyYes ? 'Imtihondan ozod etilgan talabalar ro‘yxati' : 'Talabalar davomati va faolligi (imtihondan ozod qilish uchun)') + '</h1>' +
        '<p class="sub">Fan: Ingliz tili &nbsp;·&nbsp; Guruh: <b>' + esc(g.name) + '</b> &nbsp;·&nbsp; Sana: ' + date + '</p>' +
        '<table><thead><tr><th>№</th><th>Talabaning F.I.Sh.</th><th>Davomat</th><th>Ballar</th><th>Topshiriqlar</th>' + (onlyYes ? '' : '<th>Ozod</th>') + '</tr></thead><tbody>' +
        (list.length ? list.map((r, i) => '<tr><td class="c">' + (i + 1) + '</td><td>' + esc(r.name) + '</td><td class="c">' + pct(r.att.pct) + '</td><td class="c">' + r.total + '</td><td class="c">' + r.tasks + '</td>' + (onlyYes ? '' : '<td class="c">' + (eff(r) ? 'Ha' : '—') + '</td>') + '</tr>').join('') : '<tr><td colspan="6" class="c">—</td></tr>') +
        '</tbody></table><p class="sub">Jami: ' + list.length + ' ta talaba' + (onlyYes ? ' (guruhda ' + g.rows.length + ' ta)' : ', ozod: ' + g.rows.filter(eff).length + ' ta') + '</p>' +
        '<div class="sign">O‘qituvchi: ' + esc(d.teacherName || '') + ' ____________________ &nbsp;&nbsp;&nbsp; Kafedra mudiri: ____________________</div></section>';
    }).join('');
    const html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Imtihondan ozod</title><style>' +
      '@page{size:A4;margin:16mm}body{font-family:"Times New Roman",serif;color:#000;background:#fff;margin:0}section{page-break-after:always}section:last-child{page-break-after:auto}' +
      '.top{text-align:center;font-size:12pt}h1{text-align:center;font-size:15pt;margin:6px 0 4px}.sub{font-size:12pt;margin:6px 0}' +
      'table{width:100%;border-collapse:collapse;font-size:12pt}th,td{border:1px solid #000;padding:4px 6px}th{font-weight:bold;background:#fff}.c{text-align:center}.sign{margin-top:28px;font-size:12pt}' +
      '</style></head><body>' + pages + '</body></html>';
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(f);
    const w = f.contentWindow; w.document.open(); w.document.write(html); w.document.close();
    setTimeout(() => { w.focus(); w.print(); setTimeout(() => f.remove(), 60000); }, 300);
  }
})();
