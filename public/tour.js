/* Onboarding tour (Uzbek) for new free sign-ups: shows each part of the site step by step,
 * then how to install the site on the phone. Starts by itself once; "Yo‘riqnoma" on Home replays it. */
(function () {
  'use strict';
  let deferredInstall = null; // Chrome/Android "Install app" prompt, if the site offers one
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; });

  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
  const STEPS = [
    { title: 'Xush kelibsiz! 👋', text: 'Bu — Julia Polyglot, ingliz tili platformangiz. 1 daqiqada hammasini ko‘rsataman. «Keyingi» tugmasini bosing.' },
    { nav: 'home', title: 'Bosh sahifa', text: 'Darslar yo‘li shu yerda. Birinchi darsni tugatsangiz, ikkinchisi ochiladi. Ball, yulduz va mukofotlaringiz ham ko‘rinadi.' },
    { nav: 'practice', title: 'So‘z mashqi 🧠', text: 'Har kuni 5 daqiqa. Ilova qaysi so‘zni unutayotganingizni biladi va uni o‘z vaqtida qaytaradi.' },
    { nav: 'talk', title: 'Gapirish 🎙️', text: 'Mrs Julia savol beradi, siz ovoz chiqarib javob berasiz. Birinchi ovozingiz saqlanadi: keyin o‘sishingizni o‘zingiz eshitasiz.' },
    { nav: 'battle', title: 'Battle ⚔️', text: 'Boshqa o‘quvchi bilan 7 ta savolda kuch sinashing. Kim to‘g‘ri va tez javob bersa, o‘sha yutadi. Do‘stingizni ham havola bilan chaqiring!' },
    { nav: 'mycourses', title: 'Kurslarim', text: '5 ta bepul dars shu yerda. Dars nomini bosing: so‘zlar (🔊 tugmasi ovoz chiqarib o‘qiydi), qoida, tinglash va o‘qish ochiladi.' },
    { nav: 'mytasks', title: 'Topshiriqlarim', text: 'Har darsdan keyin test bor. Javoblarni belgilang va «Topshirish»ni bosing — ball va to‘g‘ri javoblar darhol chiqadi.' },
    { nav: 'games', title: 'O‘yinlar', text: 'So‘zlarni o‘yin orqali yodlang: juftlash, eshitib yozish, gap tuzish. Har bir o‘yin ball beradi.' },
    { nav: 'league', title: 'Liga va mukofotlar 🏆', text: 'Har hafta 20 kishilik ligada bellashasiz. Birinchi 5 kishi yuqori ligaga chiqadi.' },
    { nav: 'tutor', title: 'AI repetitor', text: 'Tushunmagan narsangizni o‘zbekcha so‘rang, masalan: «his va her farqi nima?». Kuniga 10 ta savol bepul.' },
    { nav: 'profile', title: 'Profil', text: 'Bu yerda parolingizni o‘zgartirishingiz mumkin. Loginingiz — telefon raqamingiz (yoki Telegram nomingiz).' },
    { install: true, title: 'Ilovani telefonga o‘rnating 📲', text: '' },
    { last: true, title: 'Boshladik! 🚀', text: 'Birinchi dars — «Getting to know people». Omad!' }
  ];

  function installText() {
    if (deferredInstall) return 'Bir tugma bilan saytni ilova qilib o‘rnating — keyin bosh ekrandan bir bosishda ochiladi.';
    if (isIOS()) return 'iPhone: Safari’da pastdagi «Ulashish» ⬆️ tugmasini bosing → «На экран Домой / Add to Home Screen» → «Добавить». Endi Julia Polyglot bosh ekraningizda.';
    return 'Android: Chrome’da yuqoridagi ⋮ (3 nuqta) → «Ilovani o‘rnatish» yoki «Bosh ekranga qo‘shish». Endi Julia Polyglot bosh ekraningizda.';
  }

  function start(fromStep) {
    stop();
    let i = fromStep || 0;
    const wide = () => window.matchMedia('(min-width: 901px)').matches;
    const ov = document.createElement('div'); ov.id = 'tour';
    ov.innerHTML = '<div class="tour-dim"></div><div class="tour-spot"></div><div class="tour-card" role="dialog" aria-live="polite"></div>';
    document.body.appendChild(ov);
    const spot = ov.querySelector('.tour-spot'), card = ov.querySelector('.tour-card'), dim = ov.querySelector('.tour-dim');
    const rail = document.getElementById('rail');
    function show() {
      if (STEPS[i].install && window.PWA && PWA.standalone && PWA.standalone()) i++; // already opened as the installed app
      const s = STEPS[i];
      const target = s.nav ? document.querySelector('#rail .nav a[href="#' + s.nav + '"]') : null;
      if (target && !wide() && rail) rail.classList.add('open'); // phones: open the menu so the item can be shown
      if (!target && rail && !wide()) rail.classList.remove('open');
      const text = s.install ? installText() : s.text;
      card.innerHTML = '<div class="tour-n">' + (i + 1) + ' / ' + STEPS.length + '</div><h3>' + UI.esc(s.title) + '</h3><p>' + UI.esc(text) + '</p>' +
        '<div class="tour-btns">' + (s.last ? '' : '<button class="btn ghost sm" data-k="skip">O‘tkazib yuborish</button>') + '<span class="grow"></span>' +
        (i > 0 && !s.last ? '<button class="btn sm" data-k="back">← Orqaga</button>' : '') +
        (s.install && (deferredInstall || window.PWA) ? '<button class="btn sm" data-k="install">📲 O‘rnatish</button>' : '') +
        '<button class="btn primary sm" data-k="next">' + (s.last ? '1-darsni ochish →' : 'Keyingi →') + '</button></div>';
      requestAnimationFrame(() => place(target)); setTimeout(() => place(target), 260); // after the phone menu slides in
      card.querySelector('[data-k=next]').focus();
    }
    function place(target) {
      const r = target && target.getBoundingClientRect();
      if (r && r.width) {
        spot.style.display = 'block'; dim.style.display = 'none';
        Object.assign(spot.style, { left: (r.left - 6) + 'px', top: (r.top - 4) + 'px', width: (r.width + 12) + 'px', height: (r.height + 8) + 'px' });
        const cw = Math.min(340, window.innerWidth - 24);
        let left = r.right + 18, top = Math.max(12, r.top - 20);
        if (left + cw > window.innerWidth - 12) { left = Math.max(12, Math.min(window.innerWidth - cw - 12, r.left)); top = r.bottom + 14; }
        if (top + 220 > window.innerHeight) top = Math.max(12, r.top - 230);
        Object.assign(card.style, { left: left + 'px', top: top + 'px', width: cw + 'px', transform: 'none' });
      } else {
        spot.style.display = 'none'; dim.style.display = 'block';
        Object.assign(card.style, { left: '50%', top: '50%', width: Math.min(380, window.innerWidth - 24) + 'px', transform: 'translate(-50%, -50%)' });
      }
    }
    card.addEventListener('click', async (e) => {
      const k = e.target.closest('[data-k]'); if (!k) return;
      if (k.dataset.k === 'skip') return finish();
      if (k.dataset.k === 'back') { i = Math.max(0, i - 1); return show(); }
      if (k.dataset.k === 'install') { // the app's own installer (public/pwa.js) when present: browser prompt or step-by-step help
        if (window.PWA && PWA.install) { finish(); await PWA.install(); return; }
        if (deferredInstall) { deferredInstall.prompt(); try { await deferredInstall.userChoice; } catch (x) { /* ignore */ } deferredInstall = null; i++; return show(); }
      }
      if (STEPS[i].last) { finish(); App.go('mycourses'); return; }
      i++; show();
    });
    function finish() { try { localStorage.setItem('jp.tour', 'done'); } catch (x) { /* ignore */ } stop(); }
    window.addEventListener('resize', onResize); function onResize() { if (document.getElementById('tour')) show(); else window.removeEventListener('resize', onResize); }
    show();
  }
  function stop() {
    const o = document.getElementById('tour'); if (o) o.remove();
    const rail = document.getElementById('rail'); if (rail) rail.classList.remove('open');
    const s = document.querySelector('.scrim'); if (s) s.remove();
  }
  function shouldAutoStart() { try { return localStorage.getItem('jp.tour') !== 'done'; } catch (e) { return false; } }

  window.Tour = { start, stop, shouldAutoStart, canInstall: () => !!deferredInstall };
})();
