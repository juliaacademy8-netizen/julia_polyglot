/* Comments under the school's own Instagram posts and Reels (used by server/instagram.js).
 * Meta sends comment webhooks only to apps with Advanced Access, so this file asks for new comments every few minutes instead.
 *  - a comment with a keyword → the free-lesson invitation goes to the person's Direct + a short public answer under the comment
 *  - every other comment waits on the teacher's page (Instagram → Comments); the bot never answers it alone
 * Not seen here: comments under ads that are not a post on the page.
 * Records: ig_comments (one per comment), sysmeta/ig_comments (start time and comment counts). */
'use strict';
const EVERY_MS = 2 * 60e3, POSTS = 15, KEEP = 600, AGAIN_MS = 7 * 864e5; // one invitation per person a week

function mountComments({ store, graph, settings, words, sendPrivate, route }) {
  const iso = () => new Date().toISOString();
  const state = () => store.get('sysmeta', 'ig_comments') || { id: 'ig_comments', since: '', counts: {} };
  const on = () => settings().enabled && settings().commentsOn;
  // A short comment or a question with a keyword. Longer praise such as "Darslar juda zo‘r ekan, rahmat!" waits for the teacher.
  const isKey = (text) => {
    const keys = settings().commentKeywords.split(',').map(words).filter(Boolean), said = words(text).replace(/\?/g, ' ').split(' ').filter(Boolean);
    return (said.length <= 4 || String(text).includes('?')) && said.some(w => keys.includes(w));
  };
  const invited = (username) => store.all('ig_comments').some(c => c.username === username && c.status === 'sent' && Date.now() - Date.parse(c.doneAt) < AGAIN_MS);

  async function handle(c, media) {
    const rec = { id: String(c.id), username: c.username || '', text: String(c.text || '').slice(0, 1000), at: new Date(c.timestamp || Date.now()).toISOString(), link: media.permalink || '', status: 'waiting' };
    if (!isKey(rec.text)) return store.put('ig_comments', rec);
    if (invited(rec.username)) return store.put('ig_comments', Object.assign(rec, { status: 'again' }));
    await store.put('ig_comments', Object.assign(rec, { status: 'sending' })); // saved first: a restart can never send it twice
    try { await sendPrivate(rec.id, rec.username, rec.text); }
    catch (e) { return store.put('ig_comments', Object.assign(rec, { status: 'waiting', error: e.message })); }
    let error = '';
    if (settings().commentReply) try { await graph('POST', '/' + encodeURIComponent(rec.id) + '/replies', { message: settings().commentReply }); } catch (e) { error = e.message; }
    return store.put('ig_comments', Object.assign(rec, { status: 'sent', error, doneAt: iso() }));
  }

  let busy = false;
  async function check() {
    if (busy || !on()) return; busy = true;
    const st = Object.assign({}, state()); st.counts = Object.assign({}, st.counts);
    try {
      if (!st.since) { st.since = iso(); await store.put('sysmeta', st); } // old comments are never answered
      const own = (await graph('GET', '/me?fields=username')).username;
      const list = (await graph('GET', '/me/media?fields=id,permalink,comments_count&limit=' + POSTS)).data || [];
      const counts = {};
      for (const m of list) {
        if (st.counts[m.id] === m.comments_count) { counts[m.id] = m.comments_count; continue; }
        let after = '', failed = false;
        for (let page = 0; page < 5; page++) { // up to 250 comments of one post at a time
          const d = await graph('GET', '/' + m.id + '/comments?fields=id,text,username,timestamp&limit=50' + (after ? '&after=' + encodeURIComponent(after) : ''));
          for (const c of d.data || []) {
            if (c.username === own || Date.parse(c.timestamp) < Date.parse(st.since) || store.get('ig_comments', String(c.id))) continue;
            try { await handle(c, m); } catch (e) { failed = true; console.error('Instagram comment:', e.message); }
          }
          after = d.paging && d.paging.next && d.paging.cursors ? d.paging.cursors.after : ''; if (!after) break;
        }
        if (!failed) counts[m.id] = m.comments_count;
      }
      Object.assign(st, { counts, error: '', checkedAt: iso() });
      const old = store.all('ig_comments').filter(c => c.status !== 'waiting' && Date.now() - Date.parse(c.at) > 30 * 864e5);
      if (store.all('ig_comments').length > KEEP) for (const c of old) await store.del('ig_comments', c.id);
    } catch (e) { st.error = e.message; console.error('Instagram comments:', e.message); }
    finally { busy = false; }
    await store.put('sysmeta', st);
  }
  setInterval(check, EVERY_MS).unref();

  route('comments', async () => ({ error: state().error || '', checkedAt: state().checkedAt || '', on: on(),
    list: store.all('ig_comments').sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 200) }));
  route('comment_reply', async (a) => {
    const c = store.get('ig_comments', String(a.id)); if (!c) throw new Error('Comment not found');
    const text = String(a.text || '').trim().slice(0, 1000);
    if (text) await graph('POST', '/' + encodeURIComponent(c.id) + '/replies', { message: text });
    return store.put('ig_comments', Object.assign({}, c, { status: text ? 'answered' : 'skipped', answer: text, error: '', doneAt: iso() }));
  });
  return { check, waiting: () => store.all('ig_comments').filter(c => c.status === 'waiting').length };
}

module.exports = { mountComments };
