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
  'a1-01': ['First impressions', `
foreigner|🧳|chet ellik|He is a foreigner, but his Uzbek is good.
engineer|👷|muhandis|My brother is an engineer.
nurse|👩‍⚕️|hamshira|The nurse is very kind.
lawyer|⚖️|yurist|She is a good lawyer.
colleague|👥|hamkasb|This is our new colleague.
nervous|😬|hayajonda|I’m a bit nervous today.
excited|🤩|intiq, xursand|The children are excited!
bored|🥱|zerikkan|I’m bored. Let’s go out!
shy|🙈|uyatchan|My son is shy.
confident|😎|o‘ziga ishongan|Be confident!
accountant|🧮|hisobchi|My aunt is an accountant.
manager|📊|menejer, boshqaruvchi|Is he the manager?
businesswoman|👩‍💼|tadbirkor ayol|Her mother is a businesswoman.
hometown|🏡|ona shahar|My hometown is Andijan.
capital|🏛️|poytaxt|Tashkent is the capital of Uzbekistan.
proud|🏅|faxrlangan|I’m proud of you!
polite|🙏|xushmuomala|Our neighbours are polite.
tired|😪|charchagan|Are you tired?
married|💍|oilali|They aren’t married.
single|🧍|bo‘ydoq, turmush qurmagan|Is your brother single?
Are you new here?|👋|Bu yerda yangimisiz?|— Yes, it’s my first day.
What do you do?|💼|Nima ish qilasiz?|— I’m a lawyer.
Don’t worry!|😌|Xavotir olmang!|Don’t worry! It’s OK.
I’m so sorry!|😣|Juda uzr!|I’m late. I’m so sorry!`],
  'a1-02': ['Can I take your details?', `
surname|📛|familiya|My surname is Umarov.
address|📍|manzil|What’s your address?
date of birth|🎂|tug‘ilgan sana|Is this your date of birth?
form|📄|anketa|This form is very long.
fill in|✍️|to‘ldirmoq|Please fill in the form.
spell|🔤|harflab aytmoq|Can you spell your name?
repeat|🔁|takrorlamoq|Can you repeat that, please?
correct|✅|to‘g‘ri|Yes, that’s correct.
message|💬|xabar|I have a message for you.
call|📞|qo‘ng‘iroq|It’s a call from the bank.
email|📧|elektron pochta|My email is on the form.
password|🔑|parol|Your password is too short.
age|🔢|yosh|Write your name and age.
year|📅|yil|There are twelve months in a year.
month|🗓️|oy|My birthday is this month.
birthday|🎁|tug‘ilgan kun|Happy birthday!
question|❓|savol|That’s a good question.
answer|💡|javob|The answer is correct.
signature|🖊️|imzo|Is this your signature?
website|🌐|veb-sayt|The address is on the website.
Can I take your details?|📝|Ma’lumotlaringizni yozib olsam?|— Sure. My name is Jasur.
How do you spell that?|🔠|Bu qanday yoziladi?|— U-M-A-R-O-V.
Sorry, can you repeat that?|👂|Uzr, qaytara olasizmi?|— Thirteen, not thirty!
Is that correct?|✔️|To‘g‘rimi?|— Yes, it is. Thank you.`],
  'a1-03': ['Lost property', `
wallet|👛|hamyon|My wallet is empty!
charger|🔌|zaryadlagich|Whose charger is this?
headphones|🎧|quloqchin|These headphones are new.
umbrella|☂️|soyabon|It’s an old umbrella.
documents|📑|hujjatlar|Your documents are in the car.
glasses|👓|ko‘zoynak|Where are my glasses?
heavy|🏋️|og‘ir|This bag is very heavy.
empty|🫙|bo‘sh|The box is empty.
full|🧺|to‘la|The bus is full.
broken|💔|singan, buzilgan|My phone is broken.
key|🔑|kalit|Is this your key?
laptop|💻|noutbuk|It’s a new laptop.
bottle|🍶|shisha, butilka|The bottle is full of water.
sunglasses|🕶️|quyoshdan himoya ko‘zoynagi|Your sunglasses are cool!
watch|⌚|qo‘l soati|This is my father’s watch.
box|📦|quti|What’s in the box?
card|💳|karta|Here is my card.
useful|🛠️|foydali|This website is very useful.
new|✨|yangi|Are these your new shoes?
old|🏚️|eski|That house is very old.
My bag is missing!|🎒|Sumkam yo‘qoldi!|Excuse me, my bag is missing!
What does it look like?|🔍|U qanaqa ko‘rinishda?|— It’s small and black.
Whose is this?|🤷|Bu kimniki?|— It’s my husband’s.
Here you are.|🤲|Mana, oling.|— Here you are. — Thank you!`]
};
const CARDS = {};
Object.keys(D).forEach(k => { CARDS[k] = { title: D[k][0], cards: D[k][1].trim().split('\n').map(l => { const p = l.split('|'); return { en: p[0], e: p[1], uz: p[2], ex: p[3] }; }) }; });
module.exports = { CARDS };
