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

## A1 English — IUSI course
`shared/a1-course.js` (built by `tools/gen-a1.js`) holds a ready 16-week A1 course. Teacher: Courses → "Add the ready A1 course (IUSI)".

## Instagram DM assistant
`server/instagram.js` answers Instagram Direct messages with AI, using only the school facts the teacher writes on the **Instagram** page (teacher menu, hosted version only). It replies in Uzbek, Russian or English, understands voice messages (Groq Whisper), notes the lead's name, phone and level, and hands the chat to the teacher when it doesn't know the answer, when someone asks for a person, or when the teacher replies (from the page or the Instagram app; the bot then stays quiet in that chat for 12 hours).

Setup: a Professional Instagram account + a Meta app with "Instagram API with Instagram login". Webhook URL `https://<site>/webhooks/instagram`, field `messages`. Env: `IG_ACCESS_TOKEN` (renewed automatically), `IG_APP_SECRET`, `IG_VERIFY_TOKEN`. The page's "Connect Instagram" tab lists every step.
