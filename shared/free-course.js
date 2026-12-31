/* Free starter course for Instagram followers ("Bepul start"): 4 short A1 lessons + a mini test.
 * People sign up themselves on /bepul; they go into the free group and see ONLY this course.
 * Original material (no coursebook text). Explanations in Uzbek, English kept very simple.
 * seed() creates/refreshes the free group, the course, its weeks, tasks and games (matched by key/title). */
(function (root) {
  'use strict';
  const GROUP = { id: 'g_free', name: 'Bepul kurs', faculty: 'Bepul start — ochiq ro‘yxatdan o‘tish', free: true };
  const COURSE = {
    key: 'free-start',
    name: 'Bepul start: Ingliz tili',
    level: 'A1',
    weeks: 5,
    status: 'active',
    free: true,
    description: '5 ta bepul dars: suhbat boshlash, vaqt va kun tartibi, oila, kafeda buyurtma va mini test. Har darsda so‘zlar (ovozi bilan), qoida, tinglash, o‘qish, test va o‘yinlar.',
    weights: { attendance: 0, participation: 0, daily: 40, homework: 0, quiz: 60, worksheet: 0, midterm: 0, practice: 0, final: 0 }
  };

  const mcq = (q, options, answer) => ({ type: 'mcq', q, options, answer, points: 1 });
  const tf = (q, answer) => ({ type: 'tf', q, options: ['True', 'False'], answer, points: 1 });

  const FC = typeof require === 'function' ? require('./flashcards.js').CARDS : {};
  const words = (n) => (FC['free-' + n] || { cards: [] }).cards.map(c => c.en + ' — ' + c.uz);

  const WEEKS = [
    {
      n: 1, title: 'Getting to know people', grammar: 'do / does va am / is / are bilan savollar',
      vocabulary: words(1),
      objectives: ['Yangi odam bilan suhbat boshlash', 'Savollarda do / does va am / is / are ni adashtirmaslik', 'O‘zingiz haqingizda 1 daqiqa bog‘lab gapirish'],
      grammarNotes: 'Savol berishning ikki yo‘li bor.\n\n' +
        '1) Kim? Qanday? Qayerdan? → am / is / are:\n• Are you a student?  • Is he from Canada?  • Are you into sport?\n\n' +
        '2) Gapda boshqa fe’l bor (work, live, teach) → do / does:\n• Do you live here?  • Does he work in a bank?  • What do you do?\nhe / she / it bilan: does. Does bor joyda fe’lga -s qo‘shilmaydi.\n\n' +
        '‼ XATO: Are you work here? / Does he works here? / I am agree.\nTO‘G‘RI: Do you work here? / Does he work here? / I agree.',
      listening: {
        script: 'Hi! Is this seat free? Yes, sure. I’m Tom. Nice to meet you! I’m Kamola. Where are you from? I’m from Canada, but I moved here two years ago. Really? What do you do for a living? I teach maths, because I love working with children. How about you? I work in a bank, but I’m really into languages. That’s why your English is so good!',
        questions: [{ q: 'Where is Tom from?', answer: 'Canada' }, { q: 'What does Tom do for a living?', answer: 'He teaches maths.' }, { q: 'What is Kamola into?', answer: 'languages' }]
      },
      reading: {
        title: 'My new neighbour',
        text: 'My new neighbour, David, grew up in Scotland, but he moved to Tashkent last year. He works for a travel company, so he often travels abroad. He doesn’t speak much Uzbek yet, but he is really into our food. In his free time he cooks plov! He says it is difficult, but he never gives up. Every Sunday we drink tea together. He teaches me English, and I teach him Uzbek.',
        questions: [{ q: 'Where did David grow up?', answer: 'In Scotland' }, { q: 'What does he do in his free time?', answer: 'He cooks plov.' }]
      },
      speaking: ['1 daqiqa gapiring: I’m …, and I grew up in … . I work / study …, because … . I’m really into …, so I … . At the moment I … .', 'Do‘stingiz bilan suhbat quring: What do you do for a living? What are you into? How about you?'],
      homework: 'O‘zingiz haqingizda 6–7 gap yozing. because, but va so so‘zlarini kamida bir martadan ishlating. Keyin ovoz chiqarib o‘qing.',
      tasks: [
        { title: 'Dars 1 · Test: Getting to know people', was: 'Dars 1 · Test: Hello!', practice: true, category: 'quiz', instructions: 'To‘g‘ri javobni tanlang. Topshirgach natijani darhol ko‘rasiz.', questions: [
          mcq('___ you into sport?', ['Do', 'Are', 'Does', 'Is'], 'Are'),
          mcq('___ you speak English at work?', ['Are', 'Is', 'Do', 'Does'], 'Do'),
          mcq('Where ___ your colleague live?', ['does', 'is', 'do', 'are'], 'does'),
          mcq('— What do you do for a living? — ___', ['I’m fine, thanks.', 'I’m from Tashkent.', 'I do homework.', 'I’m a nurse.'], 'I’m a nurse.'),
          mcq('«Hech qachon taslim bo‘lma!» inglizchasi:', ['Never grow up!', 'Never give up!', 'Never move to!', 'Never be into!'], 'Never give up!'),
          mcq('I ___ in Andijan, but now I live in Tashkent.', ['gave up', 'am into', 'grew up', 'moved to'], 'grew up'),
          mcq('Qaysi gap to‘g‘ri?', ['Does he work here?', 'Does he works here?', 'Is he work here?', 'Do he work here?'], 'Does he work here?'),
          mcq('I’m tired. ___ about you?', ['What’s', 'How', 'Who', 'Where'], 'How')
        ] },
        { title: 'Dars 1 · O‘qish: My new neighbour', was: 'Dars 1 · O‘qish: Hi, I’m Dilnoza', practice: true, category: 'daily', instructions: 'Matnni o‘qing (yoki «Ovoz chiqarib o‘qish» tugmasini bosib tinglang). Gap to‘g‘ri bo‘lsa True, noto‘g‘ri bo‘lsa False.',
          passage: 'My new neighbour, David, grew up in Scotland, but he moved to Tashkent last year. He works for a travel company, so he often travels abroad. He doesn’t speak much Uzbek yet, but he is really into our food. In his free time he cooks plov! He says it is difficult, but he never gives up. Every Sunday we drink tea together. He teaches me English, and I teach him Uzbek.',
          questions: [tf('David grew up in Tashkent.', 'False'), tf('He travels for his job.', 'True'), tf('He thinks plov is easy to cook.', 'False'), tf('They drink tea together every Sunday.', 'True'), mcq('Why does David often travel?', ['He is into food.', 'He works for a travel company.', 'He teaches Uzbek.', 'He has no job.'], 'He works for a travel company.')] }
      ],
      games: [
        { key: 'free-1-words', type: 'matching', title: 'Dars 1: So‘zlar EN–UZ', perPlay: 8 },
        { key: 'free-1-spell', type: 'spelling', title: 'Dars 1: Tinglang va yozing', perPlay: 6, items: [{ q: 'colleague', a: 'hamkasb' }, { q: 'neighbour', a: 'qo‘shni' }, { q: 'abroad', a: 'chet elda' }, { q: 'grow up', a: 'ulg‘aymoq' }, { q: 'give up', a: 'taslim bo‘lmoq' }, { q: 'moment', a: 'lahza, payt' }, { q: 'move', a: 'ko‘chmoq' }] },
        { key: 'free-1-sentences', type: 'sentence', title: 'Dars 1: Gap tuzing', perPlay: 5, items: [{ q: 'What do you do for a living?' }, { q: 'I am really into music.' }, { q: 'Where does your colleague live?' }, { q: 'He moved to Tashkent last year.' }, { q: 'Where did you grow up?' }, { q: 'It was nice talking to you.' }] }
      ]
    },
    {
      n: 2, title: 'Time, numbers and my day', grammar: 'always, usually, hardly ever, never · at / on',
      vocabulary: words(2),
      objectives: ['Vaqt va narxni xatosiz aytish', 'always, hardly ever, never ni joyiga qo‘yish', 'Kuningiz haqida 1 daqiqa bog‘lab gapirish'],
      grammarNotes: 'Qanchalik tez-tez? always (doim) → usually (odatda) → sometimes (ba’zan) → hardly ever (deyarli hech qachon) → never (hech qachon).\n\n' +
        '• Oddiy fe’ldan OLDIN: I usually get up early.\n• am / is / are dan KEYIN: I am always late.\n\n' +
        'Vaqt: soat bilan at (at seven o’clock), kun bilan on (on Sunday).\nhalf past six = 6:30 · quarter past six = 6:15 · quarter to eight = 7:45\n\n' +
        '‼ thirTEEN (13) da urg‘u oxirida, THIRty (30) da boshida.\n‼ XATO: I wake up in 7 o’clock. / I always am late. / He never don’t work.\nTO‘G‘RI: I wake up at 7 o’clock. / I am always late. / He never works.',
      listening: {
        script: 'Hi, Nilufar! Where are you? Sorry, I’m running late! I’m stuck in traffic. Again? The film starts at quarter to eight! I know! I usually leave work at six, but today I had a meeting. Don’t worry. The tickets are only thirty thousand sum. Thirteen? No, thirty! Three, zero. OK! Buy the popcorn. I’m never late for popcorn!',
        questions: [{ q: 'Why is Nilufar late?', answer: 'She is stuck in traffic.' }, { q: 'What time does the film start?', answer: '7:45' }, { q: 'How much are the tickets?', answer: '30,000 sum' }]
      },
      reading: {
        title: 'Sabina works at night',
        text: 'Sabina is a nurse, and she works at night. She usually gets up at two o’clock in the afternoon and has breakfast when other people have lunch! She leaves home at half past six, because she hates running late. Sometimes she gets stuck in traffic, but she always arrives on time. At work she hardly ever has a break. It is hard, but she loves her job because she helps people.',
        questions: [{ q: 'What time does Sabina leave home?', answer: 'At half past six' }, { q: 'Why does she love her job?', answer: 'Because she helps people.' }]
      },
      speaking: ['1 daqiqa gapiring: On weekdays I usually get up at … . I get ready and leave home at … . I sometimes …, but I never … . I hardly ever …, because … . At the weekend I …, so I … .'],
      homework: 'Kun tartibingizni 6–7 gap qilib yozing. always, usually, hardly ever va never so‘zlarini ishlating.',
      tasks: [
        { title: 'Dars 2 · Test: Time and my day', was: 'Dars 2 · Test: Numbers', practice: true, category: 'quiz', instructions: 'To‘g‘ri javobni tanlang.', questions: [
          mcq('The film starts ___ quarter to eight.', ['on', 'at', 'in', 'of'], 'at'),
          mcq('We never work ___ Sundays.', ['at', 'in', 'on', 'to'], 'on'),
          mcq('She ___ on time.', ['is always', 'always is', 'always', 'be always'], 'is always'),
          mcq('quarter to eight = ___', ['8:15', '8:45', '7:15', '7:45'], '7:45'),
          mcq('30 = ___', ['thirteen', 'thirty', 'three', 'threety'], 'thirty'),
          mcq('Telefonda: «Kechikyapman, tirbandlikda qoldim».', ['I’m on time. I’m in traffic.', 'I’m late. I stay up.', 'I’m running late. I’m stuck in traffic.', 'I oversleep in traffic.'], 'I’m running late. I’m stuck in traffic.'),
          mcq('Qaysi gap to‘g‘ri?', ['He never works on Friday.', 'He never don’t work on Friday.', 'He doesn’t never work on Friday.', 'He works never on Friday.'], 'He never works on Friday.'),
          mcq('I ___ eat cake: maybe once a year.', ['always', 'usually', 'often', 'hardly ever'], 'hardly ever')
        ] },
        { title: 'Dars 2 · O‘qish: Sabina works at night', was: 'Dars 2 · O‘qish: Bekzod', practice: true, category: 'daily', instructions: 'Matnni o‘qing va savollarga javob bering.',
          passage: 'Sabina is a nurse, and she works at night. She usually gets up at two o’clock in the afternoon and has breakfast when other people have lunch! She leaves home at half past six, because she hates running late. Sometimes she gets stuck in traffic, but she always arrives on time. At work she hardly ever has a break. It is hard, but she loves her job because she helps people.',
          questions: [tf('Sabina gets up early in the morning.', 'False'), tf('She leaves home at 6:30.', 'True'), tf('She is sometimes late for work.', 'False'), mcq('At work Sabina …', ['has many breaks', 'hardly ever has a break', 'sleeps', 'has lunch with friends'], 'hardly ever has a break'), mcq('Why does she love her job?', ['She helps people.', 'It is easy.', 'She works in the morning.', 'She likes traffic.'], 'She helps people.')] }
      ],
      games: [
        { key: 'free-2-words', type: 'matching', title: 'Dars 2: So‘zlar EN–UZ', perPlay: 8 },
        { key: 'free-2-spell', type: 'spelling', title: 'Dars 2: Tinglang va yozing', perPlay: 8, items: [{ q: 'thirteen', a: '13' }, { q: 'thirty', a: '30' }, { q: 'traffic', a: 'yo‘l harakati, tirbandlik' }, { q: 'quarter', a: 'chorak' }, { q: 'usually', a: 'odatda' }, { q: 'always', a: 'doim' }, { q: 'never', a: 'hech qachon' }, { q: 'late', a: 'kech' }, { q: 'break', a: 'tanaffus' }] },
        { key: 'free-2-sentences', type: 'sentence', title: 'Dars 2: Gap tuzing', perPlay: 5, items: [{ q: 'Sorry, I am running late!' }, { q: 'The film starts at quarter to eight.' }, { q: 'She always arrives on time.' }, { q: 'I hardly ever stay up late.' }, { q: 'What time do you finish work?' }, { q: 'We are stuck in traffic.' }] }
      ]
    },
    {
      n: 3, title: 'My family', grammar: '’s (kimning) · have / has',
      vocabulary: words(3),
      objectives: ['Oilangiz va yaqinlaringizni tanishtirish', '’s va have / has ni xatosiz ishlatish', 'Kim kimga o‘xshashi haqida 1 daqiqa gapirish'],
      grammarNotes: 'Kimning? Odamga ’s qo‘shamiz:\n• Emma’s brother — Emmaning aka yoki ukasi\n• my sister’s car · my parents’ house (ko‘plikda apostrof oxirida)\n\n' +
        'Bor: I / you / we / they have, he / she / it has:\n• I have two nieces.  • She has twins.  • Does he have a sister?\n\n' +
        '‼ He’s funny = He is funny. Emma’s brother = Emmaning ukasi. ’s ikki xil ma’noda keladi.\n' +
        '‼ XATO: Emma brother / She have two sons. / Does he has a sister?\nTO‘G‘RI: Emma’s brother / She has two sons. / Does he have a sister?',
      listening: {
        script: 'Is this your family, Jack? Yes! This is my wife, Emma, and these are our twins. They’re lovely! Who do they take after? They look like Emma, but they’re noisy like me! And who’s this tall man? What’s he like? That’s Emma’s brother, Peter. He’s funny, and we get on really well. I’m very close to my brother too. He has two daughters. So you have two nieces!',
        questions: [{ q: 'Who is Peter?', answer: 'Emma’s brother' }, { q: 'How many nieces does Laylo have?', answer: 'two' }]
      },
      reading: {
        title: 'Different, but close',
        text: 'My name is Malika, and I’m the youngest of four children. My eldest brother, Sanjar, is married and has a son, so I have one nephew. I’m very close to my sister Zarina. She takes after our father: she is calm and serious. I take after our mother, so I talk all the time! We are different, but we get on really well. On Sundays all our relatives come to our house. It’s noisy, but I love it.',
        questions: [{ q: 'Who does Zarina take after?', answer: 'Her father' }, { q: 'Who comes on Sundays?', answer: 'All their relatives' }]
      },
      speaking: ['Oilangiz rasmini oling va 1 daqiqa gapiring: There are … of us, and I’m the … . I’m very close to …, because … . … takes after …, but I … . On Sundays we … together.'],
      homework: 'Oilangiz haqida 7–8 gap yozing. take after, be close to va get on well iboralarini ishlating.',
      tasks: [
        { title: 'Dars 3 · Test: My family', practice: true, category: 'quiz', instructions: 'To‘g‘ri javobni tanlang.', questions: [
          mcq('This is my ___ car.', ['father', 'father’s', 'fathers’s', 'father is'], 'father’s'),
          mcq('She ___ a lot in common with me.', ['have', 'is', 'has', 'does'], 'has'),
          mcq('___ he take after his father?', ['Does', 'Do', 'Is', 'Has'], 'Does'),
          mcq('My brother’s daughter is my ___.', ['nephew', 'aunt', 'twin', 'niece'], 'niece'),
          mcq('— What’s your brother like? — ___', ['He likes pizza.', 'He’s calm and kind.', 'He’s from Bukhara.', 'He’s fine, thanks.'], 'He’s calm and kind.'),
          mcq('«Biz juda yaxshi chiqishamiz» inglizchasi:', ['We get up really well.', 'We go on well.', 'We get on really well.', 'We take after well.'], 'We get on really well.'),
          mcq('Qaysi gap to‘g‘ri?', ['Does she have twins?', 'Does she has twins?', 'Has she twins have?', 'Do she have twins?'], 'Does she have twins?'),
          mcq('I ___ my mother: we both talk all the time!', ['get on', 'take after', 'grow up', 'am close'], 'take after')
        ] },
        { title: 'Dars 3 · O‘qish: Different, but close', was: 'Dars 3 · O‘qish: Akmal’s family', practice: true, category: 'daily', instructions: 'Matnni o‘qing. True yoki False?',
          passage: 'My name is Malika, and I’m the youngest of four children. My eldest brother, Sanjar, is married and has a son, so I have one nephew. I’m very close to my sister Zarina. She takes after our father: she is calm and serious. I take after our mother, so I talk all the time! We are different, but we get on really well. On Sundays all our relatives come to our house. It’s noisy, but I love it.',
          questions: [tf('Malika is the eldest child.', 'False'), tf('Zarina takes after her father.', 'True'), tf('Malika and Zarina don’t get on well.', 'False'), tf('Malika has one nephew.', 'True'), mcq('What is Zarina like?', ['noisy and funny', 'calm and serious', 'shy and tired', 'She talks all the time.'], 'calm and serious')] }
      ],
      games: [
        { key: 'free-3-words', type: 'matching', title: 'Dars 3: Oila so‘zlari EN–UZ', perPlay: 8 },
        { key: 'free-3-spell', type: 'spelling', title: 'Dars 3: Tinglang va yozing', perPlay: 8, items: [{ q: 'relatives', a: 'qarindoshlar' }, { q: 'twins', a: 'egizaklar' }, { q: 'nephew', a: 'jiyan (o‘g‘il)' }, { q: 'niece', a: 'jiyan (qiz)' }, { q: 'noisy', a: 'shovqinli' }, { q: 'calm', a: 'vazmin' }, { q: 'youngest', a: 'eng kichigi' }, { q: 'daughter', a: 'qiz (farzand)' }] },
        { key: 'free-3-sentences', type: 'sentence', title: 'Dars 3: Gap tuzing', perPlay: 5, items: [{ q: 'She takes after our father.' }, { q: 'We get on really well.' }, { q: 'I am the eldest of three.' }, { q: 'Does he have a sister?' }, { q: 'We have a lot in common.' }, { q: 'I am very close to my sister.' }] }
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
      grammarNotes: 'Mini testda 15 ta savol bor: do / does va am / is / are, vaqt, always / hardly ever, oila va kafe iboralari. Topshirgach balingiz va to‘g‘ri javoblar darhol chiqadi. Xohlasangiz, qayta yechishingiz mumkin.\n\n' +
        'Natija 12–15: zo‘r! To‘liq A1 kursga tayyorsiz.\nNatija 8–11: yaxshi! Yana bir marta darslarni takrorlang.\nNatija 0–7: hech qisi yo‘q — o‘yinlarni o‘ynab, qayta urinib ko‘ring.',
      speaking: ['O‘zingiz haqingizda 1 daqiqa gapiring: qayerda ulg‘aygansiz, nima ish qilasiz, kuningiz qanday o‘tadi, oilangiz.'],
      homework: '«About me» — 1 daqiqalik video yozib oling va Julia ustozga Instagram direktda yuboring!',
      tasks: [
        { title: 'Mini test · Darslar 1–4', category: 'quiz', practice: true, instructions: '15 ta savol. Topshirgach natijangizni ko‘rasiz; xohlasangiz qayta yechishingiz mumkin.', questions: [
          mcq('___ your colleague live in Tashkent?', ['Is', 'Do', 'Does', 'Are'], 'Does'),
          mcq('___ you into football?', ['Do', 'Are', 'Does', 'Is'], 'Are'),
          mcq('— What do you do for a living? — ___', ['I’m a nurse.', 'I do my best.', 'I’m from Andijan.', 'I’m fine.'], 'I’m a nurse.'),
          mcq('I ___ in a small town, but now I live in the city.', ['gave up', 'got on', 'grew up', 'took after'], 'grew up'),
          mcq('quarter to nine = ___', ['9:15', '8:45', '9:45', '8:15'], '8:45'),
          mcq('Qaysi gap to‘g‘ri?', ['He always is late.', 'Always he late.', 'He late always.', 'He is always late.'], 'He is always late.'),
          mcq('I ___ drink coffee: maybe once a month.', ['usually', 'hardly ever', 'always', 'often'], 'hardly ever'),
          mcq('This is my ___ car.', ['sister', 'sister is', 'sister’s', 'sisters has'], 'sister’s'),
          mcq('My uncle ___ two daughters.', ['has', 'have', 'is', 'does'], 'has'),
          mcq('She’s calm, like our father. She ___ him.', ['gets on', 'gives up', 'grows up', 'takes after'], 'takes after'),
          mcq('We have a lot in common, and we ___ really well.', ['get up', 'get on', 'go on', 'get in'], 'get on'),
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
    1: [gap('___ you live here?', 'Do', 'Are', 'Does'), gap('___ you into music?', 'Are', 'Do', 'Is'), gap('___ he work in a bank?', 'Does', 'Is', 'Do'), gap('___ she from Canada?', 'Is', 'Does', 'Are'), gap('Does he ___ English?', 'teach', 'teaches', 'teaching'), gap('What ___ you do for a living?', 'do', 'are', 'does'), gap('Where ___ your neighbour live?', 'does', 'do', 'is'), gap('Where ___ you from?', 'are', 'do', 'is'), gap('I ___ agree with you.', "don’t", "am not", "doesn’t"), gap('He ___ speak Uzbek.', "doesn’t", "don’t", "isn’t"), gap('I’m really ___ sport.', 'into', 'up', 'at'), gap('I grew ___ in Samarkand.', 'up', 'on', 'into'), gap('Never give ___!', 'up', 'to', 'in'), gap('___ they your colleagues?', 'Are', 'Do', 'Is')],
    2: [gap('I get up ___ seven o’clock.', 'at', 'on', 'in'), gap('See you ___ Sunday!', 'on', 'at', 'in'), gap('I ___ late.', 'am always', 'always am', 'always'), gap('She ___ early.', 'usually gets up', 'gets usually up', 'is usually get up'), gap('He never ___ on Friday.', 'works', 'don’t work', 'work'), gap('half past six = ___', '6:30', '5:30', '7:30'), gap('quarter past nine = ___', '9:15', '8:45', '9:45'), gap('quarter to eight = ___', '7:45', '8:15', '8:45'), gap('13 = ___', 'thirteen', 'thirty', 'three'), gap('50 = ___', 'fifty', 'fifteen', 'five'), gap('Sorry, I’m ___ late!', 'running', 'going', 'doing'), gap('I’m stuck ___ traffic.', 'in', 'on', 'at'), gap('___ do you finish work?', 'What time', 'What hour', 'How time'), gap('We are ___ on time.', 'never', 'ever', 'hardly')],
    3: [gap('This is my ___ house.', 'brother’s', 'brother', 'brothers is'), gap('She ___ two sons.', 'has', 'have', 'is'), gap('We ___ a lot in common.', 'have', 'has', 'are'), gap('Does he ___ a sister?', 'have', 'has', 'is'), gap('___ they have twins?', 'Do', 'Are', 'Does'), gap('He takes ___ his father.', 'after', 'up', 'on'), gap('We get ___ really well.', 'on', 'up', 'after'), gap('I’m very close ___ my sister.', 'to', 'with', 'at'), gap('What’s your brother ___? — He’s calm.', 'like', 'likes', 'liking'), gap('I’m the ___ of three children.', 'eldest', 'old', 'older'), gap('My sister’s son is my ___.', 'nephew', 'niece', 'uncle'), gap('My brother’s daughter is my ___.', 'niece', 'nephew', 'aunt'), gap('She ___ have a brother.', 'doesn’t', 'don’t', 'isn’t'), gap('Emma’s funny = Emma ___ funny.', 'is', 'has', 'does')],
    4: [gap('Can I ___ a coffee, please?', 'have', 'am', 'is'), gap('I’d ___ a salad, please.', 'like', 'have to', 'can'), gap('Can I have ___ apple, please?', 'an', 'a', 'two'), gap('Can I have ___ water, please?', 'some', 'a', 'an'), gap('How ___ is the soup?', 'much', 'old', 'many years'), gap('Can we have the ___, please? We want to pay.', 'bill', 'menu', 'bread'), gap('I’d like ___ cup of tea.', 'a', 'an', 'some a'), gap('Here you are. — ___ you!', 'Thank', 'Please', 'Hello'), gap('Can I see the ___? I’m hungry.', 'menu', 'juice', 'bill'), gap('It ___ 20,000 sum.', 'is', 'are', 'has')]
  };
  // Speaking part of the student app: dialogue, Mrs Julia's questions, model talk.
  const SP = typeof require === 'function' ? require('./free-speaking.js').SPEAK : {};
  WEEKS.forEach(w => Object.assign(w, SP[w.n] || {}));
  // Flashcards of the video lessons (shared/flashcards.js): flip cards + find the pairs; the same cards are a PDF in /flashcards.
  const cardGames = (n) => { const c = FC['free-' + n]; if (!c) return []; const items = c.cards.map(x => ({ q: x.en, a: x.uz, e: x.e, ex: x.ex }));
    return [{ key: 'free-' + n + '-flash', type: 'flash', title: 'Dars ' + n + ': Flashcardlar', perPlay: 8, items }, { key: 'free-' + n + '-memory', type: 'memory', title: 'Dars ' + n + ': Juftini toping', perPlay: 6, items: items.filter(i => i.q.length <= 20) }]; };
  WEEKS.forEach(w => {
    w.bank = BANK[w.n] || [1, 2, 3, 4].flatMap(n => BANK[n]);
    const pairs = (w.vocabulary.length ? [w] : WEEKS.filter(x => x.n < w.n)).flatMap(x => x.vocabulary).map(v => { const p = v.split(' — '); return { q: p[0], a: p[1] || '' }; });
    const name = w.vocabulary.length ? 'Dars ' + w.n : 'Final';
    w.games.push(
      { key: 'free-' + w.n + '-rain', type: 'rain', title: name + ': So‘z yomg‘iri', perPlay: 15, items: pairs },
      { key: 'free-' + w.n + '-swipe', type: 'swipe', title: name + ': Ha yoki yo‘q?', perPlay: 14, items: pairs },
      ...cardGames(w.n),
      { key: 'free-' + w.n + '-quick', type: 'grammar', title: name + ': Tezkor grammatika', perPlay: 10, items: w.bank });
  });

  // Matching games use the lesson's vocabulary ("word — tarjima").
  WEEKS.forEach(w => w.games.forEach(g => {
    if (g.type === 'matching' && !g.items) g.items = w.vocabulary.map(v => { const p = v.split(' — '); return { q: p[0], a: p[1] || '' }; });
    g.items = g.items.map(i => Object.assign({ q: i.q, a: i.a || '' }, i.options ? { options: i.options } : {}, i.e ? { e: i.e, ex: i.ex } : {}));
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
    const sig = (items) => JSON.stringify((items || []).map(i => [i.q, i.a || ''].concat(i.options || [], i.e ? [i.e, i.ex] : [])));
    for (const w of WEEKS) {
      const ow = all('weeks').find(x => x.courseId === course.id && x.n === w.n);
      const wk = Object.assign({}, w); delete wk.tasks; delete wk.games; delete wk.bank;
      if (ow) wk.id = ow.id;
      if (w.n <= 3) wk.files = [{ title: 'Dars slaydlari', url: '/slides/free-' + w.n + '.pdf?v=2' }, { title: 'Flashcardlar (PDF)', url: '/flashcards/free-' + w.n + '.pdf' }];
      await api.saveWeek(ctx, Object.assign(wk, { courseId: course.id, published: true })); made.weeks++;
      for (let k = 0; k < w.tasks.length; k++) {
        const tk = w.tasks[k];
        // A lesson with new content keeps its task record, so students who handed it in keep their points and stay on the path ("was" = the old title).
        const mine = all('assignments').filter(a => a.courseId === course.id), done = mine.find(a => a.title === tk.title), old = done || mine.find(a => tk.was && a.title === tk.was);
        const same = (a) => JSON.stringify((a.questions || []).map(q => q.q)) === JSON.stringify(tk.questions.map(q => q.q));
        if (done && (same(done) || !tk.practice)) continue;
        const qs = tk.questions.map((q, i) => Object.assign({ id: (tk.practice ? 'fr' : 'fq') + w.n + '_' + k + '_' + i }, q));
        await api.saveAssignment(ctx, Object.assign({}, tk, { id: old ? old.id : undefined, courseId: course.id, week: w.n, published: true, questions: qs }));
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
