import { useState, useEffect } from 'react'
import { generateProgram, getActiveProgram, getProgramSessions, getNextPendingSession, startProgramSession } from '../lib/program'
import WeekGrid from '../components/WeekGrid'

export default function ProgramScreen({ onStartWorkout }) {
  const [program, setProgram] = useState(null)
  const [sessions, setSessions] = useState([])
  const [nextSession, setNextSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [starting, setStarting] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState(null)

  useEffect(() => { loadProgram() }, [])

  async function loadProgram() {
    setLoading(true)
    try {
      const p = await getActiveProgram()
      if (p) {
        setProgram(p)
        const [s, next] = await Promise.all([
          getProgramSessions(p.id),
          getNextPendingSession(p.id),
        ])
        setSessions(s)
        setNextSession(next)
      }
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleGenerate() {
    setGenerating(true)
    setError(null)
    setProgress('')
    try {
      await generateProgram(setProgress)
      await loadProgram()
    } catch (e) {
      setError(e.message)
    } finally {
      setGenerating(false)
    }
  }

  async function handleStartWorkout() {
    if (!nextSession) return
    setStarting(true)
    try {
      await startProgramSession(nextSession)
      onStartWorkout()
    } catch (e) {
      setError(e.message)
      setStarting(false)
    }
  }

  const completedCount = sessions.filter((s) => s.status === 'completed').length
  const totalWorkouts = sessions.filter((s) => s.workout_type !== 'rest').length
  const currentWeek = nextSession?.week_number ?? (program ? 8 : 1)

  if (loading) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center pb-32">
        <span className="font-mono text-steel text-xs animate-pulse">LOADING...</span>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-ink text-bone pb-32">
      <div className="px-5 pt-12 pb-4 border-b border-smoke">
        <p className="font-mono text-[10px] tracking-[0.2em] text-steel uppercase">Iron Journal</p>
        <h1 className="font-mono text-4xl text-bone tracking-tight mt-1">Program</h1>
      </div>

      <div className="px-5 py-6 flex flex-col gap-5">
        {error && (
          <div className="bg-rust/10 border border-rust/30 rounded-xl px-4 py-3">
            <p className="font-mono text-xs text-rust">{error}</p>
          </div>
        )}

        {!program ? (
          <div className="flex flex-col items-center gap-6 pt-10">
            <div className="text-center">
              <p className="font-mono text-steel text-sm">NO ACTIVE PROGRAM</p>
              <p className="font-mono text-[11px] text-smoke mt-2 max-w-xs">
                Claude will design a custom 8-week hypertrophy block based on your profile and goals.
              </p>
            </div>
            {generating && (
              <p className="font-mono text-xs text-steel animate-pulse text-center">{progress}</p>
            )}
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="w-full bg-rust text-bone font-mono text-sm tracking-widest py-4 rounded-xl active:scale-95 transition-transform disabled:opacity-40"
            >
              {generating ? 'GENERATING...' : 'GENERATE NEW BLOCK'}
            </button>
          </div>
        ) : (
          <>
            {/* Block stats */}
            <div className="bg-ash rounded-xl p-4">
              <p className="font-mono text-[10px] text-steel tracking-widest">ACTIVE BLOCK</p>
              <p className="font-mono text-base text-bone mt-1">{program.name}</p>
              <div className="flex gap-6 mt-3">
                <div>
                  <p className="font-mono text-[10px] text-steel">WEEK</p>
                  <p className="font-mono text-2xl text-rust leading-none">
                    {currentWeek}<span className="text-steel text-sm">/8</span>
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] text-steel">SESSIONS</p>
                  <p className="font-mono text-2xl text-bone leading-none">
                    {completedCount}<span className="text-steel text-sm">/{totalWorkouts}</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Week grid */}
            <div className="bg-ash rounded-xl p-4">
              <p className="font-mono text-[10px] text-steel tracking-widest mb-3">OVERVIEW</p>
              <WeekGrid sessions={sessions} currentWeek={currentWeek} />
            </div>

            {/* Next session */}
            {nextSession ? (
              <div className="bg-ash rounded-xl p-4">
                <p className="font-mono text-[10px] text-steel tracking-widest">NEXT SESSION</p>
                <p className="font-mono text-base text-bone mt-1 uppercase">
                  Week {nextSession.week_number} · {nextSession.workout_type}
                  {nextSession.is_deload && (
                    <span className="ml-2 font-mono text-xs text-steel">(DELOAD)</span>
                  )}
                </p>
                <div className="mt-2 flex flex-col gap-1">
                  {[...new Map(
                    (nextSession.program_sets ?? [])
                      .filter((s) => !s.is_warmup)
                      .map((s) => [s.exercise_id, s])
                  ).values()].map((s) => (
                    <p key={s.exercise_id} className="font-mono text-[11px] text-steel">
                      · {s.exercises?.name}
                    </p>
                  ))}
                </div>
                <button
                  onClick={handleStartWorkout}
                  disabled={starting}
                  className="w-full mt-4 bg-rust text-bone font-mono text-sm tracking-widest py-3 rounded-xl active:scale-95 transition-transform disabled:opacity-40"
                >
                  {starting ? 'STARTING...' : 'START WORKOUT →'}
                </button>
              </div>
            ) : (
              <div className="bg-ash rounded-xl p-4 text-center flex flex-col gap-4">
                <p className="font-mono text-sm text-steel">BLOCK COMPLETE</p>
                {generating && (
                  <p className="font-mono text-xs text-steel animate-pulse">{progress}</p>
                )}
                <button
                  onClick={handleGenerate}
                  disabled={generating}
                  className="w-full bg-rust text-bone font-mono text-sm tracking-widest py-3 rounded-xl active:scale-95 transition-transform disabled:opacity-40"
                >
                  {generating ? 'GENERATING...' : 'GENERATE NEW BLOCK'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
