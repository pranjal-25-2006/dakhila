# Dakhila

Finds out why students who study free do not join a course, answers that reason honestly, and turns the most common reasons into ads.

Try it: https://dakhila-demo.vercel.app

An unofficial concept by Pranjal, built with Claude, with a company like PW (Physics Wallah) in mind. It is not made for, linked to or approved by PW. All students, courses, fees and results are made up. No message, call or ad leaves the system.

## What it does

- Reads messages in Hinglish, Hindi and English, finds the worry behind them (`core/understand.ts`) and keeps the words that showed it.
- Picks a course that fits (`core/batches.ts`) and writes a reply or follow-up from the course list (`core/write.ts`).
- Checks every message and ad against rules (`core/guard.ts`): no promised results, false hurry, unproven claims or guilt, correct fees only, a parent's agreement for under-18s, and STOP means stop.
- Sends nothing first without a person's approval. Signs of distress stop all selling, give the Tele-MANAS helpline and alert a person.
- Writes posters, 15-second films and captions for the most common reasons (`core/ads.ts`, `web/src/poster.ts`).
- Leaves one student in four without follow-ups and compares the two groups with a 95% interval (`core/results.ts`).

The public demo understands and writes with rules, not an AI model. Set `ANTHROPIC_API_KEY` to have Claude write the chat replies; the same rules check them. That path is tested with a stand-in, not with a live key.

## Run it

Needs Node 22.13 or newer and a Postgres database (Neon works).

    npm ci
    cp .env.example .env   # then fill in DATABASE_URL
    npm run build && npm start

Open http://127.0.0.1:8808. Tests: `npm test`. Every visitor gets a private copy of the demo data, removed after about a day.

On Vercel, import the repository, add Neon under Storage and deploy. `npm run build:vercel` does the rest.
