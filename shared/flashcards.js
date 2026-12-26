/* Flashcards, lesson by lesson: English | emoji | Uzbek | example. Used for the printable PDFs (tools/flashcards.js)
 * and for the phone card games of the free course (shared/free-course.js). Original material. */
'use strict';
const D = {
  'free-1': ['Getting to know people', `
grow up|🌱|ulg‘aymoq|I grew up in Andijan.
move to|📦|ko‘chib o‘tmoq|We want to move to Tashkent.
be into|🎵|juda qiziqmoq|I’m really into music.
colleague|👥|hamkasb|My colleague is very kind.
neighbour|🏘️|qo‘shni|Our neighbour cooks plov.
abroad|🌍|chet elda|My brother lives abroad.
give up|🏳️|taslim bo‘lmoq|Never give up!
at the moment|⏳|hozir, ayni paytda|I’m busy at the moment.
What do you do for a living?|💼|Kasbingiz nima?|— I’m a nurse.
Where did you grow up?|🗺️|Qayerda ulg‘aygansiz?|— In Samarkand.
What are you into?|🎯|Nimalarga qiziqasiz?|— I’m into sport.
How about you?|👉|Sizchi?|I’m fine. How about you?
It was nice talking to you.|🤝|Siz bilan suhbat yoqimli bo‘ldi.|Goodbye! It was nice talking to you.
I’m really into music.|🎧|Musiqaga juda qiziqaman.|I like music → I’m really into music.
I have no idea.|🤷|Umuman bilmayman.|— Where is Tom? — I have no idea.
That’s why.|💡|Shuning uchun-da.|I’m tired. That’s why I’m quiet.`],
  'free-2': ['Time, numbers and my day', `
oversleep|😴|uxlab qolmoq|I sometimes oversleep on Mondays.
get ready|🧥|tayyorlanmoq|I get ready in ten minutes.
run late|🏃|kechikayotgan bo‘lmoq|Sorry, I’m running late!
be stuck in traffic|🚗|tirbandlikda qolmoq|We are stuck in traffic.
on time|✅|o‘z vaqtida|She always arrives on time.
have a break|☕|tanaffus qilmoq|Let’s have a break!
get things done|📋|ishlarni bitirmoq|I get things done in the morning.
stay up late|🌙|kechgacha uxlamaslik|Don’t stay up late!
What time do you finish work?|🕔|Ishni soat nechada tugatasiz?|— At six o’clock.
How about half past six?|🕡|Olti yarim bo‘lsa-chi?|— Great! See you there.
It’s quarter to eight.|🎬|Sakkizga chorak kam.|7:45 = quarter to eight
hardly ever|🐌|deyarli hech qachon|I hardly ever eat cake.
thirteen|1️⃣3️⃣|13 (urg‘u oxirida)|thirTEEN = 13
thirty|3️⃣0️⃣|30 (urg‘u boshida)|THIRty = 30
Don’t worry.|😌|Xavotir olmang.|Don’t worry, we have time.
Don’t be late!|⏰|Kechikmang!|The film starts at seven. Don’t be late!`],
  'free-3': ['My family', `
relatives|👨‍👩‍👧‍👦|qarindoshlar|All our relatives are here today.
twins|👯|egizaklar|The twins are five years old.
nephew|👦|jiyan (o‘g‘il bola)|My nephew loves football.
niece|👧|jiyan (qiz bola)|My niece is very clever.
take after|🪞|(oila a’zosiga) tortmoq|I take after my father.
be close to|💞|yaqin bo‘lmoq|I’m very close to my sister.
get on well|😊|til topishmoq|We get on really well.
have a lot in common|🧩|o‘xshash tomoni ko‘p bo‘lmoq|We have a lot in common.
Do you have any brothers or sisters?|❓|Aka-uka, opa-singillaringiz bormi?|— Yes, I have two brothers.
I’m the eldest of three.|🥇|Uch farzandning kattasiman.|I’m the eldest of three children.
Who do you take after?|🤔|Kimga tortgansiz?|— I take after my mother.
What’s he like?|🙂|U qanday odam?|— He’s kind and funny.
She looks like me.|👀|U menga o‘xshaydi.|My daughter looks like me.
the youngest|👶|eng kichigi|I’m the youngest in my family.
calm|🧘|vazmin, bosiq|My father is a calm person.
noisy|📢|shovqinli|Our house is noisy, but I love it.`],
};
const CARDS = {};
Object.keys(D).forEach(k => { CARDS[k] = { title: D[k][0], cards: D[k][1].trim().split('\n').map(l => { const p = l.split('|'); return { en: p[0], e: p[1], uz: p[2], ex: p[3] }; }) }; });
module.exports = { CARDS };
