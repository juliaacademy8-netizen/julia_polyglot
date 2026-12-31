/* Instagram assistant test with a fake Instagram, a fake AI and a throw-away database: npm test */
'use strict';
const assert = require('assert'), crypto = require('crypto'), fs = require('fs'), os = require('os'), path = require('path');
const express = require('express');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'jp-ig-')); delete process.env.DATABASE_URL;
Object.assign(process.env, { IG_ACCESS_TOKEN: 'tok', IG_APP_SECRET: 'sec', IG_VERIFY_TOKEN: 'word' }); delete process.env.IG_GRAPH_HOST;
const { openDb } = require('../server/db');
const wait = (ms) => new Promise(r => setTimeout(r, ms));
let n = 0, coursePage = false; const ok = (name) => console.log('ok ' + (++n) + ' ' + name);

const sent = [], graphCalls = [], igComments = [], publicReplies = []; let sendError = '', noEchoField = false, onSend = null, mid = 0, follows = true, followError = false;
const realFetch = globalThis.fetch;
const reply = (body, status) => new Response(JSON.stringify(body), { status: status || 200, headers: { 'content-type': 'application/json' } });
globalThis.fetch = async (url, o) => {
  const u = new URL(url); if (u.hostname === '127.0.0.1') return realFetch(url, o);
  if (u.hostname === 'cdn.test') return new Response(Buffer.from('voice'), { status: u.pathname === '/gone' ? 404 : 200, headers: { 'content-type': 'audio/mp4' } });
  assert.equal(u.hostname, 'graph.instagram.com', 'unexpected request to ' + u.hostname); graphCalls.push((o && o.method || 'GET') + ' ' + u.pathname + u.search);
  if (u.pathname === '/refresh_access_token') return reply({ access_token: 'tok2' });
  if (u.pathname.endsWith('/me/subscribed_apps')) return noEchoField && /echoes/.test(u.search) ? reply({ error: { message: 'bad field' } }, 400) : reply({ success: true });
  if (u.pathname.endsWith('/me/messages')) {
    if (sendError) return reply({ error: { message: sendError, code: 10 } }, 400);
    const b = JSON.parse(o.body), id = 'out' + (++mid); if (b.recipient.comment_id) b.recipient.id = 'u-' + b.recipient.comment_id; sent.push({ to: b.recipient.id, text: b.message.text, id, buttons: (b.message.quick_replies || []).map(x => x.payload) });
    if (onSend) await onSend(b.recipient.id, b.message.text, id);
    return reply({ recipient_id: b.recipient.id, message_id: id });
  }
  if (/is_user_follow/.test(u.search)) return followError ? reply({ error: { message: 'no consent' } }, 400) : reply({ is_user_follow_business: follows });
  if (u.pathname.endsWith('/me/media')) return reply({ data: [{ id: 'post1', permalink: 'https://www.instagram.com/p/x/', comments_count: igComments.length }] });
  if (u.pathname.endsWith('/post1/comments')) return reply({ data: igComments });
  if (u.pathname.endsWith('/replies')) { publicReplies.push([u.pathname.split('/')[2], JSON.parse(o.body).message]); return reply({ id: 'r' }); }
  await wait(20); return reply({ username: 'ali', name: 'Ali' }); // profile
};

