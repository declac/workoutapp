import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase.js';
import TodayScreen from './screens/TodayScreen.jsx';
import HistoryScreen from './screens/HistoryScreen.jsx';
import GenerateScreen from './screens/GenerateScreen.jsx';
import SettingsScreen from './screens/SettingsScreen.jsx';

const TABS = [
  { id: 'today', label: 'Today', glyph: '01' },
  { id: 'generate', label: 'Generate', glyph: '02' },
  { id: 'history', label: 'History', glyph: '03' },
  { id: 'settings', label: 'Settings', glyph: '04' }
];

export default function App() {
  const [tab, setTab] = useState('today');
  const [profile, setProfile] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    supabase.from('user_profile').select('*').limit(1).single().then(({ data }) => {
      setProfile(data);
    });
  }, [refreshKey]);

  const refresh = () => setRefreshKey((k) => k + 1);

  return (
    <div className="min-h-full flex flex-col bg-ink text-bone grain">
      {/* Header */}
      <header className="safe-top px-5 pt-4 pb-3 border-b border-smoke flex items-baseline justify-between">
        <div>
          <div className="font-mono text-[10px] tracking-[0.2em] text-steel uppercase">Iron Journal</div>
          <h1 className="font-display font-light text-3xl leading-none mt-1">
            {greet()}, <em className="italic font-normal">{profile?.display_name ?? '…'}</em>
          </h1>
        </div>
        <div className="font-mono text-[10px] text-steel text-right">
          <div>{new Date().toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase()}</div>
          <div>{new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' }).toUpperCase()}</div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto" key={`${tab}-${refreshKey}`}>
        {tab === 'today' && <TodayScreen onRefresh={refresh} />}
        {tab === 'generate' && <GenerateScreen onGenerated={() => { setTab('today'); refresh(); }} />}
        {tab === 'history' && <HistoryScreen />}
        {tab === 'settings' && <SettingsScreen profile={profile} onSaved={refresh} />}
      </main>

      {/* Bottom nav */}
      <nav className="border-t border-smoke bg-ink safe-bottom">
        <div className="grid grid-cols-4">
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`tab-press flex flex-col items-center gap-1 py-3 ${
                  active ? 'text-bone' : 'text-steel'
                }`}
              >
                <span className="font-mono text-[9px] tracking-[0.2em]">{t.glyph}</span>
                <span className={`font-display text-base ${active ? 'italic' : ''}`}>{t.label}</span>
                <span className={`h-px w-6 ${active ? 'bg-rust' : 'bg-transparent'}`} />
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function greet() {
  const h = new Date().getHours();
  if (h < 5) return 'Late night';
  if (h < 12) return 'Morning';
  if (h < 17) return 'Afternoon';
  if (h < 21) return 'Evening';
  return 'Night';
}
