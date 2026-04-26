import { useState, useEffect, useImperativeHandle, forwardRef } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { supabase } from '../../lib/supabase'

const BodyMetricsChart = forwardRef(function BodyMetricsChart({ onAddEntry }, ref) {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useImperativeHandle(ref, () => ({ reload: load }))

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    setError(null)
    const { data: rows, error: err } = await supabase
      .from('body_metrics')
      .select('date, bodyweight_lbs')
      .order('date', { ascending: true })
      .limit(90)
    if (err) {
      console.error('[BodyMetricsChart] query failed:', err)
      setError('Failed to load bodyweight data.')
      setLoading(false)
      return
    }
    setData((rows ?? []).map((r) => ({ date: r.date.slice(5), weight: r.bodyweight_lbs })))
    setLoading(false)
  }

  return (
    <div className="bg-ash rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="font-mono text-[10px] text-steel tracking-widest">BODYWEIGHT</p>
        <button
          onClick={onAddEntry}
          className="font-mono text-[10px] text-rust tracking-widest active:scale-95"
        >
          + LOG
        </button>
      </div>
      {loading && <p className="font-mono text-xs text-steel animate-pulse text-center py-6">LOADING...</p>}
      {error && <p className="font-mono text-xs text-rust text-center py-6">{error}</p>}
      {!loading && !error && data.length === 0 && (
        <p className="font-mono text-xs text-smoke text-center py-6">No entries yet. Tap + LOG to start.</p>
      )}
      {!loading && !error && data.length > 0 && (
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#222" />
            <XAxis dataKey="date" tick={{ fill: '#666', fontSize: 9, fontFamily: 'monospace' }} />
            <YAxis
              tick={{ fill: '#666', fontSize: 9, fontFamily: 'monospace' }}
              unit="lb"
              width={45}
              domain={['auto', 'auto']}
            />
            <Tooltip
              contentStyle={{ background: '#111', border: '1px solid #333', fontFamily: 'monospace', fontSize: 11 }}
              labelStyle={{ color: '#999' }}
              itemStyle={{ color: '#c0392b' }}
            />
            <Line
              type="monotone"
              dataKey="weight"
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
})

export default BodyMetricsChart
