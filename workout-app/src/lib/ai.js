import { supabase } from './supabase.js';

// Build a compact training history string for Claude
async function buildTrainingContext({ historyCount = 8 } = {}) {
  const { data: profile } = await supabase
    .from('user_profile')
    .select('*')
    .limit(1)
    .single();

  const { data: workouts } = await supabase
    .from('workouts')
    .select('*')
    .eq('status', 'completed')
    .order('date', { ascending: false })
    .limit(historyCount);

  const workoutIds = (workouts ?? []).map((w) => w.id);
  let setsByWorkout = {};
  if (workoutIds.length > 0) {
    const { data: sets } = await supabase
      .from('workout_sets')
      .select('*, exercises(name, primary_muscle, is_compound)')
      .in('workout_id', workoutIds);
    for (const s of sets ?? []) {
      (setsByWorkout[s.workout_id] ??= []).push(s);
    }
  }

  // Determine which split day is up next based on rotation
  const lastTypes = (workouts ?? []).map((w) => w.workout_type);
  const split = ['push', 'pull', 'legs'];
  let nextType = 'push';
  if (lastTypes.length > 0) {
    const lastIdx = split.indexOf(lastTypes[0]);
    nextType = split[(lastIdx + 1) % split.length];
  }

  const historyLines = (workouts ?? []).map((w) => {
    const sets = (setsByWorkout[w.id] ?? []).filter((s) => !s.is_warmup);
    const byEx = {};
    for (const s of sets) {
      const name = s.exercises?.name ?? 'unknown';
      (byEx[name] ??= []).push(s);
    }
    const exLines = Object.entries(byEx).map(([name, ss]) => {
      const top = ss
        .map((s) => `${s.actual_weight ?? '-'}lb x ${s.actual_reps ?? '-'} @${s.rpe ?? '-'}`)
        .join(' / ');
      return `  - ${name}: ${top}`;
    });
    return `${w.date} [${w.workout_type}] energy:${w.energy_level ?? '-'} rpe:${w.overall_rpe ?? '-'}\n${exLines.join('\n')}`;
  });

  return {
    profile,
    nextType,
    historyText: historyLines.join('\n\n') || 'No prior workouts logged yet.',
    workoutCount: workouts?.length ?? 0
  };
}

const SYSTEM_PROMPT = `You are an expert hypertrophy coach designing a single training session.

You will receive:
- The lifter's profile and goals
- Their recent training history (most recent first)
- The split day to design (push, pull, or legs)
- A list of available exercises by ID

Your job: design ONE workout for the requested split day that intelligently progresses from prior sessions.

PRINCIPLES:
- Hypertrophy: 6-12 reps for main lifts, 8-15 for accessories, 12-20 for isolation
- Progressive overload: if the lifter hit target reps at RPE <= 8 last time, add weight (~2.5-5lb small lifts, 5-10lb big lifts). If RPE was 9-10 and reps fell short, repeat the weight.
- Volume: 4-6 exercises per session, 3-4 working sets each, ~16-22 total working sets
- Rotate exercise variations every 4-6 weeks to manage fatigue and avoid plateaus
- Compound first, isolation last
- If energy was low or RPE was high last session, slightly reduce volume or weight (deload signal)
- For PUSH: chest + shoulders + triceps. For PULL: back + biceps + rear delts. For LEGS: quads + hamstrings + glutes + calves.

OUTPUT FORMAT (strict JSON, no other text):
{
  "workout_type": "push" | "pull" | "legs",
  "reasoning": "2-4 sentences explaining what changed from last session and why",
  "exercises": [
    {
      "exercise_id": "<uuid from available exercises>",
      "exercise_name": "<for verification>",
      "sets": [
        { "set_number": 1, "target_reps": 8, "target_weight": 135, "is_warmup": false }
      ]
    }
  ]
}

Always include the exercise_id from the provided list. Never invent an exercise that isn't in the list.`;

export async function generateNextWorkout({ apiKey, onProgress }) {
  if (!apiKey) throw new Error('Anthropic API key required. Add it in Settings.');

  onProgress?.('Loading training history…');
  const { profile, nextType, historyText, workoutCount } = await buildTrainingContext();

  onProgress?.('Loading exercise library…');
  const { data: exercises } = await supabase
    .from('exercises')
    .select('id, name, primary_muscle, equipment, movement_pattern, is_compound');

  // Filter exercises relevant to the next split day
  const muscleMap = {
    push: ['chest', 'shoulders', 'triceps', 'front_delts', 'side_delts'],
    pull: ['back', 'lats', 'biceps', 'rear_delts', 'traps', 'rhomboids'],
    legs: ['quads', 'hamstrings', 'glutes', 'calves', 'adductors']
  };
  const relevantMuscles = muscleMap[nextType] ?? [];
  const filteredExercises = (exercises ?? []).filter((e) =>
    relevantMuscles.some((m) => e.primary_muscle?.toLowerCase().includes(m))
  );

  const exerciseList = filteredExercises
    .map((e) => `${e.id} | ${e.name} | ${e.primary_muscle} | ${e.is_compound ? 'compound' : 'isolation'}`)
    .join('\n');

  const userMessage = `LIFTER PROFILE:
- Goal: ${profile?.goal ?? 'hypertrophy'}
- Days/week: ${profile?.days_per_week ?? 3}
- Equipment: ${profile?.equipment ?? 'commercial_gym'}
- Bodyweight: ${profile?.bodyweight_lbs ?? 'unknown'} lbs
- Notes: ${profile?.notes ?? 'none'}

NEXT SESSION TYPE: ${nextType.toUpperCase()}

RECENT HISTORY (${workoutCount} sessions):
${historyText}

AVAILABLE EXERCISES FOR ${nextType.toUpperCase()} (use exercise_id from this list):
${exerciseList}

Design today's ${nextType} workout. Return strict JSON only.`;

  onProgress?.('Asking Claude to design today\'s session…');

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    },
    body: JSON.stringify({
      model: 'claude-opus-4-7',
      max_tokens: 2000,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userMessage }]
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Claude API error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const text = data.content?.find((c) => c.type === 'text')?.text ?? '';
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Could not parse JSON from Claude response.');

  const plan = JSON.parse(jsonMatch[0]);

  onProgress?.('Saving workout to database…');

  // Persist the workout
  const { data: workout, error: wErr } = await supabase
    .from('workouts')
    .insert({
      workout_type: plan.workout_type,
      status: 'planned',
      generated_by_ai: true
    })
    .select()
    .single();
  if (wErr) throw wErr;

  // Persist the sets
  const setsToInsert = [];
  for (const ex of plan.exercises) {
    for (const s of ex.sets) {
      setsToInsert.push({
        workout_id: workout.id,
        exercise_id: ex.exercise_id,
        set_number: s.set_number,
        target_reps: s.target_reps,
        target_weight: s.target_weight,
        is_warmup: s.is_warmup ?? false
      });
    }
  }
  const { error: sErr } = await supabase.from('workout_sets').insert(setsToInsert);
  if (sErr) throw sErr;

  // Persist generation reasoning
  await supabase.from('generated_plans').insert({
    workout_id: workout.id,
    context_summary: `${nextType} session, ${workoutCount} prior workouts considered`,
    reasoning: plan.reasoning,
    raw_response: data
  });

  return { workout, plan };
}
