import { useState, useEffect, useRef } from 'react'

const RADIUS = 40
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export default function RestTimer({ duration, onDismiss }) {
  const [remaining, setRemaining] = useState(duration)
  const intervalRef = useRef(null)
  const onDismissRef = useRef(onDismiss)

  useEffect(() => { onDismissRef.current = onDismiss }, [onDismiss])

  useEffect(() => {
    setRemaining(duration)
    intervalRef.current = setInterval(() => {
      setRemaining((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => clearInterval(intervalRef.current)
  }, [duration])

  useEffect(() => {
    if (remaining === 0) {
      clearInterval(intervalRef.current)
      onDismissRef.current()
    }
  }, [remaining])

  const strokeDashoffset = CIRCUMFERENCE * (1 - remaining / duration)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70"
      onClick={onDismiss}
    >
      <div className="flex flex-col items-center gap-2 bg-ash rounded-2xl px-10 py-8">
        <p className="font-mono text-[10px] text-steel tracking-widest">REST</p>
        <div className="relative flex items-center justify-center">
          <svg width="100" height="100" className="-rotate-90">
            <circle cx="50" cy="50" r={RADIUS} fill="none" stroke="#2a2a2a" strokeWidth="6" />
            <circle
              cx="50" cy="50" r={RADIUS}
              fill="none"
              stroke="#c0392b"
              strokeWidth="6"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 1s linear' }}
            />
          </svg>
          <span className="absolute font-mono text-3xl text-bone">{Math.max(1, remaining)}</span>
        </div>
        <p className="font-mono text-[10px] text-smoke tracking-widest">TAP TO SKIP</p>
      </div>
    </div>
  )
}
