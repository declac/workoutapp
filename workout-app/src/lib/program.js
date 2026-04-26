import { supabase } from './supabase'

const API_KEY_STORAGE = 'anthropic_api_key'

function getApiKey() {
  return localStorage.getItem(API_KEY_STORAGE)
}

// Mon=1 Wed=3 Fri=5 are workout days; rest of week is rest
const WEEK_TEMPLATE = [
  { day_of_week: 1, workout_type: 'push' },
  { day_of_week: 2, workout_type: 'rest' },
  { day_of_week: 3, workout_type: 'pull' },
  { day_of_week: 4, workout_type: 'rest' },
  { day_of_week: 5, workout_type: 'legs' },
  { day_of_week: 6, workout_type: 'rest' },
  { day_of_week: 7, workout_type: 'rest' },
]

function progressWeight(baseWeight, weekNumber, isCompound, isDeload) {
  if (isDeload) return Math.round((baseWeight * 0.7) / 2.5) * 2.5
  const increment = isCompound ? 5 : 2.5
  return baseWeight + increment * (weekNumber - 1)
}

function buildWeekSets(week1Sets, weekNumber, isDeload) {
  return week1Sets.map((s) => {
    if (s.is_warmup) return { ...s }
    const isCompound = s.is_compound ?? false
    const weight = progressWeight(s.target_weight, weekNumber, isCompound, isDeload)
    const reps = isDeload ? Math.max(6, s.target_reps - 2) : s.target_reps
    return { ...s, target_weight: weight, target_reps: reps }
  })
}

