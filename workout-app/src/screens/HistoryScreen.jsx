import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';

export default function HistoryScreen() {
  const [workouts, setWorkouts] = useState([]);
  const [expanded, setExpanded] = useState(null);
  const [setsByWorkout, setSetsByWorkout] = useState({});

  useEffect(() => {
    supabase
      .from('workouts')
      .select('*')
      .eq('status', 'completed')
      .order('date', { ascending: false })
      .limit(50)
      .then(({ data }) => setWorkouts(data ?? []));
  }, []);

  async function toggle(id) {
    if (expanded === id) {
      setExpanded(null);
      return;
    }
    setExpanded(id);
    if (!setsByWorkout[id]) {
      const { data } = await supabase
        .from('workout_sets')
        .select('*, exercises(name, primary_muscle)')
        .eq('workout_id', id)
        .order('set_number', { ascending: true });
      setSetsByWorkout((prev) => ({ ...prev, [id]: data ?? [] }));
    }
  }

  if (workouts.length === 0) {
    return (
      <div className="px-5 py-12 text-center">
        <div className="font-mono text-[10px] tracking-[0.2em] text-steel uppercase mb-3">No history yet</div>
        <h2 className="font-display text-3xl font-light leading-tight">
          Your record<br /><em className="italic">starts here.</em>
        </h2>
      </div>
    );
  }

  return (
    <div className="px-5 py-6 pb-32">
      <div className="font-mono text-[10px] tracking-[0.2em] text-steel uppercase mb-3">Archive</div>
      <h2 className="font-display text-4xl font-light leading-tight mb-6">
        {workouts.length} <em className="italic text-rust">session{workouts.length === 1 ? '' : 's'}</em>
      </h2>

      <div className="space-y-px">
        {workouts.map((w) => {
          const isOpen = expanded === w.id;
          const sets = setsByWorkout[w.id] ?? [];
          const exMap = {};
          for (const s of sets) (exMap[s.exercise_id] ??= { ex: s.exercises, sets: [] }).sets.push(s);
          const exGroups = Object.values(exMap);

          return (
            <div key={w.id} className="border-b border-smoke">
              <button
                onClick={() => toggle(w.id)}
                className="w-full py-4 flex items-center justify-between text-left tab-press"
              >
                <div className="flex-1">
                  <div className="font-mono text-[10px] tracking-[0.2em] text-steel uppercase mb-0.5">
                    {new Date(w.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                  </div>
                  <div className="font-display text-xl">
                    {capitalize(w.workout_type)}
                    {w.generated_by_ai && <span className="ml-2 font-mono text-[10px] text-rust">AI</span>}
                  </div>
                </div>
                <div className="text-right font-mono text-xs text-steel">
                  <div>RPE {w.overall_rpe ?? '—'}</div>
                  <div>E {w.energy_level ?? '—'}</div>
                </div>
              </button>

              {isOpen && (
                <div className="pb-4 space-y-3">
                  {exGroups.length === 0 && (
                    <div className="font-mono text-xs text-steel">Loading…</div>
                  )}
                  {exGroups.map((g) => (
                    <div key={g.ex?.name} className="border-l-2 border-rust pl-3">
                      <div className="font-display text-base mb-1">{g.ex?.name}</div>
                      <div className="space-y-0.5">
                        {g.sets
                          .filter((s) => !s.is_warmup)
                          .map((s) => (
                            <div key={s.id} className="font-mono text-xs text-steel grid grid-cols-4 gap-2">
                              <span>#{s.set_number}</span>
                              <span className="text-bone">{s.actual_weight ?? '—'} lb</span>
                              <span className="text-bone">{s.actual_reps ?? '—'} reps</span>
                              <span>RPE {s.rpe ?? '—'}</span>
                            </div>
                          ))}
                      </div>
                    </div>
                  ))}
                  {w.notes && (
                    <div className="font-display italic text-sm text-bone/80 mt-3">
                      &ldquo;{w.notes}&rdquo;
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function capitalize(s) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}
