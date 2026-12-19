const pad = (n: number) => String(n).padStart(2, '0')

export function toISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function todayISO(): string {
  return toISO(new Date())
}

export function parseISO(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(s: string, n: number): string {
  const d = parseISO(s)
  d.setDate(d.getDate() + n)
  return toISO(d)
}

export function diffDays(a: string, b: string): number {
  return Math.round((parseISO(a).getTime() - parseISO(b).getTime()) / 86400000)
}

export const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']
export const WEEKDAYS_LONG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag']
export const WEEKDAYS_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']

export function longDate(s: string): string {
  const d = parseISO(s)
  return `${WEEKDAYS_LONG[d.getDay()]}, ${d.getDate()}. ${MONTHS[d.getMonth()]}`
}

export function dueLabel(due: string, today: string): { text: string; tone: 'late' | 'today' | 'soon' | 'later' } {
  const diff = diffDays(due, today)
  if (diff < 0) return { text: `${-diff} ${diff === -1 ? 'Tag' : 'Tage'} überfällig`, tone: 'late' }
  if (diff === 0) return { text: 'Heute', tone: 'today' }
  if (diff === 1) return { text: 'Morgen', tone: 'soon' }
  return { text: `in ${diff} Tagen`, tone: diff <= 7 ? 'soon' : 'later' }
}

export const INTERVALS: { days: number; label: string }[] = [
  { days: 1, label: 'täglich' },
  { days: 2, label: 'alle 2 Tage' },
  { days: 3, label: 'alle 3 Tage' },
  { days: 7, label: 'wöchentlich' },
  { days: 14, label: 'alle 2 Wochen' },
  { days: 21, label: 'alle 3 Wochen' },
  { days: 30, label: 'monatlich' },
  { days: 60, label: 'alle 2 Monate' },
  { days: 91, label: 'vierteljährlich' },
  { days: 182, label: 'halbjährlich' },
  { days: 365, label: 'jährlich' },
]

export function intervalLabel(days: number): string {
  return INTERVALS.find((i) => i.days === days)?.label ?? `alle ${days} Tage`
}
