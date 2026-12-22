/* Speaking A1 — Julia Polyglot's own 20-lesson speaking course (original material by Zulayho Ashurova).
 * Lessons 1–3 are free and public (/speaking). The rest open when the full course starts.
 * To add a video to a lesson: put a YouTube link in `video` (e.g. 'https://youtu.be/XXXX').
 */
(function (root) {
  'use strict';

  const TOPICS = [
    { n: 1, title: 'Hello! Nice to meet you', uz: "Salomlashish va o'zini tanishtirish" },
    { n: 2, title: 'My family', uz: 'Oilam haqida' },
    { n: 3, title: 'My day', uz: 'Mening kunim' },
    { n: 4, title: 'My home and my city', uz: 'Uyim va shahrim' },
    { n: 5, title: 'Food and drinks: at the café', uz: 'Ovqat va ichimliklar: kafeda' },
    { n: 6, title: 'Shopping and prices', uz: "Xarid va narxlar" },
    { n: 7, title: 'Free time and hobbies', uz: "Bo'sh vaqt va qiziqishlar" },
    { n: 8, title: 'Likes and dislikes', uz: "Yoqtirgan va yoqtirmagan narsalarim" },
    { n: 9, title: 'Weather and seasons', uz: 'Ob-havo va fasllar' },
    { n: 10, title: 'Asking for directions', uz: "Yo'l so'rash" },
    { n: 11, title: 'Jobs and work', uz: 'Kasblar va ish' },
    { n: 12, title: 'At university', uz: 'Universitetda' },
    { n: 13, title: "At the doctor's", uz: 'Shifokor qabulida' },
    { n: 14, title: 'Travel and transport', uz: 'Sayohat va transport' },
    { n: 15, title: 'My last weekend', uz: "O'tgan dam olish kunlarim (Past Simple)" },
    { n: 16, title: 'Holidays and celebrations', uz: 'Bayramlar: Navro\'z, Yangi yil' },
    { n: 17, title: 'Making plans', uz: "Reja tuzish (going to)" },
    { n: 18, title: 'Describing people', uz: 'Odamlarni tasvirlash' },
    { n: 19, title: 'On the phone', uz: 'Telefonda gaplashish' },
    { n: 20, title: 'My dream: final presentation', uz: 'Orzuim: yakuniy taqdimot' }
  ];

  const LESSONS = {
    1: {
      video: '',
      goal: "Bu darsdan keyin o'zingizni inglizcha tanishtira olasiz: ismingiz, yoshingiz, shahringiz, o'qishingiz yoki ishingiz va qiziqishlaringiz.",
      warmup: 'How do you say "Salom, mening ismim …" in English?',
      phrases: [
        ['Hello! / Hi!', 'Salom!'],
        ['My name is Aziza.', 'Mening ismim Aziza.'],
        ["I'm 20 years old.", 'Men 20 yoshdaman.'],
        ["I'm from Uzbekistan.", "Men O'zbekistondanman."],
        ['I live in Tashkent.', 'Men Toshkentda yashayman.'],
        ["I'm a student.", 'Men talabaman.'],
        ['I like music and books.', 'Menga musiqa va kitoblar yoqadi.'],
        ['Nice to meet you!', 'Tanishganimdan xursandman!'],
        ["What's your name?", 'Ismingiz nima?'],
        ['Where are you from?', 'Qayerdansiz?']
      ],
      dialogue: [
        ['Aziz', "Hello! I'm Aziz. What's your name?"],
        ['Madina', 'Hi, Aziz! My name is Madina. Nice to meet you.'],
        ['Aziz', 'Nice to meet you too. Where are you from?'],
        ['Madina', "I'm from Samarkand, but I live in Tashkent now. And you?"],
        ['Aziz', "I'm from Andijan. I'm a student."],
        ['Madina', 'Me too! I study economics.']
      ],
      tip: {
        title: 'am / is / are',
        text: "Men — I am (I'm). Sen/Siz — you are (you're). U — he is / she is (he's / she's). Masalan: I'm a student. She's from Bukhara.",
      },
      quiz: [
        { q: 'Choose the correct answer: "___ name is Aziz."', o: ['I', 'My', 'Me'], a: 1 },
        { q: '"Qayerdansiz?" in English:', o: ['Where are you from?', 'Where do you go?', 'What is your name?'], a: 0 },
        { q: 'I ___ a student.', o: ['is', 'are', 'am'], a: 2 },
        { q: 'Answer to "Nice to meet you!":', o: ['Thank you, bye!', 'Nice to meet you too!', "I'm fine."], a: 1 },
        { q: 'She ___ from Bukhara.', o: ['am', 'is', 'are'], a: 1 }
      ],
      task: {
        title: "O'zingizni tanishtiring (30–60 soniya)",
        prompts: ["What's your name?", 'How old are you?', 'Where are you from? Where do you live?', 'Are you a student? What do you study or do?', 'What do you like?'],
        model: "Hello! My name is Aziza. I'm 20 years old. I'm from Namangan, but I live in Tashkent now. I'm a student. I study English at university. I like music, books and cooking. Nice to meet you!"
      }
    },
    2: {
      video: '',
      goal: "Bu darsdan keyin oilangiz haqida gapira olasiz: oilada necha kishi borligi, ular kimligi, nima ish qilishi.",
      warmup: 'How many people are there in your family?',
      phrases: [
        ['This is my family.', 'Bu mening oilam.'],
        ['I have a big family.', 'Mening oilam katta.'],
        ['There are five people in my family.', 'Oilamda besh kishi bor.'],
        ['I have two brothers and one sister.', 'Mening ikkita akam (ukam) va bitta opam (singlim) bor.'],
        ["My mother's name is Dilnoza.", 'Onamning ismi Dilnoza.'],
        ['My father is a doctor.', 'Otam shifokor.'],
        ["I'm the eldest child.", "Men to'ng'ich farzandman."],
        ["I don't have a sister.", "Mening opam (singlim) yo'q."],
        ['We live together.', 'Biz birga yashaymiz.'],
        ['How many brothers and sisters do you have?', 'Nechta aka-uka, opa-singlingiz bor?']
      ],
      words: [
        ['mother / father', 'ona / ota'], ['brother / sister', 'aka-uka / opa-singil'],
        ['grandmother / grandfather', 'buvi / bobo'], ['husband / wife', 'er / xotin'],
        ['son / daughter', "o'g'il / qiz"], ['parents', 'ota-ona'], ['cousin', 'amakivachcha, xolavachcha']
      ],
      dialogue: [
        ['Sara', 'Is this your family photo?'],
        ['Bekzod', 'Yes, it is. This is my mother, and this is my father.'],
        ['Sara', 'What does your father do?'],
        ['Bekzod', "He's a teacher. And my mother is a nurse."],
        ['Sara', 'Do you have any brothers or sisters?'],
        ['Bekzod', "I have one brother. He's 12. I don't have a sister."]
      ],
      tip: {
        title: 'have / has',
        text: "I / you / we / they — have. He / she — has. Masalan: I have two brothers. My sister has a son. Inkor: I don't have a sister. She doesn't have a car.",
      },
      quiz: [
        { q: 'My sister ___ two children.', o: ['have', 'has', 'is'], a: 1 },
        { q: '"Otam" in English:', o: ['my mother', 'my brother', 'my father'], a: 2 },
        { q: 'I ___ have a sister.', o: ["don't", "doesn't", 'not'], a: 0 },
        { q: 'There ___ four people in my family.', o: ['is', 'are', 'am'], a: 1 },
        { q: '"Buvi" in English:', o: ['grandmother', 'aunt', 'daughter'], a: 0 }
      ],
      task: {
        title: 'Oilangiz haqida gapiring (40–60 soniya)',
        prompts: ['How many people are there in your family?', 'Who are they? What are their names?', 'What do your parents do?', 'Do you have brothers or sisters?', 'What do you like doing together?'],
        model: "There are five people in my family: my mother, my father, my two brothers and me. My father's name is Anvar. He's an engineer. My mother is a teacher. I'm the eldest child. My brothers are students. We love having dinner together on Sundays."
      }
    },
    3: {
      video: '',
      goal: "Bu darsdan keyin kundalik ishlaringiz haqida gapira olasiz: qachon turasiz, nima qilasiz, qachon uxlaysiz.",
      warmup: 'What time do you get up?',
      phrases: [
        ['I get up at 7 o\'clock.', 'Men soat 7 da turaman.'],
        ['I have breakfast at 7:30.', 'Soat 7:30 da nonushta qilaman.'],
        ['I go to university by bus.', 'Universitetga avtobusda boraman.'],
        ['My classes start at 9.', 'Darslarim soat 9 da boshlanadi.'],
        ['I have lunch at 1 o\'clock.', 'Soat 1 da tushlik qilaman.'],
        ['I come home at 5.', 'Uyga soat 5 da kelaman.'],
        ['In the evening, I do my homework.', 'Kechqurun uy vazifamni qilaman.'],
        ['I go to bed at 11.', 'Soat 11 da uxlayman.'],
        ['What time do you get up?', 'Soat nechada turasiz?'],
        ['What do you do in the evening?', 'Kechqurun nima qilasiz?']
      ],
      dialogue: [
        ['Lola', 'What time do you get up, Jasur?'],
        ['Jasur', "I get up at 6:30. I go to the gym before work."],
        ['Lola', 'Wow! What time do you start work?'],
        ['Jasur', 'At 9 o\'clock. And you?'],
        ['Lola', 'I get up at 8. My classes start at 10.'],
        ['Jasur', 'Lucky you! What do you do in the evening?'],
        ['Lola', 'I usually read or watch films in English.']
      ],
      tip: {
        title: 'Present Simple',
        text: "Har kungi odatlar uchun: I get up, I go, I work. He / she bilan fe'lga -s qo'shiladi: she gets up, he goes, she works. Vaqt: at 7 o'clock, in the morning, in the evening, at night.",
      },
      quiz: [
        { q: 'She ___ up at 7.', o: ['get', 'gets', 'getting'], a: 1 },
        { q: 'I go to bed ___ 11 o\'clock.', o: ['in', 'on', 'at'], a: 2 },
        { q: '___ the evening, I read books.', o: ['In', 'At', 'On'], a: 0 },
        { q: '"Nonushta qilaman" in English:', o: ['I have lunch', 'I have breakfast', 'I have dinner'], a: 1 },
        { q: 'What time ___ you get up?', o: ['do', 'does', 'are'], a: 0 }
      ],
      task: {
        title: 'Kuningiz haqida gapiring (40–60 soniya)',
        prompts: ['What time do you get up?', 'What do you do in the morning?', 'How do you go to work or university?', 'What do you do in the afternoon?', 'What do you do in the evening? When do you go to bed?'],
        model: "I usually get up at 7 o'clock. I have breakfast with my family. Then I go to university by metro. My classes start at 9. I have lunch at 1 o'clock. I come home at 5. In the evening, I do my homework and read a book. I go to bed at 11."
      }
    }
  };

  const FREE = [1, 2, 3];
  const api = { TOPICS, LESSONS, FREE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SpeakingCourse = api;
})(typeof window !== 'undefined' ? window : globalThis);
