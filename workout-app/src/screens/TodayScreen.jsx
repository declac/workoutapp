import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import ExerciseAnimation from '../components/ExerciseAnimation';
import RestTimer from '../components/RestTimer';

export default function TodayScreen() {
  const [workout, setWorkout] = useState(null);
  const [sets, setSets] = useState([]);
  const [exercises, setExercises] = useState({});
  const [loading, setLoading] = useState(true);
  const [reasoning, setReasoning] = useState(null);
  const [animationExercise, setAnimationExercise] = useState(null);
  const [showAnimation, setShowAnimation] = useState(false);
  const [restDuration, setRestDuration] = useState(null);
  const [programSession, setProgramSession] = useState(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    const { data: w } = await supabase
      .from('workouts')
      .select('*')
      .in('status', ['planned', 'in_progress'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!w) {
      setWorkout(null);
      setLoading(false);
      return;
    }

    const { data: s } = await supabase
      .from('workout_sets')
      .select('*, exercises(*)')
      .eq('workout_id', w.id)
      .order('set_number', { ascending: true });

    const exMap = {};
    for (const set of s ?? []) {
      const exId = set.exercise_id;
      (exMap[exId] ??= { exercise: set.exercises, sets: [] }).sets.push(set);
    }

    const { data: plan } = await supabase
      .from('generated_plans')
      .select('reasoning')
      .eq('workout_id', w.id)
      .maybeSingle();

    // Load program session context for the header
    try {
      const { data: ps } = await supabase
        .from('program_sessions')
        .select('id, week_number, day_of_week, workout_type, is_deload')
        .eq('workout_id', w.id)
        .maybeSingle();
      setProgramSession(ps ?? null);
    } catch (e) { console.error('Failed to load program session:', e); }

    setWorkout(w);
    setSets(s ?? []);
    setExercises(exMap);
    setReasoning(plan?.reasoning ?? null);
    setLoading(false);
  }

  async function updateSet(setId, patch) {
    setSets((prev) => prev.map((s) => (s.id === setId ? { ...s, ...patch } : s)));
    await supabase.from('workout_sets').update(patch).eq('id', setId);
  }

  async function completeWorkout() {
    if (!workout) return;
    const overallRpe = prompt('Overall RPE for this session (1-10)?');
    const energy = prompt('Energy level today (1-5)?');
    await supabase
      .from('workouts')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
        overall_rpe: overallRpe ? Number(overallRpe) : null,
        energy_level: energy ? Number(energy) : null
      })
      .eq('id', workout.id);

    // Mark program session as completed if linked
    if (programSession?.id) {
      await supabase
        .from('program_sessions')
        .update({ status: 'completed' })
        .eq('id', programSession.id);
    }

    load();
  }

  async function startWorkout() {
    if (!workout) return;
    await supabase.from('workouts').update({ status: 'in_progress' }).eq('id', workout.id);
    load();
  }

  if (loading) {
    return <Loading />;
  }

  if (!workout) {
    return (
      <div className="px-5 py-12 text-center">
        <div className="font-mono text-[10px] tracking-[0.2em] text-steel uppercase mb-3">No session loaded</div>
        <h2 className="font-display text-3xl font-light leading-tight mb-4">
          Nothing planned.<br /><em className="italic">Generate one.</em>
        </h2>
        <p className="text-steel text-sm max-w-xs mx-auto">
          Tap <span className="text-bone">Program</span> below and start your next session.
        </p>
      </div>
    );
  }

  const exerciseGroups = Object.values(exercises);
  const totalSets = sets.filter((s) => !s.is_warmup).length;
  const completedSets = sets.filter((s) => !s.is_warmup && s.actual_reps != null).length;

  return (
    <div className="pb-32">
      {/* Program session header */}
      {programSession && (
        <div className="px-5 py-2 bg-rust/10 border-b border-rust/20">
          <p className="font-mono text-[10px] tracking-[0.2em] text-rust uppercase">
            Week {programSession.week_number} · Day {programSession.day_of_week}
            {programSession.is_deload && ' · DELOAD'}
          </p>
        </div>
      )}

      {/* Workout header */}
      <div className="px-5 py-6 border-b border-smoke">
        <div className="flex items-baseline justify-between mb-3">
          <span className="font-mono text-[10px] tracking-[0.2em] text-rust uppercase">
            Day · {workout.workout_type}
          </span>
          <span className="font-mono text-[10px] text-steel">
            {completedSets}/{totalSets} sets
          </span>
        </div>
        <h2 className="font-display text-5xl font-light leading-none mb-1 tracking-tight">
          {capitalize(workout.workout_type)}
        </h2>
        <div className="font-mono text-xs text-steel mt-2">
          {workout.generated_by_ai ? 'GENERATED · AI' : 'MANUAL'} · STATUS: {workout.status.toUpperCase()}
        </div>
        {reasoning && (
          <details className="mt-4">
            <summary className="font-mono text-[10px] tracking-[0.2em] text-steel uppercase cursor-pointer">
              Coach&rsquo;s reasoning ↓
            </summary>
            <p className="text-sm text-bone/80 mt-2 leading-relaxed font-display italic">
              &ldquo;{reasoning}&rdquo;
            </p>
          </details>
        )}
      </div>

      {/* Exercises */}
      <div>
        {exerciseGroups.map((group, idx) => (
          <ExerciseBlock
            key={group.exercise.id}
            index={idx + 1}
            group={group}
            onUpdateSet={updateSet}
            onShowAnimation={(name) => {
              setAnimationExercise(name);
              setShowAnimation(true);
            }}
            onSetLogged={(isWarmup) => {
              if (isWarmup) return;
              const duration = parseInt(localStorage.getItem('rest_working') ?? '90', 10);
              setRestDuration(duration);
            }}
          />
        ))}
      </div>

      {/* Bottom actions */}
      <div className="fixed bottom-20 left-0 right-0 px-5 pointer-events-none safe-bottom">
        <div className="max-w-md mx-auto pointer-events-auto">
          {workout.status === 'planned' ? (
            <button
              onClick={startWorkout}
              className="tab-press w-full bg-rust text-bone py-4 font-display text-xl tracking-wide shadow-2xl shadow-rust/30"
            >
              Begin Session →
            </button>
          ) : (
            <button
              onClick={completeWorkout}
              className="tab-press w-full bg-bone text-ink py-4 font-display text-xl tracking-wide shadow-2xl"
            >
              Finish Session ✓
            </button>
          )}
        </div>
      </div>

      {/* Overlays */}
      <ExerciseAnimation
        exerciseName={animationExercise}
        isOpen={showAnimation}
        onClose={() => setShowAnimation(false)}
      />
      {restDuration != null && (
        <RestTimer
          duration={restDuration}
          onDismiss={() => setRestDuration(null)}
        />
      )}
    </div>
  );
}

