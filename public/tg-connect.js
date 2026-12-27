/* "Connect Telegram" card on the home page of free and paid online students (only when the bot is on and not linked yet). */
(function () {
  'use strict';
  let info = null, asked = false;
  async function put() {
    const v = document.getElementById('view');
    if (!v || !window.App || !App.me || App.me.role !== 'student' || (location.hash.slice(1) || 'home') !== 'home' || document.getElementById('tg-connect')) return;
    try { if (sessionStorage.getItem('jp.tg') === 'no') return; } catch (e) { /* private mode */ }
    if (!asked) { asked = true; try { info = await (await fetch('/api/tg/me', { credentials: 'same-origin', cache: 'no-store' })).json(); } catch (e) { info = null; } }
    if (!info || !info.on || info.linked || !/^https:\/\/t\.me\//.test(info.url) || document.getElementById('tg-connect') || !document.getElementById('view')) return;
    const c = document.createElement('div'); c.id = 'tg-connect'; c.className = 'card'; c.style.marginTop = '16px';
    c.innerHTML = '<div class="row" style="justify-content:space-between;gap:12px;flex-wrap:wrap"><div style="flex:1 1 220px"><b>🤖 Darslarni Telegram eslatib tursinmi?</b><p class="small muted" style="margin:4px 0 0">Natijangiz va keyingi darsingiz Telegramga keladi. Istalgan payt to‘xtatasiz.</p></div><div class="row"><a class="btn primary" target="_blank" rel="noopener">Ulash</a><button type="button" class="btn">Keyinroq</button></div></div>';
    c.querySelector('a').href = info.url; c.querySelector('a').addEventListener('click', () => { asked = false; c.remove(); });
    c.querySelector('button').onclick = () => { try { sessionStorage.setItem('jp.tg', 'no'); } catch (e) { /* private mode */ } c.remove(); };
    document.getElementById('view').appendChild(c);
  }
  let timer; new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(put, 400); }).observe(document.getElementById('app'), { childList: true, subtree: true });
})();
