import { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { supabase } from '../../lib/supabase'

const COLORS = {
  chest: '#c0392b', back: '#2980b9', shoulders: '#8e44ad',
  quadriceps: '#27ae60', hamstrings: '#16a085', glutes: '#f39c12',
  biceps: '#e67e22', triceps: '#d35400', calves: '#7f8c8d', core: '#95a5a6',
}

export default function VolumeChart() {
  const [data, setData] = useState([])
  const [muscles, setMuscles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      const since = new Date()
      since.setDate(since.getDate() - 56)

      const { data: rows, error: err } = await supabase
        .from('workout_sets')
        .select('exercises!inner(primary_muscle), workouts!inner(completed_at)')
        .eq('is_warmup', false)
        .not('workouts.completed_at', 'is', null)
        .gte('workouts.completed_at', since.toISOString())

      if (cancelled) return
      if (err) {
        console.error('[VolumeChart] query failed:', err)
        setError('Failed to load volume data.')
        setLoading(false)
        return
      }

      const weekly = {}
      const muscleSet = new Set()

      for (const r of rows ?? []) {
        const completedAt = r.workouts?.completed_at
        if (!completedAt) continue
        const date = new Date(completedAt)
        const monday = new Date(date)
        monday.setDate(date.getDate() - ((date.getDay() + 6) % 7))
        const key = monday.toISOString().slice(5, 10)
        const muscle = r.exercises?.primary_muscle
        if (!muscle) continue
        muscleSet.add(muscle)
        if (!weekly[key]) weekly[key] = { week: key }
        weekly[key][muscle] = (weekly[key][muscle] ?? 0) + 1
      }

      setMuscles([...muscleSet])
      setData(Object.values(weekly).sort((a, b) => a.week.localeCompare(b.week)))
      setLoading(false)
    }
    load()
    return () => { cancelled = true }
  }, [])

  return (
    <div className="bg-ash rounded-xl p-4">
      <p className="font-mono text-[10px] text-steel tracking-widest mb-3">WEEKLY VOLUME · SETS</p>
      {loading && <p className="font-mono text-xs text-steel animate-pulse py-6 text-center">LOADING...</p>}
      {error && <p className="font-mono text-xs text-rust text-center py-6">{error}</p>}
      {!loading && !error && data.length === 0 && (
        <p className="font-mono text-xs text-smoke text-center py-6">No data yet.</p>
      )}
      {!loading && !error && data.length > 0 && (
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#222" />
            <XAxis dataKey="week" tick={{ fill: '#666', fontSize: 9, fontFamily: 'monospace' }} />
            <YAxis tick={{ fill: '#666', fontSize: 9, fontFamily: 'monospace' }} unit=" sets" width={40} />
            <Tooltip
              contentStyle={{ background: '#111', border: '1px solid #333', fontFamily: 'monospace', fontSize: 10 }}
            />
            {muscles.map((muscle) => (
              <Bar key={muscle} dataKey={muscle} stackId="a" fill={COLORS[muscle] ?? '#555'} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}
