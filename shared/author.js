/* "Muallif haqida" (About the author) — data for the public page /muallif.
 * Only real facts from Julia go here. Empty lists/strings are simply not shown on the page.
 * `ready: false` keeps the page out of every menu until Julia's photo and biography are in.
 * Photo: put the file in public/author/ and write its path in `photo` (e.g. '/author/julia.jpg').
 */
(function (root) {
  const Author = {
    ready: true,
    name: 'Zulayho Ashurova',
    known: 'Julia ustoz',
    role: "Ingliz tili o'qituvchisi",
    photo: '/author/julia.jpg',
    photoRound: '/author/julia-round.png',
    tagline: '',
    // Short facts shown as big numbers / badges under the name.
    highlights: [
      { big: '18', text: "yillik o'qituvchilik tajribasi" }
    ],
    badges: ["IUSI o'qituvchisi", 'PhD izlanuvchi'],
    // "Men haqimda": one paragraph per item.
    about: [
      "Men Zulayho Ashurovaman, talabalarim meni Julia ustoz deb chaqirishadi. 18 yildan beri ingliz tilidan dars beraman.",
      "Hozir Ijtimoiy innovatsiyalar universitetida (IUSI) yuridik, arxitektura, iqtisodiyot, turizm, sun'iy intellekt va axborot xavfsizligi yo'nalishlari talabalariga ingliz tilini o'qitaman. Shu bilan birga PhD izlanuvchiman.",
      "Julia Polyglot — mening platformam: darslar, topshiriqlar, o'yinlar va baholar bir joyda. Bepul Speaking A1 mini-kursini ham shu yerda boshlashingiz mumkin."
    ],
    // "Ish tajribasi": { years: '2015 – hozir', title: '...', place: '...', text: '...' }
    work: [
      { title: "Ingliz tili o'qituvchisi", place: 'Ijtimoiy innovatsiyalar universiteti (IUSI)' },
      { title: 'Julia Polyglot asoschisi', text: "Ingliz tili kurslari va Speaking A1 mualliflik kursi" }
    ],
    // "Ta'lim": same shape as work.
    education: [],
    // "Sertifikatlar va yutuqlar": plain lines.
    achievements: [],
    // "Ilmiy ish": plain lines (dissertation topic, articles...).
    research: [],
    // "Tillar": { name: 'Ingliz tili', level: 'C1' }
    languages: [],
    // A short motto / message to students.
    quote: '',
    contacts: [
      { label: 'Instagram', text: '@julia_polyglot', href: 'https://instagram.com/julia_polyglot' },
      { label: 'Telegram', text: 't.me/julia_polyglot5', href: 'https://t.me/julia_polyglot5' }
    ]
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Author;
  else root.Author = Author;
})(typeof window !== 'undefined' ? window : globalThis);
