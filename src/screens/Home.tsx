import { useState } from 'react'
import { useApp } from '../lib/context'
import { TaskRow } from '../components/TaskRow'
import { Icon } from '../components/Icon'
import { diffDays, longDate } from '../lib/dates'
import type { Task } from '../types'

export function Home() {
  const { household, tasks, areas, members, me, today, paused, completions, complete, editTask } = useApp()
  const [onlyMine, setOnlyMine] = useState(false)
  const visible = tasks
    .filter((t) => !onlyMine || t.assignee === me.user_id || t.assignee === null)
    .sort((a, b) => a.next_due.localeCompare(b.next_due) || a.name.localeCompare(b.name))

  const groups: { title: string; items: Task[] }[] = paused
    ? [{ title: 'Alle Aufgaben', items: visible }]
    : [
        { title: 'Fällig', items: visible.filter((t) => t.next_due <= today) },
        { title: 'Nächste 7 Tage', items: visible.filter((t) => t.next_due > today && diffDays(t.next_due, today) <= 7) },
        { title: 'Später', items: visible.filter((t) => diffDays(t.next_due, today) > 7) },
      ]
  const dueCount = paused ? 0 : tasks.filter((t) => t.next_due <= today).length
  const soonCount = tasks.filter((t) => t.next_due > today && diffDays(t.next_due, today) <= 7).length
  const doneToday = completions.filter((c) => c.done_on === today).length

  return (
    <div className="stack">
      <header className="home-head">
        <div>
          <div className="muted small strong">{longDate(today)}</div>
          <h1>{household?.name}</h1>
        </div>
        <div className="me-pill"><span className="avatar">{me.display_name[0]?.toUpperCase()}</span>{me.display_name}</div>
      </header>

      {paused && <div className="banner">Urlaubsmodus aktiv. Alle Aufgaben sind pausiert und werden nicht überfällig.</div>}

      <div className="kpis">
        <div className="kpi warn"><b>{dueCount}</b><span>fällig</span></div>
        <div className="kpi"><b>{soonCount}</b><span>nächste 7 Tage</span></div>
        <div className="kpi"><b className="accent">{doneToday}</b><span>heute erledigt</span></div>
      </div>

      <div className="seg" role="group" aria-label="Filter">
        <button className={!onlyMine ? 'on' : ''} onClick={() => setOnlyMine(false)} aria-pressed={!onlyMine}>Alle</button>
        <button className={onlyMine ? 'on' : ''} onClick={() => setOnlyMine(true)} aria-pressed={onlyMine}>Meine</button>
      </div>

      {tasks.length === 0 && (
        <div className="empty">
          <p>Noch keine Aufgaben. Leg die erste an, z. B. „Bad putzen, wöchentlich“.</p>
        </div>
      )}

      {groups.filter((g) => g.items.length > 0).map((g) => (
        <section key={g.title} className="stack-sm">
          <div className="section-head">
            <h2>{g.title}</h2>
            {g.title === 'Fällig' && <span className="muted small">nach rechts wischen = erledigt</span>}
          </div>
          {g.items.map((t) => (
            <TaskRow key={t.id} task={t} today={today} paused={paused}
              area={areas.find((a) => a.id === t.area_id)}
              assignee={members.find((m) => m.user_id === t.assignee)}
              onDone={() => complete(t)} onOpen={() => editTask(t)} />
          ))}
        </section>
      ))}

      <button className="fab" onClick={() => editTask()} aria-label="Neue Aufgabe"><Icon name="plus" size={26} /></button>
    </div>
  )
}
