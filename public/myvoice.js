/* "My voice": the teacher records the English texts of her lessons; students hear her instead of the device voice. */
(function () {
  'use strict';
  const { esc, icon, $, $$ } = UI;
  App.views.voice = async function (el) {
    await UI.loadVoices();
    const all = await App.call('voiceTexts');
    const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
    const own = k => has(UI.clips, k) && !/-pc\.mp3$/.test(UI.clips[k]), mine = all.filter(x => own(x.key)), words = all.filter(x => !own(x.key) && has(UI.words, x.key)), todo = all.filter(x => !own(x.key) && !has(UI.words, x.key)); // -pc = computer voice from a course file
    const row = (x, done) => '<div class="card voice-row" data-k="' + esc(x.key) + '"><div class="grow"><p class="voice-t">' + esc(x.text) + '</p><p class="tiny muted">' + esc(x.where) + '</p><audio controls hidden></audio></div><div class="row">' +
      (done ? '<button class="btn sm" data-a="play">' + icon('sound') + esc(t('Listen')) + '</button>' : '') + '<button class="btn sm ' + (done ? '' : 'primary') + '" data-a="rec">' + esc(done ? t('Record again') : t('Record')) + '</button><button class="btn sm primary" data-a="save" hidden>' + esc(t('Save')) + '</button></div></div>';
    const block = (title, list, done, open) => '<details class="voice-b" ' + (open ? 'open' : '') + '><summary><h2>' + esc(title) + ' (' + list.length + ')</h2></summary><div class="stack-sm">' + list.map(x => row(x, done)).join('') + '</div></details>';
    el.innerHTML = App.head(t('My voice'), t('Read a text aloud and save it. Students hear your voice at once.')) +
      '<p class="small" style="margin-bottom:14px"><a href="/ovozlar.html" target="_blank" rel="noopener">' + esc(t('Who reads the words')) + '</a></p>' +
      (todo.length ? block(t('Not recorded yet (device voice)'), todo, false, true) : '<div class="notice">' + esc(t('Every text has a real voice.')) + '</div>') +
      (mine.length ? block(t('Your recordings'), mine, true, !todo.length) : '') + block(t('Read by native speakers'), words, true, false);
    let rec = null;
    $$('.voice-row', el).forEach(r => {
      const x = all.find(y => y.key === r.dataset.k), b = (a) => $('[data-a=' + a + ']', r), au = $('audio', r); let blob = null;
      if (b('play')) b('play').onclick = () => UI.speak(x.text);
      b('rec').onclick = async () => {
        if (rec) { rec.stop(); return; }
        if (!navigator.mediaDevices || !window.MediaRecorder) return UI.toast(t('This browser cannot record. Please open the site in Google Chrome.'), true);
        UI.hush(); let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, noiseSuppression: true, echoCancellation: false } }); } catch (e) { return UI.toast(t('Please allow the microphone.'), true); }
        const ch = [], me = rec = new MediaRecorder(st, { audioBitsPerSecond: 96000 });
        const mark = b('rec'); me.ondataavailable = e => e.data.size && ch.push(e.data);
        me.onstop = () => { rec = null; st.getTracks().forEach(z => z.stop()); blob = new Blob(ch, { type: me.mimeType || 'audio/webm' }); au.src = URL.createObjectURL(blob); au.hidden = false; mark.textContent = t('Record again'); mark.classList.remove('danger'); b('save').hidden = false; };
        me.start(); mark.textContent = t('Stop'); mark.classList.add('danger');
      };
      b('save').onclick = (e) => UI.busy(e.currentTarget, async () => {
        const up = await Platform.upload(new File([blob], 'voice.' + (/mp4/.test(blob.type) ? 'm4a' : 'webm'), { type: blob.type }));
        await App.call('saveVoice', { text: x.text, url: up.url }); UI.toast(t('Saved')); UI.clips[x.key] = up.url; b('save').hidden = true;
      });
    });
  };
})();