(async () => {
  const db = await openDb(), st = db.store; let role = 'teacher', aiOut = { reply: 'Salom!', handoff: false, lead: {} }, aiCalls = [], aiWait = 0;
  const ai = Object.assign(async (sys, prompt) => { aiCalls.push({ sys, prompt }); const out = aiOut; await wait(aiWait); if (out instanceof Error) throw out; return out; }, { enabled: true });
  const app = express(); app.use(express.json({ verify: (req, res, buf) => { if (req.url.startsWith('/webhooks/')) req.rawBody = buf; } }));
  const bot = require('../server/instagram').mountInstagram(app, { db, ai, transcribe: async () => 'narxi qancha', userFromReq: () => role ? { role } : null, debounceMs: 60, coursePage: () => coursePage });
  const srv = await new Promise(r => { const s = app.listen(0, '127.0.0.1', () => r(s)); }), base = 'http://127.0.0.1:' + srv.address().port;
  const hook = async (events, secret) => { const body = JSON.stringify({ object: 'instagram', entry: [{ id: 'school', messaging: events }] });
    return (await realFetch(base + '/webhooks/instagram', { method: 'POST', body, headers: { 'content-type': 'application/json', 'x-hub-signature-256': 'sha256=' + crypto.createHmac('sha256', secret || 'sec').update(body).digest('hex') } })).status; };
  const from = (id, text, x) => ({ sender: { id }, recipient: { id: 'school' }, timestamp: Date.now(), message: Object.assign({ mid: 'in' + (++mid), text }, x) });
  const echo = (id, text, m) => ({ sender: { id: 'school' }, recipient: { id }, timestamp: Date.now(), message: { mid: m || 'app' + (++mid), text, is_echo: true } });
  const api = async (name, b) => { const r = await realFetch(base + '/api/ig/' + name, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b || {}) }); return { s: r.status, ...(await r.json()) }; };
  const to = (id) => sent.filter(x => x.to === id), th = (id) => st.get('ig_threads', id), said = (id) => th(id).messages.map(m => m.from + ':' + m.text);
  const settle = () => wait(260);

  const v = (q) => realFetch(base + '/webhooks/instagram?hub.mode=subscribe&hub.challenge=42&hub.verify_token=' + q);
  assert.equal(await (await v('word')).text(), '42'); assert.equal((await v('wrong')).status, 403);
  assert.equal(await hook([from('x', 'hi')], 'other'), 401); assert.equal(st.all('ig_threads').length, 0); ok('webhook check word and signature');
  role = 'student'; assert.equal((await api('state')).s, 403); role = null; assert.equal((await api('state')).s, 401); role = 'teacher';
  assert(!JSON.stringify(await api('state')).includes('tok2')); ok('page is only for the teacher, the token stays on the server');

  assert.equal(await hook([from('a', 'Salom')]), 200); await settle(); assert.equal(sent.length, 0); assert.equal(aiCalls.length, 0); assert.equal(th('a').unread, 1); assert.equal(th('a').username, 'ali'); ok('bot is off by default: the message is saved, nothing is sent');
  const def = (await api('state')).data.settings; assert.equal(def.enabled, false); assert(!/IELTS|\(write/.test(def.schoolInfo)); ok('starting facts have no made-up courses or blanks');
  await api('settings', { enabled: true, schoolInfo: 'FAKT-1', rules: 'QOIDA-1', leadFlow: false });

  aiOut = { reply: 'Bepul darslar saytda.', handoff: false, lead: { name: 'Ali', phone: '901112233', level: { a: 1 } } };
  await hook([from('b', 'Salom'), from('b', 'men Ali'), from('b', '901112233')]); await settle();
  assert.equal(to('b').length, 1); assert.deepEqual(said('b'), ['user:Salom', 'user:men Ali', 'user:901112233', 'bot:Bepul darslar saytda.']);
  assert(/FAKT-1/.test(aiCalls[0].sys) && /QOIDA-1/.test(aiCalls[0].sys)); assert.deepEqual(th('b').lead, { name: 'Ali', phone: '901112233' }); ok('three quick messages from a new person: none lost, one answer, contact noted');
  const again = from('b', 'Rahmat'); await hook([again]); await settle(); await hook([again]); await settle(); assert.equal(to('b').length, 2); ok('a repeated delivery is answered once');

  onSend = async (id, text, m) => { await hook([echo(id, text, m)]); await wait(30); }; // Meta's echo comes before the send call returns
  await hook([from('c', 'Salom')]); await settle(); onSend = null; assert.equal(th('c').pausedUntil, null); assert.deepEqual(said('c').length, 2);
  await hook([from('c', 'Yana savol')]); await settle(); assert.equal(to('c').length, 2); ok('echo of the bot’s own answer does not pause the bot');

  aiWait = 120; await hook([from('d', 'Salom')]); await wait(110); await hook([echo('d', 'Men Julia, yozyapman')]); await settle(); assert.equal(to('d').length, 0); assert.equal(said('d')[1], 'teacher:Men Julia, yozyapman');
  await hook([from('d', 'Xo‘p')]); await settle(); assert.equal(to('d').length, 0); ok('teacher writes from the Instagram app: the bot stops, even while it is thinking');
  await hook([from('e', 'Salom')]); await wait(110); await hook([from('e', 'Narxi?')]); await wait(450); aiWait = 0; assert.equal(to('e').length, 1); assert(/Narxi/.test(aiCalls.at(-1).prompt)); ok('a message that comes while the bot is thinking gets one common answer');

  aiOut = { reply: '', handoff: true, lead: null }; await hook([from('f', 'Pulni qaytaring')]); await settle(); assert.equal(to('f').length, 0); assert(th('f').needsHuman && th('f').mode === 'paused');
  await api('settings', { enabled: true, schoolInfo: 'F', handoffText: 'Julia tez orada yozadi.' }); await hook([from('g', 'Odam kerak')]); await settle(); assert.equal(to('g')[0].text, 'Julia tez orada yozadi.');
  aiOut = { reply: 'Salom!', handoff: false, lead: {} }; await hook([from('g', 'Alo')]); await settle(); assert.equal(to('g').length, 1); ok('handoff: the teacher is marked as needed and the bot is quiet');
  const r = await api('reply', { id: 'g', text: 'Assalomu alaykum' }); assert.equal(to('g')[1].text, 'Assalomu alaykum'); assert.equal(r.data.needsHuman, false); assert.equal(r.data.active, false);
  await st.put('ig_threads', { ...th('g'), pausedUntil: new Date(Date.now() - 1).toISOString() }); await hook([from('g', 'Yana savol')]); await settle(); assert.equal(to('g').length, 3); ok('after the teacher’s answer the bot waits 12 hours, then works again');
  await api('mode', { id: 'g', mode: 'paused' }); await hook([from('g', 'Savol')]); await settle(); assert.equal(to('g').length, 3); await api('mode', { id: 'g', mode: 'bot' }); await settle(); assert.equal(to('g').length, 4); ok('pause and resume by hand; the waiting question is answered');

  aiOut = new Error('limit'); await hook([from('h', 'Salom')]); await settle(); assert(th('h').needsHuman && th('h').lastError === 'limit'); aiOut = { reply: 'Salom!', handoff: 'false' }; await hook([from('h', 'Alo')]); await settle(); assert.equal(to('h').length, 1); assert(!th('h').needsHuman && !th('h').lastError);
  sendError = 'outside of allowed window'; assert.equal((await api('reply', { id: 'h', text: 'x' })).s, 400); await hook([from('h', 'Bormi')]); await settle(); sendError = ''; assert(th('h').needsHuman); assert.equal(said('h').at(-1), 'user:Bormi'); ok('AI or sending error is shown to the teacher and never saved as sent');

  await api('reply', { id: 'h', text: 'Привет дорогой друг 😀 '.repeat(120) }); const parts = to('h').slice(1); assert(parts.length > 3); parts.forEach(p => { assert(Buffer.byteLength(p.text) <= 1000); assert(!p.text.includes('\ufffd')); });
  assert.equal(parts.map(p => p.text).join(' '), 'Привет дорогой друг 😀 '.repeat(120).trim()); ok('long Russian text is cut by bytes, nothing is lost');
  await hook([from('i', '', { attachments: [{ type: 'audio', payload: { url: 'https://cdn.test/v' } }] }), from('i', '', { attachments: [{ type: 'audio', payload: { url: 'https://cdn.test/gone' } }] })]); await settle();
  assert.deepEqual(said('i').slice(0, 2), ['user:[voice message] narxi qancha', 'user:[voice message that could not be heard]']); ok('voice messages');

  let c = await api('subscribe'); assert.deepEqual(c.data, { account: 'ali', echoes: true }); noEchoField = true; c = await api('subscribe'); assert.equal(c.data.echoes, false); assert(graphCalls.at(-1).endsWith('subscribed_fields=messages')); ok('connect button subscribes the account');
  const before = sent.length; assert.equal((await api('test', { messages: [{ from: 'user', text: 'Salom' }] })).data.reply, 'Salom!'); assert.equal((await api('draft', { id: 'h' })).data.reply, 'Salom!'); assert.equal(sent.length, before); ok('trying the bot sends nothing');
  await hook([from('j', 'Salom')]); await wait(20); await api('remove', { id: 'j' }); await settle(); assert.equal(th('j'), null); assert.equal(to('j').length, 0); ok('deleted chat stays deleted');

  await api('settings', { enabled: true, schoolInfo: 'F', leadFlow: true }); let calls = aiCalls.length;
  await hook([from('k', 'Dars!')]); await settle(); assert.deepEqual(to('k')[0].buttons, ['JP_FOLLOWED', 'JP_LINK']); assert(/avtomatik/.test(to('k')[0].text) && !/https/.test(to('k')[0].text));
  await hook([from('k', '✅ Obuna bo‘ldim', { quick_reply: { payload: 'JP_FOLLOWED' } })]); await settle(); assert(/\/bepul\?src=instagram-dm/.test(to('k')[1].text) && /t\.me\/julia_polyglot5/.test(to('k')[1].text) && !/unutmang/.test(to('k')[1].text)); assert.equal(th('k').follows, true); assert.equal(aiCalls.length, calls); ok('keyword → invitation to follow → link, without AI');
  follows = false; await hook([from('l', 'Assalomu alaykum')]); await settle(); await hook([from('l', 'havola')]); await settle(); assert.equal(to('l').length, 2); assert(/bepul/.test(to('l')[1].text) && /unutmang/.test(to('l')[1].text)); followError = true; await hook([from('m', 'bepul')]); await settle(); await hook([from('m', 'obuna bo‘ldim')]); await settle(); assert.equal(to('m').length, 2); ok('the link is never locked: not a follower or unknown → still sent');
  await hook([from('o', 'Darslar qachon boshlanadi?')]); await settle(); assert.equal(to('o')[0].text, 'Salom!'); await hook([from('o', 'Raqamim +998 90 123-45-67')]); await settle(); assert.equal(th('o').lead.phone, '+998 90 123-45-67'); assert.equal(th('o').lead.name, 'Ali'); ok('questions go to AI; a phone number in the chat is saved');
  ai.enabled = false; aiOut = new Error('AI is off'); await hook([from('p', 'Kurs narxi qancha?')]); await settle(); assert.equal(to('p')[0].buttons.length, 2); assert.equal(th('p').needsHuman, true);
  await hook([from('p', 'Havolani yuboring', { quick_reply: { payload: 'JP_LINK' } })]); await settle(); assert.equal(to('p').length, 2); assert.equal(th('p').needsHuman, true); await hook([from('p', 'Rahmat, qayerdasiz?')]); await settle(); assert.equal(to('p').length, 2); assert(th('p').needsHuman); ok('without AI: everyone gets the link once, a question waits for the teacher');

  const comment = (id, username, text, ageMs) => igComments.push({ id, username, text, timestamp: new Date(Date.now() - (ageMs || 0)).toISOString() });
  await api('settings', { enabled: false }); comment('c0', 'eski', 'dars', 36e5); let was = sent.length; await bot.checkComments(); assert.equal(st.all('ig_comments').length, 0);
  await api('settings', { enabled: true }); await bot.checkComments(); assert.equal(sent.length, was); assert.equal(st.all('ig_comments').length, 0); ok('comments: nothing while the bot is off, old comments are not answered');
  await wait(5); comment('c1', 'malika', 'Narxi qancha?'); comment('c2', 'vali', 'Darslar juda zo‘r ekan, rahmat!'); comment('c3', 'ali', 'dars'); onSend = async (id, text, m) => { await hook([echo(id, text, m)]); await wait(20); };
  await bot.checkComments(); onSend = null; await settle(); assert.deepEqual(sent.slice(was).map(x => x.to), ['u-c1']); assert.equal(th('u-c1').flow, 'offered'); assert.equal(th('u-c1').pausedUntil, null); assert.deepEqual(publicReplies.map(x => x[0]), ['c1']); // 'ali' is the school's own account in this test
  comment('c4', 'malika', 'bepul'); await bot.checkComments(); await bot.checkComments(); assert.equal(sent.length, was + 1); assert.equal(st.get('ig_comments', 'c4').status, 'again'); ok('comment keyword → one invitation in Direct and a public answer; own comments and repeats are skipped');
  await hook([from('u-c1', 'Havolani yuboring', { quick_reply: { payload: 'JP_LINK' } })]); await settle(); assert(/\/bepul/.test(to('u-c1')[1].text)); ok('the person taps the button and gets the link');
  let cs = (await api('state')).data; assert.equal(cs.commentsWaiting, 1); await api('comment_reply', { id: 'c2', text: 'Rahmat!' }); assert.deepEqual(publicReplies.at(-1), ['c2', 'Rahmat!']); assert.equal((await api('state')).data.commentsWaiting, 0);
  sendError = 'not allowed'; comment('c5', 'olim', 'dars'); await bot.checkComments(); sendError = ''; assert.equal(st.get('ig_comments', 'c5').status, 'waiting'); assert.equal(st.get('ig_comments', 'c5').error, 'Instagram: not allowed'); role = 'student'; assert.equal((await api('comments')).s, 403); role = 'teacher'; ok('other comments and failures wait for the teacher; page is closed to students');

  await hook([from('q', 'KURS')]); await settle(); assert(!/\/kurs/.test(to('q')[0].text)); coursePage = true;
  await hook([from('r', 'KURS')]); await settle(); assert.equal(to('r').length, 1); assert(/\/kurs\?src=instagram-dm-kurs/.test(to('r')[0].text) && !/\d{3}|so‘m|narx/i.test(to('r')[0].text)); assert(th('r').needsHuman && th('r').mode === 'paused');
  await hook([from('r', 'Qachon boshlanadi?')]); await settle(); assert.equal(to('r').length, 1); comment('c6', 'nodir', 'Kurs'); await bot.checkComments(); assert(/\/kurs\?/.test(to('u-c6')[0].text)); assert(th('u-c6').needsHuman); ok('KURS → course page without a price, then a person; not before the page exists');
  console.log('All ' + n + ' Instagram checks passed'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
