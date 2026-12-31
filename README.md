# Julia Polyglot — LMS (formerly IRMM Education)

Two ways to run the same platform (shared logic in `shared/core.js`):

1. **Artifact page** (`artifact/` → `node artifact/build.js` → `dist/irmm-education.html`). Single-teacher version, AI runs through the viewer's Claude. Students can be previewed but cannot log in themselves.
2. **Hosted server** (`server/` + `public/`) — real student logins, file uploads, Postgres.

## Run locally
```
npm install
npm start            # http://localhost:3000 — first visit creates the owner (teacher) account
```
Without `DATABASE_URL` it uses an embedded Postgres (PGlite) in `./data`.

## Deploy (Render / Railway + Neon Postgres)
Environment variables:
- `DATABASE_URL` — Postgres connection string (e.g. Neon free tier)
- `GROQ_API_KEY` — enables AI features for free (console.groq.com, no card; daily limits)
- `ANTHROPIC_API_KEY` — optional paid alternative (used only if GROQ_API_KEY is not set)
- `AI_MODEL` — default `claude-opus-5-5` (server-side fallback models are enabled)
- `JWT_SECRET` — long random string
- `PORT` — provided by host

- `IG_ACCESS_TOKEN`, `IG_APP_SECRET`, `IG_VERIFY_TOKEN` — optional, switch on the Instagram DM assistant (see below)

Build command `npm install`, start command `npm start`.

## One-click deploy on Render
`render.yaml` is a Render Blueprint: Render → New → Blueprint → this repo. It creates the web service and a Postgres database; set `ANTHROPIC_API_KEY` when asked. Then Settings → Custom Domain (e.g. juliapolyglot.uz) and copy the DNS records to the domain registrar.

## App on phones and computers (PWA)
The site installs as an app: `public/manifest.webmanifest`, icons in `public/icons/`, service worker `public/sw.js`
(own scripts always from the network, libraries/icons cached, `/api` and `/files` never cached, `offline.html` when there is no internet),
and `public/pwa.js` ("Install the app" button on the login page and in the menu; steps for iPhone/Android/computer).
On phones a bottom tab bar shows the 4 main sections + Menu. When `sw.js` caching rules change, bump `VERSION` in it.

## A1 English — IUSI course
`shared/a1-course.js` (built by `tools/gen-a1.js`) holds a ready 16-week A1 course. Teacher: Courses → "Add the ready A1 course (IUSI)".

## Who sees what
- `/` for visitors: the two open courses (`public/kurslar.html`). Login: `/kirish`. Logged-in people get their own pages at `/`.
- Ads lead to `/bepul?src=meta-reklama` (name, phone, password, then the first free lesson). `src` is shown in `/crm` as the source; `?lang=ru` or `en` changes the language. The note about the 10 January 2027 broadcast hides itself afterwards.
- `/kurs?src=...` is the page about the paid A1 course (`public/kurs.html`, `server/course-page.js`): name and phone only, saved in `/crm` as a person who wants the full course. The prices of the two plans are taken from `/crm` → Sozlamalar and show only when sales are open there and it is past 19:40 Tashkent on 10 January 2027 (the broadcast starts at 19:00); never write them in the page.
- `/julia` is the page for the link in the Instagram profile (`public/julia.html`): the first three free lesson videos open without a login. Sign-ups go the same way as on `/kurs`, with the source `instagram-bio`. The profile link itself is the bare site address, so `/` sends new visitors who come from Instagram to `/julia`; students, the teacher and `/?kurslar` keep the usual pages. After the 10 January 2027 broadcast its broadcast part changes by itself to an invitation to `/kurs`.
- `/api/status` → `permanentStorage: true` means sign-ups are in Postgres and survive a restart.
- Open to everyone: `/hsk1` (Chinese) and `/bepul` (English). `/speaking` is closed and redirects to `/kurslar`; its sign-up list stays at `/speaking/leads` (teacher only).
- The IUSI course is visible only to students of the groups ticked in the course. Course and exam files in `shared/` are not served (allow-list `OPEN_SHARED` in `server/index.js`).
- Course status `archived` = removed: hidden everywhere, can be restored on the Courses page.

## Free course path and rewards
`api.freePath` (shared/core.js) + `public/path.js`: lessons open one by one, XP, stars, day streak, awards. HSK 1 has the same idea in `public/hsk1.js`.

## Voices
`UI.speak` plays, in this order: Julia's own recording (page "My voice", collection `voice`), a woman native speaker's recording on Wikimedia Commons (`public/voice/en/index.json`, credits in `public/ovozlar.html`), then the device voice.

## HSK 1 — free public Chinese lessons
Public page: `/hsk1` (`public/hsk1.html`, `public/hsk1.js`), content in `shared/hsk1-course.js` (3 lessons). Same sign-up as `/speaking`; Chinese progress and waitlist are kept in `lead.hsk1`; the teacher sees both at `/speaking/leads`.
Add a lesson video by putting a YouTube link into `video`. Audio: native speakers from Audio-CMN (CC BY-SA 4.0, 2015: Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez), in `public/hsk1/native/<id>.mp3`; only ids listed in `AUDIO` (shared/hsk1-course.js) get a play button.
Stroke data: hanzi-writer-data (Arphic Public License). Instagram link: `/hsk1?from=instagram`.

