# Iron Journal

A personal, AI-coached hypertrophy training app. Logs every set. Reads your history. Builds the next session.

Built as a Progressive Web App — install it to your phone's home screen, no App Store needed.

---

## Stack

- **Frontend:** React 18 + Vite + Tailwind CSS
- **Database:** Supabase (Postgres) — project `WorkoutApp` (`ygnrsxhbxxvlvjcxopjk`)
- **AI:** Claude Opus 4.7 via direct API calls (key stored in browser localStorage)
- **Deploy:** Vercel (free tier)

---

## First-time setup

### 1. Get your Supabase keys

Go to <https://supabase.com/dashboard/project/ygnrsxhbxxvlvjcxopjk/settings/api>
Copy two values:
- **Project URL** (already in `.env.example`)
- **anon public** key

Create a `.env.local` file in the project root:

```
VITE_SUPABASE_URL=https://ygnrsxhbxxvlvjcxopjk.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...
```

### 2. Install + run locally

```bash
npm install
npm run dev
```

Open http://localhost:5173 — you'll see the app.

### 3. Add your Anthropic API key

In the running app, tap **Settings → API → Claude API Key**, paste, and save.
Get a key at <https://console.anthropic.com>. The key is stored in your browser's localStorage and never sent anywhere except directly to Anthropic.

### 4. Generate your first workout

Tap **Generate**. The AI will pick the next split day (push → pull → legs rotation) and design the session.
Tap **Today** to see it. Tap **Begin Session**, log each set as you go, then **Finish Session**.

---

## Deploy to Vercel (so you can use it from your phone)

### Option A: One-shot deploy from CLI

```bash
npm install -g vercel
vercel
```

Follow the prompts. When asked about environment variables, add the same two from `.env.local`.

### Option B: Push to GitHub then connect Vercel

1. Push this folder to a GitHub repo
2. Go to <https://vercel.com/new>, import the repo
3. Under **Environment Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
4. Click Deploy

Vercel will give you a URL like `iron-journal-xyz.vercel.app`.

### Install to your phone home screen

On iOS:
1. Open the Vercel URL in **Safari** (must be Safari, not Chrome)
2. Tap the **Share** button → **Add to Home Screen**
3. The app icon appears on your home screen — tap to launch full-screen

On Android:
1. Open the URL in Chrome
2. Tap the **⋮** menu → **Install app** (or "Add to Home Screen")

After install, the app runs full-screen, works offline for already-loaded data, and feels native.

---

## How the AI generation works

Each time you tap **Generate**, the app:

1. Pulls your last 8 completed workouts (sets, weights, reps, RPE, energy levels)
2. Determines the next split day in the push/pull/legs rotation
3. Filters the exercise library to relevant muscle groups
4. Sends Claude a prompt with: your profile, training history, available exercises, and hypertrophy programming principles
5. Claude returns structured JSON: exercises, sets, target weights, target reps
6. The app saves the workout + Claude's reasoning to Supabase
7. You see it on the **Today** screen

The progressive-overload logic lives in the system prompt in `src/lib/ai.js`. Edit the `SYSTEM_PROMPT` constant to change how the AI thinks (e.g. adjust rep ranges, deload triggers, exercise rotation cadence).

---

## Project structure

```
src/
  App.jsx                  ← Layout, tab navigation
  main.jsx                 ← Entry point
  index.css                ← Tailwind + global styles
  lib/
    supabase.js            ← DB client
    ai.js                  ← Claude API call + adaptive logic
  screens/
    TodayScreen.jsx        ← Live workout logging
    GenerateScreen.jsx     ← Trigger AI generation
    HistoryScreen.jsx      ← Past sessions, expandable
    SettingsScreen.jsx     ← API key, profile, bodyweight
public/
  favicon.svg
  icon-192.png             ← PWA home-screen icon
  icon-512.png
```

---

## Database schema (already set up in Supabase)

- `user_profile` — single row: name, goal, days/week, equipment, bodyweight, notes
- `exercises` — 44 seeded exercises with primary/secondary muscle, equipment, compound flag
- `workouts` — one row per session: date, type (push/pull/legs), status, RPE, energy
- `workout_sets` — one row per set: target + actual reps/weight, RPE, warmup flag
- `generated_plans` — Claude's reasoning + raw response per generation, for debugging and review

---

## What to build next

Ideas if you want to extend this:

- **Charts** on the History screen: volume per muscle group over time, e1RM progression per lift
- **Bodyweight tracking** chart on Settings
- **Notes during the workout** — free-form per-set notes (column already exists)
- **Exercise swap** — tap an exercise during the workout to replace it with another from the same muscle group
- **Rest timer** — auto-start when you complete a set
- **Deload trigger** — let you mark a session as a planned deload, AI adjusts intensity
- **Export to CSV** — download your full history

The schema and AI logic are designed to support all of the above without migrations.
