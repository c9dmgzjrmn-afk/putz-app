import { useState } from 'react'
import { Sheet } from './Sheet'
import { supabase } from '../lib/supabase'
import type { Area } from '../types'

export const AREA_COLORS = ['#2563EB', '#C2410C', '#15803D', '#7C3AED', '#BE185D', '#0E7490', '#A16207', '#4B5563']

interface Props {
  householdId: string
  area?: Area
  onClose: () => void
  onSaved: (msg: string) => void
}

export function AreaForm({ householdId, area, onClose, onSaved }: Props) {
  const [name, setName] = useState(area?.name ?? '')
  const [color, setColor] = useState(area?.color ?? AREA_COLORS[0])
  const [error, setError] = useState<string | null>(null)

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setError('Bitte einen Namen eingeben.')
    const row = { household_id: householdId, name: name.trim(), color }
    const { error } = area
      ? await supabase.from('areas').update(row).eq('id', area.id)
      : await supabase.from('areas').insert(row)
    if (error) return setError(error.message)
    onSaved(area ? 'Bereich gespeichert.' : 'Bereich angelegt.')
    onClose()
  }

  const remove = async () => {
    if (!area || !confirm(`Bereich „${area.name}“ löschen? Die Aufgaben bleiben erhalten, nur ohne Bereich.`)) return
    const { error } = await supabase.from('areas').delete().eq('id', area.id)
    if (error) return setError(error.message)
    onSaved('Bereich gelöscht.')
    onClose()
  }

  return (
    <Sheet title={area ? 'Bereich bearbeiten' : 'Neuer Bereich'} onClose={onClose}>
      <form className="form" onSubmit={save}>
        <label>Name
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Flur" maxLength={40} autoFocus={!area} />
        </label>
        <fieldset className="colors">
          <legend>Farbe</legend>
          {AREA_COLORS.map((c) => (
            <button type="button" key={c} className={`swatch${c === color ? ' on' : ''}`} style={{ background: c }}
              onClick={() => setColor(c)} aria-label={`Farbe ${c}`} aria-pressed={c === color} />
          ))}
        </fieldset>
        {error && <p className="error">{error}</p>}
        <button className="btn primary">{area ? 'Speichern' : 'Bereich anlegen'}</button>
        {area && <button type="button" className="btn danger" onClick={remove}>Bereich löschen</button>}
      </form>
    </Sheet>
  )
}
