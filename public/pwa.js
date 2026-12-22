/* Julia Polyglot as an app: registers the service worker and shows an "Install the app" button.
 * Android / computer (Chrome, Edge, Yandex): the browser's own install window.
 * iPhone / iPad (Safari) and other browsers: short steps on how to add it to the Home Screen.
 * When the site is already opened as an installed app, the button is hidden. */
(function () {
  'use strict';
  const words = {
    'Install the app': ['Ilovani o‘rnatish', 'Установить приложение'],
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
  function steps() {
    const block = (title, lines, open) => '<div class="pwa-steps' + (open ? ' on' : '') + '"><h3>' + esc(tr(title)) + '</h3><ol>' + lines.map(l => '<li>' + esc(tr(l)) + '</li>').join('') + '</ol></div>';
    const ios = isIOS(); const android = /android/i.test(navigator.userAgent);
    return '<div class="stack-sm">' +
      block('iPhone / iPad (Safari)', ['Tap the Share button (square with an arrow) at the bottom of Safari.', 'Choose “Add to Home Screen”, then tap “Add”.'], ios) +
      block('Android phone', ['Open the browser menu (⋮) and tap “Install app” or “Add to Home screen”.'], android) +
      block('Computer (Chrome or Edge)', ['Click the install icon at the right end of the address bar, or menu (⋮) → “Install Julia Polyglot”.'], !ios && !android) +
      '<p class="muted small">' + esc(tr('The app opens in its own window, with the Julia Polyglot icon. Your login stays the same.')) + '</p></div>';
  }
  async function install() {
    if (deferred) {
      const e = deferred; deferred = null;
      try { e.prompt(); await e.userChoice; } catch (er) { /* closed */ }
      return;
    }
    if (window.UI && UI.modal) UI.modal({ title: tr('Install Julia Polyglot'), body: steps(), buttons: [{ label: 'OK', cls: 'primary' }] });
    else alert(tr('Install Julia Polyglot'));
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-install]');
    if (b) { e.preventDefault(); install(); }
  });

  window.PWA = {
    standalone,
    // HTML for the install button; empty when the site already runs as the installed app.
    button(cls) {
      if (standalone()) return '';
      return '<button type="button" class="btn ' + (cls || '') + '" data-install><svg class="ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M12 7v7m-3-3 3 3 3-3"/><path d="M10.5 18.5h3"/></svg>' + esc(tr('Install the app')) + '</button>';
    },
    install
  };
})();
