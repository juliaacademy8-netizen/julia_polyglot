/* HSK 1 — free Chinese mini-course by Zulayho Ashurova (Julia ustoz). Original material, explanations in Uzbek.
 * Public page: /hsk1. Three free lessons.
 * To add a video to a lesson: put a YouTube link in `video` (e.g. 'https://youtu.be/XXXX').
 * Audio: public/hsk1/audio/<id>.mp3, made by tools/gen-hsk1-audio.py. `id` = lesson + letter + number:
 *   w = word, d = dialogue line, s = listening sentence, t = tone syllable.
 */
(function (root) {
  'use strict';

  // Words: [hanzi, pinyin, Uzbek]. Dialogue: [speaker, hanzi, pinyin, Uzbek].
  const LESSONS = {
    1: {
      video: '',
      hanzi: '你好', title: 'Nǐ hǎo! Salomlashish', sub: 'Salom, rahmat, kechirasiz, xayr',
      goal: "Bu darsdan keyin xitoycha salomlashasiz, rahmat aytasiz, uzr so'raysiz va xayrlashasiz. To'rtta tonni ham eshitib ajratishni boshlaysiz.",
      words: [
        ['你', 'nǐ', 'sen, siz'],
        ['好', 'hǎo', 'yaxshi'],
        ['你好', 'nǐ hǎo', 'salom'],
        ['您好', 'nín hǎo', "assalomu alaykum (hurmat bilan)"],
        ['老师', 'lǎoshī', "o'qituvchi, ustoz"],
        ['谢谢', 'xièxie', 'rahmat'],
        ['不客气', 'bú kèqi', 'arzimaydi'],
        ['对不起', 'duìbuqǐ', 'kechirasiz'],
        ['没关系', 'méi guānxi', "hechqisi yo'q"],
        ['再见', 'zàijiàn', "xayr, ko'rishguncha"]
      ],
      dialogue: [
        ['学生', '老师好！', 'Lǎoshī hǎo!', 'Salom, ustoz!'],
        ['老师', '你好！', 'Nǐ hǎo!', 'Salom!'],
        ['学生', '老师，谢谢您！', 'Lǎoshī, xièxie nín!', 'Ustoz, sizga rahmat!'],
        ['老师', '不客气！', 'Bú kèqi!', 'Arzimaydi!'],
        ['学生', '老师，再见！', 'Lǎoshī, zàijiàn!', 'Ustoz, xayr!'],
        ['老师', '再见！', 'Zàijiàn!', 'Xayr!']
      ],
      grammar: {
        title: "To'rtta ton",
        points: [
          "Xitoy tilida ton so'zning ma'nosini o'zgartiradi. Bir xil bo'g'in to'rt xil aytilsa, to'rt xil so'z bo'ladi.",
          "1-ton (ā): baland va tekis. 2-ton (á): pastdan yuqoriga, savol bergandek. 3-ton (ǎ): pastga tushib, biroz ko'tariladi. 4-ton (à): keskin pastga.",
          "Ikkita 3-ton yonma-yon kelsa, birinchisi 2-ton bo'lib aytiladi: nǐ hǎo yoziladi, ní hǎo deb o'qiladi.",
          "您 (nín) — hurmat bilan «siz». Ustozga va kattalarga 您好 deymiz, do'stimizga 你好."
        ]
      },
      tones: [
        ['妈', 'mā', 'ona', 1], ['麻', 'má', 'kanop', 2], ['马', 'mǎ', 'ot (hayvon)', 3], ['骂', 'mà', "so'kmoq", 4],
        ['八', 'bā', 'sakkiz', 1], ['爸', 'bà', 'dada', 4], ['十', 'shí', "o'n", 2], ['是', 'shì', "bo'lmoq", 4]
      ],
      listening: [
        { zh: '谢谢！', py: 'Xièxie!', q: 'Nima deyishdi?', o: ['Rahmat!', 'Kechirasiz!', 'Xayr!'], a: 0 },
        { zh: '对不起！', py: 'Duìbuqǐ!', q: 'Bunga qanday javob beramiz?', o: ['没关系！', '再见！', '你好！'], a: 0 },
        { zh: '您好！', py: 'Nín hǎo!', q: "Bu gapni kimga aytgan ma'qul?", o: ['Kichkina ukamizga', 'Yoshi katta odamga', 'Hech kimga'], a: 1 },
        { zh: '老师，再见！', py: 'Lǎoshī, zàijiàn!', q: 'Gapirayotgan odam nima qilyapti?', o: ['Salomlashyapti', "Uzr so'rayapti", 'Xayrlashyapti'], a: 2 }
      ],
      quiz: [
        { q: '«Rahmat» xitoycha qanday?', o: ['谢谢', '再见', '你好'], a: 0 },
        { q: '谢谢！ — ______！', o: ['对不起', '不客气', '你好'], a: 1 },
        { q: '老师 nima degani?', o: ['talaba', "do'st", 'ustoz'], a: 2 },
        { q: 'nǐ hǎo aslida qanday aytiladi?', o: ['nì hǎo', 'ní hǎo', 'nī hǎo'], a: 1 },
        { q: '再见 ning pinyini qaysi?', o: ['zàijiàn', 'xièxie', 'méi guānxi'], a: 0 }
      ],
      build: [
        { uz: 'Salom, ustoz!', parts: ['老师', '好', '！'] },
        { uz: 'Ustoz, sizga rahmat!', parts: ['老师', '，', '谢谢', '您', '！'] },
        { uz: 'Ustoz, xayr!', parts: ['老师', '，', '再见', '！'] }
      ],
      write: ['你', '好', '不', '见'],
      task: { text: "Ustozingiz bilan uchrashdingiz: salomlashing, rahmat ayting va xayrlashing.", lines: [0, 2, 4] }
    },
    2: {
      video: '',
      hanzi: '我叫', title: "Nǐ jiào shénme míngzi? Tanishuv", sub: "Ism, kasb va qayerdanligingiz",
      goal: "Bu darsdan keyin ismingizni aytasiz, suhbatdoshingiz ismini so'raysiz va qayerdanligingizni, talaba yoki ustoz ekaningizni aytasiz.",
      words: [
        ['我', 'wǒ', 'men'],
        ['叫', 'jiào', "ismi … bo'lmoq, atalmoq"],
        ['什么', 'shénme', 'nima, qanday'],
        ['名字', 'míngzi', 'ism'],
        ['是', 'shì', "bo'lmoq (… man, … dir)"],
        ['不', 'bù', "yo'q, … emas"],
        ['学生', 'xuésheng', "talaba, o'quvchi"],
        ['人', 'rén', 'odam'],
        ['中国', 'Zhōngguó', 'Xitoy'],
        ['乌兹别克斯坦', 'Wūzībiékèsītǎn', "O'zbekiston"],
        ['哪', 'nǎ', 'qaysi'],
        ['吗', 'ma', '…mi? (savol yuklamasi)']
      ],
      dialogue: [
        ['大明', '你好！你叫什么名字？', 'Nǐ hǎo! Nǐ jiào shénme míngzi?', 'Salom! Ismingiz nima?'],
        ['阿丽', '你好！我叫阿丽。', 'Nǐ hǎo! Wǒ jiào Ālì.', 'Salom! Mening ismim A Li.'],
        ['大明', '你是哪国人？', 'Nǐ shì nǎ guó rén?', 'Siz qaysi mamlakatdansiz?'],
        ['阿丽', '我是乌兹别克斯坦人。你是中国人吗？', 'Wǒ shì Wūzībiékèsītǎn rén. Nǐ shì Zhōngguó rén ma?', "Men o'zbekistonlikman. Siz xitoylikmisiz?"],
        ['大明', '是，我是中国人。你是老师吗？', 'Shì, wǒ shì Zhōngguó rén. Nǐ shì lǎoshī ma?', 'Ha, men xitoylikman. Siz ustozmisiz?'],
        ['阿丽', '我不是老师，我是学生。', 'Wǒ bú shì lǎoshī, wǒ shì xuésheng.', 'Men ustoz emasman, men talabaman.']
      ],
      grammar: {
        title: '是, 不是 va 吗',
        points: [
          "A 是 B — «A bu B». 我是学生。 Men talabaman. Fe'l shaxsga qarab o'zgarmaydi: 我是, 你是, 他是.",
          "Inkor uchun 是 oldiga 不 qo'yamiz: 我不是老师。 Men ustoz emasman. 不 4-ton oldida 2-ton bo'ladi: bú shì.",
          "Savol uchun gap oxiriga 吗 qo'shamiz, so'z tartibi o'zgarmaydi: 你是中国人。 → 你是中国人吗？",
          "Mamlakat nomi + 人 = o'sha yerlik odam: 中国 + 人 = 中国人 (xitoylik)."
        ]
      },
      tones: [
        ['人', 'rén', 'odam', 2], ['我', 'wǒ', 'men', 3], ['叫', 'jiào', 'atalmoq', 4], ['哪', 'nǎ', 'qaysi', 3],
        ['国', 'guó', 'mamlakat', 2], ['是', 'shì', "bo'lmoq", 4], ['中', 'zhōng', 'markaz', 1], ['他', 'tā', 'u', 1]
      ],
      listening: [
        { zh: '你叫什么名字？', py: 'Nǐ jiào shénme míngzi?', q: "Nimani so'rashdi?", o: ['Ismini', 'Yoshini', 'Kasbini'], a: 0 },
        { zh: '我不是中国人。', py: 'Wǒ bú shì Zhōngguó rén.', q: 'Bu odam xitoylikmi?', o: ['Ha', "Yo'q", 'Aytmadi'], a: 1 },
        { zh: '她是老师吗？', py: 'Tā shì lǎoshī ma?', q: 'Bu qanday gap?', o: ['Darak gap', 'Savol', 'Inkor gap'], a: 1 },
        { zh: '我是学生。', py: 'Wǒ shì xuésheng.', q: 'Bu odam kim?', o: ['Ustoz', 'Shifokor', 'Talaba'], a: 2 }
      ],
      quiz: [
        { q: '我 ______ 阿丽。 (Mening ismim A Li.)', o: ['叫', '人', '吗'], a: 0 },
        { q: '«Men ustoz emasman»:', o: ['我是老师。', '我不是老师。', '我是老师吗？'], a: 1 },
        { q: '你是学生 ______？', o: ['不', '什么', '吗'], a: 2 },
        { q: '你是 ______ 国人？ (Qaysi mamlakatdansiz?)', o: ['哪', '叫', '我'], a: 0 },
        { q: '名字 nima degani?', o: ['odam', 'ism', 'mamlakat'], a: 1 }
      ],
      build: [
        { uz: 'Ismingiz nima?', parts: ['你', '叫', '什么', '名字', '？'] },
        { uz: 'Men xitoylik emasman.', parts: ['我', '不', '是', '中国', '人', '。'] },
        { uz: 'Siz talabamisiz?', parts: ['你', '是', '学生', '吗', '？'] }
      ],
      write: ['我', '人', '中', '国'],
      task: { text: "O'zingizni tanishtiring: salomlashing, ismingizni, qayerdanligingizni va kim ekaningizni ayting.", lines: [1, 3, 5] }
    },
    3: {
      video: '',
      hanzi: '我家', title: 'Raqamlar va oilam', sub: "1 dan 10 gacha, yosh, oila a'zolari",
      goal: "Bu darsdan keyin 1 dan 10 gacha sanaysiz, yoshingizni va oilangizda necha kishi borligini aytasiz.",
      words: [
        ['一', 'yī', 'bir'], ['二', 'èr', 'ikki'], ['三', 'sān', 'uch'], ['四', 'sì', "to'rt"], ['五', 'wǔ', 'besh'],
        ['六', 'liù', 'olti'], ['七', 'qī', 'yetti'], ['八', 'bā', 'sakkiz'], ['九', 'jiǔ', "to'qqiz"], ['十', 'shí', "o'n"],
        ['家', 'jiā', 'oila, uy'], ['爸爸', 'bàba', 'dada'], ['妈妈', 'māma', 'oyi'],
        ['有', 'yǒu', "bor, ega bo'lmoq"], ['几', 'jǐ', "nechta (10 gacha)"], ['岁', 'suì', 'yosh']
      ],
      dialogue: [
        ['王老师', '你家有几口人？', 'Nǐ jiā yǒu jǐ kǒu rén?', 'Oilangizda necha kishi bor?'],
        ['李老师', '我家有四口人。', 'Wǒ jiā yǒu sì kǒu rén.', "Oilamizda to'rt kishi bor."],
        ['王老师', '你有孩子吗？', 'Nǐ yǒu háizi ma?', 'Farzandingiz bormi?'],
        ['李老师', '有，我有一个女儿。', 'Yǒu, wǒ yǒu yí ge nǚ’ér.', 'Ha, bitta qizim bor.'],
        ['王老师', '她几岁？', 'Tā jǐ suì?', 'U necha yoshda?'],
        ['李老师', '她八岁。', 'Tā bā suì.', 'U sakkiz yoshda.']
      ],
      grammar: {
        title: "有, 没有 va sanoq so'zlari",
        points: [
          "有 — «bor». 我有一个女儿。 Bitta qizim bor.",
          "有 ning inkori har doim 没有 (méiyǒu), hech qachon 不有 emas: 我没有孩子。 Farzandim yo'q.",
          "Son bilan ot orasida sanoq so'zi turadi. Eng ko'p ishlatiladigani 个 (ge): 一个学生. Oila a'zolari sanalganda 口 (kǒu): 四口人.",
          "Yosh aytilganda 是 kerak emas: 她八岁。 10 yoshgacha bo'lgan bolalardan 几岁？ deb so'raymiz, kattalardan 多大？ (duō dà).",
          "11 dan 99 gacha juda oson: 十一 (11), 二十 (20), 二十三 (23)."
        ]
      },
      tones: [
        ['一', 'yī', 'bir', 1], ['三', 'sān', 'uch', 1], ['十', 'shí', "o'n", 2], ['五', 'wǔ', 'besh', 3],
        ['九', 'jiǔ', "to'qqiz", 3], ['四', 'sì', "to'rt", 4], ['六', 'liù', 'olti', 4], ['有', 'yǒu', 'bor', 3]
      ],
      listening: [
        { zh: '我家有五口人。', py: 'Wǒ jiā yǒu wǔ kǒu rén.', q: 'Oilada necha kishi bor?', o: ['3', '5', '9'], a: 1 },
        { zh: '他七岁。', py: 'Tā qī suì.', q: 'Bola necha yoshda?', o: ['1', '7', '10'], a: 1 },
        { zh: '我没有孩子。', py: 'Wǒ méiyǒu háizi.', q: 'Bu odamning farzandi bormi?', o: ["Yo'q", 'Bitta bor', 'Ikkita bor'], a: 0 },
        { zh: '二十三', py: 'èrshísān', q: 'Qaysi raqam?', o: ['13', '32', '23'], a: 2 }
      ],
      quiz: [
        { q: '六 qaysi raqam?', o: ['6', '8', '4'], a: 0 },
        { q: '我家 ______ 四口人。', o: ['是', '有', '叫'], a: 1 },
        { q: '«Farzandim yo\'q»:', o: ['我不有孩子。', '我不是孩子。', '我没有孩子。'], a: 2 },
        { q: '一 ______ 学生', o: ['个', '岁', '家'], a: 0 },
        { q: '15 xitoycha qanday?', o: ['五十', '十五', '一五'], a: 1 }
      ],
      build: [
        { uz: 'Oilangizda necha kishi bor?', parts: ['你家', '有', '几', '口', '人', '？'] },
        { uz: 'Bitta qizim bor.', parts: ['我', '有', '一', '个', '女儿', '。'] },
        { uz: 'U sakkiz yoshda.', parts: ['她', '八', '岁', '。'] }
      ],
      write: ['三', '四', '五', '家'],
      task: { text: "Oilangiz haqida gapiring: necha kishi, farzandingiz yoki ukangiz bormi, u necha yoshda.", lines: [1, 3, 5] }
    }
  };

  // Every audio clip of the course: [id, text to say].
  function clips() {
    const out = [];
    Object.keys(LESSONS).forEach(n => {
      const L = LESSONS[n];
      L.words.forEach((w, i) => out.push([n + 'w' + i, w[0], w[1]]));
      L.dialogue.forEach((d, i) => out.push([n + 'd' + i, d[1], d[2], L.dialogue[0][0] === d[0] ? 'a' : 'b']));
      L.listening.forEach((s, i) => out.push([n + 's' + i, s.zh, s.py]));
      L.tones.forEach((t, i) => out.push([n + 't' + i, t[0], t[1]]));
    });
    return out;
  }

  const api = { LESSONS, FREE: [1, 2, 3], clips };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Hsk1Course = api;
})(typeof window !== 'undefined' ? window : globalThis);
