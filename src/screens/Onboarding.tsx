import { useState } from 'react'
import { supabase } from '../lib/supabase'

export function Onboarding({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<'create' | 'join'>('create')
  const [name, setName] = useState('')
  const [group, setGroup] = useState('Die Steppers')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setError(null)
    const { error } = mode === 'create'
      ? await supabase.rpc('create_household', { p_name: group.trim(), p_display_name: name.trim() })
      : await supabase.rpc('join_household', { p_code: code.trim(), p_display_name: name.trim() })
    setBusy(false)
    if (error) setError(error.message)
    else onDone()
  }

  return (
    <div className="center-screen">
      <h1>Willkommen!</h1>
      <p className="muted">Gründe eure Gruppe oder tritt mit dem Code deines Partners bei.</p>
      <form className="form card" onSubmit={submit}>
        <div className="seg" role="group">
          <button type="button" className={mode === 'create' ? 'on' : ''} onClick={() => setMode('create')}>Gruppe gründen</button>
          <button type="button" className={mode === 'join' ? 'on' : ''} onClick={() => setMode('join')}>Beitreten</button>
        </div>
        <label>Dein Name<input required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Jonas" /></label>
        {mode === 'create'
          ? <label>Name der Gruppe<input required maxLength={60} value={group} onChange={(e) => setGroup(e.target.value)} /></label>
          : <label>Einladungscode<input required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="z. B. 3F9A1C0B" autoCapitalize="characters" /></label>}
        {error && <p className="error">{error}</p>}
        <button className="btn primary" disabled={busy}>{mode === 'create' ? 'Gruppe gründen' : 'Beitreten'}</button>
      </form>
    </div>
  )
}
