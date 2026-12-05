// Builds shared/a1-course.js (A1 English for IUSI, 16 weeks) from the IUSI platform unit templates.
const fs = require('fs'); const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../iusi-platforma/src/templates.js'), 'utf8');
const T = new Function(src + '; return IUSI_TPL;')();
const GRAM = { 1: 'to be (am / is / are)', 2: 'Present Simple; adverbs of frequency', 3: 'There is / There are', 4: 'Past Simple', 5: 'Present Continuous', 6: 'Comparatives; can; this / these', 7: 'have to / don’t have to; short answers', 8: 'be going to; would like to', 9: 'Present Perfect (experience)', 10: 'much / many / any / a lot of; me too / me neither', 11: 'Superlatives; too much / too many / not enough', 12: 'because, so, before, after; should / shouldn’t', 13: 'might; Present Perfect + for / since' };
const OBJ = {
  1: ['Introduce yourself and other people', 'Say where people are from: countries, nationalities, jobs'],
  2: ['Talk about your daily routine', 'Say how often you do things'],
  3: ['Describe your home and your room', 'Ask and answer: Is there…? Are there…?'],
  4: ['Talk about your weekend and free time', 'Tell a short story in the past'],
  5: ['Shop for clothes and food', 'Say what people are doing now'],
  6: ['Talk about your studies and subjects', 'Compare schools, teachers and courses'],
  7: ['Describe family, friends and colleagues', 'Talk about rules: what you have to do'],
  8: ['Make and discuss plans', 'Invite people and accept or refuse'],
  9: ['Talk about experiences: Have you ever…?', 'Ask follow-up questions'],
  10: ['Talk about food you like and order in a café', 'Talk about quantities'],
  11: ['Talk about travel and holidays', 'Compare places with superlatives'],
  12: ['Talk about feelings and problems', 'Give advice with should'],
  13: ['Talk about nature, weather and animals', 'Talk about possible futures with might']
};
const SLIDES = 'https://claude.ai/artifact/HyWFm3LMTGsoeueuRuHr1P';
const GAME = 'https://claude.ai/artifact/CGqUAoeuCNdNNHZUiUAHXd';
const mcq = (q) => ({ type: 'mcq', q: q.q, options: q.o, answer: q.o[q.c], points: q.pts || 1 });
const vocabOf = (u) => { const m = (u.project.text || '').match(/Useful words:\s*([^\n]+)/); return m ? m[1].split('·').map(s => s.trim()).filter(Boolean) : []; };
const unitWeek = (u, n) => ({
  n, unit: u.n, title: 'Unit ' + u.n + ' — ' + u.name, grammar: GRAM[u.n], vocabulary: vocabOf(u), objectives: OBJ[u.n],
  lessonPlan: 'Lesson 1 (80 min): slides Unit ' + u.n + ' part 1 — warm-up, new words, grammar (' + GRAM[u.n] + '), pair practice.\nLesson 2 (80 min): slides part 2 — listening, dialogue, speaking game; start the project in class.\nOnline: Unit test (auto-graded), Speaking (voice/video), Project (AI-checked, teacher approves).',
  speaking: u.speak.questions.map(q => q.q),
  homework: u.project.text,
  tasks: [
    { category: 'quiz', title: 'Unit ' + u.n + ' Test — ' + u.name, instructions: 'Choose the correct answer. / Har bir savolga bitta to‘g‘ri javobni tanlang.', questions: u.test.questions.map(mcq) },
    { category: 'participation', allowFile: false, title: 'Unit ' + u.n + ' Speaking (1 minute)', instructions: '🎤 Record yourself speaking English for 1 minute on the website. Use these points:\n' + u.speak.questions.map((q, i) => (i + 1) + ') ' + q.q).join('\n') + '\n\nUse the new words and grammar of the unit (' + GRAM[u.n] + '). Do not read from paper. AI checks your mistakes at once and gives feedback; you can record again to get a better score.', questions: [{ type: 'speaking', q: 'Speak for 1 minute: ' + u.speak.questions.map(q => q.q).join(' '), points: 5 }] },
    { category: 'homework', allowFile: true, title: u.project.title, instructions: u.project.text, questions: [{ type: 'writing', q: 'Write your project text here (60–120 words). Upload your video or poster photo below, or paste a link.', points: 10 }] }
  ],
  materials: [
    { type: 'slides', title: 'Slides: Unit ' + u.n + ' — ' + u.name, url: SLIDES + '#u' + u.n, description: 'Opens in the browser (works on the classroom smartboard). Audio buttons are on the slides.' }
  ]
});
const pickN = (arr, n, seed) => { const a = arr.slice(); let s = seed; for (let i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor(s / 233280 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
const weeks = [];
T.units.slice(0, 7).forEach((u, i) => weeks.push(unitWeek(u, i + 1)));
const mid = [].concat(...T.units.slice(0, 7).map(u => pickN(u.test.questions, 4, u.n * 7))).slice(0, 25);
weeks.push({ n: 8, title: 'Revision Units 1–7 + Midterm', exam: 'midterm', grammar: 'Units 1–7 review', objectives: ['Review the vocabulary and grammar of Units 1–7', 'Midterm test (25 questions)'], speaking: ['Introduce yourself, your family and your daily routine.', 'Describe your home and your last weekend.'], homework: 'Revise Units 1–7: open the slides of each unit and play Word Quest.',
  tasks: [{ category: 'midterm', title: 'Midterm test — Units 1–7', instructions: 'Choose the correct answer. 25 questions.', questions: mid.map(mcq) }],
  materials: [{ type: 'link', title: 'Word Quest — vocabulary game (Units 1–13)', url: GAME, description: 'Play on your phone. Enter your name and group.' }] });
T.units.slice(7).forEach((u, i) => weeks.push(unitWeek(u, 9 + i)));
const rev = [].concat(...T.units.map(u => pickN(u.test.questions, 2, u.n * 11)));
weeks.push({ n: 15, title: 'Revision Units 1–13', grammar: 'Units 1–13 review', objectives: ['Review all grammar and vocabulary', 'Practise for the final test'], speaking: ['Talk about your plans for the holidays.', 'Have you ever been to another country? Tell us about it.', 'Give advice to a new student at IUSI.'], homework: 'Do the revision test and play Word Quest every day this week.',
  tasks: [{ category: 'quiz', title: 'Revision test — Units 1–13', instructions: 'Choose the correct answer.', questions: rev.map(mcq) }],
  materials: [{ type: 'link', title: 'Word Quest — vocabulary game (Units 1–13)', url: GAME, description: 'Play on your phone. Enter your name and group.' }] });
const fin = T.finals[0];
weeks.push({ n: 16, title: 'Final exam — Units 1–13', exam: 'final', grammar: 'Units 1–13', objectives: ['Final test: 50 questions'], speaking: [], homework: '',
  tasks: [{ category: 'final', title: 'Final test — Units 1–13 (50 questions)', instructions: 'Choose the correct answer. 50 questions.', questions: fin.questions.map(mcq) }], materials: [] });

const COURSE = { name: 'A1 English — IUSI', level: 'A1', weeks: 16, weights: { attendance: 5, participation: 5, daily: 0, homework: 10, quiz: 10, worksheet: 0, midterm: 20, final: 0 }, description: 'Elementary English for IUSI students: 13 units, midterm and final. Slides, online tests, speaking and projects. All materials are original and book-free. Grading: joriy 30 (attendance 5, speaking 5, projects 10, unit tests 10) + midterm 20; final not set yet.', objectives: 'Communicate in everyday situations; understand short texts and dialogues; write short texts about yourself, your plans and experiences.', competencies: 'Speaking about daily life, studies, plans and experiences; short writing; listening to simple dialogues.', topics: weeks.map(w => w.title).join('\n') };

const out = `/* A1 English — IUSI: ready 16-week course (generated by tools/gen-a1.js from the IUSI unit templates). */
(function (root) {
  'use strict';
  const COURSE = ${JSON.stringify(COURSE)};
  const WEEKS = ${JSON.stringify(weeks)};
  // Creates (or refreshes) the course with all weeks, tasks and materials. Uses the core api so every rule (ids, history) applies.
  async function seed(api, ctx, opts) {
    opts = opts || {};
    const all = (c) => ctx.store.all(c);
    let course = all('courses').find(c => c.name === COURSE.name);
    const groupIds = opts.groupIds && opts.groupIds.length ? opts.groupIds : all('groups').map(g => g.id);
    course = await api.saveCourse(ctx, Object.assign({}, COURSE, course ? { id: course.id, groupIds: course.groupIds && course.groupIds.length ? course.groupIds : groupIds } : { groupIds }));
    let made = { weeks: 0, tasks: 0, materials: 0 };
    for (const w of WEEKS) {
      const old = all('weeks').find(x => x.courseId === course.id && x.n === w.n);
      const wk = Object.assign({}, w); delete wk.tasks; delete wk.materials;
      if (old) wk.id = old.id; await api.saveWeek(ctx, Object.assign(wk, { courseId: course.id, published: true }));
      made.weeks++;
      for (const t of w.tasks) {
        if (all('assignments').some(a => a.courseId === course.id && a.title === t.title)) continue;
        const qs = t.questions.map((q, i) => Object.assign({ id: 'q' + w.n + '_' + made.tasks + '_' + i }, q));
        await api.saveAssignment(ctx, Object.assign({}, t, { courseId: course.id, week: w.n, published: w.n <= (opts.publishUpTo || 16), questions: qs, maxPoints: qs.reduce((s, q) => s + (Number(q.points) || 1), 0) }));
        made.tasks++;
      }
      for (const m of w.materials) {
        if (all('materials').some(x => x.courseId === course.id && x.title === m.title)) continue;
        await api.saveMaterial(ctx, Object.assign({}, m, { courseId: course.id, week: w.n, published: true })); made.materials++;
      }
    }
    return Object.assign({ courseId: course.id }, made);
  }
  const exp = { COURSE, WEEKS, seed };
  if (typeof module !== 'undefined' && module.exports) module.exports = exp; else root.A1Course = exp;
})(typeof window !== 'undefined' ? window : globalThis);
`;
fs.writeFileSync(path.join(__dirname, '../shared/a1-course.js'), out);
console.log('weeks', weeks.length, 'tasks', weeks.reduce((s, w) => s + w.tasks.length, 0), 'bytes', out.length);
