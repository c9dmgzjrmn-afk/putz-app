import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { isConfigured, supabase } from './lib/supabase'
import { useHousehold } from './lib/useHousehold'
import { Ctx, type AppCtx } from './lib/context'
import { todayISO } from './lib/dates'
import { Icon } from './components/Icon'
import { TaskForm } from './components/TaskForm'
import { Auth } from './screens/Auth'
import { Onboarding } from './screens/Onboarding'
import { Home } from './screens/Home'
import { Calendar } from './screens/Calendar'
import { Stats } from './screens/Stats'
import { Areas } from './screens/Areas'
import { Settings, type ThemePref } from './screens/Settings'
import type { Profile, Task } from './types'

function useTheme(): [ThemePref, (t: ThemePref) => void] {
  const [pref, setPref] = useState<ThemePref>(() => (localStorage.getItem('theme') as ThemePref) || 'system')
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = pref === 'dark' || (pref === 'system' && mq.matches)
      document.documentElement.dataset.theme = dark ? 'dark' : 'light'
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#121513' : '#F4F5F1')
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [pref])
  return [pref, (t) => { localStorage.setItem('theme', t); setPref(t) }]
}

export default function App() {
  const [theme, setTheme] = useTheme()
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const loadProfile = useCallback(async () => {
    if (!session) return setProfile(undefined)
    const { data } = await supabase.from('profiles').select('*').eq('user_id', session.user.id).maybeSingle()
    setProfile(data ?? null)
  }, [session])
  useEffect(() => { loadProfile() }, [loadProfile])

  if (!isConfigured) return <div className="center-screen"><h1>Fast fertig</h1><p className="muted">Die Verbindung zur Datenbank fehlt noch (VITE_SUPABASE_URL und VITE_SUPABASE_ANON_KEY).</p></div>
  if (session === undefined) return <div className="center-screen"><p className="muted">Lädt …</p></div>
  if (!session) return <Auth />
  if (profile === undefined) return <div className="center-screen"><p className="muted">Lädt …</p></div>
  if (!profile?.household_id) return <Onboarding onDone={loadProfile} />
  return <Main householdId={profile.household_id} userId={session.user.id} theme={theme} setTheme={setTheme} />
}

type Tab = 'home' | 'cal' | 'stats' | 'areas' | 'settings'
const TABS: [Tab, string][] = [['home', 'Übersicht'], ['cal', 'Kalender'], ['stats', 'Statistik'], ['areas', 'Bereiche'], ['settings', 'Einstellungen']]

function Main({ householdId, userId, theme, setTheme }: { householdId: string; userId: string; theme: ThemePref; setTheme: (t: ThemePref) => void }) {
  const data = useHousehold(householdId)
  const [tab, setTab] = useState<Tab>('home')
  const [today, setToday] = useState(todayISO())
  const [toastState, setToastState] = useState<{ msg: string; undo?: () => void } | null>(null)
  const [form, setForm] = useState<{ task?: Task; areaId?: string } | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const tick = () => setToday(todayISO())
    const id = window.setInterval(tick, 60000)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick) }
  }, [])

  const toast = useCallback((msg: string, undo?: () => void) => {
    setToastState({ msg, undo })
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToastState(null), undo ? 5000 : 2800)
  }, [])

  const me = data.members.find((m) => m.user_id === userId)
  const paused = Boolean(data.household?.vacation_since)

  const complete = useCallback(async (task: Task) => {
    const prev = task.next_due
    const { data: completionId, error } = await supabase.rpc('complete_task', { p_task: task.id, p_today: todayISO() })
    if (error) return toast(error.message)
    data.reload()
    toast(`„${task.name}“ erledigt. Nächstes Mal in ${task.interval_days} ${task.interval_days === 1 ? 'Tag' : 'Tagen'}.`, async () => {
      await supabase.rpc('undo_completion', { p_completion: completionId, p_previous_due: prev })
      data.reload()
      setToastState(null)
    })
  }, [data, toast])

  const ctx: AppCtx | null = useMemo(() => me ? {
    ...data, me, today, paused, complete, toast: (m: string) => toast(m),
    editTask: (task?: Task, areaId?: string) => setForm({ task, areaId }),
  } : null, [data, me, today, paused, complete, toast])

  if (data.loading) return <div className="center-screen"><p className="muted">Lädt …</p></div>
  if (data.error || !ctx) return (
    <div className="center-screen">
      <p className="error">{data.error ?? 'Profil nicht gefunden.'}</p>
      <button className="btn primary" onClick={data.reload}>Nochmal versuchen</button>
    </div>
  )

  return (
    <Ctx.Provider value={ctx}>
      <div className="app">
        <main className="content">
          {tab === 'home' && <Home />}
          {tab === 'cal' && <Calendar />}
          {tab === 'stats' && <Stats />}
          {tab === 'areas' && <Areas />}
          {tab === 'settings' && <Settings theme={theme} setTheme={setTheme} />}
        </main>
        {toastState && (
          <div className="toast" role="status">
            <span>{toastState.msg}</span>
            {toastState.undo && <button onClick={toastState.undo}>Rückgängig</button>}
          </div>
        )}
        <nav className="tabbar">
          {TABS.map(([k, label]) => (
            <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)} aria-current={tab === k ? 'page' : undefined}>
              <Icon name={k} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        {form && (
          <TaskForm householdId={householdId} areas={data.areas} members={data.members} task={form.task}
            defaultAreaId={form.areaId} onClose={() => setForm(null)} onSaved={(m) => toast(m)} />
        )}
      </div>
    </Ctx.Provider>
  )
}
