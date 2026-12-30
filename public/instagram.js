/* Teacher page: Instagram Direct auto-reply (hosted server version only). */
(function () {
  'use strict';
  const { esc, icon, $, $$ } = UI;
  const V = App.views;
  const ig = async (name, body) => {
    const r = await fetch('/api/ig/' + name, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(body || {}) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || ('Error ' + r.status));
    return d.data;
  };
  const who = (th) => th.username ? '@' + th.username : (th.name || (th.lead && th.lead.name) || t('Instagram user') + ' …' + String(th.id).slice(-4));
  const leadLine = (l) => [l && l.name, l && l.phone, l && l.level, l && l.interest].filter(Boolean).join(' · ');
  const bubble = (m) => '<div class="msg ' + (m.from === 'user' ? 'ai' : 'user') + '"' + (m.from === 'teacher' ? ' style="background:var(--good);color:#fff"' : '') + '>' + esc(m.text) +
    '<div class="tiny" style="opacity:.7;margin-top:4px">' + esc((m.from === 'user' ? t('Customer') : m.from === 'teacher' ? t('You') : t('Bot')) + (m.at ? ' · ' + UI.fmtDateTime(m.at) : '')) + '</div></div>';
  function statePill(th) {
    if (th.needsHuman) return '<span class="pill bad">' + esc(t('Needs you')) + '</span>';
    if (th.active) return '<span class="pill good">' + esc(t('Bot answers')) + '</span>';
    return '<span class="pill warn">' + esc(th.pausedUntil && th.mode === 'bot' ? t('You are answering') : t('Bot paused')) + '</span>';
  }

  V.instagram = async function (el) {
    const tab = App.params.tab || 'chats';
    const d = await ig('state');
    const c = d.configured, ready = c.token && c.secret && c.verify;
    const waiting = d.threads.filter(x => x.needsHuman).length;
    el.innerHTML = App.head(t('Instagram assistant'), t('AI answers Instagram Direct messages for you, using only the facts you write here.'),
      '<span class="pill ' + (d.settings.enabled && ready ? 'good' : 'warn') + '">' + esc(d.settings.enabled && ready ? t('Bot is on') : t('Bot is off')) + '</span>') +
      '<div class="tabs">' + [['chats', t('Chats') + (waiting ? ' (' + waiting + ')' : '')], ['comments', t('Comments') + (d.commentsWaiting ? ' (' + d.commentsWaiting + ')' : '')], ['setup', t('What the bot knows')], ['test', t('Try the bot')], ['connect', t('Connect Instagram')]]
        .map(x => '<button data-tab="' + x[0] + '" class="' + (tab === x[0] ? 'on' : '') + '">' + esc(x[1]) + '</button>').join('') + '</div><div id="igv" style="margin-top:14px"></div>';
    $$('[data-tab]', el).forEach(b => b.onclick = () => App.go('instagram', { tab: b.dataset.tab }));
    const box = $('#igv');
    if (tab === 'comments') return comments(box);
    if (tab === 'setup') return setup(box, d);
    if (tab === 'test') return test(box, d);
    if (tab === 'connect') return connect(box, d);
    return chats(box, d, ready);
  };

  function chats(box, d, ready) {
    const notice = !ready ? '<div class="card" style="margin-bottom:12px"><p class="small">' + esc(t('Instagram is not connected yet. Open "Connect Instagram" for the steps.')) + '</p></div>'
      : !d.settings.enabled ? '<div class="card" style="margin-bottom:12px"><p class="small">' + esc(t('Messages are saved here, but the bot does not answer until you switch it on in "What the bot knows".')) + '</p></div>' : '';
    if (!d.threads.length) { box.innerHTML = notice + App.empty(t('No messages yet'), t('When someone writes to your Instagram, the chat appears here.')); return; }
    box.innerHTML = notice + '<div class="tbl-wrap"><table class="tbl"><tbody>' + d.threads.map(th =>
      '<tr class="click" data-th="' + esc(th.id) + '"><td><b>' + esc(who(th)) + '</b>' + (th.unread ? ' <span class="badge">' + th.unread + '</span>' : '') +
      '<div class="tiny muted">' + esc(th.last ? th.last.text.slice(0, 90) : '') + '</div>' + (leadLine(th.lead) ? '<div class="tiny">' + esc(leadLine(th.lead)) + '</div>' : '') +
      (th.flow ? '<div class="tiny muted">' + esc([th.follows === true ? t('follows you') : '', th.flow === 'sent' ? t('got the free lesson link') : t('invited to follow')].filter(Boolean).join(' · ')) + '</div>' : '') + '</td>' +
      '<td class="n">' + statePill(th) + '<div class="tiny muted">' + esc(UI.fmtDateTime(th.updatedAt)) + '</div></td></tr>').join('') + '</tbody></table></div>';
    $$('[data-th]', box).forEach(r => r.onclick = () => openThread(r.dataset.th));
  }

  async function openThread(id) {
    let th = await ig('thread', { id });
    const m = UI.modal({
      title: who(th), wide: true,
      body: '<div class="stack"><div class="row between"><div id="st"></div><div class="row"><button class="btn sm" id="mode"></button><button class="btn sm ghost" id="del">' + esc(t('Delete chat')) + '</button></div></div>' +
        '<div id="lead" class="small"></div><div id="err"></div><div class="chat" id="msgs" style="max-height:50vh;overflow:auto"></div>' +
        '<label class="f">' + esc(t('Your answer (sent from the school account; the bot then waits 12 hours in this chat)')) + '<textarea class="i" id="txt" rows="3"></textarea></label>' +
        '<div class="row"><button class="btn" id="dr">' + icon('spark') + esc(t('AI draft')) + '</button><button class="btn primary" id="send">' + esc(t('Send')) + '</button></div>' +
        '<p class="tiny muted">' + esc(t('Instagram lets a business answer only within 24 hours of the customer\'s last message.')) + '</p></div>',
      foot: false, onClose: () => { if (App.route === 'instagram') App.render(); }
    });
    const body = m.body;
    const q = (s) => body.querySelector(s);
    function paint() {
      q('#st').innerHTML = statePill(th);
      q('#mode').textContent = th.active ? t('Pause the bot here') : t('Let the bot answer here');
      q('#lead').innerHTML = leadLine(th.lead) ? '<b>' + esc(t('Lead')) + ':</b> ' + esc(leadLine(th.lead)) : '';
      q('#err').innerHTML = th.lastError ? '<p class="small" style="color:var(--bad)">' + esc(th.lastError) + '</p>' : '';
      q('#msgs').innerHTML = th.messages.map(bubble).join('');
      q('#msgs').scrollTop = 1e9;
    }
    paint();
    q('#mode').onclick = (e) => UI.busy(e.currentTarget, async () => { th = Object.assign(th, await ig('mode', { id, mode: th.active ? 'paused' : 'bot' })); paint(); });
    q('#dr').onclick = (e) => UI.busy(e.currentTarget, async () => { const r = await ig('draft', { id }); q('#txt').value = r.reply; }, t('AI is writing…'));
    q('#send').onclick = (e) => UI.busy(e.currentTarget, async () => {
      const text = q('#txt').value.trim(); if (!text) return;
      th = Object.assign(th, await ig('reply', { id, text }));
      q('#txt').value = ''; paint(); UI.toast(t('Sent'));
    });
    q('#del').onclick = async () => {
      if (!await UI.confirm(t('Delete this chat from the platform? It stays in Instagram.'), t('Delete chat'), true)) return;
      await ig('remove', { id }); m.close(); App.render();
    };
  }

  async function comments(box) {
    const d = await ig('comments');
    const PILL = { waiting: ['bad', 'Needs you'], sent: ['good', 'Link offered in Direct'], again: ['good', 'Already invited this week'], sending: ['warn', 'Sending'], answered: ['good', 'Answered'], skipped: ['warn', 'Closed without an answer'] };
    box.innerHTML = '<p class="small muted">' + esc(t('A comment with a keyword gets the free lesson invitation in Direct. Other comments wait here for your answer. Comments under ads that are not a post on your page are not shown.')) + '</p>' +
      (d.error ? '<p class="small" style="color:var(--bad)">' + esc(d.error) + '</p>' : '') +
      (d.list.length ? d.list.map(c => '<div class="card stack" style="margin-bottom:10px" data-c="' + esc(c.id) + '"><div class="row between"><b>@' + esc(c.username) + '</b><span class="pill ' + (PILL[c.status] || PILL.waiting)[0] + '">' + esc(t((PILL[c.status] || PILL.waiting)[1])) + '</span></div>' +
        '<div>' + esc(c.text) + '</div><div class="tiny muted">' + esc(UI.fmtDateTime(c.at)) + (/^https:\/\/www\.instagram\.com\//.test(c.link) ? ' · <a href="' + esc(c.link) + '" target="_blank" rel="noopener">' + esc(t('Open the post')) + '</a>' : '') + '</div>' +
        (c.answer ? '<div class="small">↳ ' + esc(c.answer) + '</div>' : '') + (c.error ? '<div class="tiny" style="color:var(--bad)">' + esc(c.error) + '</div>' : '') +
        (c.status === 'waiting' ? '<div class="row"><input class="i grow" maxlength="1000" placeholder="' + esc(t('Your public answer')) + '"><button class="btn primary sm" data-send>' + esc(t('Send')) + '</button><button class="btn ghost sm" data-skip>' + esc(t('Close')) + '</button></div>' : '') + '</div>').join('')
        : App.empty(t('No comments yet'), t('New comments appear here a few minutes after they are written.')));
    $$('[data-c]', box).forEach(card => {
      const done = (e, text) => UI.busy(e.currentTarget, async () => { await ig('comment_reply', { id: card.dataset.c, text }); App.render(); });
      const send = card.querySelector('[data-send]'), skip = card.querySelector('[data-skip]');
      if (send) send.onclick = (e) => { const text = card.querySelector('input').value.trim(); if (text) done(e, text); };
      if (skip) skip.onclick = (e) => done(e, '');
    });
  }

  function setup(box, d) {
    const s = d.settings;
    box.innerHTML = '<div class="card stack">' +
      '<label class="row" style="gap:8px"><input type="checkbox" id="en"' + (s.enabled ? ' checked' : '') + '> <b>' + esc(t('The bot answers new Instagram messages')) + '</b></label>' +
      (!d.aiEnabled ? '<p class="small" style="color:var(--bad)">' + esc(t('AI is off: only the free lesson chat works, questions wait for you. Add the free GROQ_API_KEY on the server for AI answers.')) + '</p>' : '') +
      '<h2>' + esc(t('Free lesson chat (works without AI)')) + '</h2>' +
      '<label class="row" style="gap:8px"><input type="checkbox" id="lf"' + (s.leadFlow ? ' checked' : '') + '> ' + esc(t('When someone writes the keyword, invite them to follow, then send the free lesson link and the Telegram channel')) + '</label>' +
      '<label class="f">' + esc(t('Keywords, separated by commas')) + '<input class="i" id="kw" value="' + esc(s.keywords) + '"></label>' +
      '<label class="f">' + esc(t('First message (two buttons are added under it)')) + '<textarea class="i" id="ot" rows="6">' + esc(s.offerText) + '</textarea></label>' +
      '<label class="f">' + esc(t('Second message with the links')) + '<textarea class="i" id="lt" rows="6">' + esc(s.linkText) + '</textarea></label>' +
      '<h2>' + esc(t('Paid course')) + '</h2>' +
      '<label class="f">' + esc(t('Words that ask about the course, separated by commas')) + '<input class="i" id="cw" value="' + esc(s.courseKeywords) + '"></label>' +
      '<label class="f">' + esc(t('Answer with the course page; after it the chat waits for you')) + '<textarea class="i" id="ct" rows="5">' + esc(s.courseText) + '</textarea></label>' +
      '<h2>' + esc(t('Comments')) + '</h2>' +
      '<label class="row" style="gap:8px"><input type="checkbox" id="co"' + (s.commentsOn ? ' checked' : '') + '> ' + esc(t('When a comment has one of these words, send the first message to Direct')) + '</label>' +
      '<label class="f">' + esc(t('Words in comments, separated by commas')) + '<input class="i" id="ck" value="' + esc(s.commentKeywords) + '"></label>' +
      '<label class="f">' + esc(t('Public answer under the comment (empty: none)')) + '<input class="i" id="cr" value="' + esc(s.commentReply) + '"></label>' +
      '<h2>' + esc(t('AI answers to questions')) + '</h2>' +
      '<label class="f">' + esc(t('School facts: courses, prices, schedule, address, contacts, how to sign up. The bot uses only this.')) + '<textarea class="i" id="info" rows="14">' + esc(s.schoolInfo) + '</textarea></label>' +
      '<label class="f">' + esc(t('Your rules for the bot (tone, what to offer, what never to say)')) + '<textarea class="i" id="rules" rows="4">' + esc(s.rules) + '</textarea></label>' +
      '<label class="f">' + esc(t('Fixed message when the bot hands the chat to you (empty: the AI writes it)')) + '<textarea class="i" id="ho" rows="2" placeholder="' + esc(t('Thank you! A teacher will answer you here soon.')) + '">' + esc(s.handoffText) + '</textarea></label>' +
      '<div><button class="btn primary" id="sv">' + esc(t('Save')) + '</button></div></div>';
    $('#sv').onclick = (e) => UI.busy(e.currentTarget, async () => {
      await ig('settings', { enabled: $('#en').checked, schoolInfo: $('#info').value, rules: $('#rules').value, handoffText: $('#ho').value,
        leadFlow: $('#lf').checked, keywords: $('#kw').value, offerText: $('#ot').value, linkText: $('#lt').value,
        commentsOn: $('#co').checked, commentKeywords: $('#ck').value, commentReply: $('#cr').value, courseKeywords: $('#cw').value, courseText: $('#ct').value });
      UI.toast(t('Saved')); App.render();
    });
  }

  function test(box) {
    const msgs = [];
    box.innerHTML = '<div class="card stack"><p class="small muted">' + esc(t('Write like a customer would. Nothing is sent to Instagram. Save "What the bot knows" first.')) + '</p>' +
      '<div class="chat" id="tc"></div><div class="row"><input class="i grow" id="tm" placeholder="' + esc(t('Assalomu alaykum, IELTS kursi narxi qancha?')) + '"><button class="btn primary" id="tsend">' + esc(t('Send')) + '</button><button class="btn ghost" id="tclr">' + esc(t('Clear')) + '</button></div></div>';
    const paint = () => { $('#tc').innerHTML = msgs.map(m => bubble(m) + (m.handoff ? '<div class="tiny muted">' + esc(t('The bot would hand this chat to you.')) + '</div>' : '')).join(''); };
    const go = (e) => UI.busy(e.currentTarget || $('#tsend'), async () => {
      const text = $('#tm').value.trim(); if (!text) return;
      msgs.push({ from: 'user', text }); $('#tm').value = ''; paint();
      const r = await ig('test', { messages: msgs });
      msgs.push({ from: 'bot', text: r.reply || '—', handoff: r.handoff }); paint();
    }, t('AI is writing…'));
    $('#tsend').onclick = go;
    $('#tm').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#tsend').click(); } };
    $('#tclr').onclick = () => { msgs.length = 0; paint(); };
  }

  function connect(box, d) {
    const c = d.configured, ready = c.token && c.secret && c.verify;
    const ok = (b) => '<span class="pill ' + (b ? 'good' : 'bad') + '">' + esc(b ? t('set') : t('missing')) + '</span>';
    box.innerHTML = '<div class="card stack">' +
      '<h2>' + esc(t('Server settings')) + '</h2>' +
      '<div class="small">IG_ACCESS_TOKEN ' + ok(c.token) + ' · IG_APP_SECRET ' + ok(c.secret) + ' · IG_VERIFY_TOKEN ' + ok(c.verify) + '</div>' +
      '<label class="f">' + esc(t('Webhook address (Callback URL)')) + '<input class="i" readonly value="' + esc(d.webhookUrl) + '" onclick="this.select()"></label>' +
      '<h2>' + esc(t('Steps')) + '</h2><ol class="small" style="padding-left:18px;line-height:1.8">' +
      '<li>' + esc(t('Make the school Instagram a Professional account (Business or Creator).')) + '</li>' +
      '<li>' + esc(t('On developers.facebook.com create an app and add Instagram → "API setup with Instagram login". Privacy policy address for the app:')) + ' ' + esc(location.origin + '/maxfiylik') + '</li>' +
      '<li>' + esc(t('Add the school Instagram account and press "Generate token". Put it on Render as IG_ACCESS_TOKEN. The server renews it by itself.')) + '</li>' +
      '<li>' + esc(t('Copy the Instagram app secret (from the same page) to Render as IG_APP_SECRET, and choose any word for IG_VERIFY_TOKEN.')) + '</li>' +
      '<li>' + esc(t('In "Configure webhooks" paste the address above and the same verify word, press "Verify and save", then subscribe to the "messages" and "message_echoes" fields.')) + '</li>' +
      '<li>' + esc(t('Switch the Meta app to Live: Meta sends real messages only to a published app.')) + '</li>' +
      '<li>' + esc(t('In the Instagram app: Settings → Messages and story replies → Message controls → Connected tools → allow access to messages.')) + '</li>' +
      '<li>' + esc(t('Press the button below. Then write to the school from another account: the chat must appear in "Chats".')) + '</li>' +
      '</ol><div class="row"><button class="btn primary" id="sub"' + (ready ? '' : ' disabled') + '>' + esc(t('Check the connection and receive messages')) + '</button><span class="small" id="subr"></span></div>' +
      '<p class="tiny muted">' + esc(t('The free Render server sleeps at night; the first message after a sleep can take about a minute to be answered.')) + '</p></div>';
    $('#sub').onclick = (e) => UI.busy(e.currentTarget, async () => {
      const r = await ig('subscribe');
      $('#subr').textContent = '✓ @' + r.account + ' ' + (r.echoes ? t('is connected') : t('is connected, but the bot does not see what you write from the Instagram app: pause it in the chat yourself'));
    });
  }
})();
