/* A lesson of a path course (free or paid) in teaching order:
 * 1 the topic (video, slides, words, grammar, dialogue, reading) → 2 exercises → 3 games → 4 homework (speaking).
 * The slides are a PDF shown page by page on the page itself, on phones too. IUSI lessons keep their own layout. */
'use strict';
(function () {
  const $$ = (s, e) => Array.from((e || document).querySelectorAll(s)), esc = UI.esc, icon = UI.icon;
  const isTalk = (a) => /gapirish|daftar/i.test(a.title) || a.photo || (a.questions || []).some(q => q.type === 'speaking');
  App.isTalk = isTalk;
  const short = (s) => String(s).replace(/^Dars \d+\s*[·:]\s*/, '');
  App.lessonHtml = function (w, o) {
    const files = (w.files || []).filter(f => /^\/(files|slides|flashcards)\//.test(String(f.url || ''))), slides = files.find(f => /slayd/i.test(f.title)), cards = files.filter(f => f !== slides);
    const tasks = o.tasks || [], games = o.games || [], ex = tasks.filter(a => !isTalk(a)), talk = tasks.filter(isTalk);
    const btn = (attr, x, ic, done) => '<button class="step ' + (done ? 'ok' : '') + '" ' + attr + '="' + x.id + '">' + icon(done ? 'check' : ic) + '<span>' + esc(short(x.title)) + '</span></button>';
    const st = (n, title, text, body) => '<section class="stage" id="stage-' + w.n + '-' + n + '"><div class="stage-h"><span class="stage-n">' + n + '</span><div><h3>' + esc(title) + '</h3><p class="small muted">' + esc(text) + '</p></div></div>' + body + '</section>';
    const task = (a) => btn(o.teacher ? 'data-tasks' : 'data-task', a, 'task', !!a.mySubmission);
    let n = 0;
    return st(++n, 'Mavzuni o‘rganamiz', 'Avval slaydlarni ko‘ring, so‘zlarni tinglang va qoidani o‘qing.',
      (slides ? '<div class="deck" data-deck="' + esc(slides.url) + '"><div class="deck-s"><canvas role="img" aria-label="Slayd"></canvas><p class="deck-w">Slaydlar ochilmoqda…</p></div><div class="deck-b"><button class="btn" data-prev aria-label="Oldingi slayd">←</button><b class="num" data-no>1</b><button class="btn primary" data-next>Keyingisi →</button><button class="btn" data-full aria-label="To‘liq ekran">' + icon('expand') + '</button></div></div>' : '') + (o.video || '') +
      App.renderWeek(w, { part: 'learn', teacher: o.teacher })) +
      (ex.length ? st(++n, 'Mashq qilamiz', 'Mavzuni tushundingizmi? Tekshirib ko‘ring.', '<div class="steps">' + ex.map(task).join('') + '</div>') : '') +
      (games.length || cards.length ? st(++n, 'O‘yinlar bilan mustahkamlaymiz', 'So‘z va qoidalar esda qolsin.', '<div class="steps">' + games.map(g => btn('data-play', g, 'game', false)).join('') + cards.map(f => '<a class="step" href="' + esc(f.url) + '" target="_blank" rel="noopener">' + icon('down') + '<span>' + esc(f.title) + '</span></a>').join('') + '</div>') : '') +
      st(++n, 'Uy vazifasi', 'Mashq, daftarga yozish va ovozli xabar. Gapirish, gapirish va gapirish!', App.renderWeek(w, { part: 'home', teacher: o.teacher }) + (talk.length ? '<div class="steps">' + talk.map(task).join('') + '</div>' : '')) +
      (o.teacher ? '' : st(++n, 'Gapiring va bellashing', 'Dialog, tez o‘qish, tez aytish. Keyin quiz va boshqa o‘quvchilar bilan battle!', '<div class="steps"><button class="step" data-sayl="' + w.n + '">' + icon('mic') + '<span>Dialog, tez o‘qish, tez aytish</span></button><button class="step" data-quiz="' + w.n + '">' + icon('spark') + '<span>Mavzu quizi</span></button><button class="step" data-duel="' + w.n + '">' + icon('swords') + '<span>Mavzu battle’i</span></button></div>'));
  };

  let lib = null;
  const pdfjs = () => lib || (lib = import('/vendor/pdfjs/pdf.min.mjs').then(m => { m.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs'; return m; }).catch(e => { lib = null; throw e; }));
  App.bindDecks = (el) => $$('[data-deck]', el).forEach(async (box) => {
    const url = box.dataset.deck, cv = box.querySelector('canvas'), wait = box.querySelector('.deck-w'), no = box.querySelector('[data-no]'), nx = box.querySelector('[data-next]'), pv = box.querySelector('[data-prev]');
    let doc, i = 1, job = 0;
    const draw = async () => {
      const my = ++job, page = await doc.getPage(i), v1 = page.getViewport({ scale: 1 }), wide = Math.min(2000, box.querySelector('.deck-s').clientWidth * Math.min(3, window.devicePixelRatio || 1));
      const vp = page.getViewport({ scale: Math.max(1, wide) / v1.width }), tmp = document.createElement('canvas'); tmp.width = Math.round(vp.width); tmp.height = Math.round(vp.height);
      await page.render({ canvasContext: tmp.getContext('2d'), viewport: vp }).promise; if (my !== job) return;
      cv.width = tmp.width; cv.height = tmp.height; cv.getContext('2d').drawImage(tmp, 0, 0); cv.setAttribute('aria-label', 'Slayd ' + i);
      wait.hidden = true; no.textContent = i + ' / ' + doc.numPages; pv.disabled = i === 1; nx.textContent = i === doc.numPages ? 'Mashqqa o‘tish ↓' : 'Keyingisi →';
    };
    const full = (on) => { box.classList.toggle('full', on); document.body.classList.toggle('deck-open', on); if (doc) draw(); };
    const go = (d) => { if (!doc) return; if (i + d > doc.numPages) { full(false); const s = box.closest('.stage'), t = s && s.nextElementSibling; if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; } if (i + d < 1) return; i += d; draw(); };
    nx.onclick = () => go(1); pv.onclick = () => go(-1); box.querySelector('[data-full]').onclick = () => full(!box.classList.contains('full'));
    let x0 = null; const s = box.querySelector('.deck-s');
    s.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    s.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 45 && !(dx < 0 && doc && i === doc.numPages)) go(dx < 0 ? 1 : -1); });
    box.tabIndex = 0; box.onkeydown = (e) => { if (e.key === 'ArrowRight' && doc && i < doc.numPages) go(1); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'Escape') full(false); };
    try { const m = await pdfjs(); doc = await m.getDocument({ url, isEvalSupported: false }).promise; await draw(); }
    catch (e) { wait.hidden = false; wait.innerHTML = '<a class="btn primary" href="' + esc(url) + '" target="_blank" rel="noopener">Slaydlarni ochish (PDF)</a>'; box.querySelector('.deck-b').hidden = true; }
  });
  window.addEventListener('hashchange', () => document.body.classList.remove('deck-open'));
})();
