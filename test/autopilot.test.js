/* Autopilot test with a fake Telegram and a throw-away database: npm test */
'use strict';
const assert = require('assert'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const express = require('express');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'jp-')); delete process.env.DATABASE_URL; process.env.RENDER_EXTERNAL_URL = 'https://site.test';
const core = require('../shared/core.js'), placement = require('../shared/placement-test.js'), { openDb } = require('../server/db');
const out = []; let fail403 = '';
const tele = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', () => { const body = JSON.parse(b || '{}'), m = q.url.split('/').pop(); out.push({ m, ...body }); r.setHeader('content-type', 'application/json');
  if (body.chat_id && body.chat_id === fail403) { r.statusCode = 403; return r.end('{"ok":false,"description":"blocked"}'); }
  r.end(JSON.stringify({ ok: true, result: m === 'getMe' ? { id: 1, username: 'jp_test_bot' } : m === 'getChatMember' ? { status: 'administrator' } : { message_id: 5 } })); }); });
const msgs = (chat) => out.filter(x => x.m === 'sendMessage' && x.chat_id === String(chat));
let n = 0; const ok = (name) => console.log('ok ' + (++n) + ' ' + name);
(async () => {
  await new Promise(r => tele.listen(0, r));
  const db = await openDb(), st = db.store; let clock = Date.parse('2026-12-28T07:00:00Z'); // 12:00 in Tashkent
  let teacher = true, aiReply = { answer: 'Bepul darslar saytda.', human: false }; const user = { role: 'teacher', id: 'teacher' };
  const ctxFor = (u) => ({ user: u, store: st, ai: null, hash: async (p) => 'h' + p, now: () => new Date(clock).toISOString() });
  require('../shared/free-battle.js').install(core, {}); require('../shared/path-course.js').install(core);
  await require('../shared/free-course.js').seed(core.api, ctxFor(user));
  await core.api.importCourse(ctxFor(user), { file: { format: 'julia-path-course', key: 'a1-test', course: { name: 'A1 test', level: 'A1' }, lessons: [{ n: 1, title: 'L1', tasks: [{ key: 't', title: 'T', questions: [{ type: 'mcq', q: 'x', options: ['a', 'b'], answer: 'a', points: 1 }] }], games: [] }] } });
  const ai = Object.assign(async () => aiReply, { enabled: true });
  const app = express(); app.use(express.json());
  const A = require('../server/autopilot').mount(app, { db, core, ai, ctxFor, userFromReq: () => teacher ? user : null, root: path.join(__dirname, '..'), now: () => clock, tgBase: 'http://127.0.0.1:' + tele.address().port });
  const srv = await new Promise(r => { const s = app.listen(0, () => r(s)); }), base = 'http://127.0.0.1:' + srv.address().port;
  const post = async (u, b, h) => { const r = await fetch(base + u, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(b) }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
  const up = (chat, x) => A.onUpdate({ message: { message_id: 9, chat: { id: chat, type: 'private' }, from: { id: chat, first_name: 'Ali' }, ...x } });
  const stud = async (id, days, extra) => st.put('students', { id, name: 'Malika ' + id, username: '99890' + id.replace(/\D/g, '').padStart(7, '1'), phone: '+998 90 ' + id.replace(/\D/g, '').padStart(7, '1'), groupId: 'g_free', active: true, free: true, pwHash: 'x', source: 'instagram', createdAt: new Date(clock - days * 864e5).toISOString(), ...extra });

  const right = placement.QUESTIONS.map(q => q.answer);
  assert.equal(placement.QUESTIONS.length, 24); placement.QUESTIONS.forEach(q => assert(q.options.includes(q.answer)));
  assert.equal(placement.score(right).level, 'B2'); assert.equal(placement.score([]).level, 'A0');
  assert.equal(placement.score(right.map((a, i) => i < 6 || i >= 18 ? a : '')).level, 'A1'); assert(!JSON.stringify(placement.publicQuestions()).includes('answer')); ok('placement test scoring, answers stay on the server');

  assert.equal((await post('/api/placement', { name: 'Ali', contact: '901112233', answers: right })).s, 400);
  assert.equal((await post('/api/placement', { name: 'Ali', contact: '901112233', answers: right, consent: true, source: 'reels' })).j.level, 'B2'); ok('test needs consent and saves a lead');

  teacher = false; assert.equal((await fetch(base + '/api/crm')).status, 403); assert.equal((await post('/api/crm/pay', {})).s, 403); teacher = true; ok('CRM is closed to everyone but the teacher');
  assert.equal((await post('/api/crm/bot', { token: 'bad' })).s, 400);
  assert.equal((await post('/api/crm/bot', { token: '123456789:' + 'A'.repeat(35) })).s, 200); const secret = st.get('sysmeta', 'telegram').secret;
  const view = JSON.stringify(await (await fetch(base + '/api/crm')).json()); assert(!view.includes(secret) && !view.includes('AAAAA')); ok('bot connects; token and secret never reach the browser');
  assert.equal((await post('/api/tg/hook', {})).s, 404); assert.equal((await post('/api/tg/hook', {}, { 'x-telegram-bot-api-secret-token': secret })).s, 200); ok('webhook refuses requests without the secret');

  const url = (await post('/api/crm/owner', {})).j.url; await up(1, { text: '/start ' + url.split('start=')[1] }); assert.equal(A.conf().ownerChat, '1');
  await up(66, { text: '/start ' + url.split('start=')[1] }); assert.equal(A.conf().ownerChat, '1'); ok('owner link works once');

  await stud('s2', 3); await up(2, { contact: { phone_number: '998901111112', user_id: 999 } }); assert(!st.get('students', 's2').tgChatId);
  await up(2, { contact: { phone_number: '998901111112', user_id: 2 } }); assert.equal(st.get('students', 's2').tgChatId, '2'); ok('only the person’s own phone number links');

  await stud('s3', 3); let before = out.length; assert.equal(await A.reminders(), 0); assert.equal(out.length, before); ok('reminders are off by default');
  await post('/api/crm/settings', { remindersOn: true }); assert.equal(await A.reminders(), 1); assert.equal(await A.reminders(), 0); assert(/birinchi darsingiz/.test(msgs(2).pop().text)); ok('one reminder, only to people linked to the bot, never repeated');
  clock += 864e5; await up(2, { text: '/stop' }); await st.put('submissions', { id: 'x1', studentId: 's2', assignmentId: 'none', submittedAt: new Date(clock - 3 * 864e5).toISOString() }); assert.equal(await A.reminders(), 0);
  await up(2, { text: '/start' }); assert.equal(await A.reminders(), 1); clock += 10 * 36e5; assert.equal(await A.reminders(), 0); clock -= 10 * 36e5; ok('/stop is respected, quiet at night');

  aiReply = { answer: 'Kurs narxi 111 000 so‘m', human: false }; await up(2, { text: 'Kurs qancha?' }); assert(!/111/.test(msgs(2).pop().text)); assert(/Javobingiz kerak/.test(msgs(1).pop().text)); ok('no price while sales are off; question goes to the owner');
  await up(2, { text: '💳 Kursga yozilish' }); await up(2, { photo: [{}] }); assert.equal(st.all('payments').length, 0); ok('no receipts while sales are off');
  const q = (await (await fetch(base + '/api/crm')).json()).questions[0]; await post('/api/crm/question', { id: q.id, answer: 'Tez orada' }); assert(/Julia: Tez orada/.test(msgs(2).pop().text)); ok('owner’s answer goes back through the bot');

  assert.equal((await post('/api/crm/settings', { salesOpen: true })).s, 400); await post('/api/crm/settings', { salesOpen: true, payInfo: 'Karta: TEST', courseFacts: 'Kurs. Narxi: 111 000 so‘m', price: 111000 });
  await up(2, { text: '💳 Kursga yozilish' }); assert(/111 000/.test(msgs(2).pop().text)); await up(2, { photo: [{}] }); await up(2, { photo: [{}] }); assert.equal(st.all('payments').length, 1);
  const pay = st.all('payments')[0]; const cb = (chat, a) => A.onUpdate({ callback_query: { id: 'c', data: 'pay:' + a + ':' + pay.id, message: { chat: { id: chat } } } });
  await cb(2, 'ok'); assert.equal(st.get('payments', pay.id).status, 'pending'); ok('a student cannot confirm a payment');
  await cb(1, 'ok'); await cb(1, 'ok'); assert.equal(st.get('students', 's2').groupId, 'g_a1-test'); assert.equal(st.all('payments').filter(p => p.status === 'confirmed').length, 1); assert(/xush kelibsiz/.test(msgs(2).map(x => x.text).join())); ok('owner confirms once: access opens, welcome message sent');
  let s = await A.stats(); assert.equal(s.revenue, 111000); assert.equal(s.stages.paid, 1);
  await post('/api/crm/refund', { id: pay.id }); assert.equal(st.get('students', 's2').groupId, 'g_free'); assert.equal((await A.stats()).revenue, 0); ok('refund moves the student back and lowers revenue');

  const r = await post('/api/crm/import', { rows: [{ name: 'Lola', phone: '+998931234567', created: '2026-12-26T10:00:00+0500' }, { name: 'Lola', phone: '93 123 45 67' }, { name: 'X', phone: 'abc' }] }); assert.deepEqual(r.j, { added: 1, skipped: 2 });
  const lola = (await A.people()).find(p => p.name === 'Lola'); const paid = await post('/api/crm/pay', { key: lola.key, amount: 111000 }); assert.equal(paid.s, 200); assert(/Login: 998931234567\n3. Parol: \d{6}/.test(paid.j.welcome)); assert.equal((await A.people()).filter(p => p.name === 'Lola').length, 1); ok('ad leads import without copies; a lead who pays gets a login');

  await post('/api/crm/settings', { channel: 't.me/julia_test' }); assert.equal((await post('/api/crm/posts', { text: '2020-01-01 09:00\neski' })).s, 400);
  assert.equal((await post('/api/crm/posts', { text: '2026-12-29 12:01\nSalom\n---\n2026-12-29 20:00\nTest' })).j.added, 2); clock += 2 * 6e4; await A.tick(); await A.tick(); assert.equal(msgs('@julia_test').length, 1); ok('channel post goes out once, on time');
  clock = Date.parse('2026-12-29T15:05:00Z'); const d0 = msgs(1).length; await A.tick(); await A.tick(); assert.equal(msgs(1).filter(x => /Bugungi hisobot/.test(x.text)).length, 1); assert(msgs(1).length > d0); console.log('\n' + msgs(1).pop().text + '\n'); ok('daily report once a day');
  await stud('s4', 3, { tgChatId: '4' }); fail403 = '4'; clock = Date.parse('2026-12-30T07:00:00Z'); await A.reminders(); assert.equal(st.get('students', 's4').tgStop, true); ok('a person who blocked the bot is not messaged again');

  /* sales stages and leads from Instagram Direct (invented people) */
  const who = async (name) => (await A.people()).find(p => p.name === name), stage = (key, v) => post('/api/crm/person', { key, stage: v });
  await st.put('ig_threads', { id: '111', username: 'test_nilu', name: 'Nilu', lead: { name: 'Nilufar Test', level: 'A1', interest: 'ish uchun' }, messages: [], createdAt: new Date(clock).toISOString() });
  await st.put('ig_threads', { id: '222', username: 'test_empty', lead: {}, messages: [] }); await st.put('ig_threads', { id: '333', username: 'test_s4', lead: { phone: '90 000 00 04', interest: 'IELTS' }, messages: [] });
  await stud('s90', 1, { phone: '+998 90 000 00 04', name: 'Bor Odam' }); const ig = await who('Nilufar Test');
  assert.deepEqual([ig.key, ig.stage, ig.level, ig.info, ig.ig, ig.contact], ['ig:111', 'new', 'A1', 'ish uchun', 'test_nilu', '']); assert(!(await A.people()).some(p => p.ig === 'test_empty'));
  const joined = (await A.people()).filter(p => p.ig === 'test_s4'); assert.equal(joined.length, 1); assert.equal(joined[0].name, 'Bor Odam'); assert.equal(joined[0].info, 'IELTS'); ok('Instagram chats with details become leads; a known phone number is not listed twice');
  teacher = false; assert.equal((await stage(ig.key, 'webinar')).s, 403); teacher = true; assert.equal((await who('Nilufar Test')).stage, 'new'); ok('only the teacher can set a stage');
  const sentBefore = out.length;
  for (const v of ['new', 'contacted', 'interested', 'lessons', 'webinar', 'pending', 'lost']) { assert.equal((await stage(ig.key, v)).s, 200); assert.equal((await who('Nilufar Test')).stage, v); }
  assert.equal((await stage(ig.key, 'paid')).s, 400); assert.equal((await stage(ig.key, 'xyz')).s, 400); await stage(ig.key, 'webinar'); assert.equal((await A.stats()).stages.webinar, 1); ok('all stages can be set; paid only by a confirmed payment');
  assert.equal((await post('/api/crm/pay', { key: ig.key, amount: 1000 })).s, 400); await post('/api/crm/person', { key: ig.key, note: 'Kechqurun yozish' });
  await st.put('ig_threads', { ...st.get('ig_threads', '111'), lead: { name: 'Nilufar Test', phone: '+998 93 555 00 11' } }); let nl = await who('Nilufar Test'); assert.deepEqual([nl.key, nl.stage, nl.note], ['998935550011', 'webinar', 'Kechqurun yozish']); ok('stage and note stay when the phone number becomes known');
  await stage(nl.key, ''); assert.equal((await who('Nilufar Test')).stage, 'new'); await post('/api/crm/person', { key: nl.key, contacted: true }); assert.equal((await who('Nilufar Test')).stage, 'contacted');
  await st.put('crm', { id: nl.key, stage: 'talking' }); assert.equal((await who('Nilufar Test')).stage, 'contacted'); ok('automatic stage; stages saved earlier still work');
  await stage(nl.key, 'pending'); assert.equal((await post('/api/crm/pay', { key: nl.key, amount: 1000 })).s, 200); assert.equal((await who('Nilufar Test')).stage, 'paid'); assert.equal((await stage(nl.key, 'new')).s, 400);
  await post('/api/crm/refund', { id: st.all('payments').find(p => p.name === 'Nilufar Test').id }); assert.equal((await A.people()).filter(p => p.contact.includes('93 555 00 11')).length, 1); ok('payment moves a lead to paid');
  await st.put('ig_threads', { id: '444', username: 'test_del', lead: { name: 'Delete Me' }, messages: [] }); await stage('ig:444', 'lost'); await post('/api/crm/forget', { key: 'ig:444' }); assert(!st.get('ig_threads', '444') && !st.get('crm', 'ig:444')); assert.equal(out.length, sentBefore); ok('delete removes the chat too; none of this sends a message');

  const page = fs.readFileSync(path.join(__dirname, '../public/crm.html'), 'utf8'), win = {}; new Function('window', fs.readFileSync(path.join(__dirname, '../public/crm-i18n.js'), 'utf8'))(win);
  for (const m of page.matchAll(/\bL\('([^']+)'/g)) assert(win.CRM_I18N[m[1]], 'no translation: ' + m[1]);
  Object.entries(win.CRM_I18N).forEach(([k, v]) => { assert(v.length === 2 && v[0] && v[1], k); (k.match(/\{\w+\}/g) || []).forEach(x => assert(v[0].includes(x) && v[1].includes(x), k)); }); ok('every text on /crm has English and Russian');
  console.log('\nAll ' + n + ' checks passed'); process.exit(0);
})().catch(e => { console.error('FAILED', e); process.exit(1); });
