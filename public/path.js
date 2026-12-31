/* Free course as a path (free sign-ups only): lessons open one by one, XP, stars, awards.
 * Data: api.freePath in shared/core.js. Uzbek only, like the rest of the free course. */
(function () {
  'use strict';
  const { esc, icon, $, $$ } = UI;
  const V = App.views;
  App.isFree = () => !!(App.me && App.me.role === 'student' && App.me.group && (App.me.group.free || App.me.group.path));
  App.isPaid = () => !!(App.isFree() && App.me.group.path); // a paid path course: same path, its own videos and files

  const BADGES = {
    first: ['🚀', 'Birinchi qadam', '1-darsni tugating'],
    perfect: ['🎯', 'Xatosiz', 'Bitta testni 100% yeching'],
    player: ['🎮', 'O‘yinchi', '5 xil o‘yin o‘ynang'],
    half: ['⛰️', 'Yarim yo‘l', 'Darslarning yarmini tugating'],
    streak: ['🔥', '3 kun ketma-ket', '3 kun uzluksiz shug‘ullaning'],
    week: ['📅', 'Bir hafta', '7 kun shug‘ullaning (1 kun dam olish mumkin)'],
    month: ['🌟', 'Temir iroda', '30 kun shug‘ullaning'],
    voice: ['🎙️', 'Birinchi ovozim', '1 daqiqa gapirib, ovozingizni saqlang'],
    partner: ['🗣️', 'Suhbatdosh', '3 ta dialogda gapiring'],
    heart: ['🧠', 'Yoddan', 'Bitta dialogni yoddan ayting'],
    brave: ['🦁', 'Dadil', '5 ta darsda ovozingizni saqlang'],
    words50: ['📚', '50 so‘z', '50 ta so‘zni yod oling'],
    words200: ['📖', '200 so‘z', '200 ta so‘zni yod oling'],
    chest: ['🎁', 'Va’dasida turadi', '7 kun kunlik 3 vazifani bajaring'],
    fighter: ['⚔️', 'Jangchi', '3 ta battle’da yuting'],
    gladiator: ['🛡️', 'Gladiator', '15 ta battle’da yuting'],
    arena: ['🎪', 'Jonli o‘yinchi', 'Jonli o‘yinda qatnashing'],
    star: ['👑', 'Kecha qahramoni', 'Jonli o‘yinda 1-o‘rinni oling'],
    league: ['🥇', 'Liga yulduzi', 'Hafta oxirida ligada birinchi 3 talikka kiring'],
    champion: ['🏆', 'Chempion', 'Hamma darslarni tugating']
  };
  App.BADGES = BADGES;
  const stars = (n) => '<span class="stars" role="img" aria-label="3 yulduzdan ' + n + ' tasi">' + [1, 2, 3].map(i => '<i class="' + (i <= n ? 'on' : '') + '">★</i>').join('') + '</span>';
  const short = (s) => String(s).replace(/^(Dars \d+|Mini test)\s*[·:]\s*/, '');

  // "Telegram'da yozing": opens a chat with Julia with the message already typed. Hidden until Author.telegram is set.
  const tgLink = (n) => {
    const u = String((window.Author && Author.telegram) || '').replace(/^@/, '');
    return /^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(u) ? 'https://t.me/' + u + '?text=' + encodeURIComponent('Assalomu alaykum! ' + n + '-dars tayyor') : '';
  };

  // The next thing to do: the first open task, then a new game of the last finished lesson.
  function nextStep(p) {
    for (const l of p.lessons) { if (!l.open || l.done) continue; const x = l.tasks.find(y => !y.done); return { l, x }; }
    return null;
  }
  function openStep(p, s) {
    if (!s) return App.go('games');
    if (s.l.tasks.some(x => x.done) && s.x) return App.go('dotask', { id: s.x.id });
    App.go('mycourses', { courseId: p.courseId, week: s.l.n });
  }

  // Paid course: when a locked lesson opens. Time is always Tashkent time.
  const DAYS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'], MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
  App.lessonDate = (iso) => { const d = new Date(Date.parse(iso) + 5 * 3600e3), p = (n) => String(n).padStart(2, '0'); return DAYS[d.getUTCDay()] + ', ' + d.getUTCDate() + '-' + MONTHS[d.getUTCMonth()] + ', ' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes()); };
  const left = (iso) => { const m = Math.max(0, Math.ceil((Date.parse(iso) - Date.now()) / 6e4)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60); return (d ? d + ' kun ' : '') + (d || h ? h + ' soat ' : '') + (d ? '' : m % 60 + ' daqiqa ') + 'qoldi'; };
  App.lockText = (l) => {
    if (!l.timed) return (l.n - 1) + '-darsni tugatsangiz ochiladi';
    if (!l.opensAt) return 'Kurs boshlanish sanasi tez orada e’lon qilinadi';
    if (Date.parse(l.opensAt) <= Date.now()) return '⚠️ Ochilish vaqti keldi! ' + (l.n - 1) + '-dars vazifalarini bajaring, shunda darhol ochiladi';
    return '⏰ ' + App.lessonDate(l.opensAt) + ' · ' + left(l.opensAt) + (l.prevDone ? '' : '. Sharti: ' + (l.n - 1) + '-dars vazifalari bajarilgan bo‘lsin');
  };
  let clock = 0; // refresh the countdown; open the lesson when its time comes
  function runClock(el, p) {
    clearInterval(clock); const wait = p.lessons.filter(l => !l.open && l.timed && l.opensAt && Date.parse(l.opensAt) > Date.now()); if (!wait.length) return;
    clock = setInterval(() => { if (!el.querySelector('[data-lock]')) return clearInterval(clock); if (wait.some(l => Date.parse(l.opensAt) <= Date.now())) { clearInterval(clock); return App.render(); } $$('[data-lock]', el).forEach(x => { const l = p.lessons.find(y => y.n === Number(x.dataset.lock)); if (l) x.textContent = App.lockText(l); }); }, 30000);
  }

  function lessonHtml(l, cur, last) {
    const state = l.done ? 'done' : !l.open ? 'lock' : cur ? 'cur' : 'open';
    const row = (x, go, ic) => '<button class="step ' + (x.done ? 'ok' : '') + '" data-' + go + '="' + x.id + '">' + icon(x.done ? 'check' : ic) + '<span>' + esc(short(x.title)) + '</span>' + (x.pct != null ? '<b class="num">' + Math.round(x.pct * 100) + '%</b>' : '') + '</button>';
    const stage = (title, html) => html ? '<div class="step-g"><b>' + title + '</b><div class="steps">' + html + '</div></div>' : '';
    return '<li class="lesson ' + state + '"><div class="dot" aria-hidden="true">' + (l.done ? '✓' : l.open ? l.n : '🔒') + '</div><div class="lesson-b"><div class="row between"><h3>' + esc(l.n + '. ' + l.title) + '</h3>' + (l.done ? stars(l.stars) : '') + '</div>' +
      (!l.open ? '<p class="small muted" data-lock="' + l.n + '">' + esc(App.lockText(l)) + '</p>'
        : stage('1. Mavzuni o‘rganing', '<button class="step" data-lesson="' + l.n + '">' + icon('book') + '<span>Slaydlar va tushuntirish</span></button>' + (App.freeVideo(l.n) ? '<button class="step" data-video="' + l.n + '">' + icon('play') + '<span>Video dars</span></button>' : '')) +
          stage('2. Mashq qiling', l.tasks.filter(x => !App.isTalk(x)).map(x => row(x, 'task', 'task')).join('')) +
          stage('3. O‘yinlar bilan mustahkamlang', l.games.map(x => row(x, 'play', 'game')).join('') + (App.isPaid() ? (l.files || []).filter(f => !/slayd/i.test(f.title)).map(f => '<a class="step" href="' + esc(f.url) + '" target="_blank" rel="noopener">' + icon('down') + '<span>' + esc(f.title) + '</span></a>').join('') : l.n <= 3 ? '<a class="step" href="/flashcards/free-' + l.n + '.pdf" download="Flashcardlar ' + l.n + '-dars.pdf">' + icon('down') + '<span>Flashcardlar (PDF)</span></a>' : '')) +
          stage('4. Uy vazifasi', l.tasks.filter(App.isTalk).map(x => row(x, 'task', 'task')).join('') || '<button class="step" data-lesson="' + l.n + '">' + icon('task') + '<span>Yozish va gapirish vazifasi</span></button>') +
          stage('Mavzu bo‘yicha gapiring va bellashing', (App.freshGo ? '<button class="step" data-stage="' + l.n + '">' + icon('mic') + '<span>Sahna: nutq' + (l.cover ? ' «' + esc(l.cover.en) + '»' : '') + '</span></button>' : '') + '<button class="step" data-sayl="' + l.n + '">' + icon('mic') + '<span>Dialog, tez o‘qish, tez aytish</span></button><button class="step" data-quiz="' + l.n + '">' + icon('spark') + '<span>Mavzu quizi</span></button><button class="step" data-duel="' + l.n + '">' + icon('swords') + '<span>Mavzu battle’i</span></button>') +
          (l.done ? '' : '<p class="small muted">' + (l.timed ? 'Hamma vazifani bajaring (testlar kamida 50%, ovozli xabar, daftar surati): +50 ball' : 'Testlarni topshiring: +50 ball') + (last ? ' va 🏆 Chempion mukofoti' : ' va ' + (l.n + 1) + '-dars ochiladi') + '</p>')) + '</div></li>';
  }

  // Paid course: the way to the certificate (lessons 50 + midterm 20 + final 30).
  const scoreCard = (p) => { const s = p.score; if (!s) return ''; const x = s.max, n = (v) => UI.n1(v), box = (name, v, m, txt) => '<div><dt>' + name + '</dt><dd>' + (v == null ? '–' : n(v)) + '<small> / ' + m + '</small></dd><span>' + txt + '</span></div>';
    return '<section class="cert' + (s.passed ? ' ok' : '') + '"><div class="row between"><h2>🎓 Sertifikat yo‘li</h2><b class="num">' + n(s.total) + ' / 100</b></div><div class="cert-bar"><i style="width:' + Math.min(100, s.total) + '%"></i><em style="left:' + x.pass + '%"></em></div>' +
      '<dl>' + box('Joriy ball', s.lessons, x.lessons, 'dars vazifalari') + box('Oraliq imtihon', s.midterm, x.midterm, 'kurs o‘rtasida') + box('Yakuniy imtihon', s.final, x.final, 'kurs oxirida') + '</dl>' +
      '<p class="small">' + (s.passed ? '<b>Tabriklaymiz! Siz o‘tish balini yig‘dingiz, sertifikat sizniki.</b>' : s.finished ? 'O‘tish bali ' + x.pass + '. Kam qoldi: vazifalarni qayta ishlab, joriy balingizni oshiring.' : 'Sertifikat uchun kamida <b>' + x.pass + ' ball</b> va ikkala imtihon kerak.') + ' Eng ko‘p ball yig‘gan o‘quvchiga keyingi kurs <b>bepul</b>!</p>' +
      (p.top && p.top.length ? '<ol class="cert-top">' + p.top.map(t => '<li' + (t.me ? ' class="me"' : '') + '><span>' + esc(t.name) + '</span><b class="num">' + n(t.total) + '</b></li>').join('') + '</ol>' + (s.place > 5 ? '<p class="small muted">Sizning o‘rningiz: ' + s.place + ' / ' + s.of + '</p>' : '') : '') + '</section>'; };

  App.freeHome = async function (el) {
    const p = await App.call('freePath'); if (!p) return false;
    App.path = p;
    const s = nextStep(p), want = App.me.student && App.me.student.wantsFull, name = App.me.name.split(' ')[0];
    const finished = p.total > 0 && p.done === p.total, wait = p.lessons.find(l => !l.open && l.timed);
    const lastDone = p.lessons.filter(l => l.done).pop(), tg = lastDone ? tgLink(lastDone.n) : '';
    const hi = finished ? 'Barakalla, ' + name + '!' : p.xp ? 'Davom etamiz, ' + name + '!' : 'Salom, ' + name + '!';
    el.innerHTML = (App.magHome && p.lessons.length ? App.magHome(p, s, hi) : '<section class="path-top"><div class="grow"><h1>' + esc(hi) + '</h1>' +
      '<p>' + esc(finished ? (App.isPaid() ? 'Hamma darslarni tugatdingiz.' : 'Hamma bepul darslarni tugatdingiz.') : s ? s.l.n + '-dars: ' + s.l.title : wait ? wait.n + '-dars: ' + App.lockText(wait) : '') + '</p>' +
      '<div class="path-bar" role="img" aria-label="' + p.total + ' darsdan ' + p.done + ' tasi tugadi"><i style="width:' + (p.total ? p.done / p.total * 100 : 0) + '%"></i></div>' +
      '<div class="row"><button class="btn lg gold" id="freeGo">' + (finished || !s ? 'O‘yinlarni o‘ynash' : p.xp ? 'Davom ettirish' : '1-darsni boshlash') + '</button><button class="btn lg clear" id="freeTour">Yo‘riqnoma</button></div></div>' +
      '<dl class="path-nums"><div><dt>Ball</dt><dd>' + p.xp + '</dd></div><div><dt>Darslar</dt><dd>' + p.done + '/' + p.total + '</dd></div><div><dt>Ketma-ket kun</dt><dd>' + p.streak + '</dd></div></dl></section>') +
      '<div id="phome"></div>' + (p.battleNews ? App.battleCard(p.battleNews) : '') +
      scoreCard(p) +
      '<div class="path-cols"><section><h2>Darslar yo‘li</h2><ol class="path">' + p.lessons.map((l, i) => lessonHtml(l, s && s.l === l, i === p.lessons.length - 1)).join('') + '</ol></section>' +
      '<aside class="stack"><section><div class="row between"><h2>Mukofotlarim</h2><button class="btn sm" id="allBadges">Hammasi: ' + p.badges.filter(b => b.got).length + '/' + p.badges.length + '</button></div><ul class="awards">' + p.badges.filter(b => b.got).slice(-3).concat(p.badges.filter(b => !b.got).slice(0, 3)).map(b => { const x = BADGES[b.id]; return '<li class="' + (b.got ? 'got' : '') + '"><span aria-hidden="true">' + x[0] + '</span><div><b>' + esc(x[1]) + '</b><small>' + esc(b.got ? 'Olindi' : x[2]) + '</small></div></li>'; }).join('') + '</ul></section>' +
      (tg ? '<section class="card stack-sm"><h2>Juliaga yozing</h2><p class="small">' + lastDone.n + '-darsni tugatdingiz! Natijangizni yozing, Julia keyingi qadamni aytadi.</p><a class="btn tg" target="_blank" rel="noopener" href="' + esc(tg) + '">Telegram’da yozing</a></section>' : '') +
      (App.isPaid() ? '' : '<section class="card stack-sm"><h2>To‘liq A1 kurs</h2><p class="small">Bepul darslar yoqdimi? So‘rov qoldiring, Julia ustoz siz bilan bog‘lanadi.</p>' +
      (want ? '<span class="pill good">✓ So‘rov yuborildi</span>' : '<button class="btn primary" id="freeFull">To‘liq kursga yozilaman</button>') + '</section>') + '</aside></div>';
    runClock(el, p); App.practiceHome($('#phome')); $('#allBadges').onclick = () => App.go('league');
    $('#freeGo').onclick = () => finished ? App.go('games') : openStep(p, s);
    if (App.magBind && $('.mag', el)) App.magBind(el, p, s, () => openStep(p, s));
    $('#freeTour').onclick = () => window.Tour && Tour.start();
    if ($('#freeFull')) $('#freeFull').onclick = (e) => UI.busy(e.currentTarget, async () => { await App.call('wantFullCourse'); App.me.student.wantsFull = true; UI.toast('Rahmat! Julia ustoz siz bilan bog‘lanadi.'); App.render(); });
    $$('[data-lesson]', el).forEach(b => b.onclick = () => App.go('mycourses', { courseId: p.courseId, week: Number(b.dataset.lesson) }));
    App.bindBattleCard(el);
    $$('[data-video]', el).forEach(b => b.onclick = () => App.go('videos', { lesson: Number(b.dataset.video) }));
    $$('[data-task]', el).forEach(b => b.onclick = () => App.go('dotask', { id: b.dataset.task }));
    App.bindTopic(el);
    $$('[data-play]', el).forEach(b => b.onclick = () => App.go('play', { gameId: b.dataset.play }));
    return true;
  };

  App.bindTopic = (el) => { $$('[data-stage]', el).forEach(b => b.onclick = () => App.freshGo('stage', Number(b.dataset.stage))); $$('[data-sayl]', el).forEach(b => b.onclick = () => App.go('talk', { lesson: Number(b.dataset.sayl) })); $$('[data-quiz]', el).forEach(b => b.onclick = () => App.practice(Number(b.dataset.quiz))); $$('[data-duel]', el).forEach(b => b.onclick = () => App.go('battle', { start: true, lesson: Number(b.dataset.duel) })); };

  // What changed since the last look: points, a finished lesson, new awards.
  App.freeGain = async function () {
    const old = App.path, p = await App.call('freePath'); App.path = p; if (!p) return null;
    const had = (id) => old && (old.badges.find(b => b.id === id) || {}).got;
    return { p, xp: old ? p.xp - old.xp : 0, lesson: old ? p.lessons.find(l => l.done && !(old.lessons.find(o => o.id === l.id) || {}).done) : null, badges: old ? p.badges.filter(b => b.got && !had(b.id)).map(b => BADGES[b.id]) : [] };
  };
  App.freeCelebrate = async function (r) {
    const g = await App.freeGain(); if (!g) return false;
    const pct = r.status === 'graded' && r.max ? r.score / r.max : null, s = nextStep(g.p), l = g.lesson;
    const lines = [];
    if (g.xp > 0) lines.push('+' + g.xp + ' ball');
    if (l && l.cheer) lines.push(l.cheer);
    g.badges.forEach(b => lines.push('Yangi mukofot: ' + b[0] + ' ' + b[1]));
    if (l && s) lines.push('🔓 ' + s.l.n + '-dars ochildi: ' + s.l.title);
    UI.celebrate({ emoji: l ? (s ? '🎉' : '🏆') : pct != null && pct < 0.5 ? '💪' : '⭐', title: l ? l.n + '-dars tugadi! ' + '★'.repeat(l.stars) : pct != null && pct < 0.5 ? 'Yaxshi urinish!' : 'Barakalla!',
      score: pct != null ? 'Natija: ' + UI.n1(r.score) + ' / ' + r.max : '', bar: g.p.total ? g.p.done / g.p.total * 100 : null, lines, fireworks: !!l || g.badges.length > 0,
      link: l && tgLink(l.n) ? { href: tgLink(l.n), text: 'Telegram’da yozing', note: 'Natijangizni Juliaga yozing, keyingi qadamni aytadi.' } : null,
      button: !l ? 'Javoblarni ko‘rish' : s ? s.l.n + '-darsga o‘tish' : 'Mukofotlarimni ko‘rish', onClose: () => { if (l) { if (s) openStep(g.p, s); else App.go('home'); } } });
    return true;
  };
})();
