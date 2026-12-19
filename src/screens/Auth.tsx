import { useState } from 'react'
import { supabase } from '../lib/supabase'

export function Auth() {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setMsg(null)
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setMsg({ text: error.message === 'Invalid login credentials' ? 'E-Mail oder Passwort stimmt nicht.' : error.message, error: true })
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } })
      if (error) setMsg({ text: error.message, error: true })
      else if (!data.session) setMsg({ text: 'Fast geschafft: Bitte bestätige den Link in der E-Mail, die wir dir geschickt haben, und melde dich dann hier an.' })
    }
    setBusy(false)
  }

  return (
    <div className="center-screen">
      <div className="logo" aria-hidden="true">✦</div>
      <h1>Putz-App</h1>
      <p className="muted">Gemeinsam sauber, ohne Limit.</p>
      <form className="form card" onSubmit={submit}>
        <div className="seg" role="group">
          <button type="button" className={mode === 'login' ? 'on' : ''} onClick={() => setMode('login')}>Anmelden</button>
          <button type="button" className={mode === 'signup' ? 'on' : ''} onClick={() => setMode('signup')}>Registrieren</button>
        </div>
        <label>E-Mail<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Passwort<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {msg && <p className={msg.error ? 'error' : 'info'}>{msg.text}</p>}
        <button className="btn primary" disabled={busy}>{mode === 'login' ? 'Anmelden' : 'Konto erstellen'}</button>
      </form>
    </div>
  )
}
