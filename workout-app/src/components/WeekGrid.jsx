const ABBR = { push: 'P', pull: 'PL', legs: 'L', rest: '·' }

export default function WeekGrid({ sessions, currentWeek }) {
  const weeks = {}
  for (const s of sessions) {
    if (!weeks[s.week_number]) weeks[s.week_number] = []
    weeks[s.week_number].push(s)
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid grid-cols-8 gap-1 mb-1">
        <div className="font-mono text-[9px] text-smoke text-center">WK</div>
        {['M','T','W','T','F','S','S'].map((d, i) => (
          <div key={i} className="font-mono text-[9px] text-smoke text-center">{d}</div>
        ))}
      </div>

      {Object.entries(weeks).map(([week, days]) => {
        const wNum = parseInt(week)
        const isCurrent = wNum === currentWeek
        return (
          <div key={week} className="grid grid-cols-8 gap-1 items-center">
            <div className={`font-mono text-[9px] text-center ${isCurrent ? 'text-rust' : 'text-steel'}`}>
              {week}{wNum === 7 ? '*' : ''}
            </div>
            {days
              .sort((a, b) => a.day_of_week - b.day_of_week)
              .map((s) => (
                <div
                  key={s.id}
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
              ))}
          </div>
        )
      })}
      <p className="font-mono text-[9px] text-smoke mt-1">* deload week</p>
    </div>
  )
}