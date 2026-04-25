import { useEffect, useState } from 'react';
import { generateNextWorkout } from '../lib/ai.js';
import { supabase } from '../lib/supabase.js';

export default function GenerateScreen({ onGenerated }) {
  const [apiKey, setApiKey] = useState('');
  const [hasPlanned, setHasPlanned] = useState(false);
  const [progress, setProgress] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    setApiKey(localStorage.getItem('anthropic_api_key') ?? '');
    supabase
      .from('workouts')
      .select('*')
      .in('status', ['planned', 'in_progress'])
      .then(({ data }) => setHasPlanned((data ?? []).length > 0));
    supabase
      .from('workouts')
      .select('date, workout_type, status')
      .eq('status', 'completed')
      .order('date', { ascending: false })
      .limit(5)
      .then(({ data }) => setRecent(data ?? []));
  }, []);

  async function handleGenerate() {
    setError(null);
    setBusy(true);
    try {
      await generateNextWorkout({
        apiKey,
        onProgress: (msg) => setProgress(msg)
      });
      onGenerated?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const lastType = recent[0]?.workout_type;
  const split = ['push', 'pull', 'legs'];
  const nextType = lastType ? split[(split.indexOf(lastType) + 1) % 3] : 'push';

  return (
    <div className="px-5 py-6 pb-32">
      <div className="font-mono text-[10px] tracking-[0.2em] text-steel uppercase mb-3">
        Adaptive Generation
      </div>
      <h2 className="font-display text-4xl font-light leading-tight mb-2">
        Build your<br /><em className="italic text-rust">next session.</em>
      </h2>
      <p className="text-steel text-sm mb-8 leading-relaxed">
        Claude reads your last 8 workouts &mdash; what you lifted, how it felt, where you stalled &mdash; and designs the next session against the principles of progressive overload.
      </p>

      {/* Next-up indicator */}
      <div className="border border-smoke p-5 mb-6">
        <div className="font-mono text-[10px] tracking-[0.2em] text-steel uppercase mb-2">Up next</div>
        <div className="flex items-baseline justify-between">
          <span className="font-display text-3xl font-light">
            {capitalize(nextType)} <span className="text-steel">day</span>
          </span>
          <span className="font-mono text-xs text-steel">
            {recent.length} prior {recent.length === 1 ? 'session' : 'sessions'}
          </span>
        </div>
        <div className="flex gap-1 mt-4">
          {split.map((s) => (
            <div
              key={s}
              className={`flex-1 h-1 ${s === nextType ? 'bg-rust' : 'bg-smoke'}`}
            />
          ))}
        </div>
        <div className="grid grid-cols-3 gap-1 mt-1 font-mono text-[9px] tracking-[0.15em] text-steel uppercase">
          {split.map((s) => (
            <div key={s} className={s === nextType ? 'text-rust' : ''}>
              {s}
            </div>
          ))}
        </div>
      </div>

      {/* Recent sessions */}
      {recent.length > 0 && (
        <div className="mb-6">
          <div className="font-mono text-[10px] tracking-[0.2em] text-steel uppercase mb-3">Last 5</div>
          <div className="space-y-1">
            {recent.map((w, i) => (
              <div key={i} className="flex justify-between font-mono text-xs text-steel border-b border-smoke/50 py-1.5">
                <span>{w.date}</span>
                <span className="text-bone">{w.workout_type}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {hasPlanned && !busy && (
        <div className="border border-rust/50 bg-rust/10 p-4 mb-6">
          <p className="text-sm text-bone">
            <span className="font-mono text-[10px] tracking-[0.2em] text-rust uppercase">Heads up</span><br />
            You already have a workout planned. Generating again will create another one.
          </p>
        </div>
      )}

      {!apiKey && (
        <div className="border border-smoke p-4 mb-6">
          <p className="text-sm text-steel">
            Add your Anthropic API key in <span className="text-bone">Settings</span> first.
          </p>
        </div>
      )}

      {error && (
        <div className="border border-rust/50 bg-rust/10 p-4 mb-6">
          <div className="font-mono text-[10px] tracking-[0.2em] text-rust uppercase mb-1">Error</div>
          <p className="text-sm text-bone">{error}</p>
        </div>
      )}

      <button
        onClick={handleGenerate}
        disabled={!apiKey || busy}
        className="tab-press w-full bg-rust text-bone py-4 font-display text-xl tracking-wide disabled:opacity-30 disabled:bg-smoke shadow-2xl shadow-rust/20"
      >
        {busy ? progress || 'Working…' : 'Generate Session →'}
      </button>

      {busy && (
        <div className="mt-4 font-mono text-[10px] tracking-[0.2em] text-rust uppercase animate-pulse text-center">
          {progress}
        </div>
      )}
    </div>
  );
}

function capitalize(s) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}