## Autopilot: CRM, placement test, Telegram bot, sales, reminders
`server/autopilot.js`, pages `/crm` (teacher only) and `/test` (public). Setup is on `/crm` → Sozlamalar: paste a @BotFather token, connect the
owner's Telegram, then switch on what is needed. Reminders and sales are off by default. Messages go only to people who pressed START themselves;
`/stop` ends them. A payment counts only after the teacher confirms the receipt. Every reminder key is saved before sending, so nothing is sent twice.
Channel posts (`/crm` → Kanal postlari) need the bot to be an admin of the channel. Tests with a fake Telegram: `npm test`.

## Instagram DM assistant
`server/instagram.js` answers Instagram Direct messages with AI, using only the school facts the teacher writes on the **Instagram** page (teacher menu, hosted version only). It replies in Uzbek, Russian or English, understands voice messages (Groq Whisper), notes the lead's name, phone and level, and hands the chat to the teacher when it doesn't know the answer, when someone asks for a person, or when the teacher replies (from the page or the Instagram app; the bot then stays quiet in that chat for 12 hours, then works again). The bot is off until the teacher switches it on.

Free-lesson chat (no AI needed): keyword in Direct (`dars`, `bepul`) → invitation to follow → link to `/bepul?src=instagram-dm` and the Telegram channel. The link is never locked behind the follow, because Meta's spam policy forbids that. Comments are not read: the `comments` webhook needs Meta's Advanced Access.

Setup: a Professional Instagram account + a Meta app with "Instagram API with Instagram login". Webhook URL `https://<site>/webhooks/instagram`, fields `messages` and `message_echoes`; the app must be Live. Env: `IG_ACCESS_TOKEN` (renewed automatically), `IG_APP_SECRET`, `IG_VERIFY_TOKEN`. The page's "Connect Instagram" tab lists every step and has a button that subscribes the account (`/me/subscribed_apps`). Tests with a fake Instagram: `npm test`.

## Course videos on Bunny Stream

Course videos can live on Bunny Stream instead of YouTube, so they play only on this site.
- In a paid course file, a lesson's `video` can be a Bunny Video ID (`bunny:GUID`, a bare GUID or the embed link). YouTube ids still work.
- Free course: the teacher pastes a video link for each lesson at `/videolar`; it shows at once, no deploy. `server/free-lesson-videos.js` is the fallback. Now: YouTube Unlisted.
- Render → Environment: `BUNNY_LIBRARY_ID` and `BUNNY_TOKEN_KEY` (library → Security → Token authentication key). The server signs each link for a few hours (`server/video.js`); the key never goes into the repo.

## O‘quvchilar ilovasi (student app)

**Yangi ko‘rinish (`public/fresh.js`, `public/fresh.css`):** bosh sahifada darslar jurnal muqovasi ko‘rinishida; «So‘z halqasi» va «Arqon jangi» o‘yinlari; «Sahna»: har dars nutqi 3 bosqichda, kamera bilan suratga olish, o‘quvchining o‘z muqovasi. Video telefonda qoladi, serverga faqat Instagram havolasi yuboriladi (o‘qituvchi: «Ilova» sahifasi). Pullik nutqlar kurs faylida keladi, bu repoda yo‘q.

Bepul va pullik yo‘l kurslarida ishlaydi (`group.free` yoki `group.path`). Telefonda bosh ekranga o‘rnatiladi.

- **Mashq**: har kuni o‘quvchiga moslab tuziladigan so‘z o‘yini; so‘zlar 1, 2, 4, 8, 16, 30 kundan keyin qaytadi (`shared/practice.js`, `public/practice.js`).
- **Gapirish**: Mrs Julia savollari, ikki rangli dialog (bordo: Julia, oq: o‘quvchi) 3 bosqichda, tez o‘qish, tez aytish, 60-45-30 soniyali nutq va ovoz kundaligi (`public/talk.js`).
- **Battle** mavzu bo‘yicha ham, aralash ham (`shared/free-battle.js`).
- **Jonli o‘yin**: har kuni 21:00 da (Toshkent) hamma bir vaqtda o‘ynaydi; vaqti «Ilova» sahifasida o‘zgaradi (`shared/live-arena.js`, `public/live.js`).
- **Reyting**: umumiy reyting, haftalik liga, 20 ta mukofot. Boshqa o‘quvchilarga faqat ism va familiyaning birinchi harfi ko‘rinadi.
- **Tovush va musiqa** brauzerda yasaladi, fayl yo‘q (`public/sound.js`).
- **Mrs Julia AI** ixtiyoriy: `GROQ_API_KEY` bo‘lsa suhbat yoqiladi; `ELEVENLABS_API_KEY` va `JULIA_VOICE_ID` bo‘lsa Julia ovozida gapiradi. Kunlik cheklovlar: `JULIA_TURNS_PAID` (30), `JULIA_TURNS_FREE` (6), `JULIA_TURNS_ALL` (1500).
- **Ko‘rinish**: bordo, shokolad, oltin; emoji o‘rniga ingichka ikonkalar (`public/look.css`, `public/look.js`, `public/picons.svg`: Phosphor Icons, MIT). Shu fayllar olib tashlansa, eski ko‘k-sariq ko‘rinish qaytadi.

Pullik kurs matnlari bu ochiq repozitoriyga qo‘yilmaydi: ular «Kurslar» sahifasida fayl qilib yuklanadi. Haftaning qo‘shimcha maydonlari: `talk`, `ask`, `model`, `fast`, `twist`, `phrases`. Slaydlar (`files`) va kompyuter ovozlari (`sounds`) ham shu fayl ichida keladi.

Sinov: `node test/practice.test.js`.
