import { useState } from 'react'
import { Sheet } from './Sheet'
import { INTERVALS, addDays, todayISO } from '../lib/dates'
import { supabase } from '../lib/supabase'
import type { Area, Profile, Task } from '../types'

interface Props {
  householdId: string
  areas: Area[]
  members: Profile[]
  task?: Task
  defaultAreaId?: string
  onClose: () => void
  onSaved: (msg: string) => void
}

export function TaskForm({ householdId, areas, members, task, defaultAreaId, onClose, onSaved }: Props) {
  const [name, setName] = useState(task?.name ?? '')
  const [areaId, setAreaId] = useState(task?.area_id ?? defaultAreaId ?? areas[0]?.id ?? '')
  const [assignee, setAssignee] = useState(task?.assignee ?? '')
  const preset = INTERVALS.some((i) => i.days === (task?.interval_days ?? 7))
  const [intervalSel, setIntervalSel] = useState(preset ? String(task?.interval_days ?? 7) : 'custom')
  const [customDays, setCustomDays] = useState(String(task?.interval_days ?? 10))
  const [nextDue, setNextDue] = useState(task?.next_due ?? todayISO())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const intervalDays = intervalSel === 'custom' ? Number(customDays) : Number(intervalSel)

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setError('Bitte einen Namen eingeben.')
    if (!(intervalDays >= 1 && intervalDays <= 365)) return setError('Turnus muss zwischen 1 und 365 Tagen liegen.')
    setBusy(true)
    const row = {
      household_id: householdId,
      name: name.trim(),
      area_id: areaId || null,
      assignee: assignee || null,
      interval_days: Math.round(intervalDays),
      next_due: nextDue,
    }
    const { error } = task
      ? await supabase.from('tasks').update(row).eq('id', task.id)
      : await supabase.from('tasks').insert(row)
    setBusy(false)
    if (error) return setError(error.message)
    onSaved(task ? 'Aufgabe gespeichert.' : 'Aufgabe angelegt.')
    onClose()
  }

  const remove = async () => {
    if (!task || !confirm(`„${task.name}“ wirklich löschen? Die Historie bleibt erhalten.`)) return
    setBusy(true)
    const { error } = await supabase.from('tasks').delete().eq('id', task.id)
    setBusy(false)
    if (error) return setError(error.message)
    onSaved('Aufgabe gelöscht.')
    onClose()
  }

  return (
    <Sheet title={task ? 'Aufgabe bearbeiten' : 'Neue Aufgabe'} onClose={onClose}>
      <form className="form" onSubmit={save}>
        <label>Was?
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Spiegel putzen" maxLength={80} autoFocus={!task} />
        </label>
        <div className="form-row">
          <label>Bereich
            <select value={areaId} onChange={(e) => setAreaId(e.target.value)}>
              <option value="">Ohne Bereich</option>
              {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </label>
          <label>Wer?
            <select value={assignee} onChange={(e) => setAssignee(e.target.value)}>
              <option value="">Alle</option>
              {members.map((m) => <option key={m.user_id} value={m.user_id}>{m.display_name}</option>)}
            </select>
          </label>
        </div>
        <div className="form-row">
          <label>Turnus
            <select value={intervalSel} onChange={(e) => setIntervalSel(e.target.value)}>
              {INTERVALS.map((i) => <option key={i.days} value={i.days}>{i.label}</option>)}
              <option value="custom">eigener …</option>
            </select>
          </label>
          {intervalSel === 'custom' ? (
            <label>Alle … Tage
              <input type="number" min={1} max={365} inputMode="numeric" value={customDays} onChange={(e) => setCustomDays(e.target.value)} />
            </label>
          ) : (
            <label>{task ? 'Nächstes Mal' : 'Zum ersten Mal'}
              <input type="date" value={nextDue} min={addDays(todayISO(), -365)} onChange={(e) => setNextDue(e.target.value)} />
            </label>
          )}
        </div>
        {intervalSel === 'custom' && (
          <label>{task ? 'Nächstes Mal' : 'Zum ersten Mal'}
            <input type="date" value={nextDue} onChange={(e) => setNextDue(e.target.value)} />
          </label>
        )}
        {error && <p className="error">{error}</p>}
        <button className="btn primary" disabled={busy}>{task ? 'Speichern' : 'Aufgabe anlegen'}</button>
        {task && <button type="button" className="btn danger" onClick={remove} disabled={busy}>Aufgabe löschen</button>}
      </form>
    </Sheet>
  )
}
