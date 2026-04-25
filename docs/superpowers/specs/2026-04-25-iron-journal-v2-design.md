# Iron Journal v2 — Design Spec
Date: 2026-04-25

## Overview
Personal hypertrophy training PWA for a single user. Restructured around a multi-week AI-generated program block as the center of the experience. Built mobile-first with Vite/React, Supabase (Postgres), Tailwind, Claude API.

## Navigation (4 tabs)
- **TODAY** — active workout logging, form animations, rest timer
- **PROGRAM** — current block overview, week grid, generate new block
- **PROGRESS** — strength/volume/body metrics charts
- **PROFILE** — settings, coach notes, bodyweight log

Generate screen is retired; replaced by Program screen's "Start New Block" flow.

## Program Screen
- **No active program:** Single "Generate New Block" CTA. Claude designs a full 8-week hypertrophy program upfront — every session, exercise, sets, rep ranges, progression targets, deload week (week 7). Saved entirely to Supabase before day one.
- **Active program:** Header shows block name, week X of 8, days remaining. Week grid (7 columns) shows split type per day (Push/Pull/Legs/Rest) with completion checkmarks. Current week's sessions listed below. "Start Today's Workout" routes to Today screen and locks in that session.
- **Generation:** Claude receives profile, coach notes, bodyweight, full exercise library. Returns structured JSON for all 8 weeks. Saved to `programs`, `program_sessions`, `program_sets` tables.

## Today Screen Upgrades
- **Form animations:** Info icon on each exercise name. Tap → bottom sheet with looping GIF from ExerciseDB API (free, no key), muscle diagram, equipment info. Dismiss by tap-outside or swipe-down.
- **Set logging:** Unchanged — weight/reps/RPE per set, warmup vs working sets.
- **Rest timer:** Auto-starts after marking a set complete. 90s for working sets, 60s for accessories (configurable in Profile). Circular countdown. Tap to dismiss early.
- **Session header:** Shows week X / day Y of current program block.
- **Exercise swap:** Long-press any exercise → swap option. Claude picks substitute from same muscle group. Swap logged for program continuity.

## Progress Screen (new)
Three chart sections, all mobile-optimized:
1. **Strength progression** — line chart per exercise showing e1RM or top set weight over time. Exercise picker dropdown.
2. **Volume tracking** — bar chart of weekly sets per muscle group. Toggle by muscle group.
3. **Body metrics** — line chart of bodyweight over time. Log new entry from this screen.

Chart library: Recharts (already React-compatible, responsive).

## Profile Screen (replaces Settings)
- All existing settings (API key, display name, bodyweight, height, coach notes)
- Rest timer defaults (working set duration, accessory duration)
- Bodyweight log: list of entries with date, tap to add new entry

## Data Model Changes
New tables needed:
- `programs` — id, name, total_weeks, status (active/completed), created_at
- `program_sessions` — id, program_id, week_number, day_number, workout_type, status
- `program_sets` — id, program_session_id, exercise_id, set_number, target_weight, target_reps, is_warmup
- `body_metrics` — id, date, bodyweight_lbs (already partially exists in user_profile, needs its own log table)

Existing `workouts` and `workout_sets` tables remain for actual logged data.

## Exercise Animations
Source: ExerciseDB API (`https://exercisedb.p.rapidapi.com`) — free tier, returns GIF URLs per exercise. Fetch on-demand when bottom sheet opens, cache in component state. Match by exercise name or manual mapping for the 44 seeded exercises.

## Key Constraints
- Mobile-first: all touch targets ≥ 44px, bottom sheet gestures, safe-area insets
- Single user: no auth complexity
- PWA: offline reads work, writes queue when offline
- Existing design system (ink/bone/rust/steel/ash/smoke colors, monospace headers) preserved
