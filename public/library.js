/* Video & audio library: uploads, links, reading texts; players for students. */
(function () {
  'use strict';
  const { esc, icon, $, $$ } = UI;
  const V = App.views;
  const TYPES = [['video', 'Video lesson', 'VID'], ['audio', 'Audio recording', 'AUD'], ['pdf', 'PDF worksheet', 'PDF'], ['slides', 'Presentation', 'PPT'], ['reading', 'Reading material', 'TXT'], ['link', 'Web resource', 'URL']];
  const typeLabel = (k) => t((TYPES.find(x => x[0] === k) || [0, k])[1]);
  const typeTag = (k) => (TYPES.find(x => x[0] === k) || [0, 0, 'DOC'])[2];

  function guessType(name, mime) {
    const n = String(name).toLowerCase();
    if (/^video\//.test(mime) || /\.(mp4|webm|mov|m4v)$/.test(n)) return 'video';
    if (/^audio\//.test(mime) || /\.(mp3|wav|m4a|ogg)$/.test(n)) return 'audio';
    if (/\.pdf$/.test(n)) return 'pdf';
    if (/\.(pptx?|key|odp)$/.test(n)) return 'slides';
    return 'reading';
  }
  function ytId(url) { const m = String(url || '').match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/); return m ? m[1] : null; }

  App.materialRow = function (m) {
    return '<div class="row" style="gap:12px;align-items:flex-start"><div class="mat-ico">' + typeTag(m.type) + '</div><div class="grow"><b>' + esc(m.title) + '</b><div class="tiny muted">' + esc(typeLabel(m.type)) + (m.week ? ' · ' + t('Week {n}', { n: m.week }) : '') + '</div>' + (m.description ? '<div class="small">' + esc(m.description) + '</div>' : '') + '</div><button class="btn sm" data-open="' + m.id + '">' + icon(m.type === 'video' || m.type === 'audio' ? 'play' : 'eye') + esc(t('Open')) + '</button></div>';
  };
  App.openMaterial = function (m) {
    if (!m) return;
    let body = '';
    const yt = ytId(m.url);
    // Slides, PDFs and links open straight away in a new tab — one click in class, nothing to download.
    if (m.url && !yt && (m.type === 'slides' || m.type === 'pdf' || m.type === 'link')) { window.open(m.url, '_blank', 'noopener'); return; }
    if (m.type === 'video' && m.url && !yt) body = '<video controls preload="metadata" style="width:100%;border-radius:10px;background:#000" src="' + esc(m.url) + '"></video>';
    else if (m.type === 'audio' && m.url) body = '<audio controls preload="metadata" style="width:100%" src="' + esc(m.url) + '"></audio>';
    if (yt || (m.url && !body)) body += '<a class="btn primary lg" href="' + esc(m.url) + '" target="_blank" rel="noopener">' + icon('link') + esc(yt ? t('Watch on YouTube') : t('Open in a new tab')) + '</a>';
    if (m.text) body += '<div class="prose-box">' + esc(m.text) + '</div><button class="btn sm" data-say>' + icon('sound') + esc(t('Read aloud')) + '</button>';
    if (m.description) body = '<p class="muted">' + esc(m.description) + '</p>' + body;
    const box = UI.modal({ title: m.title, wide: true, body: body || App.empty(t('Nothing to show')), noFocus: true });
    const say = $('[data-say]', box.body); if (say) say.onclick = () => UI.speak(m.text);
  };
  App.bindMaterials = function (el, list) { $$('[data-open]', el).forEach(b => b.onclick = () => App.openMaterial(list.find(m => m.id === b.dataset.open))); };

  V.library = async function (el) {
    const teacher = App.me.role === 'teacher';
    const [list, courses] = await Promise.all([App.call('materials'), App.call('courses')]);
    const filter = App.params.type || '';
    const shown = list.filter(m => !filter || m.type === filter);
    el.innerHTML = App.head(t('Library'), teacher ? t('Video lessons, audio, PDF worksheets, presentations, readings and links. Students can open them any time.') : t('Everything your teacher shared with you.'), teacher ? '<button class="btn primary" id="addm">' + icon('up') + esc(t('Add material')) + '</button>' : '') +
      '<div class="chips" style="margin-bottom:14px"><button class="chip" data-f="" style="' + (!filter ? 'border-color:var(--brand);color:var(--brand)' : '') + '">' + esc(t('All')) + ' (' + list.length + ')</button>' + TYPES.map(x => '<button class="chip" data-f="' + x[0] + '" style="' + (filter === x[0] ? 'border-color:var(--brand);color:var(--brand)' : '') + '">' + esc(t(x[1])) + ' (' + list.filter(m => m.type === x[0]).length + ')</button>').join('') + '</div>' +
      (shown.length ? '<div class="grid">' + shown.map(m => '<div class="card stack-sm">' + App.materialRow(m) + '<div class="row between"><span class="tiny muted">' + esc((courses.find(c => c.id === m.courseId) || {}).name || t('All courses')) + '</span>' + (teacher ? '<div class="row"><span class="pill ' + (m.published === false ? 'warn' : 'good') + '">' + esc(m.published === false ? t('Draft') : t('Published')) + '</span><button class="btn sm ghost" data-ed="' + m.id + '" aria-label="' + esc(t('Edit')) + '">' + icon('edit') + '</button></div>' : '') + '</div></div>').join('') + '</div>'
        : App.empty(t('No materials yet'), teacher ? t('Upload a video, audio, PDF or presentation, or add a YouTube link.') : t('Your teacher has not shared materials yet.')));
    $$('[data-f]', el).forEach(b => b.onclick = () => App.go('library', { type: b.dataset.f }));
    App.bindMaterials(el, list);
    if (!teacher) return;
    $('#addm').onclick = () => editMaterial({}, courses);
    $$('[data-ed]', el).forEach(b => b.onclick = () => editMaterial(list.find(m => m.id === b.dataset.ed), courses));
  };

  function editMaterial(m, courses) {
    const box = UI.modal({
      title: m.id ? t('Edit material') : t('Add material'), wide: true,
      body: '<div class="fields"><label class="f wide">' + esc(t('Title')) + '<input class="i" name="title" value="' + esc(m.title || '') + '" required></label>' +
        '<label class="f">' + esc(t('Type')) + '<select class="i" name="type">' + TYPES.map(x => UI.opt(x[0], t(x[1]), m.type || 'video')).join('') + '</select></label>' +
        '<label class="f">' + esc(t('Course')) + App.courseSelect(courses, m.courseId || App.cache.courseId, 'courseId', t('All courses')) + '</label>' +
        '<label class="f">' + esc(t('Week')) + '<input class="i" type="number" name="week" min="1" max="30" value="' + esc(m.week || '') + '"></label>' +
        '<div class="f wide">' + esc(t('File')) + '<div class="row"><input type="file" id="file" accept="video/*,audio/*,.pdf,.ppt,.pptx,.doc,.docx,.txt,image/*"><span id="fstat" class="small muted">' + esc(m.fileName || '') + '</span></div>' + (Platform.uploadNote ? '<span class="tiny faint">' + esc(Platform.uploadNote()) + '</span>' : '') + '</div>' +
        '<label class="f wide">' + esc(t('…or a link (YouTube, Google Drive, website)')) + '<input class="i" name="url" value="' + esc(m.url || '') + '" placeholder="https://"></label>' +
        '<label class="f wide">' + esc(t('Description')) + '<input class="i" name="description" value="' + esc(m.description || '') + '"></label>' +
        '<label class="f wide">' + esc(t('Text (for reading materials)')) + '<textarea class="i" name="text" rows="6">' + esc(m.text || '') + '</textarea></label>' +
        '<label class="check"><input type="checkbox" name="published" ' + (m.published === false ? '' : 'checked') + '> ' + esc(t('Students can see it')) + '</label></div>',
      buttons: [m.id ? { label: t('Delete'), cls: 'danger', onClick: async ({ close }) => { if (!await UI.confirm(t('Delete this material?'), t('Delete'), true)) return false; await App.call('removeMaterial', { id: m.id }); close(); App.render(); } } : null,
        { label: t('Cancel') }, { label: t('Save'), cls: 'primary', busy: t('Uploading…'), onClick: async ({ body }) => {
          const f = UI.form(body); const file = $('#file', body).files[0];
          if (file) { const up = await Platform.upload(file); f.url = up.url; f.fileName = up.name; f.size = up.size; }
          if (!f.url && !f.text) throw new Error(t('Add a file, a link or a text'));
          f.week = Number(f.week) || ''; if (m.id) f.id = m.id; else if (!f.fileName && m.fileName) f.fileName = m.fileName;
          await App.call('saveMaterial', f); UI.toast(t('Material saved')); App.render();
        } }].filter(Boolean)
    });
    $('#file', box.body).onchange = (e) => { const f = e.target.files[0]; if (!f) return; $('[name=type]', box.body).value = guessType(f.name, f.type); if (!$('[name=title]', box.body).value) $('[name=title]', box.body).value = f.name.replace(/\.[^.]+$/, ''); $('#fstat', box.body).textContent = (f.size / 1048576).toFixed(1) + ' MB'; };
  }
})();
