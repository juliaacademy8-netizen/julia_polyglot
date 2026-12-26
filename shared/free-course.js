/* Free starter course for Instagram followers ("Bepul start"): 4 short A1 lessons + a mini test.
 * People sign up themselves on /bepul; they go into the free group and see ONLY this course.
 * Original material (no coursebook text). Explanations in Uzbek, English kept very simple.
 * seed() creates/refreshes the free group, the course, its weeks, tasks and games (matched by key/title). */
(function (root) {
  'use strict';
  const GROUP = { id: 'g_free', name: 'Bepul kurs', faculty: 'Bepul start — ochiq ro‘yxatdan o‘tish', free: true };
  const COURSE = {
    key: 'free-start',
    name: 'Bepul start: Ingliz tili noldan',
    level: 'A1',
    weeks: 5,
    status: 'active',
    free: true,
    description: '5 ta bepul dars: tanishuv, raqamlar, oila, ovqat buyurtma qilish va mini test. Har darsda so‘zlar (ovozi bilan), qoida, tinglash, o‘qish, test va o‘yinlar.',
    weights: { attendance: 0, participation: 0, daily: 40, homework: 0, quiz: 60, worksheet: 0, midterm: 0, practice: 0, final: 0 }
  };

  const mcq = (q, options, answer) => ({ type: 'mcq', q, options, answer, points: 1 });
  const tf = (q, answer) => ({ type: 'tf', q, options: ['True', 'False'], answer, points: 1 });

  const WEEKS = [
    {
      n: 1, title: 'Hello! Tanishuv', grammar: 'I am / you are / he is / she is',
      vocabulary: ['hello — salom', 'hi — salom (do‘stlarga)', 'good morning — xayrli tong', 'good afternoon — xayrli kun', 'good evening — xayrli kech', 'goodbye — xayr', 'name — ism', 'Nice to meet you — Tanishganimdan xursandman', 'How are you? — Qalaysiz?', 'I’m fine, thanks — Yaxshi, rahmat', 'Where are you from? — Qayerdansiz?', 'student — talaba', 'teacher — o‘qituvchi', 'friend — do‘st'],
      objectives: ['Salomlashish va xayrlashish', 'O‘zingizni tanishtirish: ism, shahar, kasb', 'to be (am / is / are) ni to‘g‘ri ishlatish'],
      grammarNotes: 'to be = «bo‘lmoq». Inglizchada gapda fe’l albatta bo‘ladi:\n' +
        '• I am (I’m) — men … man: I’m Aziz. I’m a student.\n' +
        '• You are (you’re) — siz … siz: You’re my friend.\n' +
        '• He is (he’s) — u (erkak): He’s from Samarkand.\n' +
        '• She is (she’s) — u (ayol): She’s a teacher.\n' +
        '• We are / They are — biz / ular.\n\n' +
        'Savol: so‘z o‘rnini almashtiramiz — Are you a student? — Yes, I am. / No, I’m not.\n' +
        '‼ «I student» — XATO. To‘g‘ri: I am a student.',
      listening: {
        script: 'Hello! My name is Kamola. What is your name? Hi, Kamola! I am Timur. Nice to meet you. Nice to meet you too. Where are you from, Timur? I am from Bukhara. And you? I am from Tashkent. I am a student. Me too! I am a student too.',
        questions: [{ q: 'Who is from Bukhara?', answer: 'Timur' }, { q: 'Where is Kamola from?', answer: 'Tashkent' }, { q: 'Are they students?', answer: 'Yes, they are.' }]
      },
      reading: {
        title: 'Hi, I’m Dilnoza',
        text: 'Hi! I’m Dilnoza. I’m from Namangan, but now I live in Tashkent. I’m a student. My best friend is Sevara. She’s from Fergana. She’s a student too. Our teacher is Mr Brown. He’s from London. He’s very kind.',
        questions: [{ q: 'Where is Dilnoza from?', answer: 'Namangan' }, { q: 'Who is Sevara?', answer: 'Her best friend' }]
      },
      speaking: ['O‘zingizni 3 gapda tanishtiring: My name is … . I’m from … . I’m a student / I’m a … .', 'Do‘stingizni tanishtiring: This is … . He’s / She’s from … .'],
      homework: 'Daftaringizga o‘zingiz haqingizda 4 ta gap yozing (ism, shahar, kasb, do‘stingiz). Keyin ovoz chiqarib o‘qing.',
      tasks: [
        { title: 'Dars 1 · Test: Hello!', category: 'quiz', instructions: 'To‘g‘ri javobni tanlang. Topshirgach natijani darhol ko‘rasiz.', questions: [
          mcq('I ___ a student.', ['is', 'am', 'are', 'be'], 'am'),
          mcq('She ___ from Bukhara.', ['am', 'are', 'is', 'be'], 'is'),
          mcq('___ you a teacher?', ['Is', 'Am', 'Are', 'Do'], 'Are'),
          mcq('Ertalab salomlashamiz: ___', ['Good evening', 'Good morning', 'Goodbye', 'Good night'], 'Good morning'),
          mcq('— How are you? — ___', ['I’m fine, thanks.', 'I’m Aziz.', 'I’m from Tashkent.', 'Goodbye.'], 'I’m fine, thanks.'),
          mcq('«Tanishganimdan xursandman» inglizchasi:', ['Nice to meet you.', 'How are you?', 'See you.', 'Thank you.'], 'Nice to meet you.'),
          mcq('He ___ my friend.', ['are', 'is', 'am', 'be'], 'is'),
          mcq('— Are you from Samarkand? — Yes, I ___.', ['is', 'are', 'am', 'do'], 'am')
        ] },
        { title: 'Dars 1 · O‘qish: Hi, I’m Dilnoza', category: 'daily', instructions: 'Matnni o‘qing (yoki «Ovoz chiqarib o‘qish» tugmasini bosib tinglang). Gap to‘g‘ri bo‘lsa True, noto‘g‘ri bo‘lsa False.',
          passage: 'Hi! I’m Dilnoza. I’m from Namangan, but now I live in Tashkent. I’m a student. My best friend is Sevara. She’s from Fergana. She’s a student too. Our teacher is Mr Brown. He’s from London. He’s very kind.',
          questions: [tf('Dilnoza is from Tashkent.', 'False'), tf('Dilnoza is a student.', 'True'), tf('Sevara is from Fergana.', 'True'), tf('Mr Brown is a student.', 'False'), mcq('Where is Mr Brown from?', ['Namangan', 'London', 'Fergana', 'Tashkent'], 'London')] }
      ],
      games: [
        { key: 'free-1-words', type: 'matching', title: 'Dars 1: So‘zlar EN–UZ', perPlay: 8 },
        { key: 'free-1-spell', type: 'spelling', title: 'Dars 1: Tinglang va yozing', perPlay: 6, items: [{ q: 'hello', a: 'salom' }, { q: 'name', a: 'ism' }, { q: 'student', a: 'talaba' }, { q: 'teacher', a: 'o‘qituvchi' }, { q: 'friend', a: 'do‘st' }, { q: 'goodbye', a: 'xayr' }, { q: 'morning', a: 'ertalab' }, { q: 'evening', a: 'kechqurun' }] },
        { key: 'free-1-sentences', type: 'sentence', title: 'Dars 1: Gap tuzing', perPlay: 5, items: [{ q: 'My name is Timur.' }, { q: 'I am from Tashkent.' }, { q: 'Nice to meet you.' }, { q: 'Are you a student?' }, { q: 'She is my best friend.' }, { q: 'Where are you from?' }] }
      ]
    },
    {
      n: 2, title: 'Numbers: yosh va telefon raqami', grammar: 'How old…? / What’s your phone number? · numbers 0–20',
      vocabulary: ['zero — nol', 'one — bir', 'two — ikki', 'three — uch', 'four — to‘rt', 'five — besh', 'six — olti', 'seven — yetti', 'eight — sakkiz', 'nine — to‘qqiz', 'ten — o‘n', 'eleven — o‘n bir', 'twelve — o‘n ikki', 'thirteen — o‘n uch', 'fifteen — o‘n besh', 'twenty — yigirma', 'How old are you? — Necha yoshdasiz?', 'phone number — telefon raqami'],
      objectives: ['0 dan 20 gacha sanash', 'Yoshni aytish va so‘rash', 'Telefon raqamini aytish'],
      grammarNotes: 'Yosh: How old are you? — I’m 19 (nineteen). / I’m 19 years old.\n' +
        '‼ «I have 19 years» — XATO (rus tilidan ko‘chirma). To‘g‘ri: I’m 19.\n' +
        'How old is he? — He’s 20. How old is your sister? — She’s 15.\n\n' +
        '13–19: son + teen → thirteen, fourteen, fifteen, sixteen, seventeen, eighteen, nineteen.\n' +
        '‼ thirteen (13) va thirty (30) ni adashtirmang: 13 da urg‘u oxirida — thir-TEEN.\n\n' +
        'Telefon: What’s your phone number? — It’s 90 123 45 67 (nine-zero, one-two-three, four-five, six-seven). 0 ni «zero» yoki «oh» deyish mumkin.',
      listening: {
        script: 'Hi, Jasur! How old are you? I am eighteen. And you? I am twenty. What is your phone number? It is nine zero, five five five, one two, three four. Thank you!',
        questions: [{ q: 'How old is Jasur?', answer: '18' }, { q: 'What is Jasur’s phone number?', answer: '90 555 12 34' }]
      },
      reading: {
        title: 'Bekzod',
        text: 'This is Bekzod. He’s twenty years old. He’s a student in Tashkent. His sister Lola is fifteen. His little brother is eleven. Their grandmother is seventy! Bekzod’s phone number is 99 555 18 20.',
        questions: [{ q: 'How old is Lola?', answer: '15' }, { q: 'How old is Bekzod?', answer: '20' }]
      },
      speaking: ['Yoshingizni ayting: I’m … years old.', 'Telefon raqamingizni inglizcha ayting (bir xil raqamni do‘stingizga aytib, u yozib olsin).', 'Oilangizdagi 3 kishining yoshini ayting: My mother is … .'],
      homework: '1 dan 20 gacha inglizcha yozing va ovoz chiqarib o‘qing. Keyin 3 ta yaqiningizning yoshini gap qilib yozing.',
      tasks: [
        { title: 'Dars 2 · Test: Numbers', category: 'quiz', instructions: 'To‘g‘ri javobni tanlang.', questions: [
          mcq('7 = ___', ['eleven', 'seven', 'six', 'seventy'], 'seven'),
          mcq('12 = ___', ['twenty', 'two', 'twelve', 'eleven'], 'twelve'),
          mcq('15 = ___', ['fifty', 'fiveteen', 'five', 'fifteen'], 'fifteen'),
          mcq('— How old are you? — ___', ['I have 19 years.', 'I’m 19.', 'My 19.', 'I’m 19 old years.'], 'I’m 19.'),
          mcq('___ old is your brother?', ['What', 'Where', 'How', 'Who'], 'How'),
          mcq('13 = ___', ['thirty', 'threeteen', 'three', 'thirteen'], 'thirteen'),
          mcq('He ___ twenty years old.', ['are', 'has', 'is', 'am'], 'is'),
          mcq('«Telefon raqamingiz qanday?» inglizchasi:', ['How old are you?', 'What’s your phone number?', 'Where are you from?', 'What’s your name?'], 'What’s your phone number?')
        ] },
        { title: 'Dars 2 · O‘qish: Bekzod', category: 'daily', instructions: 'Matnni o‘qing va savollarga javob bering.',
          passage: 'This is Bekzod. He’s twenty years old. He’s a student in Tashkent. His sister Lola is fifteen. His little brother is eleven. Their grandmother is seventy! Bekzod’s phone number is 99 555 18 20.',
          questions: [tf('Bekzod is twenty.', 'True'), tf('Lola is eleven.', 'False'), tf('Bekzod is a teacher.', 'False'), mcq('How old is their grandmother?', ['17', '70', '7', '27'], '70'), mcq('Bekzod’s phone number is …', ['99 555 18 20', '90 555 18 20', '99 555 80 20', '99 515 18 20'], '99 555 18 20')] }
      ],
      games: [
        { key: 'free-2-words', type: 'matching', title: 'Dars 2: Raqamlar EN–UZ', perPlay: 8 },
        { key: 'free-2-spell', type: 'spelling', title: 'Dars 2: Raqamni eshiting va yozing', perPlay: 8, items: [{ q: 'three', a: '3' }, { q: 'five', a: '5' }, { q: 'eight', a: '8' }, { q: 'ten', a: '10' }, { q: 'eleven', a: '11' }, { q: 'twelve', a: '12' }, { q: 'fifteen', a: '15' }, { q: 'twenty', a: '20' }, { q: 'four', a: '4' }, { q: 'nine', a: '9' }] },
        { key: 'free-2-sentences', type: 'sentence', title: 'Dars 2: Gap tuzing', perPlay: 5, items: [{ q: 'How old are you?' }, { q: 'I am nineteen years old.' }, { q: 'What is your phone number?' }, { q: 'My sister is fifteen.' }, { q: 'How old is your brother?' }, { q: 'He is twenty years old.' }] }
      ]
    },
    {
      n: 3, title: 'My family — Mening oilam', grammar: 'my / your / his / her / our / their · This is…',
      vocabulary: ['family — oila', 'mother — ona', 'father — ota', 'parents — ota-ona', 'brother — aka / uka', 'sister — opa / singil', 'grandmother — buvi', 'grandfather — bobo', 'son — o‘g‘il', 'daughter — qiz (farzand)', 'husband — er', 'wife — xotin, rafiqa', 'aunt — xola / amma', 'uncle — tog‘a / amaki', 'cousin — xolavachcha / amakivachcha', 'married — turmush qurgan'],
      objectives: ['Oila a’zolarini nomlash', 'my / your / his / her ni to‘g‘ri ishlatish', 'Oilangizni tanishtirish'],
      grammarNotes: 'Egalik so‘zlari (kimning?):\n' +
        '• I → my (mening): This is my mother.\n' +
        '• you → your (sizning): What’s your name?\n' +
        '• he → his (uning — erkak): Aziz is my friend. His sister is a doctor.\n' +
        '• she → her (uning — ayol): Malika is a student. Her brother is ten.\n' +
        '• we → our (bizning), they → their (ularning).\n\n' +
        '‼ O‘zbekchada «uning» bitta, inglizchada ikkita: his (erkak haqida) va her (ayol haqida).\n' +
        'This is my brother. (bitta) — These are my parents. (ko‘p)',
      listening: {
        script: 'This is a photo of my family. This is my father. His name is Anvar. He is a driver. This is my mother. Her name is Nodira. She is a nurse. These are my two brothers. They are students. And this is our cat!',
        questions: [{ q: 'What is the father’s name?', answer: 'Anvar' }, { q: 'What is the mother’s job?', answer: 'a nurse' }]
      },
      reading: {
        title: 'Akmal’s family',
        text: 'My name is Akmal. This is my family. My father is Rustam. He’s a doctor. My mother is Gulnora. She’s a teacher. I have one sister and one brother. My sister’s name is Madina. She’s twenty-two and she’s married. Her husband is Sherzod. My brother is twelve. His name is Bobur. He loves football.',
        questions: [{ q: 'Who is Rustam?', answer: 'Akmal’s father' }, { q: 'Who is Sherzod?', answer: 'Madina’s husband' }]
      },
      speaking: ['Oilangiz rasmini oling va 5 gap bilan tanishtiring: This is my … . His / Her name is … . He’s / She’s … years old.'],
      homework: '«My family» mavzusida 5–6 gap yozing. Har gapda kamida bitta yangi so‘z bo‘lsin.',
      tasks: [
        { title: 'Dars 3 · Test: My family', category: 'quiz', instructions: 'To‘g‘ri javobni tanlang.', questions: [
          mcq('This is ___ mother. (men)', ['I', 'my', 'me', 'mine'], 'my'),
          mcq('Aziz is my friend. ___ sister is a doctor.', ['Her', 'His', 'Your', 'My'], 'His'),
          mcq('Malika is a student. ___ brother is ten.', ['His', 'Her', 'She', 'Our'], 'Her'),
          mcq('My father’s mother is my ___.', ['aunt', 'sister', 'grandmother', 'daughter'], 'grandmother'),
          mcq('My mother and my father are my ___.', ['parents', 'cousins', 'brothers', 'uncles'], 'parents'),
          mcq('My mother’s brother is my ___.', ['cousin', 'uncle', 'son', 'grandfather'], 'uncle'),
          mcq('— What’s ___ name? — My name is Lola.', ['you', 'your', 'her', 'his'], 'your'),
          mcq('We love ___ family.', ['our', 'we', 'us', 'their'], 'our')
        ] },
        { title: 'Dars 3 · O‘qish: Akmal’s family', category: 'daily', instructions: 'Matnni o‘qing. True yoki False?',
          passage: 'My name is Akmal. This is my family. My father is Rustam. He’s a doctor. My mother is Gulnora. She’s a teacher. I have one sister and one brother. My sister’s name is Madina. She’s twenty-two and she’s married. Her husband is Sherzod. My brother is twelve. His name is Bobur. He loves football.',
          questions: [tf('Akmal’s father is a teacher.', 'False'), tf('Gulnora is Akmal’s mother.', 'True'), tf('Madina is married.', 'True'), tf('Sherzod is Akmal’s brother.', 'False'), mcq('How old is Bobur?', ['22', '20', '12', '2'], '12')] }
      ],
      games: [
        { key: 'free-3-words', type: 'matching', title: 'Dars 3: Oila so‘zlari EN–UZ', perPlay: 8 },
        { key: 'free-3-spell', type: 'spelling', title: 'Dars 3: Tinglang va yozing', perPlay: 8, items: [{ q: 'mother', a: 'ona' }, { q: 'father', a: 'ota' }, { q: 'brother', a: 'aka / uka' }, { q: 'sister', a: 'opa / singil' }, { q: 'family', a: 'oila' }, { q: 'parents', a: 'ota-ona' }, { q: 'daughter', a: 'qiz (farzand)' }, { q: 'uncle', a: 'tog‘a / amaki' }, { q: 'cousin', a: 'xolavachcha' }] },
        { key: 'free-3-sentences', type: 'sentence', title: 'Dars 3: Gap tuzing', perPlay: 5, items: [{ q: 'This is my mother.' }, { q: 'His name is Anvar.' }, { q: 'Her brother is ten.' }, { q: 'These are my parents.' }, { q: 'My sister is married.' }, { q: 'We love our family.' }] }
      ]
    },
    {
      n: 4, title: 'Food and drinks — Kafeda buyurtma', grammar: 'Can I have…, please? / I’d like… · a / an / some',
      vocabulary: ['water — suv', 'tea — choy', 'coffee — qahva', 'juice — sharbat', 'bread — non', 'soup — sho‘rva', 'salad — salat', 'chicken — tovuq', 'rice — guruch', 'cake — tort', 'ice cream — muzqaymoq', 'menu — menyu', 'the bill — hisob (to‘lov qog‘ozi)', 'please — iltimos', 'thank you — rahmat', 'How much is it? — Bu qancha turadi?', 'I’d like… — Men … xohlardim'],
      objectives: ['Ovqat va ichimliklarni nomlash', 'Kafeda xushmuomala buyurtma berish', 'Narxni so‘rash va hisobni so‘rash'],
      grammarNotes: 'Kafeda xushmuomala so‘rash:\n' +
        '• Can I have a tea, please? — Bitta choy bera olasizmi?\n' +
        '• I’d like (= I would like) a salad, please. — Men salat xohlardim.\n' +
        '• How much is it? — Qancha turadi? — It’s 25,000 sum.\n' +
        '• Can I have the bill, please? — Hisobni bera olasizmi?\n\n' +
        'a / an: undosh tovush oldidan a (a cake, a salad), unli tovush oldidan an (an apple, an ice cream).\n' +
        'some: sanalmaydigan narsalar bilan — some water, some bread, some rice.\n' +
        '‼ «Give me tea!» — qo‘pol eshitiladi. «Can I have…, please?» deng.',
      listening: {
        script: 'Hello! Can I help you? Yes, please. Can I have a chicken salad and a cup of tea, please? Of course. Anything else? I would like some ice cream too. How much is it? It is forty thousand sum. Here you are. Thank you!',
        questions: [{ q: 'What drink does the customer want?', answer: 'tea' }, { q: 'How much is it?', answer: '40,000 sum' }]
      },
      reading: {
        title: 'Café Sunny — Menu',
        text: 'CAFÉ SUNNY — MENU. Tomato soup — 18,000 sum. Chicken salad — 25,000 sum. Rice with chicken — 35,000 sum. Chocolate cake — 20,000 sum. Ice cream — 12,000 sum. Tea — 5,000 sum. Coffee — 15,000 sum. Orange juice — 14,000 sum. Water — 4,000 sum.',
        questions: [{ q: 'How much is the coffee?', answer: '15,000 sum' }, { q: 'What is the cheapest drink?', answer: 'water' }]
      },
      speaking: ['Do‘stingiz bilan kafe dialogini o‘ynang: biri ofitsiant, biri mijoz. Buyurtma bering, narxni so‘rang, hisobni so‘rang.', 'Sevimli taomingizni ayting: My favourite food is … .'],
      homework: 'O‘zingiz uchun kichik menyu yozing (5 ta taom + narx) va 4 qatorli kafe dialogini yozing.',
      tasks: [
        { title: 'Dars 4 · Test: Food and drinks', category: 'quiz', instructions: 'To‘g‘ri javobni tanlang.', questions: [
          mcq('___ I have a tea, please?', ['Do', 'Can', 'Am', 'Is'], 'Can'),
          mcq('I’d like ___ ice cream, please.', ['a', 'an', 'two', 'the a'], 'an'),
          mcq('Kafeda eng xushmuomala gap:', ['Give me coffee!', 'Coffee now.', 'Can I have a coffee, please?', 'I want coffee, go.'], 'Can I have a coffee, please?'),
          mcq('Narxni so‘raymiz: ___', ['How old is it?', 'How much is it?', 'Where is it?', 'What’s your name?'], 'How much is it?'),
          mcq('Ovqatdan keyin to‘lash uchun: Can I have ___, please?', ['the menu', 'the bill', 'the water', 'the salad'], 'the bill'),
          mcq('«Sharbat» inglizchasi:', ['juice', 'soup', 'bread', 'rice'], 'juice'),
          mcq('Can I have some ___, please?', ['water', 'a cake', 'an apple', 'salads'], 'water'),
          mcq('— Here you are. — ___', ['Goodbye!', 'Thank you!', 'How old are you?', 'I’m fine.'], 'Thank you!')
        ] },
        { title: 'Dars 4 · O‘qish: Café Sunny menyusi', category: 'daily', instructions: 'Menyuni o‘qing va savollarga javob bering.',
          passage: 'CAFÉ SUNNY — MENU\nTomato soup — 18,000 sum\nChicken salad — 25,000 sum\nRice with chicken — 35,000 sum\nChocolate cake — 20,000 sum\nIce cream — 12,000 sum\nTea — 5,000 sum\nCoffee — 15,000 sum\nOrange juice — 14,000 sum\nWater — 4,000 sum',
          questions: [mcq('How much is the coffee?', ['5,000 sum', '14,000 sum', '15,000 sum', '50,000 sum'], '15,000 sum'), mcq('Which is the cheapest drink?', ['tea', 'water', 'coffee', 'orange juice'], 'water'), tf('Chocolate cake is 20,000 sum.', 'True'), tf('There is pizza on the menu.', 'False'), mcq('A chicken salad and a tea = ___', ['30,000 sum', '25,000 sum', '40,000 sum', '20,000 sum'], '30,000 sum')] }
      ],
      games: [
        { key: 'free-4-words', type: 'matching', title: 'Dars 4: Ovqat so‘zlari EN–UZ', perPlay: 8 },
        { key: 'free-4-spell', type: 'spelling', title: 'Dars 4: Tinglang va yozing', perPlay: 8, items: [{ q: 'water', a: 'suv' }, { q: 'tea', a: 'choy' }, { q: 'coffee', a: 'qahva' }, { q: 'juice', a: 'sharbat' }, { q: 'bread', a: 'non' }, { q: 'soup', a: 'sho‘rva' }, { q: 'chicken', a: 'tovuq' }, { q: 'cake', a: 'tort' }, { q: 'menu', a: 'menyu' }] },
        { key: 'free-4-sentences', type: 'sentence', title: 'Dars 4: Gap tuzing', perPlay: 5, items: [{ q: 'Can I have a tea, please?' }, { q: 'I would like a chicken salad.' }, { q: 'How much is it?' }, { q: 'Can I have the bill, please?' }, { q: 'I would like some water.' }, { q: 'My favourite food is soup.' }] }
      ]
    },
    {
      n: 5, title: 'Mini test — Natijangizni biling!', grammar: 'Darslar 1–4 takrorlash',
      vocabulary: [],
      objectives: ['1–4-darslarni takrorlash', 'Mini testni topshirib, natijangizni ko‘rish', 'Keyingi qadamni tanlash: to‘liq kurs'],
      grammarNotes: 'Mini testda 15 ta savol bor: to be, raqamlar, oila, egalik so‘zlari va kafe iboralari. Topshirgach balingiz va to‘g‘ri javoblar darhol chiqadi. Xohlasangiz, qayta yechishingiz mumkin.\n\n' +
        'Natija 12–15: zo‘r! To‘liq A1 kursga tayyorsiz.\nNatija 8–11: yaxshi! Yana bir marta darslarni takrorlang.\nNatija 0–7: hech qisi yo‘q — o‘yinlarni o‘ynab, qayta urinib ko‘ring.',
      speaking: ['O‘zingiz haqingizda 1 daqiqa gapiring: ism, yosh, shahar, oila, sevimli taom.'],
      homework: '«About me» — 1 daqiqalik video yozib oling va Julia ustozga Instagram direktda yuboring!',
      tasks: [
        { title: 'Mini test · Darslar 1–4', category: 'quiz', practice: true, instructions: '15 ta savol. Topshirgach natijangizni ko‘rasiz; xohlasangiz qayta yechishingiz mumkin.', questions: [
          mcq('My name ___ Sardor.', ['am', 'are', 'is', 'be'], 'is'),
          mcq('— Where are you from? — ___', ['I’m 20.', 'I’m from Andijan.', 'I’m fine.', 'My name is Ali.'], 'I’m from Andijan.'),
          mcq('They ___ my friends.', ['is', 'am', 'are', 'be'], 'are'),
          mcq('Kechqurun salomlashamiz: ___', ['Good morning', 'Good evening', 'Good afternoon', 'Goodbye'], 'Good evening'),
          mcq('18 = ___', ['eighty', 'eighteen', 'eight', 'eighteeen'], 'eighteen'),
          mcq('20 = ___', ['twelve', 'twenty', 'two', 'thirty'], 'twenty'),
          mcq('— How old is your sister? — ___', ['She has 16 years.', 'She’s 16.', 'Her 16.', 'She 16 old.'], 'She’s 16.'),
          mcq('Lola is my friend. ___ father is a doctor.', ['His', 'Her', 'She', 'My'], 'Her'),
          mcq('Tom is my cousin. ___ mother is my aunt.', ['Her', 'His', 'Our', 'Their'], 'His'),
          mcq('My father’s father is my ___.', ['uncle', 'grandfather', 'brother', 'son'], 'grandfather'),
          mcq('My parents have a son and a ___.', ['daughter', 'husband', 'uncle', 'wife'], 'daughter'),
          mcq('I’d like ___ cake, please.', ['an', 'a', 'some a', 'two a'], 'a'),
          mcq('___ I have the bill, please?', ['Do', 'Can', 'Is', 'Am'], 'Can'),
          mcq('— How much is it? — ___', ['It’s 12,000 sum.', 'It’s my tea.', 'I’m 12.', 'Yes, please.'], 'It’s 12,000 sum.'),
          mcq('«Muzqaymoq» inglizchasi:', ['ice cream', 'juice', 'cake', 'bread'], 'ice cream')
        ] }
      ],
      games: []
    }
  ];

  // Extra practice (original sentences): used by the "Tezkor grammatika" games and by battles (shared/free-battle.js).
  const gap = (q, a, ...wrong) => ({ q, a, options: [a].concat(wrong) });
  const BANK = {
    1: [gap('I ___ from Andijan.', 'am', 'is', 'are'), gap('She ___ my teacher.', 'is', 'am', 'are'), gap('You ___ my best friend.', 'are', 'is', 'am'), gap('We ___ students.', 'are', 'is', 'am'), gap('He ___ from London.', 'is', 'are', 'am'), gap('___ she a student?', 'Is', 'Are', 'Am'), gap('Where ___ you from?', 'are', 'is', 'am'), gap('They ___ from Bukhara.', 'are', 'is', 'am'), gap('No, I’m ___ a teacher.', 'not', 'no', 'don’t'), gap('Nice to ___ you.', 'meet', 'name', 'from')],
    2: [gap('How ___ are you? — I’m 18.', 'old', 'years', 'many'), gap('She ___ fifteen years old.', 'is', 'has', 'are'), gap('ten + two = ___', 'twelve', 'twenty', 'eleven'), gap('six + seven = ___', 'thirteen', 'thirty', 'fifteen'), gap('twenty − five = ___', 'fifteen', 'fifty', 'five'), gap('What’s your phone ___?', 'number', 'old', 'name'), gap('nine + nine = ___', 'eighteen', 'eighty', 'eight'), gap('I’m twenty ___ old.', 'years', 'year', 'number'), gap('How old ___ your parents?', 'are', 'is', 'have'), gap('three, four, ___, six', 'five', 'seven', 'two')],
    3: [gap('Sardor is a driver. ___ car is new.', 'His', 'Her', 'He'), gap('Nigora is a doctor. ___ son is five.', 'Her', 'His', 'She'), gap('I love ___ family.', 'my', 'me', 'I'), gap('We are brothers. This is ___ father.', 'our', 'we', 'his'), gap('They have a cat. ___ cat is white.', 'Their', 'They', 'Our'), gap('___ are my parents.', 'These', 'This', 'He'), gap('___ is my sister.', 'This', 'These', 'They'), gap('My father’s sister is my ___.', 'aunt', 'uncle', 'cousin'), gap('My uncle’s son is my ___.', 'cousin', 'brother', 'aunt'), gap('What’s ___ name? — She’s Lola.', 'her', 'his', 'she')],
    4: [gap('Can I ___ a coffee, please?', 'have', 'am', 'is'), gap('I’d ___ a salad, please.', 'like', 'have to', 'can'), gap('Can I have ___ apple, please?', 'an', 'a', 'two'), gap('Can I have ___ water, please?', 'some', 'a', 'an'), gap('How ___ is the soup?', 'much', 'old', 'many years'), gap('Can we have the ___, please? We want to pay.', 'bill', 'menu', 'bread'), gap('I’d like ___ cup of tea.', 'a', 'an', 'some a'), gap('Here you are. — ___ you!', 'Thank', 'Please', 'Hello'), gap('Can I see the ___? I’m hungry.', 'menu', 'juice', 'bill'), gap('It ___ 20,000 sum.', 'is', 'are', 'has')]
  };
  WEEKS.forEach(w => {
    w.bank = BANK[w.n] || [1, 2, 3, 4].flatMap(n => BANK[n]);
    const pairs = (w.vocabulary.length ? [w] : WEEKS.filter(x => x.n < w.n)).flatMap(x => x.vocabulary).map(v => { const p = v.split(' — '); return { q: p[0], a: p[1] || '' }; });
    const name = w.vocabulary.length ? 'Dars ' + w.n : 'Final';
    w.games.push(
      { key: 'free-' + w.n + '-rain', type: 'rain', title: name + ': So‘z yomg‘iri', perPlay: 15, items: pairs },
      { key: 'free-' + w.n + '-swipe', type: 'swipe', title: name + ': Ha yoki yo‘q?', perPlay: 14, items: pairs },
      { key: 'free-' + w.n + '-quick', type: 'grammar', title: name + ': Tezkor grammatika', perPlay: 10, items: w.bank });
  });

  // Matching games use the lesson's vocabulary ("word — tarjima").
  WEEKS.forEach(w => w.games.forEach(g => {
    if (g.type === 'matching' && !g.items) g.items = w.vocabulary.map(v => { const p = v.split(' — '); return { q: p[0], a: p[1] || '' }; });
    g.items = g.items.map(i => Object.assign({ q: i.q, a: i.a || '' }, i.options ? { options: i.options } : {}));
  }));

  async function seed(api, ctx) {
    const all = (c) => ctx.store.all(c);
    let group = ctx.store.get('groups', GROUP.id);
    if (!group) { group = Object.assign({ createdAt: ctx.now() }, GROUP); await ctx.store.put('groups', group); }
    else if (!group.free) { group = Object.assign({}, group, { free: true }); await ctx.store.put('groups', group); }
    const old = all('courses').find(c => c.key === COURSE.key);
    const c = Object.assign({}, COURSE); delete c.free;
    let course = await api.saveCourse(ctx, Object.assign(c, old ? { id: old.id, groupIds: old.groupIds && old.groupIds.length ? old.groupIds : [GROUP.id] } : { groupIds: [GROUP.id] }));
    if (!course.key || !course.free) { course = Object.assign({}, course, { key: COURSE.key, free: true }); await ctx.store.put('courses', course); }
    const made = { weeks: 0, tasks: 0, games: 0 };
    const sig = (items) => JSON.stringify((items || []).map(i => [i.q, i.a || ''].concat(i.options || [])));
    for (const w of WEEKS) {
      const ow = all('weeks').find(x => x.courseId === course.id && x.n === w.n);
      const wk = Object.assign({}, w); delete wk.tasks; delete wk.games; delete wk.bank;
      if (ow) wk.id = ow.id;
      await api.saveWeek(ctx, Object.assign(wk, { courseId: course.id, published: true })); made.weeks++;
      for (let k = 0; k < w.tasks.length; k++) {
        const tk = w.tasks[k];
        if (all('assignments').some(a => a.courseId === course.id && a.title === tk.title)) continue;
        const qs = tk.questions.map((q, i) => Object.assign({ id: 'fq' + w.n + '_' + k + '_' + i }, q));
        await api.saveAssignment(ctx, Object.assign({}, tk, { courseId: course.id, week: w.n, published: true, questions: qs }));
        made.tasks++;
      }
      for (const g of w.games) {
        const og = all('games').find(x => x.courseId === course.id && x.key === g.key);
        if (og && sig(og.items) === sig(g.items) && og.title === g.title && og.perPlay === g.perPlay) continue;
        await api.saveGame(ctx, Object.assign({}, g, { id: og ? og.id : undefined, courseId: course.id, week: w.n, published: og ? og.published : true }));
        made.games++;
      }
    }
    return Object.assign({ courseId: course.id, groupId: GROUP.id }, made);
  }

  const exp = { GROUP, COURSE, WEEKS, seed };
  if (typeof module !== 'undefined' && module.exports) module.exports = exp; else root.FreeCourse = exp;
})(typeof window !== 'undefined' ? window : globalThis);
