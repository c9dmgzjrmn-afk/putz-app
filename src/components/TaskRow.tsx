import { useRef, useState } from 'react'
import { Icon } from './Icon'
import { dueLabel, intervalLabel } from '../lib/dates'
import type { Area, Profile, Task } from '../types'

interface Props {
  task: Task
  area?: Area
  assignee?: Profile
  today: string
  paused: boolean
  onDone: () => void
  onOpen: () => void
}

const THRESHOLD = 110

export function TaskRow({ task, area, assignee, today, paused, onDone, onOpen }: Props) {
  const [dx, setDx] = useState(0)
  const start = useRef<{ x: number; y: number; id: number } | null>(null)
  const moved = useRef(false)
  const label = paused ? { text: 'Pausiert', tone: 'later' as const } : dueLabel(task.next_due, today)

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
    moved.current = false
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const s = start.current
    if (!s) return
    const x = e.clientX - s.x
    const y = e.clientY - s.y
    if (!moved.current) {
      if (Math.abs(x) < 8) return
      if (Math.abs(y) > Math.abs(x)) { start.current = null; return } // vertikales Scrollen
      moved.current = true
      ;(e.currentTarget as HTMLElement).setPointerCapture(s.id)
    }
    setDx(Math.max(0, Math.min(260, x)))
  }
  const onPointerUp = () => {
    const wasMoved = moved.current
    const wasPressed = start.current !== null
    start.current = null
    moved.current = false
    if (!wasPressed && !wasMoved) return
    if (wasMoved && dx > THRESHOLD) onDone()
    setDx(0)
    if (!wasMoved) onOpen()
  }
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && e.target === e.currentTarget) onOpen()
  }

  return (
    <div className="swipe" style={{ background: dx > 0 ? 'var(--accent)' : 'transparent' }}>
      {dx > 0 && <div className="swipe-under">{dx > THRESHOLD ? 'Loslassen = erledigt' : 'Erledigt ✓'}</div>}
      <div
        className="task-row"
        style={{ transform: `translateX(${dx}px)`, transition: dx ? 'none' : 'transform .2s' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { start.current = null; moved.current = false; setDx(0) }}
        onKeyDown={onKeyDown}
        tabIndex={0}
        aria-label={`${task.name}, ${label.text}. Enter zum Bearbeiten`}
      >
        <div className="area-bar" style={{ background: area?.color ?? 'var(--muted)' }} />
        <div className="task-main">
          <div className="task-name">{task.name}</div>
          <div className="task-meta">
            {[area?.name, assignee?.display_name ?? 'Alle', intervalLabel(task.interval_days)].filter(Boolean).join(' · ')}
          </div>
        </div>
        <div className="task-side">
          <span className={`badge ${label.tone}`}>{label.text}</span>
          <button className="check-btn" onClick={onDone} aria-label={`${task.name} als erledigt markieren`}>
            <Icon name="check" size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}