function ExerciseBlock({ group, index, onUpdateSet, onShowAnimation, onSetLogged }) {
  const [collapsed, setCollapsed] = useState(false);
  const ex = group.exercise;
  const workingSets = group.sets.filter((s) => !s.is_warmup);
  const completed = workingSets.filter((s) => s.actual_reps != null).length;

  return (
    <div className="border-b border-smoke">
      <button
        onClick={() => setCollapsed((c) => !c)}
        className="w-full px-5 py-4 flex items-baseline justify-between text-left tab-press"
      >
        <div className="flex-1 min-w-0">
          <div className="font-mono text-[10px] tracking-[0.2em] text-steel uppercase">
            Lift {String(index).padStart(2, '0')} · {ex?.primary_muscle}
          </div>
          <div className="flex items-baseline gap-2 mt-0.5">
            <h3 className="font-display text-2xl font-light truncate">{ex?.name}</h3>
            {ex?.name && (
              <button
                onClick={(e) => { e.stopPropagation(); onShowAnimation(ex.name); }}
                className="font-mono text-[11px] text-steel active:scale-95 flex-shrink-0 leading-none"
              >
                ⓘ
              </button>
            )}
          </div>
        </div>
        <div className="ml-4 font-mono text-xs text-steel">
          {completed}/{workingSets.length}
        </div>
      </button>

      {!collapsed && (
        <div className="px-5 pb-5">
          <div className="grid grid-cols-[24px_1fr_1fr_1fr_36px] gap-2 mb-2 font-mono text-[9px] tracking-[0.15em] text-steel uppercase">
            <div>#</div>
            <div>Weight</div>
            <div>Reps</div>
            <div>RPE</div>
            <div className="text-right">✓</div>
          </div>
          {group.sets.map((s) => (
            <SetRow
              key={s.id}
              set={s}
              onUpdate={(p) => onUpdateSet(s.id, p)}
              onSetLogged={() => onSetLogged(s.is_warmup)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function SetRow({ set, onUpdate, onSetLogged }) {
  const [weight, setWeight] = useState(set.actual_weight ?? '');
  const [reps, setReps] = useState(set.actual_reps ?? '');
  const [rpe, setRpe] = useState(set.rpe ?? '');
  const done = set.actual_reps != null;

  function commit() {
    const patch = {
      actual_weight: weight === '' ? null : Number(weight),
      actual_reps: reps === '' ? null : Number(reps),
      rpe: rpe === '' ? null : Number(rpe)
    };
    const wasCompleted = set.actual_reps != null;
    const nowCompleted = patch.actual_reps != null;
    onUpdate(patch);
    if (!wasCompleted && nowCompleted) onSetLogged();
  }

  return (
    <div
      className={`grid grid-cols-[24px_1fr_1fr_1fr_36px] gap-2 items-center py-2 border-t border-smoke/50 ${
        set.is_warmup ? 'opacity-50' : ''
      }`}
    >
      <div className="font-mono text-xs text-steel">
        {set.is_warmup ? 'W' : set.set_number}
      </div>
      <input
        type="number"
        inputMode="decimal"
        placeholder={set.target_weight?.toString() ?? '—'}
        value={weight}
        onChange={(e) => setWeight(e.target.value)}
        onBlur={commit}
        className="bg-ash border border-smoke rounded px-2 py-2 font-mono text-sm text-bone focus:border-rust focus:outline-none"
      />
      <input
        type="number"
        inputMode="numeric"
        placeholder={set.target_reps?.toString() ?? '—'}
        value={reps}
        onChange={(e) => setReps(e.target.value)}
        onBlur={commit}
        className="bg-ash border border-smoke rounded px-2 py-2 font-mono text-sm text-bone focus:border-rust focus:outline-none"
      />
      <input
        type="number"
        inputMode="decimal"
        step="0.5"
        placeholder="—"
        value={rpe}
        onChange={(e) => setRpe(e.target.value)}
        onBlur={commit}
        className="bg-ash border border-smoke rounded px-2 py-2 font-mono text-sm text-bone focus:border-rust focus:outline-none"
      />
      <div className="text-right">
        <span className={`font-mono text-lg ${done ? 'text-rust' : 'text-smoke'}`}>
          {done ? '●' : '○'}
        </span>
      </div>
    </div>
  );
}

function Loading() {
  return (
    <div className="px-5 py-12">
      <div className="font-mono text-[10px] tracking-[0.2em] text-steel uppercase animate-pulse">
        Loading…
      </div>
    </div>
  );
}

function capitalize(s) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}
