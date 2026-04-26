import { useState, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { supabase } from '../../lib/supabase'

function epleyE1RM(weight, reps) {
  return reps === 1 ? weight : Math.round(weight * (1 + reps / 30))
}

export default function StrengthChart() {
  const [exercises, setExercises] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [chartData, setChartData] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    supabase
      .from('exercises')
      .select('id, name')
      .eq('is_compound', true)
      .order('name')
      .then(({ data, error }) => {
        if (error) {
          console.error('[StrengthChart] exercises query failed:', error)
          return
        }
        const exs = data ?? []
        setExercises(exs)
        if (exs.length) setSelectedId(exs[0].id)
      })
  }, [])

  useEffect(() => {
    if (!selectedId) return
    let cancelled = false
    setLoading(true)
    supabase
      .from('workout_sets')
      .select('actual_weight, actual_reps, workouts!inner(completed_at)')
      .eq('exercise_id', selectedId)
      .eq('is_warmup', false)
      .not('actual_weight', 'is', null)
      .not('actual_reps', 'is', null)
      .not('workouts.completed_at', 'is', null)
      .then(({ data: rows, error }) => {
        if (cancelled) return
        if (error) {
          console.error('[StrengthChart] sets query failed:', error)
          return
        }
        const byDate = {}
        for (const r of rows ?? []) {
          const date = r.workouts?.completed_at?.slice(0, 10)
          if (!date) continue
          const e1rm = epleyE1RM(r.actual_weight, r.actual_reps)
          if (!byDate[date] || e1rm > byDate[date]) byDate[date] = e1rm
        }
        const sorted = Object.entries(byDate)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, e1rm]) => ({ date: date.slice(5), e1rm }))
        setChartData(sorted)
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [selectedId])

  return (
    <div className="bg-ash rounded-xl p-4">
      <p className="font-mono text-[10px] text-steel tracking-widest mb-3">STRENGTH · e1RM</p>
      <select
        value={selectedId ?? ''}
        onChange={(e) => setSelectedId(e.target.value)}
        className="w-full bg-ink text-bone font-mono text-xs p-2 rounded-lg border border-smoke mb-4 focus:border-rust outline-none"
      >
        {exercises.map((ex) => (
          <option key={ex.id} value={ex.id}>{ex.name}</option>
        ))}
      </select>
      {loading && <p className="font-mono text-xs text-steel animate-pulse text-center py-6">LOADING...</p>}
      {!loading && chartData.length === 0 && (
        <p className="font-mono text-xs text-smoke text-center py-6">No data yet — log some sets first.</p>
      )}
      {!loading && chartData.length > 0 && (
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#222" />
            <XAxis dataKey="date" tick={{ fill: '#666', fontSize: 9, fontFamily: 'monospace' }} />
            <YAxis tick={{ fill: '#666', fontSize: 9, fontFamily: 'monospace' }} unit="lb" width={40} />
            <Tooltip
              contentStyle={{ background: '#111', border: '1px solid #333', fontFamily: 'monospace', fontSize: 11 }}
              labelStyle={{ color: '#999' }}
              itemStyle={{ color: '#c0392b' }}
            />
            <Line
              type="monotone"
              dataKey="e1rm"
              stroke="#c0392b"
              strokeWidth={2}
              dot={{ fill: '#c0392b', r: 3 }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}
