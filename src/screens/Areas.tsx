import { useState } from 'react'
import { useApp } from '../lib/context'
import { AreaForm } from '../components/AreaForm'
import { Icon } from '../components/Icon'
import { dueLabel, intervalLabel } from '../lib/dates'
import type { Area } from '../types'

export function Areas() {
  const { household, areas, tasks, members, today, paused, editTask, toast } = useApp()
  const [open, setOpen] = useState<string | null>(null)
  const [areaForm, setAreaForm] = useState<{ area?: Area } | null>(null)
  const groups = [...areas.map((a) => ({ id: a.id, area: a as Area | undefined, name: a.name, color: a.color })),
    { id: 'none', area: undefined, name: 'Ohne Bereich', color: 'var(--muted)' }]
    .map((g) => ({ ...g, tasks: tasks.filter((t) => (g.id === 'none' ? !t.area_id : t.area_id === g.id)) }))
    .filter((g) => g.id !== 'none' || g.tasks.length > 0)

  return (
    <div className="stack">
      <div className="section-head">
        <h1>Bereiche</h1>
        <button className="btn small" onClick={() => setAreaForm({})}><Icon name="plus" size={16} /> Bereich</button>
      </div>
      <p className="muted">{tasks.length} Aufgaben in {areas.length} Bereichen. Tippe auf einen Bereich, um seine Aufgaben zu sehen.</p>
      {groups.map((g) => (
        <div key={g.id} className="card area-card">
          <div className="area-head">
            <button className="area-toggle" onClick={() => setOpen(open === g.id ? null : g.id)} aria-expanded={open === g.id}>
              <i className="area-dot" style={{ background: g.color }} />
              <span className="task-name">{g.name}</span>
              <span className="muted small">{g.tasks.length} Aufgaben</span>
            </button>
            {g.area && <button className="link-btn" onClick={() => setAreaForm({ area: g.area })}>Bearbeiten</button>}
          </div>
          {open === g.id && (
            <div className="area-tasks">
              {g.tasks.map((t) => {
                const l = paused ? { text: 'Pausiert', tone: 'later' } : dueLabel(t.next_due, today)
                return (
                  <button key={t.id} className="area-task" onClick={() => editTask(t)}>
                    <span>
                      <span className="task-name">{t.name}</span>
                      <span className="task-meta">{members.find((m) => m.user_id === t.assignee)?.display_name ?? 'Alle'} · {intervalLabel(t.interval_days)}</span>
                    </span>
                    <span className={`badge ${l.tone}`}>{l.text}</span>
                  </button>
                )
              })}
              <button className="btn ghost" onClick={() => editTask(undefined, g.area?.id)}><Icon name="plus" size={16} /> Aufgabe in {g.name}</button>
            </div>
          )}
        </div>
      ))}
      {areaForm && household && (
        <AreaForm householdId={household.id} area={areaForm.area} onClose={() => setAreaForm(null)} onSaved={toast} />
      )}
    </div>
  )
}
