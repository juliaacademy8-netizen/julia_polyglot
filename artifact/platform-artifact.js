/* Platform adapter for the claude.ai Artifact version: data in the artifact's database, AI through Claude, files in the asset store. */
(function () {
  'use strict';
  const COLLS = ['settings', 'groups', 'students', 'courses', 'weeks', 'assignments', 'submissions', 'marks', 'attendance', 'overrides', 'history', 'materials', 'games', 'gameResults'];
  const mem = {}; COLLS.forEach(c => { mem[c] = new Map(); });
  let db = null, sample = null, assets = null, downloads = null, local = false;
  const chains = new Map();
  function persist(c, id, doc) {
    const key = c + '/' + id;
    const prev = chains.get(key) || Promise.resolve();
    const next = prev.then(async () => {
      if (local) { try { localStorage.setItem('irmm.' + c, JSON.stringify(Array.from(mem[c].values()))); } catch (e) { /* storage blocked */ } return; }
      const ref = db.collection('lms_' + c).doc(id);
      if (doc) await ref.set(doc); else await ref.delete();
    }).catch(e => { console.error(e); UI.toast((e && e.code === 'quota_exceeded') ? 'Storage is full: delete old items.' : 'Could not save: ' + (e.message || e.code), true); });
    chains.set(key, next); return next;
  }
  const store = {
    all: (c) => Array.from((mem[c] || new Map()).values()),
    get: (c, id) => (mem[c] && mem[c].get(id)) || null,
    put: async (c, doc) => { const copy = JSON.parse(JSON.stringify(doc)); mem[c].set(copy.id, copy); await persist(c, copy.id, copy); return copy; },
    del: async (c, id) => { mem[c].delete(id); await persist(c, id, null); }
  };
  let viewAs = { role: 'teacher', id: 'teacher' };
  function ctx() { return { user: viewAs, store, ai, hash: async (p) => 'demo:' + p, now: () => new Date().toISOString() }; }

  async function ai(system, prompt, opts) {
    opts = opts || {};
    if (!sample) { const e = new Error('AI is not available in this view.'); e.code = 'ai_off'; throw e; }
    const input = 'INSTRUCTIONS:\n' + system + '\n\nREQUEST:\n' + prompt;
    const o = { modelTier: (opts.maxTokens || 0) > 10000 ? 'complex' : 'default', cache: false };
    try {
      if (opts.json) return await sample.json(input, o);
      const r = await sample(input, o); return r.text;
    } catch (e) {
      if (e && e.code === 'not_granted') throw new Error('AI was not allowed. Allow it in the artifact permissions to use AI.');
      if (e && e.code === 'rate_limited') throw new Error('AI is busy. Wait a minute and try again.');
      if (e && e.code === 'invalid_json') throw new Error('The AI answer was cut short or not in the right format. Please try again, or ask for fewer items.');
      throw new Error((e && e.message) || 'AI request failed');
    }
  }

  async function loadAll() {
    if (local) { COLLS.forEach(c => { try { (JSON.parse(localStorage.getItem('irmm.' + c) || '[]')).forEach(d => mem[c].set(d.id, d)); } catch (e) { /* ignore */ } }); return; }
    await Promise.all(COLLS.map(async c => { const snap = await db.collection('lms_' + c).get(); snap.docs.forEach(d => { if (d.exists) mem[c].set(d.id, Object.assign({}, d.data())); }); }));
  }

  window.Platform = {
    mode: 'artifact',
    aiEnabled: true,
    async init() {
      const cl = window.claude;
      const use = (n) => cl && cl.use ? cl.use(n).catch(() => null) : Promise.resolve(null);
      [db, sample, assets, downloads] = await Promise.all([use('db'), use('sample'), use('assets'), use('downloads')]);
      if (!db) local = true;
      this.aiEnabled = !!sample;
      await loadAll();
      if (!store.get('settings', 'main')) await store.put('settings', { id: 'main', teacherName: 'Ashurova Zulayho', institution: 'Julia Polyglot' });
      return { setup: true, user: true, ai: !!sample };
    },
    async call(fn, args) {
      const f = IRMMCore.api[fn]; if (!f) throw new Error('Unknown action: ' + fn);
      const r = await f(ctx(), args || {});
      return r === undefined ? null : JSON.parse(JSON.stringify(r));
    },
    async upload(file) {
      if (!assets) throw new Error('Uploading is not available here. Add a link instead.');
      if (/\.(pptx?|docx?|xlsx?|key|odp)$/i.test(file.name)) throw new Error('This version stores video, audio, PDF and images. For PowerPoint or Word, upload to Google Drive and paste the link.');
      const r = await assets.upload(file); return { url: r.url, name: file.name, size: r.sizeBytes };
    },
    uploadNote() { return 'Video, audio, PDF or image, up to 20 MB. For PowerPoint/Word, paste a Google Drive link.'; },
    async save(filename, data, mime) {
      if (!downloads) throw new Error('Downloads are not available in this view.');
      const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'application/octet-stream' });
      try { await downloads.save({ filename, data: blob }); } catch (e) { if (e && e.code !== 'declined' && e.code !== 'cancelled') throw new Error(e.message || 'Download failed'); }
    },
    changePassword: async () => { throw new Error('Not needed in this version.'); },
    logout: async () => {},
    roleBar() {
      const studs = store.all('students').sort((a, b) => a.name.localeCompare(b.name));
      return '<div class="roleswitch"><b>' + UI.esc(t('Preview mode')) + ':</b><label>' + UI.esc(t('View as')) + ' <select id="viewas"><option value="teacher">' + UI.esc(t('Teacher (you)')) + '</option>' +
        studs.map(s => '<option value="' + s.id + '"' + (viewAs.studentId === s.id ? ' selected' : '') + '>' + UI.esc(t('Student') + ': ' + s.name) + '</option>').join('') + '</select></label>' +
        (local ? '<span>' + UI.esc(t('Saved only in this browser.')) + '</span>' : '') + '</div>';
    },
    bindRoleBar() {
      const sel = document.getElementById('viewas'); if (!sel) return;
      if (viewAs.role === 'teacher') sel.value = 'teacher';
      sel.onchange = async () => {
        if (sel.value === 'teacher') viewAs = { role: 'teacher', id: 'teacher' };
        else { const s = store.get('students', sel.value); viewAs = { role: 'student', id: s.id, studentId: s.id, groupId: s.groupId }; }
        App.params = {}; await App.loadMe(); location.hash = App.nav()[0][0]; App.render();
      };
    },
    extraSettings() {
      return '<hr class="sep"><p class="small muted">' + UI.esc(t('Restore from a JSON backup, or save one.')) + '</p><div class="row"><button class="btn sm" id="jsonOut">' + UI.icon('down') + 'JSON</button><label class="btn sm">' + UI.icon('up') + UI.esc(t('Restore JSON')) + '<input type="file" id="jsonIn" accept=".json,application/json" hidden></label></div>';
    },
    bindExtraSettings() {
      const o = document.getElementById('jsonOut'), i = document.getElementById('jsonIn');
      if (o) o.onclick = () => UI.busy(o, async () => { const dump = {}; COLLS.forEach(c => { dump[c] = store.all(c); }); await Platform.save('JuliaPolyglot_full_backup_' + UI.today() + '.json', JSON.stringify(dump), 'application/json'); });
      if (i) i.onchange = async () => { const f = i.files[0]; if (!f) return; try { const dump = JSON.parse(await f.text()); if (!await UI.confirm(t('Add everything from this backup? Items with the same id are replaced.'), t('Restore'))) return; for (const c of COLLS) for (const d of (dump[c] || [])) if (d && d.id) await store.put(c, d); UI.toast(t('Backup restored')); await App.loadMe(); App.render(); } catch (e) { UI.fail(e); } };
    },
    async starter() {
      const groups = [
        ['26K-02 Law', 'Law', 'Mon 18:00', '209'], ['26K-07 Architecture', 'Architecture', 'Mon 19:20, Wed 18:00', '311 / 217'],
        ['26K-04 Economics', 'Economics', 'Wed 19:20, Thu 18:00', '216'], ['26-01 Tourism', 'Tourism', 'Thu 10:00, Fri 10:00', '309 / 316'],
        ['26-01 Economics', 'Economics', 'Thu 11:30, Fri 11:30', '318 / 317'], ['26K-03 Artificial Intelligence', 'Artificial Intelligence', 'Thu 19:20', '310'],
        ['26K-05 Information Technology', 'Information Technology', 'Thu 19:20', '310']
      ];
      const c = ctx(); const api = IRMMCore.api; const ids = [];
      for (const g of groups) { if (store.all('groups').some(x => x.name === g[0])) { ids.push(store.all('groups').find(x => x.name === g[0]).id); continue; } const r = await api.saveGroup(c, { name: g[0], faculty: g[1], schedule: g[2], room: g[3] }); ids.push(r.id); }
      await api.addStudentsBulk(c, { groupId: ids[0], names: 'Example Student A\nExample Student B\nExample Student C' });
      const course = await api.saveCourse(c, { name: 'General English (example)', level: 'A2', weeks: 16, groupIds: ids, objectives: 'Communicate about everyday topics; understand short texts; write short paragraphs.', competencies: 'Speaking about daily life, writing short emails, reading short texts', topics: 'People and places\nDaily life\nHome\nTime off\nShopping\nEducation\nPeople I know\nPlans' });
      const w = await api.saveWeek(c, { courseId: course.id, n: 1, title: 'People and places', grammar: 'to be; possessive adjectives', vocabulary: ['country', 'city', 'capital', 'neighbour', 'surname', 'nationality'], objectives: ['Introduce yourself and others', 'Ask where people are from'], published: true,
        days: [{ day: 'Lesson 1', title: 'Hello!', activities: [{ type: 'warm-up', title: 'Name chain', minutes: 10, content: 'Stand in a circle. Say your name and city: "I\'m Malika. I\'m from Samarkand." The next student repeats and adds their own.' }, { type: 'grammar', title: 'am / is / are', minutes: 20, content: 'I am, you are, he/she/it is, we/they are.\nComplete: 1) My teacher ___ from Tashkent. 2) We ___ students. 3) I ___ 20.' }] }],
        reading: { title: 'My new neighbour', text: 'My name is Dilnoza. I am a student at a university in Tashkent. My new neighbour is from Turkey. His name is Emre and he is an architect. His flat is next to my flat. We are friends now.', questions: [{ q: 'Where is Emre from?', answer: 'Turkey' }, { q: 'What is his job?', answer: 'architect' }] },
        speaking: ['Introduce your partner to the class.', 'Talk about your city for one minute.'], homework: 'Write 60-80 words about a friend: name, age, city, job or studies.' });
      await api.saveAssignment(c, { courseId: course.id, week: 1, category: 'quiz', title: 'Week 1 quiz: to be', instructions: 'Choose or write the correct answer.', published: true, questions: [
        { type: 'mcq', q: 'They ___ from Uzbekistan.', options: ['is', 'are', 'am', 'be'], answer: 'are', points: 1 },
        { type: 'mcq', q: 'My sister ___ a doctor.', options: ['are', 'am', 'is', 'be'], answer: 'is', points: 1 },
        { type: 'tf', q: 'Tashkent is the capital of Uzbekistan.', options: ['True', 'False'], answer: 'True', points: 1 },
        { type: 'gap', q: 'I ____ a student. (be)', answer: 'am/\'m', points: 1 },
        { type: 'writing', q: 'Write 3 sentences about your best friend.', points: 3 }] });
      await api.saveGame(c, { courseId: course.id, week: 1, type: 'matching', title: 'Week 1: People and places', published: true, items: [{ q: 'capital', a: 'the main city of a country' }, { q: 'neighbour', a: 'a person who lives next to you' }, { q: 'surname', a: 'your family name' }, { q: 'nationality', a: 'Uzbek, Turkish, Korean…' }, { q: 'country', a: 'Uzbekistan, Japan, Italy…' }, { q: 'architect', a: 'a person who designs buildings' }] });
      void w;
    }
  };
})();
