/* Free sign-up (/bepul) on the real server: saved, private, still there after a restart. All people here are invented.
 * Uses a throw-away folder, or a test Postgres when TEST_DATABASE_URL is set. */
'use strict';
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), net = require('net'), { spawn } = require('child_process');
const root = path.join(__dirname, '..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jp-signup-'));
const env = Object.assign({}, process.env, { DATA_DIR: dir, NODE_ENV: 'test' }); delete env.DATABASE_URL; delete env.GROQ_API_KEY; delete env.ANTHROPIC_API_KEY;
if (process.env.TEST_DATABASE_URL) env.DATABASE_URL = process.env.TEST_DATABASE_URL;
let child = null, base = '', n = 0; const ok = (name) => console.log('ok ' + (++n) + ' ' + name);
const freePort = () => new Promise(r => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
async function start() {
  const port = await freePort(); base = 'http://127.0.0.1:' + port; let log = '';
  child = spawn(process.execPath, ['server/index.js'], { cwd: root, env: Object.assign({}, env, { PORT: String(port) }) });
  child.stdout.on('data', d => log += d); child.stderr.on('data', d => log += d);
  for (let i = 0; i < 240; i++) { if (child.exitCode !== null) break; try { return await (await fetch(base + '/api/status')).json(); } catch (e) { await new Promise(r => setTimeout(r, 250)); } }
  throw new Error('Server did not start:\n' + log);
}
const stop = () => new Promise(r => { child.once('exit', r); child.kill('SIGKILL'); }); // like a sudden Render restart
const post = async (u, b, cookie) => { const r = await fetch(base + u, { method: 'POST', headers: { 'content-type': 'application/json', cookie: cookie || '' }, body: JSON.stringify(b) }); return { s: r.status, j: await r.json().catch(() => ({})), cookie: (r.headers.get('set-cookie') || '').split(';')[0] }; };
const get = async (u, cookie) => { const r = await fetch(base + u, { headers: { cookie: cookie || '' }, redirect: 'manual' }); return { s: r.status, t: await r.text() }; };

(async () => {
  const status = await start(); assert.equal(status.permanentStorage, !!env.DATABASE_URL); ok('the site says whether its storage is permanent');
  const teacher = (await post('/api/setup', { name: 'Test', username: 'test-teacher', password: 'test-teacher-1' })).cookie; assert(teacher);

  const person = { name: 'Sinov Odam', contact: '+998 90 000 00 01', password: 'sinov-1', source: 'meta-reklama' };
  assert.equal((await post('/api/signup', { ...person, name: '' })).j.code, 'name'); assert.equal((await post('/api/signup', { ...person, contact: '12345' })).j.code, 'contact');
  assert.equal((await post('/api/signup', { ...person, password: '123' })).j.code, 'password'); ok('wrong name, phone or password is refused with a clear reason');
  assert.equal((await post('/api/signup', { ...person, jp_extra: 'http://spam.test' })).s, 400); ok('a spam robot that fills in the hidden field is not saved');
  const made = await post('/api/signup', person); assert.equal(made.s, 200); assert.equal(made.j.username, '998900000001');
  const again = await post('/api/signup', { ...person, contact: '90 000-00-01' }); assert.equal(again.s, 409); assert.equal(again.j.code, 'exists'); ok('sign-up works once for one phone number, in any format');
  const lessons = await post('/api/call/freePath', {}, made.cookie); assert.equal(lessons.s, 200); assert(lessons.j.data.lessons[0].open); ok('the new person can open the first free lesson at once');

  const crm = JSON.parse((await get('/api/crm', teacher)).t).people; assert.equal(crm.length, 1);
  assert.equal(crm[0].source, 'meta-reklama'); assert.equal(crm[0].stage, 'new'); ok('the teacher sees one new lead with its source');
  for (const who of ['', made.cookie]) { assert.equal((await get('/api/crm', who)).s, 403); assert.equal((await get('/crm', who)).s, 302); assert.equal((await get('/bepul/royxat.csv', who)).s, 401); } ok('visitors and students cannot see phone numbers');

  await post('/api/signup', { name: '=1+1', contact: '+998 90 000 00 02', password: 'sinov-2' });
  const csv = (await get('/bepul/royxat.csv', teacher)).t; assert(csv.includes('"\'=1+1"')); assert(csv.includes('"+998 90 000 00 01"')); ok('a formula typed as a name is harmless in Excel');

  const video = { n: 1, link: 'https://youtu.be/dQw4w9WgXcQ?si=abc' };
  for (const who of ['', made.cookie]) { assert.equal((await post('/api/free-videos', video, who)).s, 403); assert.equal((await get('/videolar', who)).s, 302); }
  assert.equal((await post('/api/free-videos', { n: 1, link: 'https://example.com/x' }, teacher)).s, 400); assert.equal((await post('/api/free-videos', { n: 9, link: video.link }, teacher)).s, 400);
  assert.equal((await post('/api/free-videos', video, teacher)).s, 200); ok('only the teacher can put a lesson video on the site, and only a real video link');

  await stop(); await start();
  const after = JSON.parse((await get('/api/crm', teacher)).t).people; assert.equal(after.length, 2); assert(after.some(p => p.contact === person.contact && p.source === 'meta-reklama'));
  assert.equal((await post('/api/login', { username: person.contact, password: person.password })).s, 200); const shown = (await post('/api/call/freePath', {}, made.cookie)).j.data.lessons; assert.equal(shown[0].video, 'dQw4w9WgXcQ'); assert.equal(shown[1].video, require('../server/free-lesson-videos')[2].slice(-11)); assert(!shown[3].video); // other lessons keep the video from the file
  ok('after a sudden restart the leads are still there and the person can log in');

  const bio = JSON.parse((await get('/api/julia')).t); assert((await get('/julia')).t.includes('id="player"')); assert.deepEqual(bio.lessons.map(l => l.n), [1, 2, 3]); assert.equal(bio.lessons[0].video, 'dQw4w9WgXcQ');
  assert(!/so‘m/.test((await get('/julia')).t)); ok('the Instagram page plays the three free lessons without a login and names no price');

  const draft = fs.readFileSync(path.join(root, 'public/tanlov.html'), 'utf8').includes('[[');
  for (const u of ['/tanlov', '/tanlov.html']) { const r = await get(u); assert.equal(r.s, draft ? 404 : 200); assert(!r.t.includes('[[')); assert(!/so‘m/.test(r.t)); } ok('the contest rules stay hidden until the organiser details are filled in');

  // the bare address in the Instagram profile
  const front = async (h, q = '') => { const r = await fetch(base + '/' + q, { headers: h, redirect: 'manual' }); return r.status === 302 ? r.headers.get('location') : r.status; }, IG = { 'user-agent': 'Mozilla/5.0 (iPhone) Mobile Instagram 400.0' }, JULIA = '/julia?src=instagram-bio';
  assert.equal(await front(IG), JULIA); assert.equal(await front(IG, '?utm_source=ig&utm_content=link_in_bio&fbclid=x'), JULIA); assert.equal(await front({ referer: 'https://l.instagram.com/' }), JULIA);
  for (const h of [{}, { referer: 'https://www.google.com/' }, { referer: 'https://notinstagram.com/' }, { ...IG, cookie: teacher }, { ...IG, cookie: made.cookie }, { ...IG, referer: base + '/julia' }]) assert.equal(await front(h), 200);
  assert.equal(await front(IG, '?kurslar'), 200); assert.equal(await front(IG, '?checkin=1'), 200); assert((await front(IG, '?battle=abc')).startsWith('/bepul')); assert.equal((await fetch(base + '/kirish', { headers: IG, redirect: 'manual' })).status, 200);
  ok('new visitors from Instagram land on /julia, everyone else keeps the usual front page and login');

  // /kurs: the paid course page
  assert((await get('/kurs')).t.includes('id="yozilish"')); const info = JSON.parse((await get('/api/kurs')).t);
  await post('/api/crm/settings', { price: '111000', priceSelf: '99000' }, teacher); if (info.live) { const early = JSON.parse((await get('/api/kurs')).t); assert.equal(early.price, null); assert.equal(early.priceSelf, null); }
  assert(!/\d[\d ]{2,}\s*(000)?\s*so‘m/.test((await get('/kurs')).t)); ok('the course page has no price before the broadcast');
  assert.equal((await post('/api/kurs', { name: 'A', contact: person.contact })).j.code, 'name'); assert.equal((await post('/api/kurs', { name: 'Sinov', contact: '12' })).j.code, 'contact');
  const known = await post('/api/kurs', { name: 'Sinov', contact: '90 000 00 01', plan: 'self' }), fresh = await post('/api/kurs', { name: 'Yangi Odam', contact: '+998 90 000 00 03', plan: 'julia', source: 'story' }); assert.deepEqual(known.j, fresh.j);
  await post('/api/kurs', { name: 'Yangi Odam', contact: '900000003', plan: 'self' });
  const list = JSON.parse((await get('/api/crm', teacher)).t).people, by = (c) => list.filter(p => p.key === c);
  assert.equal(by('998900000003').length, 1); assert.equal(by('998900000003')[0].stage, 'hot'); assert.equal(by('998900000003')[0].source, 'story'); assert.equal(by('998900000003')[0].note, 'Tarif: «Mustaqil»');
  assert(by('998900000001')[0].wants); assert.equal(by('998900000001')[0].name, person.name); ok('course sign-ups reach the teacher once, with the plan, and known numbers look the same to visitors');

  let last = 0; for (let i = 0; i < 160 && last !== 429; i++) last = (await post('/api/signup', { name: '' })).s; assert.equal(last, 429); ok('too many attempts are stopped');
  await stop(); fs.rmSync(dir, { recursive: true, force: true }); console.log('\nAll ' + n + ' sign-up checks passed'); process.exit(0);
})().catch(e => { console.error('FAILED', e); if (child) child.kill('SIGKILL'); process.exit(1); });
