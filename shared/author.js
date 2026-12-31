/* "Muallif haqida" (About the author) — data for the public page /muallif.
 * Only real facts from Julia go here. Empty lists/strings are simply not shown on the page.
 * `ready: false` keeps the page out of every menu until Julia's photo and biography are in.
 * Photo: put the file in public/author/ and write its path in `photo` (e.g. '/author/julia-portret.jpg').
 */
(function (root) {
  const Author = {
    ready: true,
    name: 'Zulayho Ashurova',
    known: 'Julia ustoz',
    role: "Ingliz tili o'qituvchisi",
    photo: '/author/julia-portret.jpg',
    photoRound: '/author/julia-doira.png',
    tagline: '',
    // Short facts shown as big numbers / badges under the name.
    highlights: [
      { big: '18', text: "yillik o'qituvchilik tajribasi" }
    ],
    badges: ["IUSI o'qituvchisi", 'Webster University magistri', 'PhD tadqiqotchi'],
    // "Men haqimda": one paragraph per item.
    about: [
      "Men Zulayho Ashurovaman, talabalarim meni Julia ustoz deb chaqirishadi. 2008 yildan beri ingliz tilidan dars beraman: avval o'quv markazida, 2009–2020 yillarda Xitoyda, 2021 yildan esa Toshkentda.",
      "Hozir Xalqaro ijtimoiy innovatsiyalar universitetida (IUSI) ingliz tilini o'qitaman. Webster University magistri va PhD tadqiqotchiman.",
      "Julia Polyglot — mening platformam: darslar, topshiriqlar, o'yinlar va baholar bir joyda. Bepul ingliz tili (A1) va xitoy tili (HSK 1) darslarini ham shu yerda boshlashingiz mumkin."
    ],
    // "Ish tajribasi": { years: '2015 – hozir', title: '...', place: '...', text: '...' }
    work: [
      { years: '2026 – hozir', title: "Ingliz tili o'qituvchisi", place: 'Toshkent · Xalqaro ijtimoiy innovatsiyalar universiteti (IUSI)' },
      { years: '2025 – 2026', title: "Stajyor-o'qituvchi", place: "Toshkent · O'zbekiston davlat jahon tillari universiteti" },
      { years: '2021 – 2025', title: "Ingliz tili o'qituvchisi", place: 'Toshkent · Julia Academy' },
      { years: '2009 – 2020', title: "Ingliz tili o'qituvchisi", place: 'Xitoy' },
      { years: '2008', title: "Ingliz tili o'qituvchisi", place: "O'quv markazi" }
    ],
    // "Ta'lim": same shape as work.
    education: [
      { title: 'PhD tadqiqotchi' },
      { title: 'Magistr darajasi', place: 'Webster University' }
    ],
    // "Sertifikatlar va yutuqlar": plain lines.
    achievements: [],
    // "Ilmiy ish": plain lines (dissertation topic, articles...).
    research: [],
    // "Tillar": { name: 'Ingliz tili', level: 'C1' }
    languages: [],
    // A short motto / message to students.
    quote: '',
    // Julia's personal Telegram username, without @ (not the channel). Shows "Telegram'da yozing" in the free lessons; empty = hidden.
    telegram: 'julia_555555',
    contacts: [
      { label: 'Instagram', text: '@julia_polyglot', href: 'https://instagram.com/julia_polyglot' },
      { label: 'Telegram', text: 't.me/julia_polyglot5', href: 'https://t.me/julia_polyglot5' }
    ]
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Author;
  else root.Author = Author;
})(typeof window !== 'undefined' ? window : globalThis);
