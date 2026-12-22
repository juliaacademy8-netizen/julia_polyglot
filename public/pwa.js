/* Julia Polyglot as an app: registers the service worker and shows an "Install the app" button.
 * Android / computer (Chrome, Edge, Yandex): the browser's own install window.
 * iPhone / iPad (Safari) and other browsers: short steps on how to add it to the Home Screen.
 * When the site is already opened as an installed app, the button is hidden. */
(function () {
  'use strict';
  const words = {
    'Install the app': ['Ilovani yuklab olish', 'Скачать приложение'],
    'Install Julia Polyglot': ['Julia Polyglot ilovasini o‘rnatish', 'Установить Julia Polyglot'],
    'The app is installed. Open it from your Home Screen or desktop.': ['Ilova o‘rnatildi. Uni telefon ekranidan yoki kompyuter ish stolidan oching.', 'Приложение установлено. Откройте его с главного экрана или рабочего стола.'],
    'iPhone / iPad (Safari)': ['iPhone / iPad (Safari)', 'iPhone / iPad (Safari)'],
    'Tap the Share button (square with an arrow) at the bottom of Safari.': ['Safari pastidagi «Ulashish» tugmasini bosing (strelkali kvadrat).', 'Нажмите «Поделиться» внизу Safari (квадрат со стрелкой).'],
    'Choose “Add to Home Screen”, then tap “Add”.': ['«Uy ekraniga qo‘shish» (Add to Home Screen) ni tanlang, keyin «Qo‘shish» ni bosing.', 'Выберите «На экран Домой», затем нажмите «Добавить».'],
    'Android phone': ['Android telefon', 'Телефон Android'],
    'Open the browser menu (⋮) and tap “Install app” or “Add to Home screen”.': ['Brauzer menyusini (⋮) oching va «Ilovani o‘rnatish» yoki «Bosh ekranga qo‘shish» ni bosing.', 'Откройте меню браузера (⋮) и нажмите «Установить приложение» или «Добавить на главный экран».'],
    'Computer (Chrome or Edge)': ['Kompyuter (Chrome yoki Edge)', 'Компьютер (Chrome или Edge)'],
    'Click the install icon at the right end of the address bar, or menu (⋮) → “Install Julia Polyglot”.': ['Manzil qatorining o‘ng tomonidagi o‘rnatish belgisini bosing yoki menyu (⋮) → «Julia Polyglot ni o‘rnatish».', 'Нажмите значок установки справа в адресной строке или меню (⋮) → «Установить Julia Polyglot».'],
    'The app opens in its own window, with the Julia Polyglot icon. Your login stays the same.': ['Ilova Julia Polyglot belgisi bilan alohida oynada ochiladi. Login va parolingiz o‘sha-o‘sha.', 'Приложение откроется в своём окне со значком Julia Polyglot. Логин и пароль те же.'],
    'Menu': ['Menyu', 'Меню']
  };
  if (window.I18N) Object.keys(words).forEach(k => { if (!I18N[k]) I18N[k] = { uz: words[k][0], ru: words[k][1] }; });
  const tr = (s) => (window.t ? window.t(s) : s);

  let deferred = null;
  const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => { /* the site still works without it */ }); });
  }
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    document.querySelectorAll('[data-install]').forEach(b => b.remove());
    if (window.UI && UI.toast) UI.toast(tr('The app is installed. Open it from your Home Screen or desktop.'));
  });
  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  const ua = navigator.userAgent || '';
  const isAndroid = () => /android/i.test(ua);
  // Instagram, Facebook, Telegram, TikTok… open links in their own browser, where an app can't be installed.
  const inApp = () => /Instagram|FBAN|FBAV|FB_IAB|Telegram|TikTok|musical_ly|Snapchat|Line\/|; wv\)/i.test(ua);
  const app = () => /Instagram/i.test(ua) ? 'Instagram' : /FBAN|FBAV|FB_IAB/i.test(ua) ? 'Facebook' : /Telegram/i.test(ua) ? 'Telegram' : /TikTok|musical_ly/i.test(ua) ? 'TikTok' : '';

  /* Our own big, simple window (works on every page, also /bepul which has no app shell). Uzbek first: the audience is Uzbek. */
  function sheet(title, html, actions) {
    const old = document.getElementById('pwa-sheet'); if (old) old.remove();
    const d = document.createElement('div'); d.id = 'pwa-sheet';
    d.innerHTML = '<div style="position:fixed;inset:0;background:rgba(10,18,30,.6);z-index:2000;display:flex;align-items:flex-end;justify-content:center" data-x>' +
      '<div role="dialog" aria-modal="true" style="background:#fff;color:#132238;width:min(520px,100%);border-radius:20px 20px 0 0;padding:20px 20px calc(20px + env(safe-area-inset-bottom,0px));font:16px/1.5 \'Golos Text\',system-ui,sans-serif;max-height:90vh;overflow:auto">' +
      '<div style="display:flex;align-items:center;gap:12px;margin-bottom:10px"><img src="/icons/icon-192.png" alt="" width="48" height="48" style="border-radius:12px"><b style="font-size:19px;line-height:1.25">' + esc(title) + '</b></div>' + html +
      '<div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap">' + (actions || '') + '<button type="button" data-x style="flex:1;min-height:48px;border:1.5px solid #DCE3EE;background:#fff;color:#1D4A86;border-radius:12px;font:inherit;font-weight:700">Yopish</button></div></div></div>';
    d.addEventListener('click', (e) => { if (e.target.hasAttribute('data-x')) d.remove(); });
    document.body.appendChild(d);
    return d;
  }
  const big = 'style="flex:2;min-height:48px;border:0;background:#1D4A86;color:#fff;border-radius:12px;font:inherit;font-weight:700;padding:0 14px"';
  const li = (n, html) => '<li style="display:flex;gap:10px;align-items:flex-start;margin:8px 0"><span style="flex:0 0 28px;height:28px;border-radius:50%;background:#EAF1FA;color:#1D4A86;font-weight:700;display:grid;place-items:center">' + n + '</span><span>' + html + '</span></li>';
  const ol = (items) => '<ol style="list-style:none;padding:0;margin:0">' + items.map((x, i) => li(i + 1, x)).join('') + '</ol>';
  const share = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1D4A86" stroke-width="2" style="vertical-align:-3px"><path d="M12 3v12M8 7l4-4 4 4"/><rect x="5" y="10" width="14" height="11" rx="2"/></svg>';
  const here = () => location.origin + (location.pathname === '/' ? '/' : location.pathname);

  function openInChrome() { // Android: leave Instagram/Telegram and open the same page in Chrome, where the install button works
    const u = new URL(here()); u.searchParams.set('install', '1');
    location.href = 'intent://' + u.host + u.pathname + u.search + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(u.href) + ';end';
  }
  function copyLink(btn) {
    const u = here() + (here().indexOf('?') < 0 ? '?install=1' : '');
    const done = () => { btn.textContent = '✓ Havola nusxalandi'; };
    if (navigator.clipboard) navigator.clipboard.writeText(u).then(done, () => prompt('Havola:', u)); else prompt('Havola:', u);
  }
  function waitForPrompt(ms) { return new Promise(res => { if (deferred) return res(true); const t0 = Date.now(); const iv = setInterval(() => { if (deferred || Date.now() - t0 > ms) { clearInterval(iv); res(!!deferred); } }, 150); }); }

  async function install() {
    if (standalone()) { sheet('Ilova allaqachon o‘rnatilgan ✓', '<p>Siz Julia Polyglot ilovasidasiz. Uni telefon ekranidagi belgidan ochasiz.</p>'); return; }
    if (deferred) {
      const e = deferred; deferred = null;
      try { e.prompt(); const r = await e.userChoice; if (r && r.outcome === 'accepted') sheet('Tayyor! 🎉', '<p>Julia Polyglot telefon ekraningizga qo‘shildi. Endi uni belgidan bir bosishda ochasiz.</p>'); } catch (er) { /* closed */ }
      return;
    }
    if (inApp()) {
      const name = app() || 'Bu ilova';
      if (isAndroid()) {
        const d = sheet('Ilovani yuklash uchun Chrome’da oching', '<p>' + esc(name) + ' ichida ilova o‘rnatib bo‘lmaydi. Pastdagi tugmani bosing — sayt Chrome’da ochiladi, keyin «Yuklab olish»ni yana bir bor bosasiz.</p>' +
          '<p style="font-size:14px;color:#5B6B80">Ochilmasa: yuqoridagi ⋮ (3 nuqta) → «Brauzerda ochish / Open in Chrome».</p>',
          '<button type="button" ' + big + ' data-chrome>Chrome’da ochish →</button>');
        d.querySelector('[data-chrome]').onclick = openInChrome;
      } else {
        const d = sheet('Avval Safari’da oching', ol([
          esc(name) + ' ichida ilova o‘rnatib bo‘lmaydi. Yuqori o‘ng burchakdagi <b>•••</b> (yoki pastdagi ' + share + ') tugmasini bosing.',
          '<b>«Открыть в браузере» / «Open in external browser» / «Safari’da ochish»</b> ni tanlang.',
          'Safari’da pastdagi ' + share + ' <b>Ulashish</b> → <b>«На экран Домой» / «Add to Home Screen»</b> → <b>«Добавить»</b>.'
        ]) + '<p style="font-size:14px;color:#5B6B80">Yoki havolani nusxalab, Safari’ga qo‘ying.</p>', '<button type="button" ' + big + ' data-copy>Havolani nusxalash</button>');
        d.querySelector('[data-copy]').onclick = (e) => copyLink(e.currentTarget);
      }
      return;
    }
    if (isIOS()) {
      sheet('iPhone’ga yuklab olish', ol([
        'Safari pastidagi (yoki manzil qatoridagi) ' + share + ' <b>Ulashish</b> tugmasini bosing.',
        'Ro‘yxatni pastga suring va <b>«На экран Домой» / «Add to Home Screen»</b> ni tanlang.',
        'O‘ng yuqoridagi <b>«Добавить» / «Add»</b> ni bosing. Tayyor — belgi telefon ekraningizda! 🎉'
      ]));
      return;
    }
    if (await waitForPrompt(2500)) return install(); // Chrome sometimes offers the install a moment after the page opens
    sheet('Telefonga yuklab olish', ol(isAndroid() ? [
      'Chrome’da yuqori o‘ngdagi <b>⋮</b> (3 nuqta) tugmasini bosing.',
      '<b>«Ilovani o‘rnatish» / «Установить приложение» / «Install app»</b> yoki <b>«Bosh ekranga qo‘shish» / «Добавить на главный экран»</b> ni bosing.',
      '<b>«O‘rnatish» / «Установить»</b> ni tasdiqlang. Tayyor! 🎉'
    ] : [
      'Manzil qatorining o‘ng tomonidagi o‘rnatish belgisini bosing (kompyuter + strelka).',
      'Yoki menyu <b>⋮</b> → <b>«Julia Polyglot ni o‘rnatish»</b>.'
    ]) + '<p style="font-size:14px;color:#5B6B80">Login va parolingiz o‘sha-o‘sha qoladi.</p>');
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-install]');
    if (b) { e.preventDefault(); install(); }
  });

  // Opened in Chrome from Instagram's "Open in Chrome" (?install=1): a big install bar at the bottom, one tap to install.
  function installBar() {
    if (standalone() || !/[?&]install=1/.test(location.search) || document.getElementById('pwa-bar')) return;
    const bar = document.createElement('div'); bar.id = 'pwa-bar';
    bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:1500;background:#1D4A86;color:#fff;border-radius:16px;padding:12px 14px;display:flex;gap:10px;align-items:center;box-shadow:0 10px 30px rgba(0,0,0,.25);font:16px/1.3 \'Golos Text\',system-ui,sans-serif';
    bar.innerHTML = '<img src="/icons/icon-192.png" alt="" width="40" height="40" style="border-radius:10px;background:#fff"><b style="flex:1">Julia Polyglot ilovasini yuklab oling</b><button type="button" data-install style="min-height:44px;border:0;border-radius:10px;background:#fff;color:#1D4A86;font:inherit;font-weight:700;padding:0 14px">📲 Yuklash</button><button type="button" aria-label="Yopish" style="background:none;border:0;color:#fff;font-size:22px;min-width:32px" data-close>×</button>';
    bar.querySelector('[data-close]').onclick = () => bar.remove();
    document.body.appendChild(bar);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', installBar); else installBar();

  window.PWA = {
    standalone, inApp, install,
    // HTML for the install button; empty when the site already runs as the installed app.
    button(cls) {
      if (standalone()) return '';
      return '<button type="button" class="btn ' + (cls || '') + '" data-install><svg class="ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M12 7v7m-3-3 3 3 3-3"/><path d="M10.5 18.5h3"/></svg>' + esc(tr('Install the app')) + '</button>';
    }
  };
})();
