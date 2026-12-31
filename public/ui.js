/* Shared UI helpers: translation, escaping, modals, toasts, icons, charts, exports. */
(function () {
  'use strict';
  const UI = {};
  window.UI = UI;

  /* ---------- i18n ---------- */
  UI.lang = 'en';
  try { UI.lang = localStorage.getItem('irmm.lang') || 'en'; } catch (e) { /* storage blocked */ }
  UI.setLang = function (l) { UI.lang = l; try { localStorage.setItem('irmm.lang', l); } catch (e) { /* ignore */ } document.documentElement.lang = l; };
  window.t = function (s, vars) {
    let out = s;
    if (UI.lang !== 'en' && window.I18N && I18N[s] && I18N[s][UI.lang]) out = I18N[s][UI.lang];
    if (vars) Object.keys(vars).forEach(k => { out = out.split('{' + k + '}').join(vars[k]); });
    return out;
  };

  UI.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); };
  const esc = UI.esc;
  UI.$ = (sel, el) => (el || document).querySelector(sel);
  UI.$$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));
  UI.fmtDate = function (d) { if (!d) return ''; const x = new Date(d); if (isNaN(x)) return d; if (UI.lang === 'uz') { const M = ['yan','fev','mar','apr','may','iyun','iyul','avg','sen','okt','noy','dek']; return x.getDate() + '-' + M[x.getMonth()] + ', ' + x.getFullYear(); } return x.toLocaleDateString(UI.lang === 'ru' ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
  UI.fmtDateTime = function (d) { if (!d) return ''; const x = new Date(d); return UI.fmtDate(d) + ' ' + x.toTimeString().slice(0, 5); };
  UI.today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  UI.pct = (v) => v == null ? '—' : (Math.round(v * 10) / 10) + '%';
  UI.n1 = (v) => v == null ? '—' : String(Math.round(v * 10) / 10);
  UI.shuffle = function (a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  UI.lines = (s) => String(s || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  UI.scorePill = function (v) { if (v == null) return '<span class="pill">—</span>'; const c = v >= 86 ? 'good' : v >= 56 ? 'info' : 'bad'; return '<span class="pill ' + c + ' num">' + UI.n1(v) + '</span>'; };

  /* ---------- icons (inline SVG, stroke = currentColor) ---------- */
  const P = {
    mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3M8.5 21h7', cup: 'M7 4h10v5a5 5 0 0 1-10 0zM7 5H4v2a3 3 0 0 0 3 3M17 5h3v2a3 3 0 0 1-3 3M12 14v4M8 20h8',
    swords: 'M5 4l14 14M19 4L5 18M3.5 14.5l6 6M20.5 14.5l-6 6',
    home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    users: 'M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M21 19v-1a4 4 0 0 0-3-3.8M15.5 3.2a3.5 3.5 0 0 1 0 6.6',
    book: 'M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2zM4 20a2 2 0 0 0 2 2h13v-4',
    task: 'M9 11l2 2 4-4M5 4h14v16H5z',
    check: 'M20 6L9 17l-5-5',
    cal: 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4',
    grid: 'M3 4h18v16H3zM3 10h18M3 15h18M9 4v16',
    folder: 'M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z',
    game: 'M6 9h4M8 7v4M15 10h.01M18 8h.01M7 4h10a5 5 0 0 1 5 5v3a4 4 0 0 1-7 2.6L14 13h-4l-1 1.6A4 4 0 0 1 2 12V9a5 5 0 0 1 5-5z',
    insta: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM17.5 6.5h.01',
    chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
    cog: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
    plus: 'M12 5v14M5 12h14', edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4', trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
    play: 'M7 4l13 8-13 8z', down: 'M12 4v12M6 11l6 6 6-6M4 20h16', up: 'M12 20V8M6 13l6-6 6 6M4 4h16', menu: 'M4 6h16M4 12h16M4 18h16',
    x: 'M6 6l12 12M18 6L6 18', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6', logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11',
    sound: 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12', send: 'M4 12l16-8-6 16-3-7z', copy: 'M8 8h12v12H8zM4 16V4h12', expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
    star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z', link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
    history: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 3', key: 'M15 7a4 4 0 1 1-3.9 5H3v3h3v3h3v-3h2.1A4 4 0 0 1 15 7z', user: 'M20 21v-1a6 6 0 0 0-6-6h-4a6 6 0 0 0-6 6v1M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8'
  };
  UI.icon = function (name, cls) { return '<svg class="' + (cls || 'ico') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (P[name] || P.star) + '"/></svg>'; };

  /* ---------- "Well done!" celebration with fireworks ---------- */
  UI.celebrate = function (o) {
    o = o || {};
    const old = document.querySelector('.celebrate'); if (old) old.remove();
    const box = document.createElement('div'); box.className = 'celebrate'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.innerHTML = '<canvas aria-hidden="true"></canvas><div class="celebrate-card"><div class="celebrate-emoji" aria-hidden="true">' + esc(o.emoji || '🎉') + '</div><h2>' + esc(o.title || t('Well done!')) + '</h2>' +
      (o.score ? '<div class="celebrate-score">' + esc(o.score) + '</div>' : '') +
      (o.bar != null ? '<div class="celebrate-bar" aria-hidden="true"><i style="width:' + Math.max(3, Math.min(100, o.bar)) + '%"></i></div>' : '') +
      (o.lines || []).filter(Boolean).map(l => '<p>' + esc(l) + '</p>').join('') +
      (o.cheer ? '<p class="celebrate-cheer">' + esc(o.cheer) + '</p>' : '') +
      '<button class="btn primary" type="button">' + esc(o.button || t('Continue')) + '</button>' +
      (o.link ? '<p class="celebrate-ask">' + esc(o.link.note) + '</p><a class="btn tg" target="_blank" rel="noopener" href="' + esc(o.link.href) + '">' + esc(o.link.text) + '</a>' : '') + '</div>';
    document.body.appendChild(box);
    const btn = box.querySelector('button'); let raf = 0, done = false;
    const close = () => { if (done) return; done = true; cancelAnimationFrame(raf); box.remove(); document.removeEventListener('keydown', key); if (o.onClose) o.onClose(); };
    const key = (e) => { if (e.key === 'Escape' || (e.key === 'Enter' && !(e.target.closest && e.target.closest('a')))) close(); };
    btn.onclick = close; document.addEventListener('keydown', key); setTimeout(() => btn.focus(), 50);
    if (o.fireworks === false || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return close;
    const cv = box.querySelector('canvas'); const cx = cv.getContext('2d'); const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = () => { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); }; size();
    const colors = ['#ff4d6d', '#ffd166', '#06d6a0', '#4cc9f0', '#f72585', '#ffffff', '#ff9f1c', '#7b2ff7'];
    const rockets = [], sparks = []; const t0 = performance.now(); let nextLaunch = 0; const dur = o.duration || 4200;
    const launch = () => rockets.push({ x: innerWidth * (0.15 + Math.random() * 0.7), y: innerHeight, vx: (Math.random() - 0.5) * 2, vy: -(innerHeight / 55 + Math.random() * 4), ty: innerHeight * (0.12 + Math.random() * 0.35), c: colors[Math.floor(Math.random() * colors.length)] });
    const burst = (r) => { const n = 60 + Math.floor(Math.random() * 40); for (let i = 0; i < n; i++) { const a = Math.PI * 2 * i / n, sp = 2 + Math.random() * 4.5; sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, c: Math.random() < 0.3 ? colors[Math.floor(Math.random() * colors.length)] : r.c }); } };
    const frame = (now) => {
      if (done) return;
      const el = now - t0;
      if (el < dur && now > nextLaunch) { launch(); if (Math.random() < 0.5) launch(); nextLaunch = now + 260 + Math.random() * 320; }
      cx.globalCompositeOperation = 'destination-out'; cx.fillStyle = 'rgba(0,0,0,0.22)'; cx.fillRect(0, 0, innerWidth, innerHeight); cx.globalCompositeOperation = 'lighter';
      for (let i = rockets.length - 1; i >= 0; i--) { const r = rockets[i]; r.x += r.vx; r.y += r.vy; r.vy += 0.12; cx.fillStyle = r.c; cx.beginPath(); cx.arc(r.x, r.y, 2.4, 0, 7); cx.fill(); if (r.y <= r.ty || r.vy >= 0) { burst(r); rockets.splice(i, 1); } }
      for (let i = sparks.length - 1; i >= 0; i--) { const p = sparks[i]; p.x += p.vx; p.y += p.vy; p.vx *= 0.975; p.vy = p.vy * 0.975 + 0.06; p.life -= 0.013; if (p.life <= 0) { sparks.splice(i, 1); continue; } cx.globalAlpha = p.life; cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, p.y, 2.2, 0, 7); cx.fill(); }
      cx.globalAlpha = 1;
      if (el < dur + 2500 || sparks.length) raf = requestAnimationFrame(frame); else cx.clearRect(0, 0, innerWidth, innerHeight);
    };
    raf = requestAnimationFrame(frame);
    return close;
  };

  /* ---------- toasts, busy, modals ---------- */
  UI.toast = function (msg, bad) {
    let box = UI.$('.toasts'); if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
    const d = document.createElement('div'); d.className = 'toast' + (bad ? ' bad' : ''); d.textContent = msg; box.appendChild(d);
    setTimeout(() => d.remove(), bad ? 6000 : 3200);
  };
  UI.fail = function (e) { console.error(e); UI.toast((e && e.message) || t('Something went wrong'), true); };
  UI.busy = async function (btn, fn, label) {
    const old = btn ? btn.innerHTML : ''; if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> ' + esc(label || t('Working…')); }
    try { return await fn(); } catch (e) { UI.fail(e); return undefined; } finally { if (btn && btn.isConnected) { btn.disabled = false; btn.innerHTML = old; } }
  };
  UI.modal = function (opts) {
    const back = document.createElement('div'); back.className = 'modal-back';
    back.innerHTML = '<div class="modal ' + (opts.wide ? 'wide' : '') + '" role="dialog" aria-modal="true"><div class="modal-head"><h2>' + esc(opts.title || '') + '</h2><button class="btn ghost sm" data-x aria-label="' + esc(t('Close')) + '">' + UI.icon('x') + '</button></div><div class="modal-body"></div>' + (opts.foot === false ? '' : '<div class="modal-foot"></div>') + '</div>';
    const body = back.querySelector('.modal-body'); const foot = back.querySelector('.modal-foot');
    if (typeof opts.body === 'string') body.innerHTML = opts.body; else if (opts.body) body.appendChild(opts.body);
    const close = () => { back.remove(); document.removeEventListener('keydown', onKey); if (opts.onClose) opts.onClose(); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    back.querySelector('[data-x]').onclick = close;
    back.addEventListener('mousedown', (e) => { if (e.target === back && !opts.sticky) close(); });
    (opts.buttons || []).forEach(b => {
      const el = document.createElement('button'); el.className = 'btn ' + (b.cls || ''); el.innerHTML = b.html || esc(b.label);
      el.onclick = async () => { if (!b.onClick) return close(); const r = await UI.busy(el, () => b.onClick({ body, close, btn: el }), b.busy); if (r !== false && b.closeAfter !== false) close(); };
      foot.appendChild(el);
    });
    if (foot && !(opts.buttons || []).length) foot.remove();
    document.body.appendChild(back);
    const first = body.querySelector('input,select,textarea'); if (first && !opts.noFocus) setTimeout(() => first.focus(), 30);
    return { el: back, body, close };
  };
  UI.confirm = function (text, okLabel, danger) {
    return new Promise(res => {
      let done = false;
      UI.modal({ title: t('Please confirm'), body: '<p>' + esc(text) + '</p>', onClose: () => { if (!done) res(false); },
        buttons: [{ label: t('Cancel') }, { label: okLabel || t('Yes'), cls: danger ? 'primary danger' : 'primary', onClick: () => { done = true; res(true); } }] });
    });
  };
  UI.form = function (el) {
    const o = {}; UI.$$('[name]', el).forEach(i => { if (i.type === 'checkbox') o[i.name] = i.checked; else if (i.type === 'radio') { if (i.checked) o[i.name] = i.value; } else o[i.name] = i.value; }); return o;
  };
  UI.opt = (v, label, sel) => '<option value="' + esc(v) + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + esc(label) + '</option>';

  /* ---------- text-to-speech (listening games, scripts) ---------- */
  /* A real person's recording is played when there is one: Julia's own (page "My voice"), then women native speakers from Wikimedia Commons (/voice/en/index.json: text → mp3).
   * Only a text with no recording yet is read by the device, with a woman's voice when the device has one. */
  UI.voiceKey = (s) => String(s || '').replace(/[’‘ʻʼ`]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase().replace(/[.!?…]+$/, '').trim();
  UI.clips = {}; UI.words = {};
  UI.loadVoices = async function () {
    try { const m = await (await fetch('/voice/en/index.json')).json(); Object.keys(m).forEach(k => { UI.words[k] = m[k]; }); } catch (e) { /* no recordings: device voice */ }
    try { UI.clips = await Platform.call('voiceClips') || {}; } catch (e) { /* offline */ }
  };
  UI.humanVoice = (text) => { const k = UI.voiceKey(text); return (Object.prototype.hasOwnProperty.call(UI.clips, k) && UI.clips[k]) || (Object.prototype.hasOwnProperty.call(UI.words, k) && UI.words[k]) || null; };
  const player = new Audio(); // one player for all sounds: phones allow it after the first tap
  UI.hush = function () { try { player.pause(); } catch (e) { /* ignore */ } try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* ignore */ } };
  UI.speak = function (text, rate) {
    UI.hush();
    const url = UI.humanVoice(text);
    if (!url) return deviceVoice(text, rate);
    player.src = url; player.defaultPlaybackRate = player.playbackRate = rate && rate < 0.8 ? 0.7 : 1;
    const p = player.play(); if (p) p.catch(e => { if (e && e.name === 'NotSupportedError') deviceVoice(text, rate); });
  };
  const WOMAN = /female|samantha|serena|kate|karen|moira|tessa|fiona|victoria|allison|ava|susan|zira|hazel|sonia|libby|jenny|aria|google uk english female|google us english/i;
  function deviceVoice(text, rate) {
    try {
      if (!('speechSynthesis' in window)) { UI.toast(t('This browser cannot read text aloud'), true); return; }
      const u = new SpeechSynthesisUtterance(String(text)); u.lang = 'en-GB'; u.rate = rate || 0.9;
      const vs = speechSynthesis.getVoices().filter(x => /^en[-_](GB|US)/.test(x.lang)); const v = vs.find(x => WOMAN.test(x.name)) || vs[0]; if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) { UI.toast(t('This browser cannot read text aloud'), true); }
  }

  /* ---------- charts ---------- */
  function css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
  UI.charts = [];
  UI.clearCharts = function () { UI.charts.forEach(c => { try { c.destroy(); } catch (e) { /* ignore */ } }); UI.charts = []; };
  UI.chart = function (canvas, cfg) {
    if (!window.Chart || !canvas) return null;
    const fg = css('--muted'), line = css('--line');
    Chart.defaults.color = fg; Chart.defaults.borderColor = line; Chart.defaults.font.family = css('--font') || 'system-ui';
    cfg.options = Object.assign({ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: cfg.legend !== false, labels: { boxWidth: 12 } } } }, cfg.options || {});
    const c = new Chart(canvas, cfg); UI.charts.push(c); return c;
  };
  UI.palette = function () { return { brand: css('--brand'), brand2: css('--brand-2'), soft: css('--brand-soft'), good: css('--good'), warn: css('--warn'), bad: css('--bad'), muted: css('--faint'), line: css('--line') }; };

  /* ---------- exports ---------- */
  const cyr = { 'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo', 'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'kh', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'sch', 'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya', 'ў': "o'", 'қ': 'q', 'ғ': "g'", 'ҳ': 'h' };
  function pdfSafe(s) {
    return String(s == null ? '' : s).replace(/[Ѐ-ӿ]/g, ch => { const lo = ch.toLowerCase(); const r = cyr[lo]; if (r == null) return '?'; return ch === lo ? r : (r.charAt(0).toUpperCase() + r.slice(1)); })
      .replace(/[ʻʼ‘’`]/g, "'").replace(/[—–]/g, '-').replace(/[“”]/g, '"').replace(/[^\x00-\xFF]/g, '');
  }
  UI.exportExcel = async function (filename, sheets) {
    if (!window.XLSX) throw new Error(t('Export library did not load. Check the internet connection.'));
    const wb = XLSX.utils.book_new();
    sheets.forEach(s => { const ws = XLSX.utils.aoa_to_sheet(s.rows); ws['!cols'] = (s.rows[0] || []).map((_, i) => ({ wch: Math.min(40, Math.max(8, ...s.rows.map(r => String(r[i] == null ? '' : r[i]).length + 2))) })); XLSX.utils.book_append_sheet(wb, ws, String(s.name).slice(0, 31).replace(/[\\/?*[\]:]/g, ' ')); });
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    await Platform.save(filename + '.xlsx', new Uint8Array(out), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  };
  UI.exportPdf = async function (filename, title, sub, tables, landscape) {
    if (!window.jspdf) throw new Error(t('Export library did not load. Check the internet connection.'));
    const doc = new jspdf.jsPDF({ orientation: landscape ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
    const W = doc.internal.pageSize.getWidth();
    doc.setFillColor(29, 74, 134); doc.rect(0, 0, W, 4, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.setTextColor(29, 74, 134); doc.text('JULIA POLYGLOT', 14, 15);
    doc.setTextColor(20, 30, 50); doc.setFontSize(13); doc.text(pdfSafe(title), 14, 23);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(90, 106, 129); doc.text(pdfSafe(sub || ''), 14, 29);
    let y = 34;
    tables.forEach(tb => {
      if (tb.heading) { doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(20, 30, 50); doc.text(pdfSafe(tb.heading), 14, y + 4); y += 7; }
      doc.autoTable({ startY: y, head: [tb.head.map(pdfSafe)], body: tb.body.map(r => r.map(pdfSafe)), theme: 'grid', styles: { fontSize: 8.5, cellPadding: 1.8, lineColor: [210, 218, 230], textColor: [20, 30, 50] }, headStyles: { fillColor: [255, 255, 255], textColor: [29, 74, 134], fontStyle: 'bold', lineColor: [29, 74, 134] }, margin: { left: 14, right: 14 } });
      y = doc.lastAutoTable.finalY + 8;
    });
    const pages = doc.getNumberOfPages();
    for (let i = 1; i <= pages; i++) { doc.setPage(i); doc.setFontSize(8); doc.setTextColor(135, 150, 171); doc.text(pdfSafe(new Date().toLocaleDateString('en-GB') + '  ·  ' + i + '/' + pages), W - 14, doc.internal.pageSize.getHeight() - 8, { align: 'right' }); }
    await Platform.save(filename + '.pdf', doc.output('arraybuffer'), 'application/pdf');
  };
})();
