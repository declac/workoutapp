const ABBR = { push: 'P', pull: 'PL', legs: 'L', rest: '·' }
const DAY_KEYS = [1, 2, 3, 4, 5, 6, 7]

export default function WeekGrid({ sessions, currentWeek }) {
  // Group sessions by week then by day_of_week
  const byWeek = {}
  for (const s of sessions) {
    if (!byWeek[s.week_number]) byWeek[s.week_number] = {}
    byWeek[s.week_number][s.day_of_week] = s
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid grid-cols-8 gap-1 mb-1">
        <div className="font-mono text-[9px] text-smoke text-center">WK</div>
        {['M','T','W','T','F','S','S'].map((d, i) => (
          <div key={i} className="font-mono text-[9px] text-smoke text-center">{d}</div>
        ))}
      </div>

      {Array.from({ length: 8 }, (_, i) => i + 1).map((wNum) => {
        const isCurrent = wNum === currentWeek
        const weekSessions = byWeek[wNum] ?? {}
        return (
          <div key={wNum} className="grid grid-cols-8 gap-1 items-center">
            <div className={`font-mono text-[9px] text-center ${isCurrent ? 'text-rust' : 'text-steel'}`}>
              {wNum}{wNum === 7 ? '*' : ''}
            </div>
            {DAY_KEYS.map((day) => {
              const s = weekSessions[day]
              if (!s) return <div key={day} className="font-mono text-[9px] text-center text-smoke/30">·</div>
              return (
                <div
                  key={day}
                  className={`rounded text-center py-1 font-mono text-[9px] ${
                    s.status === 'completed'
                      ? 'bg-rust/20 text-rust'
                      : s.workout_type === 'rest'
                      ? 'text-smoke'
                      : isCurrent && s.status === 'pending'
                      ? 'bg-ash text-bone'
                      : 'bg-ash/50 text-steel'
                  }`}
                >
                  {s.status === 'completed' ? '✓' : ABBR[s.workout_type]}
                </div>
              )
            })}
          </div>
        )
      })}
      <p className="font-mono text-[9px] text-smoke mt-1">* deload week</p>
    </div>
  )
}