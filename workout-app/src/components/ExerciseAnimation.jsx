import { useState, useEffect } from 'react'
import BottomSheet from './BottomSheet'
import { fetchExerciseByName } from '../lib/exercisedb'

export default function ExerciseAnimation({ exerciseName, isOpen, onClose }) {
  const [exercise, setExercise] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!isOpen || !exerciseName) return
    setLoading(true)
    setError(null)
    setExercise(null)
    fetchExerciseByName(exerciseName)
      .then((data) => {
        setExercise(data)
        if (!data) setError('No animation found.')
      })
      .catch(() => setError('Failed to load.'))
      .finally(() => setLoading(false))
  }, [isOpen, exerciseName])

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="FORM GUIDE">
      {loading && (
        <div className="flex justify-center py-10">
          <span className="font-mono text-steel text-xs animate-pulse">LOADING...</span>
        </div>
      )}
      {error && (
        <p className="font-mono text-steel text-xs text-center py-10">{error}</p>
      )}
      {exercise && (
        <div className="flex flex-col gap-4">
          <p className="font-mono text-bone text-sm uppercase tracking-wide">{exercise.name}</p>
          <img
            src={exercise.gifUrl}
            alt={exercise.name}
            className="w-full max-w-xs mx-auto rounded-xl"
          />
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-ink rounded-lg p-3">
              <p className="font-mono text-[10px] text-steel mb-1 tracking-widest">TARGET</p>
              <p className="font-mono text-xs text-bone capitalize">{exercise.target}</p>
            </div>
            <div className="bg-ink rounded-lg p-3">
              <p className="font-mono text-[10px] text-steel mb-1 tracking-widest">EQUIPMENT</p>
              <p className="font-mono text-xs text-bone capitalize">{exercise.equipment}</p>
            </div>
          </div>
          {exercise.secondaryMuscles?.length > 0 && (
            <div className="bg-ink rounded-lg p-3">
              <p className="font-mono text-[10px] text-steel mb-1 tracking-widest">SECONDARY</p>
              <p className="font-mono text-xs text-bone capitalize">{exercise.secondaryMuscles.join(', ')}</p>
            </div>
          )}
        </div>
      )}
    </BottomSheet>
  )
}