export async function generateProgram(onProgress) {
  const apiKey = getApiKey()
  if (!apiKey) throw new Error('No API key set in Profile')

  onProgress?.('Loading profile and exercises...')

  const [{ data: profile }, { data: exercises }] = await Promise.all([
    supabase.from('user_profile').select('*').single(),
    supabase.from('exercises').select('id, name, primary_muscle, equipment, is_compound'),
  ])
  if (!profile) throw new Error('Complete your profile before generating a program')

  const exerciseList = (exercises ?? [])
    .map((e) => `${e.id} | ${e.name} | ${e.primary_muscle} | ${e.equipment} | compound:${e.is_compound}`)
    .join('\n')

  const exerciseCompoundMap = new Map((exercises ?? []).map((e) => [e.id, !!e.is_compound]))

  const prompt = `Design week 1 of an 8-week PPL hypertrophy program for:
Name: ${profile.display_name}
Bodyweight: ${profile.bodyweight_lbs}lbs
Goal: ${profile.goal}
Equipment: ${profile.equipment}
Notes: ${profile.notes || 'none'}

Available exercises (id | name | primary_muscle | equipment | is_compound):
${exerciseList}

Return ONLY valid JSON — no markdown, no explanation:
{
  "program_name": "string",
  "sessions": {
    "push": [
      {
        "exercise_id": "exact uuid from the list",
        "sets": [
          { "set_number": 1, "target_weight": 95, "target_reps": 5, "is_warmup": true },
          { "set_number": 2, "target_weight": 135, "target_reps": 10, "is_warmup": false }
        ]
      }
    ],
    "pull": [ ... ],
    "legs": [ ... ]
  }
}

Rules:
- Push: chest/shoulders/triceps. 4-5 exercises, 3-4 working sets each.
- Pull: back/biceps. 4-5 exercises, 3-4 working sets each.
- Legs: quads/hamstrings/glutes/calves. 4-5 exercises, 3-4 working sets each.
- 1-2 warmup sets for compound moves (bench, squat, deadlift, row).
- Rep ranges: compounds 6-10, accessories 8-15, isolation 12-20.
- Use exercise_id values exactly as given in the list above.`

  onProgress?.('Generating your 8-week block with Claude...')

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-opus-4-7',
      max_tokens: 4096,
      messages: [{ role: 'user', content: prompt }],
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Claude API error: ${err}`)
  }

  const result = await res.json()
  const text = result.content[0].text
  const jsonMatch = text.match(/\{[\s\S]*\}/)
  if (!jsonMatch) throw new Error('Claude returned no JSON')
  const plan = JSON.parse(jsonMatch[0])

  onProgress?.('Saving program to database...')

  // Mark any existing active program as abandoned
  const { error: abandonErr } = await supabase
    .from('programs')
    .update({ status: 'abandoned' })
    .eq('status', 'active')
  if (abandonErr) throw abandonErr

  const { data: program, error: progErr } = await supabase
    .from('programs')
    .insert({ name: plan.program_name, total_weeks: 8, status: 'active' })
    .select()
    .single()

  if (progErr) throw progErr

  // Build all 8 weeks of sessions
  const week1Sets = {}
  for (const type of ['push', 'pull', 'legs']) {
    week1Sets[type] = (plan.sessions[type] ?? []).flatMap((ex) =>
      ex.sets.map((s) => ({ ...s, exercise_id: ex.exercise_id, is_compound: exerciseCompoundMap.get(ex.exercise_id) ?? false }))
    )
  }

  const sessionsToInsert = []
  for (let week = 1; week <= 8; week++) {
    const isDeload = week === 7
    for (const day of WEEK_TEMPLATE) {
      sessionsToInsert.push({
        program_id: program.id,
        week_number: week,
        day_of_week: day.day_of_week,
        workout_type: day.workout_type,
        is_deload: isDeload && day.workout_type !== 'rest',
        status: 'pending',
      })
    }
  }

  const { data: sessions, error: sessErr } = await supabase
    .from('program_sessions')
    .insert(sessionsToInsert)
    .select()

  if (sessErr) throw sessErr

  const setsToInsert = []
  for (const session of sessions) {
    if (session.workout_type === 'rest') continue
    const base = week1Sets[session.workout_type] ?? []
    const progressed = buildWeekSets(base, session.week_number, session.is_deload)
    for (const s of progressed) {
      setsToInsert.push({
        session_id: session.id,
        exercise_id: s.exercise_id,
        set_number: s.set_number,
        target_weight: s.target_weight,
        target_reps: s.target_reps,
        is_warmup: s.is_warmup,
      })
    }
  }

  const { error: setsErr } = await supabase.from('program_sets').insert(setsToInsert)
  if (setsErr) throw setsErr

  onProgress?.('Done!')
  return program
}

export async function getActiveProgram() {
  const { data } = await supabase
    .from('programs')
    .select('*')
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  return data
}

export async function getProgramSessions(programId) {
  const { data } = await supabase
    .from('program_sessions')
    .select('id, week_number, day_of_week, workout_type, is_deload, status, workout_id')
    .eq('program_id', programId)
    .order('week_number')
    .order('day_of_week')
  return data ?? []
}

export async function getNextPendingSession(programId) {
  const { data } = await supabase
    .from('program_sessions')
    .select('*, program_sets(*, exercises(*))')
    .eq('program_id', programId)
    .eq('status', 'pending')
    .neq('workout_type', 'rest')
    .order('week_number')
    .order('day_of_week')
    .limit(1)
    .maybeSingle()
  return data
}

export async function startProgramSession(session) {
  const { data: workout, error: wErr } = await supabase
    .from('workouts')
    .insert({
      date: new Date().toISOString().split('T')[0],
      workout_type: session.workout_type,
      status: 'planned',
      generated_by_ai: true,
    })
    .select()
    .single()

  if (wErr) throw wErr

  const setsToInsert = (session.program_sets ?? []).map((ps) => ({
    workout_id: workout.id,
    exercise_id: ps.exercise_id,
    set_number: ps.set_number,
    target_weight: ps.target_weight,
    target_reps: ps.target_reps,
    is_warmup: ps.is_warmup,
  }))

  const { error: sErr } = await supabase.from('workout_sets').insert(setsToInsert)
  if (sErr) throw sErr

  const { error: updateErr } = await supabase
    .from('program_sessions')
    .update({ status: 'in_progress', workout_id: workout.id })
    .eq('id', session.id)
  if (updateErr) throw updateErr

  return workout
}
