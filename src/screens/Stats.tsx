import { useState } from 'react'
import { useApp } from '../lib/context'
import { MONTHS, addDays, parseISO } from '../lib/dates'

type Range = 'week' | 'month' | 'year'

export function Stats() {
  const { completions, members, areas, today } = useApp()
  const [range, setRange] = useState<Range>('month')
  const t = parseISO(today)
  const from = range === 'week' ? addDays(today, -6) : range === 'month' ? `${today.slice(0, 8)}01` : addDays(today, -364)
  const list = completions.filter((c) => c.done_on >= from && c.done_on <= today)
  const total = list.length

  const byPerson = members.map((m) => ({ id: m.user_id, label: m.display_name, n: list.filter((c) => c.done_by === m.user_id).length }))
  const byArea = [
    ...areas.map((a) => ({ id: a.id, label: a.name, color: a.color, n: list.filter((c) => c.area_id === a.id).length })),
    { id: 'none', label: 'Ohne Bereich', color: 'var(--muted)', n: list.filter((c) => !c.area_id || !areas.some((a) => a.id === c.area_id)).length },
  ].filter((a) => a.n > 0 || a.id !== 'none').sort((a, b) => b.n - a.n)
  const maxArea = Math.max(1, ...byArea.map((a) => a.n))
  const rangeLabel = range === 'week' ? 'Letzte 7 Tage' : range === 'month' ? `${MONTHS[t.getMonth()]} ${t.getFullYear()}` : 'Letzte 12 Monate'

  return (
    <div className="stack">
      <h1>Statistik</h1>
      <div className="seg" role="group" aria-label="Zeitraum">
        {([['week', 'Woche'], ['month', 'Monat'], ['year', 'Jahr']] as [Range, string][]).map(([k, l]) => (
          <button key={k} className={range === k ? 'on' : ''} aria-pressed={range === k} onClick={() => setRange(k)}>{l}</button>
        ))}
      </div>
      <p className="muted">{rangeLabel} · {total} {total === 1 ? 'Aufgabe' : 'Aufgaben'} erledigt</p>
      <div className="card stack-sm">
        <h2>Nach Person</h2>
        {byPerson.map((p) => (
          <div key={p.id}>
            <div className="bar-label"><span>{p.label}</span><span>{p.n} · {total ? Math.round((100 * p.n) / total) : 0} %</span></div>
            <div className="bar-track"><div className="bar" style={{ width: `${total ? (100 * p.n) / total : 0}%` }} /></div>
          </div>
        ))}
      </div>
      <div className="card stack-sm">
        <h2>Nach Bereich</h2>
        {byArea.map((a) => (
          <div key={a.id}>
            <div className="bar-label"><span>{a.label}</span><span>{a.n}</span></div>
            <div className="bar-track"><div className="bar" style={{ width: `${(100 * a.n) / maxArea}%`, background: a.color }} /></div>
          </div>
        ))}
      </div>
    </div>
  )
}
