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

## Speaking A1 — free public mini-course
Public page: `/speaking` (no login). 20-lesson outline, lessons 1–3 free (`shared/speaking-course.js`).
Visitors sign up with name + phone/Telegram, do the lessons, record speaking and get AI feedback (needs `GROQ_API_KEY`), and can join the waitlist for the full course.
Teacher: `/speaking/leads` shows everyone who signed up (CSV download). Add a lesson video by putting a YouTube link into `video` for that lesson.
Instagram link: `/speaking?from=instagram` (source is saved).

## HSK 1 — free public Chinese lessons
Public page: `/hsk1` (`public/hsk1.html`, `public/hsk1.js`), content in `shared/hsk1-course.js` (3 lessons). Same sign-up as `/speaking`; Chinese progress and waitlist are kept in `lead.hsk1`; the teacher sees both at `/speaking/leads`.
Add a lesson video by putting a YouTube link into `video`. Audio: native speakers from Audio-CMN (CC BY-SA 4.0, 2015: Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez), in `public/hsk1/native/<id>.mp3`; only ids listed in `AUDIO` (shared/hsk1-course.js) get a play button.
Stroke data: hanzi-writer-data (Arphic Public License). Instagram link: `/hsk1?from=instagram`.
