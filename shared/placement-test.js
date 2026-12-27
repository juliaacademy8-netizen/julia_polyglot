/* Free English placement test (/test): 24 original questions, 6 per level (A1, A2, B1, B2).
 * The answers stay on the server; the page gets only the questions and options. */
'use strict';
const q = (level, text, options, answer) => ({ level, text, options, answer });
const QUESTIONS = [
  q('A1', 'My sister ___ a doctor.', ['am', 'is', 'are'], 'is'),
  q('A1', '___ you like coffee?', ['Do', 'Does', 'Are'], 'Do'),
  q('A1', 'There ___ two windows in my room.', ['is', 'are', 'has'], 'are'),
  q('A1', 'He ___ to work by bus every day.', ['go', 'going', 'goes'], 'goes'),
  q('A1', 'The lesson starts ___ nine o’clock.', ['at', 'on', 'in'], 'at'),
  q('A1', 'These are my parents. ___ names are Karim and Nargiza.', ['Our', 'Their', 'His'], 'Their'),
  q('A2', 'We ___ a very good film last night.', ['see', 'have seen', 'saw'], 'saw'),
  q('A2', 'This phone is ___ than my old one.', ['more cheap', 'cheaper', 'cheapest'], 'cheaper'),
  q('A2', 'Look at those clouds! It ___ rain.', ['is going to', 'goes to', 'would'], 'is going to'),
  q('A2', 'I was cooking dinner when the phone ___.', ['was ringing', 'rang', 'rings'], 'rang'),
  q('A2', 'You ___ wear a uniform here. You can wear anything you like.', ['mustn’t', 'don’t have to', 'can’t'], 'don’t have to'),
  q('A2', 'How ___ sugar do you need for the cake?', ['many', 'much', 'few'], 'much'),
  q('B1', 'I ___ in this city since 2015.', ['live', 'am living', 'have lived'], 'have lived'),
  q('B1', 'If I ___ more free time, I would learn to play the piano.', ['have', 'had', 'will have'], 'had'),
  q('B1', 'This bridge ___ more than a hundred years ago.', ['was built', 'built', 'has built'], 'was built'),
  q('B1', 'She told me that she ___ the email the day before.', ['has sent', 'sends', 'had sent'], 'had sent'),
  q('B1', 'That is the café ___ we first met.', ['which', 'where', 'who'], 'where'),
  q('B1', 'I’m really looking forward to ___ you next week.', ['see', 'seeing', 'saw'], 'seeing'),
  q('B2', 'If you had told me earlier, I ___ you with the project.', ['would have helped', 'would help', 'had helped'], 'would have helped'),
  q('B2', 'He denied ___ the window.', ['to break', 'break', 'having broken'], 'having broken'),
  q('B2', '___ the heavy traffic, we arrived on time.', ['Although', 'Despite', 'However'], 'Despite'),
  q('B2', 'By the time you get home, I ___ cooking.', ['will have finished', 'will finish', 'have finished'], 'will have finished'),
  q('B2', 'Not only ___ late, but he also forgot the documents.', ['he was', 'was he', 'he had been'], 'was he'),
  q('B2', 'I’d rather you ___ anyone about this yet.', ['don’t tell', 'won’t tell', 'didn’t tell'], 'didn’t tell')
];
const LEVELS = ['A1', 'A2', 'B1', 'B2'];
const PASS = 4; // of 6
function publicQuestions() { return QUESTIONS.map((x, i) => ({ id: i, text: x.text, options: x.options })); }
/* The level is the highest one passed without a gap: guessing two B2 answers does not make anyone B2. */
function score(answers) {
  const by = {}; LEVELS.forEach(l => { by[l] = 0; }); let total = 0;
  QUESTIONS.forEach((x, i) => { if (Array.isArray(answers) && answers[i] === x.answer) { by[x.level]++; total++; } });
  let level = 'A0'; for (const l of LEVELS) { if (by[l] < PASS) break; level = l; }
  return { level, total, max: QUESTIONS.length, by };
}
module.exports = { publicQuestions, score, QUESTIONS, LEVELS };
