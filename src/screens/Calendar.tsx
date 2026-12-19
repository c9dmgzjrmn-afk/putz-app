import { useMemo, useState } from 'react'
import { useApp } from '../lib/context'
import { Icon } from '../components/Icon'
import { MONTHS, WEEKDAYS_SHORT, addDays, parseISO, toISO } from '../lib/dates'

interface Entry { key: string; name: string; areaId: string | null; who: string; status: 'erledigt' | 'geplant' | 'überfällig' | 'pausiert' }

export function Calendar() {
  const { tasks, completions, members, areas, today, paused } = useApp()
  const t0 = parseISO(today)
  const [ym, setYm] = useState({ y: t0.getFullYear(), m: t0.getMonth() })
  const [sel, setSel] = useState(today)
  const nameOf = (id: string | null) => members.find((m) => m.user_id === id)?.display_name ?? 'Alle'

  const first = new Date(ym.y, ym.m, 1)
  const last = new Date(ym.y, ym.m + 1, 0)
  const firstISO = toISO(first), lastISO = toISO(last)

  const byDay = useMemo(() => {
    const map = new Map<string, Entry[]>()
    const push = (d: string, e: Entry) => { if (!map.has(d)) map.set(d, []); map.get(d)!.push(e) }
    for (const c of completions) {
      if (c.done_on >= firstISO && c.done_on <= lastISO)
        push(c.done_on, { key: c.id, name: c.task_name, areaId: c.area_id, who: `von ${nameOf(c.done_by)}`, status: 'erledigt' })
    }
    for (const t of tasks) {
      if (t.next_due < today) {
        if (today >= firstISO && today <= lastISO)
          push(today, { key: t.id + 'late', name: t.name, areaId: t.area_id, who: nameOf(t.assignee), status: paused ? 'pausiert' : 'überfällig' })
      }
      let d = t.next_due < today ? addDays(today, t.interval_days) : t.next_due
      let guard = 0
      while (d <= lastISO && guard++ < 400) {
        if (d >= firstISO) push(d, { key: t.id + d, name: t.name, areaId: t.area_id, who: nameOf(t.assignee), status: paused ? 'pausiert' : 'geplant' })
        d = addDays(d, t.interval_days)
      }
    }
    return map
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, completions, members, firstISO, lastISO, today, paused])

  const offset = (first.getDay() + 6) % 7
  const cells: (string | null)[] = Array(offset).fill(null)
  for (let d = 1; d <= last.getDate(); d++) cells.push(toISO(new Date(ym.y, ym.m, d)))
  const shift = (n: number) => setYm(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() } })
  const selEntries = byDay.get(sel) ?? []
  const selDate = parseISO(sel)

  return (
    <div className="stack">
      <h1>Kalender</h1>
      <div className="card">
        <div className="cal-head">
          <button className="icon-btn" onClick={() => shift(-1)} aria-label="Vorheriger Monat"><Icon name="left" /></button>
          <b>{MONTHS[ym.m]} {ym.y}</b>
          <button className="icon-btn" onClick={() => shift(1)} aria-label="Nächster Monat"><Icon name="right" /></button>
        </div>
        <div className="cal-grid">
          {WEEKDAYS_SHORT.map((w) => <div key={w} className="cal-wd">{w}</div>)}
          {cells.map((d, i) => {
            if (!d) return <div key={'e' + i} />
            const es = byDay.get(d) ?? []
            const cls = ['cal-day', d === today ? 'today' : '', d === sel ? 'sel' : ''].join(' ')
            return (
              <button key={d} className={cls} onClick={() => setSel(d)} aria-label={`${parseISO(d).getDate()}. ${MONTHS[ym.m]}, ${es.length} Einträge`}>
                <span>{parseISO(d).getDate()}</span>
                <span className="dots">
                  {es.some((e) => e.status === 'erledigt') && <i className="dot done" />}
                  {es.some((e) => e.status === 'geplant' || e.status === 'pausiert') && <i className="dot plan" />}
                  {es.some((e) => e.status === 'überfällig') && <i className="dot late" />}
                </span>
              </button>
            )
          })}
        </div>
        <div className="legend">
          <span><i className="dot done" />erledigt</span>
          <span><i className="dot plan" />geplant</span>
          <span><i className="dot late" />überfällig</span>
        </div>
      </div>
      <h2>{selDate.getDate()}. {MONTHS[selDate.getMonth()]}{sel === today ? ' (heute)' : ''}</h2>
      {selEntries.length === 0 && <p className="muted">Nichts eingetragen.</p>}
      {selEntries.map((e) => (
        <div key={e.key} className="mini-row">
          <div className="area-bar" style={{ background: areas.find((a) => a.id === e.areaId)?.color ?? 'var(--muted)' }} />
          <div className="task-main">
            <div className="task-name">{e.name}</div>
            <div className="task-meta">{[areas.find((a) => a.id === e.areaId)?.name, e.who].filter(Boolean).join(' · ')}</div>
          </div>
          <span className={`badge ${e.status === 'erledigt' ? 'soon' : e.status === 'überfällig' ? 'late' : 'later'}`}>{e.status}</span>
        </div>
      ))}
    </div>
  )
}
