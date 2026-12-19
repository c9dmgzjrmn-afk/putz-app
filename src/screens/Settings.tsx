import { useState } from 'react'
import { useApp } from '../lib/context'
import { supabase } from '../lib/supabase'

export type ThemePref = 'system' | 'light' | 'dark'

function Switch({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  return <button role="switch" aria-checked={on} aria-label={label} className={`switch${on ? ' on' : ''}`} onClick={onChange}><span /></button>
}

export function Settings({ theme, setTheme }: { theme: ThemePref; setTheme: (t: ThemePref) => void }) {
  const { household, members, me, today, paused, toast } = useApp()
  const [name, setName] = useState(me.display_name)
  const [group, setGroup] = useState(household?.name ?? '')

  const saveName = async () => {
    if (!name.trim() || name.trim() === me.display_name) return
    const { error } = await supabase.from('profiles').update({ display_name: name.trim() }).eq('user_id', me.user_id)
    toast(error ? error.message : 'Name gespeichert.')
  }
  const saveGroup = async () => {
    if (!household || !group.trim() || group.trim() === household.name) return
    const { error } = await supabase.from('households').update({ name: group.trim() }).eq('id', household.id)
    toast(error ? error.message : 'Gruppenname gespeichert.')
  }
  const toggleVacation = async () => {
    const { error } = await supabase.rpc('set_vacation', { p_on: !paused, p_today: today })
    toast(error ? error.message : paused ? 'Willkommen zurück! Alle Termine wurden um die Urlaubstage verschoben.' : 'Urlaubsmodus an. Schönen Urlaub!')
  }
  const share = async () => {
    const text = `Tritt unserer Putz-App-Gruppe „${household?.name}“ bei: ${location.origin}${location.pathname}  Einladungscode: ${household?.invite_code}`
    if (navigator.share) { try { await navigator.share({ text }) } catch { /* abgebrochen */ } }
    else { await navigator.clipboard.writeText(text); toast('Einladung kopiert.') }
  }

  return (
    <div className="stack">
      <h1>Einstellungen</h1>
      <div className="card stack-sm">
        <label className="label">Gruppe
          <input value={group} onChange={(e) => setGroup(e.target.value)} onBlur={saveGroup} maxLength={60} />
        </label>
        <div className="label">Mitglieder</div>
        <div className="chips">
          {members.map((m) => <span key={m.user_id} className="chip"><span className="avatar sm">{m.display_name[0]?.toUpperCase()}</span>{m.display_name}{m.user_id === me.user_id ? ' (ich)' : ''}</span>)}
        </div>
        <div className="invite">
          <div>
            <div className="label">Einladungscode</div>
            <div className="code">{household?.invite_code}</div>
          </div>
          <button className="btn small" onClick={share}>Einladen</button>
        </div>
        <label className="label">Mein Name
          <input value={name} onChange={(e) => setName(e.target.value)} onBlur={saveName} maxLength={40} />
        </label>
      </div>

      <div className="card list">
        <div className="list-row">
          <div><div className="task-name">Urlaubsmodus</div><div className="task-meta">Pausiert alle Aufgaben. Beim Ausschalten verschieben sich die Termine um die Urlaubstage.</div></div>
          <Switch on={paused} onChange={toggleVacation} label="Urlaubsmodus" />
        </div>
        <div className="list-row">
          <div><div className="task-name">Design</div><div className="task-meta">Hell, dunkel oder wie das Handy</div></div>
          <select className="mini-select" value={theme} onChange={(e) => setTheme(e.target.value as ThemePref)} aria-label="Design">
            <option value="system">Automatisch</option>
            <option value="light">Hell</option>
            <option value="dark">Dunkel</option>
          </select>
        </div>
        <div className="list-row">
          <div><div className="task-name">Benachrichtigungen</div><div className="task-meta">Erinnerung, wenn etwas fällig ist. Kommt im nächsten Schritt.</div></div>
          <Switch on={false} onChange={() => toast('Benachrichtigungen folgen im nächsten Update.')} label="Benachrichtigungen" />
        </div>
      </div>

      <button className="btn ghost" onClick={() => supabase.auth.signOut()}>Abmelden</button>
    </div>
  )
}
