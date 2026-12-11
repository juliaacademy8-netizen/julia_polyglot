/* Live unit games in class (teacher): pick a group and a unit (all 6 games, or one game).
 * Board for the big screen: site link + QR, how to open the games, and every student of the group:
 * NOT JOINED / playing now (game, k of N) / finished games with points. Refreshes every 4 seconds. */
(function () {
  'use strict';
  const { esc, $ } = UI;
  const V = App.views;
  const SITE = location.origin;
  let timer = null;
  const UNIT_OF = (g) => g.unit || (g.week ? (Number(g.week) <= 7 ? Number(g.week) : Number(g.week) - 1) : null);
  const medal = (i) => i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : (i + 1) + '.';

  V.livegame = async function (el) {
    clearInterval(timer);
    const [games, groups] = await Promise.all([App.call('games'), App.call('groups')]);
    const CLASS = ['memory', 'association', 'team', 'wheel', 'battle', 'speaking']; // projector games are not phone games
    const ug = games.filter(g => g.key && g.published && !CLASS.includes(g.type));
    const UOF = (g) => /^xmas-/.test(g.key || '') ? 0 : UNIT_OF(g);
    const uName = (u) => u === 0 ? '🎄 ' + t('New Year') : t('Unit {n}', { n: u });
    const units = Array.from(new Set(ug.map(UOF))).sort((a, b) => a - b);
    if (!ug.length) { el.innerHTML = App.head(t('Live games in class')) + App.empty(t('No unit games yet'), t('Open Games and press "Add unit games (Units 1–13)".')); return; }
    const gid = App.params.groupId && groups.some(g => g.id === App.params.groupId) ? App.params.groupId : (App.cache.liveGroup && groups.some(g => g.id === App.cache.liveGroup) ? App.cache.liveGroup : (groups[0] || {}).id);
    if (gid) App.cache.liveGroup = gid;
    const unit = Number(App.params.unit != null && App.params.unit !== '' ? App.params.unit : (App.cache.liveUnit != null ? App.cache.liveUnit : units[0]));
    App.cache.liveUnit = unit;
    const inUnit = ug.filter(g => UOF(g) === unit);
    const one = App.params.game && inUnit.find(g => g.id === App.params.game);
    const ids = one ? [one.id] : inUnit.map(g => g.id);
    const go = (ch) => App.go('livegame', Object.assign({ groupId: gid, unit, game: one ? one.id : '' }, ch));

    el.innerHTML = App.head(t('Live games in class'), t('Students play the unit games on their own phones; you see who has not joined, who is playing now and everyone’s points.'),
      '<button class="btn primary" id="lg-full">⛶ ' + esc(t('Full screen (board)')) + '</button>') +
      '<div class="row" style="flex-wrap:wrap;gap:10px;margin-bottom:12px">' +
      '<label class="f">' + esc(t('Group')) + '<select class="i" id="lg-g">' + groups.map(g => UI.opt(g.id, g.name, gid)).join('') + '</select></label>' +
      '<label class="f">' + esc(t('Unit')) + '<select class="i" id="lg-u">' + units.map(u => UI.opt(u, uName(u), unit)).join('') + '</select></label>' +
      '<label class="f" style="min-width:260px">' + esc(t('Game')) + '<select class="i" id="lg-x">' + UI.opt('', t('All {n} games of the unit', { n: inUnit.length }), one ? one.id : '') + inUnit.map(g => UI.opt(g.id, g.title.replace(/^(Unit \d+|🎄 New Year): /, ''), one ? one.id : '')).join('') + '</select></label></div>' +
      '<div id="lg-board" class="lt-board">' +
      '<div class="lt-top"><div><div class="lt-k">' + esc(t('Open on your phone')) + '</div><div class="lt-url">' + esc(SITE.replace(/^https?:\/\//, '')) + '</div>' +
      '<div class="lt-how">' + esc(t('Log in → Games →')) + ' <b>' + esc(uName(unit)) + (one ? ' → ' + esc(one.title.replace(/^Unit \d+: /, '')) : ' → ' + esc(t('play all {n} games', { n: inUnit.length }))) + '</b></div></div>' +
      '<div id="lg-qr" class="lt-qr"></div></div>' +
      '<div class="lt-counts" id="lg-c"></div>' +
      '<div class="lt-grid"><div class="lt-q card" id="lg-top"></div><div class="lt-list card" id="lg-l"></div></div></div>';

    $('#lg-g').onchange = (e) => go({ groupId: e.target.value });
    $('#lg-u').onchange = (e) => go({ unit: e.target.value, game: '' });
    $('#lg-x').onchange = (e) => go({ game: e.target.value });
    $('#lg-full').onclick = () => { const b = $('#lg-board'); (b.requestFullscreen ? b.requestFullscreen() : Promise.reject()).catch(() => b.classList.toggle('lt-fs')); };
    fetch('/api/qr.svg?t=' + encodeURIComponent(SITE + '/#games'), { credentials: 'same-origin' }).then(r => r.ok ? r.text() : '').then(svg => { const q = $('#lg-qr'); if (q && svg) q.innerHTML = svg; }).catch(() => {});

    const draw = async () => {
      if (location.hash.slice(1) !== 'livegame' || !$('#lg-l')) { clearInterval(timer); return; }
      let d; try { d = await App.call('liveGameStatus', { gameIds: ids, groupId: gid }); } catch (e) { return; }
      const c = d.counts; const n = d.games.length;
      $('#lg-c').innerHTML =
        '<div class="lt-cnt bad"><b>' + c.none + '</b><span>' + esc(t('Not joined')) + '</span></div>' +
        '<div class="lt-cnt warn"><b>' + c.playing + '</b><span>' + esc(t('Playing now')) + '</span></div>' +
        '<div class="lt-cnt good"><b>' + c.done + '</b><span>' + esc(t('Finished a game')) + '</span></div>' +
        '<div class="lt-cnt"><b>' + c.students + '</b><span>' + esc(t('Students in the group')) + '</span></div>';
      const ranked = d.rows.filter(r => r.points > 0);
      $('#lg-top').innerHTML = '<h3 class="lt-h good">🏆 ' + esc(t('Leaderboard (today)')) + '</h3>' +
        (ranked.length ? ranked.slice(0, 12).map((r, i) => '<div class="lt-row"><span>' + medal(i) + ' ' + esc(r.name) + (r.other ? ' <span class="pill warn tiny">' + esc(r.group || t('no group')) + '</span>' : '') + '</span><span class="num"><b>⭐ ' + r.points + '</b> · ' + esc(t('{a} of {b} games', { a: r.finished, b: n })) + '</span></div>').join('') : '<p class="muted">' + esc(t('No points yet. Be the first!')) + '</p>');
      const none = d.rows.filter(r => r.state === 'none');
      const play = d.rows.filter(r => r.now);
      const done = d.rows.filter(r => !r.now && r.finished);
      $('#lg-l').innerHTML =
        '<h3 class="lt-h bad">' + esc(t('Not joined')) + ' (' + none.length + ')</h3>' +
        (none.length ? '<div class="lt-chips">' + none.map(r => '<span class="lt-chip bad">' + esc(r.name) + '</span>').join('') + '</div>' : '<p class="muted">' + esc(t('Everybody has joined.')) + '</p>') +
        '<h3 class="lt-h warn">' + esc(t('Playing now')) + ' (' + play.length + ')</h3>' +
        play.map(r => '<div class="lt-row"><span>' + esc(r.name) + ' <span class="tiny muted">' + esc(r.now.game) + '</span></span><span class="lt-bar"><i style="width:' + Math.round((r.now.answered || 0) / (r.now.total || 1) * 100) + '%"></i></span><span class="num">' + (r.now.answered || 0) + ' / ' + (r.now.total || '?') + '</span></div>').join('') +
        '<h3 class="lt-h good">' + esc(t('Finished')) + ' (' + done.length + ')</h3>' +
        done.map(r => '<div class="lt-row"><span>' + esc(r.name) + '</span><span class="num"><b>⭐ ' + r.points + '</b> · ' + esc(t('{a} of {b} games', { a: r.finished, b: n })) + '</span></div>').join('') +
        '<p class="tiny muted" style="margin-top:8px">' + esc(t('Updates every 4 seconds.')) + ' ' + new Date().toTimeString().slice(0, 8) + '</p>';
    };
    await draw();
    timer = setInterval(draw, 4000);
  };
})();
