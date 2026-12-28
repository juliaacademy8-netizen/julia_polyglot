/* Teacher page /videolar: paste the link of Julia's own video for each free English lesson; students see it at once.
 * Saved in sysmeta/freeVideos { links: { lessonNumber: link } }. Only the link is stored, never the video file.
 * A lesson without a saved link uses server/free-lesson-videos.js. */
'use strict';
const path = require('path');
const LessonVideo = require('../shared/video.js');
const FILE = require('./free-lesson-videos');
const LESSONS = { 1: 'Getting to know people', 2: 'Time, numbers and my day', 3: 'My family', 4: 'Food and drinks' };

function mount(app, { db, userFromReq, root, videoUrl }) {
  const saved = () => (db.store.get('sysmeta', 'freeVideos') || {}).links || {};
  const link = (n) => saved()[n] || FILE[n] || '';
  const isTeacher = (req) => { const u = userFromReq(req); return !!u && u.role === 'teacher'; };
  const list = () => Object.keys(LESSONS).map(n => ({ n: Number(n), title: LESSONS[n], link: link(n), play: videoUrl(link(n)) }));

  app.get('/videolar', (req, res) => {
    if (!isTeacher(req)) return res.redirect(302, '/kirish');
    res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(root, 'public/videolar.html'));
  });
  app.get('/api/free-videos', (req, res) => {
    if (!isTeacher(req)) return res.status(403).json({ error: 'Faqat o‘qituvchi uchun' });
    res.setHeader('Cache-Control', 'no-store'); res.json({ lessons: list() });
  });
  app.post('/api/free-videos', async (req, res) => {
    if (!isTeacher(req)) return res.status(403).json({ error: 'Faqat o‘qituvchi uchun' });
    const b = req.body || {}, n = String(b.n), v = String(b.link || '').trim().slice(0, 300);
    if (!Object.prototype.hasOwnProperty.call(LESSONS, n)) return res.status(400).json({ error: 'Dars topilmadi' });
    if (v && !LessonVideo.parse(v)) return res.status(400).json({ error: 'Bu video havolasiga o‘xshamaydi. YouTube’da «Share» → «Copy link» ni bosib, havolani shu yerga qo‘ying.' });
    if (v && !videoUrl(v)) return res.status(400).json({ error: 'Bunny Stream hali sozlanmagan. Hozircha YouTube havolasini qo‘ying.' });
    await db.store.put('sysmeta', { id: 'freeVideos', links: Object.assign({}, saved(), { [n]: v }) });
    res.json({ lessons: list() });
  });
  return { link };
}
module.exports = { mount };
