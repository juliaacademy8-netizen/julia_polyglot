/* The student app on the real server: daily words, speaking, speed reading, topic battle, live game, ranking, privacy. All people here are invented. */
'use strict';
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), net = require('net'), { spawn } = require('child_process');
const root = path.join(__dirname, '..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jp-practice-'));
const env = Object.assign({}, process.env, { DATA_DIR: dir, NODE_ENV: 'test' }); ['DATABASE_URL', 'GROQ_API_KEY', 'ANTHROPIC_API_KEY', 'ELEVENLABS_API_KEY'].forEach(k => delete env[k]);
let child = null, base = '', n = 0; const ok = (name) => console.log('ok ' + (++n) + ' ' + name), wait = (ms) => new Promise(r => setTimeout(r, ms));
const freePort = () => new Promise(r => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
async function start() {
  const port = await freePort(); base = 'http://127.0.0.1:' + port; let log = '';
  child = spawn(process.execPath, ['server/index.js'], { cwd: root, env: Object.assign({}, env, { PORT: String(port) }) }); child.stdout.on('data', d => log += d); child.stderr.on('data', d => log += d);
  for (let i = 0; i < 240; i++) { if (child.exitCode !== null) break; try { return await (await fetch(base + '/api/status')).json(); } catch (e) { await wait(250); } }
  throw new Error('Server did not start:\n' + log);
}
const post = async (u, b, cookie) => { const r = await fetch(base + u, { method: 'POST', headers: { 'content-type': 'application/json', cookie: cookie || '' }, body: JSON.stringify(b) }); return { s: r.status, j: await r.json().catch(() => ({})), cookie: (r.headers.get('set-cookie') || '').split(';')[0] }; };
const call = async (fn, a, c) => { const r = await post('/api/call/' + fn, a, c); if (r.s !== 200) throw new Error(fn + ' ' + r.s + ': ' + (r.j.message || r.j.error)); return r.j.data; };
const refused = async (fn, a, c) => { const r = await post('/api/call/' + fn, a, c); assert.notEqual(r.s, 200, fn + ' should be refused'); return r; };

(async () => {
  await start(); const T = (await post('/api/setup', { name: 'Test', username: 'test-teacher', password: 'test-teacher-1' })).cookie;
  const sign = async (name, k) => (await post('/api/signup', { name, contact: '+998 90 000 00 0' + k, password: 'sinov-' + k })).cookie;
  const A = await sign('Aziza Sinova', 1), B = await sign('Bobur Sinov', 2), C = await sign('Charos Sinova', 3);

  let r = await call('practiceStart', {}, A); assert(r.items.length >= 8); assert(r.items.filter(i => i.kind === 'say').length >= 2); assert.equal(r.items[r.items.length - 1].kind, 'say'); ok('a round of words has speaking in it and ends with speaking');
  const right = r.items.map(i => i.kind === 'say' ? 'ok' : i.a || ''), done = await call('practiceFinish', { id: r.id, picks: right }, A);
  assert.equal(done.ok, done.of); assert(done.xp > 0); await refused('practiceFinish', { id: r.id, picks: right }, A); ok('the server counts the answers, and one round is paid once');
  r = await call('practiceStart', {}, B); const zero = await call('practiceFinish', { id: r.id, picks: [] }, B); assert.equal(zero.ok, 0); ok('no answers, no right answers');

  const talks = await call('talks', {}, A), L = talks.lessons[0]; assert(L.talk && L.speech && L.ask >= 5 && L.drills.fast && L.drills.twist.length >= 2); assert.equal(talks.julia.on, false); ok('lesson 1 has a dialogue, a talk, questions, speed reading and tongue twisters');
  const mine = L.talk.lines.filter(x => x.who === L.talk.you).length; await refused('talkDone', { n: 1, round: 2, said: mine, sec: 20 }, A);
  assert((await call('talkDone', { n: 1, round: 1, said: mine, sec: 20 }, A)).xp > 0); assert.equal((await call('talkDone', { n: 1, round: 1, said: mine, sec: 20 }, A)).xp, 0); ok('dialogue rounds open one by one and are paid once a day');
  const words = L.drills.fast.text.split(/\s+/).length; await refused('drillDone', { n: 1, kind: 'fast', sec: 2 }, A);
  assert.equal((await call('drillDone', { n: 1, kind: 'fast', sec: words / 2 }, A)).val, 120); const rec = await call('drillDone', { n: 1, kind: 'fast', sec: words / 2.5 }, A); assert(rec.better && rec.val === 150); assert((await call('drillDone', { n: 1, kind: 'twist', sec: 4 }, A)).xp > 0); ok('speed reading keeps the record and refuses impossible speed');
  await refused('voiceAdd', { n: 1, url: '/files/someone-else/x.webm', sec: 30 }, A); assert((await call('interviewDone', { n: 1, said: 5, sec: 40 }, A)).xp > 0); ok('a stranger’s recording cannot be added; the interview is counted');
  await refused('juliaTurn', { n: 1, text: 'Hello' }, A); ok('Mrs Julia AI stays closed without an AI key');

  const sg = (await call('stage', {}, A)).lessons[0]; assert(sg.speech.p.length >= 5 && sg.speech.sec >= 20); await refused('stageDone', { n: 1, round: 1, sec: 2 }, A); assert((await call('stageDone', { n: 1, round: 1, sec: sg.speech.sec }, A)).xp > 0); assert.equal((await call('stageDone', { n: 1, round: 1, sec: sg.speech.sec }, A)).xp, 0); ok('the stage has a speech, refuses a silent run and is paid once a day');
  await refused('stageLink', { n: 1, link: 'javascript:alert(1)' }, A); await refused('stageLink', { n: 1, link: 'https://example.com/instagram.com/x' }, A); const url = 'https://www.instagram.com/reel/abc123/'; assert.equal((await call('stageLink', { n: 1, link: url }, A)).xp, 30); assert.equal((await call('stageLink', { n: 1, link: url }, A)).xp, 0); await refused('stageLinks', {}, A); assert.equal((await call('stageLinks', {}, T))[0].link, url); ok('a posted video is sent as a link: only known sites, paid once, only the teacher sees the list');
  const wh = await call('arcadeStart', { kind: 'wheel', lesson: 1 }, A); assert(wh.items.length >= 3 && wh.items.every(i => /^[a-z]{3,9}$/.test(i.a) && i.q)); const wd = await call('arcadeFinish', { id: wh.id, picks: wh.items.map(i => i.a) }, A); assert(wd.win && wd.xp > 0); await refused('arcadeFinish', { id: wh.id, picks: [] }, A);
  const du = await call('arcadeStart', { kind: 'duel' }, A); assert(du.items.length >= 8 && du.items.every(i => i.o.length >= 2 && i.o.includes(i.a))); assert.equal((await call('arcadeFinish', { id: du.id, picks: [du.items[0].a], win: true }, A)).win, false); ok('the letter wheel and the tug of war are counted by the server');

  let b = await call('battleStart', { lesson: 1 }, A); assert.equal(b.lesson, 1); await call('battleFinish', { id: b.id, picks: b.qs.map(q => ({ p: q.a, ms: 1500 })) }, A);
  b = await call('battleStart', { lesson: 1 }, B); assert(b.rival && b.rival.name === 'Aziza S.'); const lost = await call('battleFinish', { id: b.id, picks: [] }, B); assert.equal(lost.state, 'lose'); ok('a battle on one topic finds a rival on the same topic');

  await refused('arenaAdd', { at: new Date().toISOString() }, A); const admin = await call('arenaAdmin', {}, T); assert(admin.conf.on && admin.next.length === 1); const next = await call('arenaNext', {}, A); assert.equal(new Date(Date.parse(next.at) + 5 * 3600e3).toISOString().slice(11, 16), '21:00'); ok('a live game is planned every evening at 21:00 Tashkent time');
  const at = new Date(Date.now() + 3500).toISOString(), g = await call('arenaAdd', { courseId: admin.courses[0].id, at, title: 'Sinov o‘yini' }, T);
  assert((await call('arenaSign', { id: g.id }, A)).signed); assert.equal((await call('arenaSign', { id: g.id }, B)).count, 2); assert.equal((await call('arenaNext', {}, C)).id, g.id);
  assert.equal((await call('arenaState', { id: g.id }, A)).phase, 'wait'); assert.equal((await call('arenaState', { id: g.id }, B)).count, 2); ok('students sign up before and meet in the waiting room');
  await wait(Math.max(0, Date.parse(at) - Date.now()) + 300);
  const [qa, qb] = await Promise.all([call('arenaState', { id: g.id }, A), call('arenaState', { id: g.id }, B)]); assert.equal(qa.phase, 'ask'); assert.deepEqual(qa.q, qb.q); assert(!('a' in qa)); ok('everybody gets the same question at the same time, without the answer');
  await Promise.all(qa.q.o.slice(0, 1).map(p => call('arenaAnswer', { id: g.id, i: 0, p }, A))); await call('arenaAnswer', { id: g.id, i: 0, p: qa.q.o[1] }, B); await refused('arenaAnswer', { id: g.id, i: 1, p: 'x' }, A); await refused('arenaAnswer', { id: g.id, i: 0, p: 'x' }, C);
  await wait(Math.max(0, Date.parse(qa.asked) + qa.ask - Date.now()) + 300); const sh = await call('arenaState', { id: g.id }, A); assert.equal(sh.phase, 'show'); assert(qa.q.o.includes(sh.a)); assert.equal(sh.my.ok, sh.a === qa.q.o[0]); assert.equal(sh.table.length, 2); ok('after the time is up all see the answer and the table');

  const lg = await call('league', {}, A), path1 = await call('freePath', {}, A); assert.equal(lg.all.rows[0].name, 'Aziza S.'); assert(lg.all.rows[0].me); assert.equal(lg.all.rows[0].xp, path1.xp); const lb = await call('league', {}, B); assert.equal(lb.all.place, 2); assert(lb.all.gap > 0); assert(!JSON.stringify(lb).includes('Sinova')); ok('the ranking shows everybody’s points, the gap to the next place and no surnames');
  const home = await call('practiceHome', {}, A); assert.equal(home.quests.length, 3); assert(home.all.rows.length >= 1 && home.arena); assert(path1.streak >= 1); ok('Home has quests, the ranking and the next live game');
  for (const f of ['practiceReport', 'clips', 'arenaAdmin']) { await refused(f, {}, A); await refused(f, {}, ''); } const rep = await call('practiceReport', {}, T); assert(rep.some(x => x.name === 'Aziza Sinova' && x.minutes > 0)); ok('only the teacher sees the activity report');
  await call('arenaSave', { on: true, hour: 20, minute: 30, days: [1, 3, 5] }, T); const c2 = await call('arenaAdmin', {}, T); assert.equal(c2.conf.hour, 20); await call('arenaRemove', { id: g.id }, T); const nx = await call('arenaNext', {}, A), dd = new Date(Date.parse(nx.at) + 5 * 3600e3); assert([1, 3, 5].includes(dd.getUTCDay())); assert.equal(dd.toISOString().slice(11, 16), '20:30'); await call('arenaSave', { on: false, hour: 20, days: [1] }, T); assert.equal(await call('arenaNext', {}, A), null); ok('the teacher changes the timetable or switches it off');

  const fd = new FormData(); fd.append('file', new Blob([Buffer.from('0123456789')], { type: 'audio/mpeg' }), 'abc123-pc.mp3'); const up = await (await fetch(base + '/api/upload', { method: 'POST', headers: { cookie: T }, body: fd })).json();
  const part = await fetch(base + up.url, { headers: { cookie: A, range: 'bytes=2-4' } }); assert.equal(part.status, 206); assert.equal(await part.text(), '234'); assert.equal((await fetch(base + up.url, { headers: { cookie: A, range: 'bytes=99-' } })).status, 416); ok('sound files are served in parts, as iPhones ask');
  const cf = { format: 'julia-path-course', key: 'a1-voice', course: { name: 'V', level: 'A1' }, lessons: [{ n: 1, title: 'L1', tasks: [], games: [], sounds: [{ text: 'Hello there.', url: up.url }, { text: 'My own line.', url: up.url }] }] };
  await call('saveVoice', { text: 'My own line', url: '/files/own/own.webm' }, T); await call('importCourse', { file: cf }, T); const vt = await call('voiceClips', {}, T), va = await call('voiceClips', {}, A);
  assert.equal(vt['hello there'], up.url); assert.equal(vt['my own line'], '/files/own/own.webm'); assert(!('hello there' in va)); await refused('courseVoice', { text: 'x', url: up.url }, A); ok('course sounds reach only that course and never replace the teacher’s own recording');

  child.kill('SIGKILL'); fs.rmSync(dir, { recursive: true, force: true }); console.log('\nAll ' + n + ' student app checks passed'); process.exit(0);
})().catch(e => { console.error('FAILED', e); if (child) child.kill('SIGKILL'); process.exit(1); });
