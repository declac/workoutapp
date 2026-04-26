import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';

export default function ProfileScreen() {
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [profile, setProfile] = useState(null);
  const [name, setName] = useState('');
  const [bw, setBw] = useState('');
  const [height, setHeight] = useState('');
  const [notes, setNotes] = useState('');
  const [saved, setSaved] = useState(false);
  const [restWorking, setRestWorking] = useState(
    () => localStorage.getItem('rest_working') ?? '90'
  )
  const [restAccessory, setRestAccessory] = useState(
    () => localStorage.getItem('rest_accessory') ?? '60'
  )

  useEffect(() => {
    setApiKey(localStorage.getItem('anthropic_api_key') ?? '');
    supabase.from('user_profile').select('*').single().then(({ data }) => {
      if (data) {
        setProfile(data);
        setName(data.display_name ?? '');
        setBw(data.bodyweight_lbs ?? '');
        setHeight(data.height_in ?? '');
        setNotes(data.notes ?? '');
      }
    });
  }, []);

  function saveKey() {
    localStorage.setItem('anthropic_api_key', apiKey);
    flash();
  }

  async function saveProfile() {
    if (!profile) return;
    await supabase
      .from('user_profile')
      .update({
        display_name: name,
        bodyweight_lbs: bw === '' ? null : Number(bw),
        height_in: height === '' ? null : Number(height),
        notes: notes || null,
        updated_at: new Date().toISOString()
      })
      .eq('id', profile.id);
    flash();
  }

  function saveRestTimer() {
    localStorage.setItem('rest_working', restWorking)
    localStorage.setItem('rest_accessory', restAccessory)
    flash()
  }

  function flash() {
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  return (
    <div className="px-5 py-6 pb-32">
      <div className="font-mono text-[10px] tracking-[0.2em] text-steel uppercase mb-3">Configuration</div>
      <h2 className="font-display text-4xl font-light leading-tight mb-8">
        Tune the<br /><em className="italic">machine.</em>
      </h2>

      {saved && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 bg-rust px-4 py-2 font-mono text-[10px] tracking-[0.2em] uppercase z-50">
          Saved
        </div>
      )}

      {/* API Key */}
      <Section label="API · 01" title="Claude API Key">
        <p className="text-xs text-steel mb-3 leading-relaxed">
          Stored locally on this device only. Get one at <span className="text-bone">console.anthropic.com</span>.
        </p>
        <div className="flex gap-2 mb-2">
          <input
            type={showKey ? 'text' : 'password'}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="sk-ant-…"
            className="flex-1 bg-ash border border-smoke px-3 py-2.5 font-mono text-xs text-bone focus:border-rust focus:outline-none"
          />
          <button
            onClick={() => setShowKey((s) => !s)}
            className="tab-press border border-smoke px-3 font-mono text-[10px] tracking-[0.2em] uppercase text-steel"
          >
            {showKey ? 'Hide' : 'Show'}
          </button>
        </div>
        <button
          onClick={saveKey}
          className="tab-press w-full bg-bone text-ink py-2.5 font-mono text-[10px] tracking-[0.2em] uppercase"
        >
          Save Key
        </button>
      </Section>

      {/* Profile */}
      <Section label="Profile · 02" title="Stats">
        <Field label="Name">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-ash border border-smoke px-3 py-2.5 font-mono text-sm text-bone focus:border-rust focus:outline-none"
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Bodyweight (lb)">
            <input
              type="number"
              inputMode="decimal"
              value={bw}
              onChange={(e) => setBw(e.target.value)}
              className="w-full bg-ash border border-smoke px-3 py-2.5 font-mono text-sm text-bone focus:border-rust focus:outline-none"
            />
          </Field>
          <Field label="Height (in)">
            <input
              type="number"
              inputMode="decimal"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              className="w-full bg-ash border border-smoke px-3 py-2.5 font-mono text-sm text-bone focus:border-rust focus:outline-none"
            />
          </Field>
        </div>
        <Field label="Coach notes (injuries, preferences, focus areas)">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="e.g. Avoid heavy overhead pressing, left pinky trigger finger affects grip on rows"
            className="w-full bg-ash border border-smoke px-3 py-2.5 font-mono text-xs text-bone focus:border-rust focus:outline-none resize-none"
          />
        </Field>
        <button
          onClick={saveProfile}
          className="tab-press w-full bg-bone text-ink py-2.5 font-mono text-[10px] tracking-[0.2em] uppercase"
        >
          Save Profile
        </button>
      </Section>

      {/* Defaults read-only */}
      <Section label="Plan · 03" title="Training Defaults">
        <Row label="Goal" value={profile?.goal ?? '—'} />
        <Row label="Days / week" value={profile?.days_per_week ?? '—'} />
        <Row label="Equipment" value={(profile?.equipment ?? '—').replace('_', ' ')} />
      </Section>

      {/* Rest Timer */}
      <Section label="Timer · 04" title="Rest Timer">
        <Field label="Working Sets (seconds)">
          <input
            type="number"
            inputMode="numeric"
            value={restWorking}
            onChange={(e) => setRestWorking(e.target.value)}
            className="w-full bg-ash border border-smoke px-3 py-2.5 font-mono text-sm text-bone focus:border-rust focus:outline-none"
          />
        </Field>
        <Field label="Accessory Sets (seconds)">
          <input
            type="number"
            inputMode="numeric"
            value={restAccessory}
            onChange={(e) => setRestAccessory(e.target.value)}
            className="w-full bg-ash border border-smoke px-3 py-2.5 font-mono text-sm text-bone focus:border-rust focus:outline-none"
          />
        </Field>
        <button
          onClick={saveRestTimer}
          className="tab-press w-full bg-bone text-ink py-2.5 font-mono text-[10px] tracking-[0.2em] uppercase"
        >
          Save Timer
        </button>
      </Section>

      <div className="mt-12 pt-6 border-t border-smoke text-center">
        <div className="font-display italic text-steel text-sm">
          Iron Journal · v0.2
        </div>
      </div>
    </div>
  );
}

function Section({ label, title, children }) {
  return (
    <div className="mb-8">
      <div className="font-mono text-[10px] tracking-[0.2em] text-rust uppercase mb-1">{label}</div>
      <h3 className="font-display text-2xl font-light mb-4">{title}</h3>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <div className="font-mono text-[9px] tracking-[0.2em] text-steel uppercase mb-1.5">{label}</div>
      {children}
    </label>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between border-b border-smoke py-2">
      <span className="font-mono text-[10px] tracking-[0.2em] text-steel uppercase">{label}</span>
      <span className="font-mono text-xs text-bone">{value}</span>
    </div>
  );
}
