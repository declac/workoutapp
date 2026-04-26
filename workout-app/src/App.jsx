import { useState } from 'react'
import TodayScreen from './screens/TodayScreen'
import ProgramScreen from './screens/ProgramScreen'
import ProgressScreen from './screens/ProgressScreen'
import ProfileScreen from './screens/ProfileScreen'

const TABS = [
  { id: 'today',   label: '01', title: 'TODAY'   },
  { id: 'program', label: '02', title: 'PROGRAM'  },
  { id: 'progress',label: '03', title: 'PROGRESS' },
  { id: 'profile', label: '04', title: 'PROFILE'  },
]

export default function App() {
  const [activeTab, setActiveTab] = useState('today')

  return (
    <div className="min-h-screen bg-ink text-bone flex flex-col">
      <main className="flex-1 overflow-y-auto">
        {activeTab === 'today'    && <TodayScreen />}
        {activeTab === 'program'  && <ProgramScreen onStartWorkout={() => setActiveTab('today')} />}
        {activeTab === 'progress' && <ProgressScreen />}
        {activeTab === 'profile'  && <ProfileScreen />}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-ink border-t border-smoke safe-bottom z-30">
        <div className="grid grid-cols-4">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center py-3 gap-0.5 transition-all active:scale-95 ${
                activeTab === tab.id ? 'text-rust' : 'text-steel'
              }`}
            >
              <span className="font-mono text-xs">{tab.label}</span>
              <span className="font-mono text-[10px] tracking-widest">{tab.title}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}