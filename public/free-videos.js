/* Videos of the free course, lesson by lesson. Free students see only these.
 * Julia's own video of a lesson comes from the server (lesson.video): a YouTube id or a signed Bunny Stream player link.
 * Put it in server/free-lesson-videos.js (free course) or in the course file (paid course). JULIA below is the old YouTube-only way.
 * EXTRA: short videos by other teachers (YouTube embeds). */
(function () {
  'use strict';
  const { esc, $$ } = UI;
  const JULIA = { 1: '', 2: '', 3: '', 4: '' };
  const TITLES = { 1: 'Getting to know people', 2: 'Time, numbers and my day', 3: 'My family', 4: 'Kafeda buyurtma' };
  const EXTRA = {
    1: [['WR9_nsLyaEY', 'Welcome!', 'VOA Learning English', '3:51', 'Anna o‘zini qanday tanishtiradi? Eshitgan salomlashish so‘zlarini daftarga yozing.'], ['1-U7o9xjWQc', 'Hello, I’m Anna!', 'VOA Learning English', '4:00', '«Nice to meet you» necha marta aytildi? Sanab ko‘ring.']],
    2: [['s4OpGYSLsws', 'Numbers 0–20', 'ESL and Popular Culture', '0:53', 'Birinchi marta eshiting, ikkinchi marta videodan oldin ayting.'], ['YuXFxvTbviI', '1–100 Learn Basic English Numbers', 'Shaw English Online', '5:06', '13 va 30, 14 va 40 farqiga quloq soling.']],
    3: [['FPC_LBp8ifM', 'Family and relatives', 'Test-English', '2:22', 'Siz uchun yangi 3 ta so‘zni yozib oling.'], ['cyRaZA9ZD08', 'Meet My Family', 'VOA Learning English', '5:01', 'Anna oilasidagi kimlarni aytdi? Ro‘yxat qiling.']],
    4: [['bgfdqVmVjfk', 'At the Restaurant Conversation', 'Easy English', '4:49', 'Buyurtma berishda aytilgan 2 ta gapni yozib oling.'], ['2VeQTuSSiI0', 'English Conversation at a Café', 'English Panda', '4:08', 'O‘zingizga yoqqan bitta gapni yodlang.']]
  };
  const BUNNY = /^https:\/\/player\.mediadelivery\.net\/embed\/\d+\/[0-9a-f-]{36}(\?[\w=&.%-]*)?$/i; // signed by the server
  const playable = (v) => /^[\w-]{11}$/.test(v || '') || BUNNY.test(v || '');
  const mine = (n) => { const l = ((App.path || {}).lessons || []).find(x => x.n === n); return l && playable(l.video) ? [[l.video, l.title, 'Julia ustoz', '', 'Julia bilan birga ovoz chiqarib takrorlang.']] : []; };
  const list = (n) => App.isPaid() ? mine(n) : (mine(n).length ? mine(n) : JULIA[n] ? [[JULIA[n], TITLES[n], 'Julia ustoz', '', 'Julia bilan birga ovoz chiqarib takrorlang.']] : []).concat(EXTRA[n] || []);
  App.freeVideo = (n) => list(n).length > 0;
  const box = (v) => '<div class="stack-sm"><button type="button" class="fv" data-fv="' + esc(v[0]) + '" aria-label="' + esc('Videoni ochish: ' + v[1]) + '" style="' + (BUNNY.test(v[0]) ? 'background:linear-gradient(135deg,#123563,#2a5ba8)' : 'background-image:url(https://i.ytimg.com/vi/' + v[0] + '/hqdefault.jpg)') + '"><span aria-hidden="true">▶</span></button>' +
    '<b class="small">' + esc(v[1]) + '</b><div class="tiny muted">' + esc(v[2] + (v[3] ? ' · ' + v[3] : '')) + '</div><p class="small">👀 ' + esc(v[4]) + '</p></div>';
  App.freeVideoHtml = (n) => list(n).length ? '<div class="blk"><h4>Video dars</h4><div class="grid">' + list(n).map(box).join('') + '</div></div>' : '';
  App.bindFreeVideos = (el) => $$('[data-fv]', el).forEach(b => b.onclick = () => {
    const f = document.createElement('iframe'); f.className = 'fv'; const v = b.dataset.fv;
    f.src = BUNNY.test(v) ? v + (v.indexOf('?') < 0 ? '?' : '&') + 'autoplay=true&preload=true&responsive=true' : 'https://www.youtube-nocookie.com/embed/' + v + '?autoplay=1&rel=0&playsinline=1'; f.title = b.getAttribute('aria-label');
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; b.replaceWith(f);
  });
  App.freeVideosPage = async function (el) {
    const p = App.path = await App.call('freePath'), want = App.params.lesson;
    el.innerHTML = App.head('Video darslar', 'Ko‘ring, takrorlang, keyin o‘yinda sinab ko‘ring.') + p.lessons.filter(l => App.freeVideo(l.n)).map(l => '<section class="card stack" style="margin-bottom:16px" data-l="' + l.n + '"><h2>' + esc(l.n + '-dars. ' + l.title) + '</h2>' +
      (l.open ? '<div class="grid">' + list(l.n).map(box).join('') + '</div>' : '<p class="muted small">🔒 ' + esc(App.lockText(l)) + '</p>') + '</section>').join('');
    if (!el.querySelector('[data-l]')) el.insertAdjacentHTML('beforeend', App.empty('Video darslar tez orada', 'Hozircha slaydlar va mashqlar bilan boshlang.'));
    App.bindFreeVideos(el);
    const s = want && el.querySelector('[data-l="' + want + '"]'); if (s) setTimeout(() => s.scrollIntoView({ block: 'start' }), 60);
  };
})();
