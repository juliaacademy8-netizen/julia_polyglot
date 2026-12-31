/* Game sounds and music of the student app. Everything is made by the browser (Web Audio), so there are no files to load and no copyright questions.
 * The music goes silent while a word is read aloud and stops before the microphone opens. One switch for all: App.soundOn (kept on the phone). */
(function () {
  'use strict';
  let on = true, ac = null, bus = null, timer = 0, step = 0, at = 0, quiet = 0;
  try { on = localStorage.getItem('jp.sound') !== 'off'; } catch (e) { /* storage blocked */ }
  const ctx = () => { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); bus = ac.createGain(); bus.gain.value = 0; bus.connect(ac.destination); } if (ac.state === 'suspended') ac.resume().catch(() => {}); return ac; };
  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12); // note number to frequency
  function tone(n, t, len, vol, type, to, out) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(hz(n), t); if (to) o.frequency.exponentialRampToValueAtTime(hz(to), t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(out || ac.destination); o.start(t); o.stop(t + len + 0.05); }
  const FX = {
    ok: (t) => { tone(76, t, .14, .16, 'triangle'); tone(83, t + .09, .22, .16, 'triangle'); },
    combo: (t) => [72, 76, 79, 84].forEach((n, i) => tone(n, t + i * .07, .2, .15, 'triangle')),
    no: (t) => tone(52, t, .28, .16, 'triangle', 45),
    tap: (t) => tone(84, t, .05, .06),
    tick: (t) => tone(79, t, .06, .08, 'square'),
    go: (t) => { tone(67, t, .12, .14, 'square'); tone(79, t + .12, .3, .14, 'square'); },
    curtain: (t) => [55, 62, 67].forEach((n, i) => tone(n, t + i * .3, 1, .12)),
    claps: (t) => { const n = ac.sampleRate * 3, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0), s = ac.createBufferSource(), f = ac.createBiquadFilter(); for (let k = 0; k < 520; k++) { const p = Math.floor(Math.random() * (n - 900)), v = .35 * Math.random() * Math.sin(Math.PI * p / n); for (let i = 0; i < 700; i++) d[p + i] += (Math.random() * 2 - 1) * v * Math.exp(-i / 110); } f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = .6; s.buffer = b; s.connect(f); f.connect(ac.destination); s.start(t); },
    win: (t) => { [67, 72, 76, 79, 84].forEach((n, i) => tone(n, t + i * .11, .35, .16, 'triangle')); [72, 76, 79].forEach(n => tone(n, t + .6, .8, .09, 'triangle')); }
  };
  App.sfx = (name) => { if (!on || !FX[name]) return; try { if (ctx()) FX[name](ac.currentTime + 0.01); } catch (e) { /* no sound */ } };

  // A calm 8-bar loop: C, Am, F, G with a light melody. Quiet enough to think and read.
  const CH = [[48, 60, 64, 67], [45, 57, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62]], MEL = [76, 0, 79, 0, 72, 0, 74, 76, 0, 72, 0, 69, 0, 71, 72, 0], BEAT = 0.27;
  function plan() { while (at < ac.currentTime + 0.6) { const bar = Math.floor(step / 8) % 4, k = step % 8, c = CH[bar], m = MEL[(step + Math.floor(step / 32) * 3) % 16]; if (k === 0) tone(c[0], at, BEAT * 4, .5, 'triangle', 0, bus); tone(c[1 + (k % 3)], at, BEAT * 1.4, .22, 'sine', 0, bus); if (m && k % 2 === 0) tone(m, at, BEAT * 1.8, .2, 'triangle', 0, bus); step++; at += BEAT; } }
  const level = () => { if (!bus) return; const v = timer && on && Date.now() > quiet && !document.hidden ? 0.11 : 0; bus.gain.setTargetAtTime(v, ac.currentTime, .15); };
  let want = false;
  App.music = function (play) {
    want = !!play; if (!want || !on) { clearInterval(timer); timer = 0; return level(); } if (timer) return;
    try { if (!ctx()) return; at = ac.currentTime + 0.1; timer = setInterval(() => { if (ac.currentTime > at + 1) at = ac.currentTime + 0.1; if (!document.hidden) plan(); level(); }, 200); plan(); level(); } catch (e) { timer = 0; }
  };
  const speak = UI.speak; UI.speak = function (text, rate) { quiet = Date.now() + 900 + String(text).length * 80; level(); return speak(text, rate); };
  App.soundOn = () => on;
  App.soundBtn = () => '<button class="btn ghost snd" data-snd aria-pressed="' + on + '" aria-label="Musiqa va tovushlar"><span aria-hidden="true">' + (on ? '🔊' : '🔇') + '</span></button>';
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-snd]'); if (!b) return; on = !on; try { localStorage.setItem('jp.sound', on ? 'on' : 'off'); } catch (x) { /* storage blocked */ }
    document.querySelectorAll('[data-snd]').forEach(x => { x.setAttribute('aria-pressed', on); x.firstElementChild.textContent = on ? '🔊' : '🔇'; }); App.music(want); if (on) App.sfx('ok');
  });
  window.addEventListener('hashchange', () => App.music(false));
  const party = UI.celebrate; UI.celebrate = function (o) { App.sfx('win'); return party(o); };

  // Stars that fly up from a right answer.
  const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  App.burst = function (el, sign) {
    if (still || !el) return; const r = el.getBoundingClientRect();
    for (let i = 0; i < 9; i++) { const s = document.createElement('i'); s.className = 'fly'; s.textContent = (sign || '⭐✨🌟')[Symbol.iterator] ? Array.from(sign || '⭐✨🌟')[i % Array.from(sign || '⭐✨🌟').length] : '⭐'; s.style.cssText = 'left:' + (r.left + r.width / 2) + 'px;top:' + (r.top + r.height / 2) + 'px;--x:' + Math.round((Math.random() - .5) * 240) + 'px;--y:' + Math.round(-60 - Math.random() * 150) + 'px'; document.body.appendChild(s); setTimeout(() => s.remove(), 900); }
  };
  App.good = (ok, el, combo) => { App.sfx(ok ? (combo && combo % 5 === 0 ? 'combo' : 'ok') : 'no'); if (ok) App.burst(el, combo >= 3 ? '🔥⭐' : ''); else if (el) { el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 450); } };
})();
