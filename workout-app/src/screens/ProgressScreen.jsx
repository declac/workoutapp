import { useState, useRef } from 'react'
import StrengthChart from '../components/charts/StrengthChart'
import VolumeChart from '../components/charts/VolumeChart'
import BodyMetricsChart from '../components/charts/BodyMetricsChart'
import BottomSheet from '../components/BottomSheet'
import { supabase } from '../lib/supabase'

export default function ProgressScreen() {
  const [showLog, setShowLog] = useState(false)
  const [weight, setWeight] = useState('')
  const [saving, setSaving] = useState(false)
  const bodyChartRef = useRef(null)

  async function handleSaveWeight() {
    const val = parseFloat(weight)
    if (isNaN(val) || val <= 0) return
    setSaving(true)
    const { error } = await supabase.from('body_metrics').insert({
      date: new Date().toISOString().split('T')[0],
      bodyweight_lbs: val,
    })
    if (error) {
      console.error('[ProgressScreen] failed to save bodyweight:', error)
    } else {
      setWeight('')
      setShowLog(false)
      bodyChartRef.current?.reload()
    }
    setSaving(false)
  }

  return (
    <div className="min-h-screen bg-ink text-bone pb-32">
      <div className="px-5 pt-12 pb-4 border-b border-smoke">
        <p className="font-mono text-[10px] tracking-[0.2em] text-steel uppercase">Iron Journal</p>
        <h1 className="font-mono text-4xl text-bone tracking-tight mt-1">Progress</h1>
      </div>

      <div className="px-5 py-6 flex flex-col gap-4">
        <StrengthChart />
        <VolumeChart />
        <BodyMetricsChart ref={bodyChartRef} onAddEntry={() => setShowLog(true)} />
      </div>

      <BottomSheet isOpen={showLog} onClose={() => setShowLog(false)} title="LOG BODYWEIGHT">
        <div className="flex flex-col gap-4">
          <div>
            <label className="font-mono text-[10px] text-steel tracking-widest block mb-2">WEIGHT (LBS)</label>
            <input
              type="number"
              inputMode="decimal"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="185"
              className="w-full bg-ink text-bone font-mono text-2xl p-3 rounded-lg border border-smoke focus:border-rust outline-none"
              autoFocus
            />
          </div>
          <button
            onClick={handleSaveWeight}
            disabled={saving || !weight}
            className="w-full bg-rust text-bone font-mono text-sm tracking-widest py-4 rounded-xl active:scale-95 transition-transform disabled:opacity-40"
          >
            {saving ? 'SAVING...' : 'SAVE'}
          </button>
        </div>
      </BottomSheet>
    </div>
  )
}
