/* The student look: turns data-look="jp" on for path students, draws the hat logo and puts thin line icons (Phosphor, MIT; picons.svg) where the screens have emoji.
 * Word pictures of the paid course come as "ph:<icon name>". Without this file everything still works, with emoji and the old colours. */
(function () {
  const ICON = {
    '🔥': 'fire', '🏆': 'trophy gold', '🎉': 'confetti', '💪': 'barbell', '⚡': 'lightning', '🧠': 'brain', '🎁': 'gift', '📚': 'books', '📖': 'book-open', '🎙': 'microphone', '⚔': 'sword', '🥇': 'medal gold', '🥈': 'medal silver', '🥉': 'medal bronze',
    '💎': 'diamond', '✅': 'check-circle good', '❌': 'x-circle bad', '👩‍🏫': 'chalkboard-teacher', '😰': 'smiley-nervous', '😟': 'smiley-sad', '😐': 'smiley-meh', '🙂': 'smiley', '😎': 'smiley-wink', '🎭': 'mask-happy', '👅': 'waveform', '👏': 'hands-clapping',
    '🐢': 'person-simple-walk', '🚶': 'person-simple-run', '🚀': 'rocket-launch', '✏': 'pencil-simple', '🎪': 'users-three', '⭐': 'star gold', '🌟': 'star gold', '✨': 'sparkle gold', '🎯': 'target', '🎮': 'game-controller', '⛰': 'mountains', '📅': 'calendar-check',
    '🗣': 'chat-circle-dots', '🦁': 'shield-star', '🛡': 'shield', '👑': 'crown gold', '⚠': 'warning', '🔒': 'lock-key', '🔓': 'lock-key-open', '🎓': 'graduation-cap', '🤝': 'handshake', '📣': 'megaphone', '🔊': 'speaker-high', '🔇': 'speaker-slash', '💬': 'chat-text', '⏰': 'alarm', '❤': 'heart bad', '🤍': 'heart', '🗂': 'cards'
  };
  const RE = new RegExp('(?:' + Object.keys(ICON).sort((a, b) => b.length - a.length).join('|') + ')\\uFE0F?|\\bph:[a-z0-9-]+', 'gu'), NS = 'http://www.w3.org/2000/svg', root = document.documentElement;
  function svg(name) {
    const p = name.split(' '), s = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use');
    s.setAttribute('class', 'pi' + (p[1] ? ' ' + p[1] : '')); s.setAttribute('viewBox', '0 0 256 256'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '/picons.svg#' + p[0]); s.appendChild(u); return s;
  }
  function text(n) {
    const v = n.nodeValue; RE.lastIndex = 0; if (!v || !RE.test(v)) return;
    const pa = n.parentNode; if (!pa || /^(SCRIPT|STYLE|TEXTAREA|OPTION|TITLE)$/.test(pa.nodeName)) return;
    const f = document.createDocumentFragment(); let at = 0;
    v.replace(RE, (m, i) => { if (i > at) f.append(v.slice(at, i)); f.append(svg(m.startsWith('ph:') ? m.slice(3) : ICON[m.replace(/\uFE0F$/, '')])); at = i + m.length; return m; });
    if (at < v.length) f.append(v.slice(at)); pa.replaceChild(f, n);
  }
  function walk(n) {
    if (n.nodeType === 3) return text(n); if (n.nodeType !== 1) return;
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), all = []; while (w.nextNode()) all.push(w.currentNode); all.forEach(text);
  }
  let watch = null;
  App.look = function (on) { // the shell calls it before each drawing
    if (!!watch === !!on) return;
    if (!on) { watch.disconnect(); watch = null; delete root.dataset.look; return; }
    root.dataset.look = 'jp';
    const mq = matchMedia('(prefers-color-scheme: dark)'), dark = () => { root.dataset.dark = (root.dataset.theme ? root.dataset.theme === 'dark' : mq.matches) ? '1' : ''; }; dark(); if (mq.addEventListener) mq.addEventListener('change', dark);
    watch = new MutationObserver(ms => ms.forEach(m => m.type === 'characterData' ? text(m.target) : m.addedNodes.forEach(walk))); watch.observe(document.body, { childList: true, subtree: true, characterData: true }); walk(document.body);
  };
  const old = App.logo; App.logo = (bg, fg) => root.dataset.look === 'jp' ? '<img class="hat" src="/belgi-' + (root.dataset.dark ? 'dark' : 'light') + '.svg" alt="Julia Academy">' : old(bg, fg);
})();
