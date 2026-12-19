import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { addDays, todayISO } from './dates'
import type { Area, Completion, Household, Profile, Task } from '../types'

export interface HouseholdData {
  household: Household | null
  members: Profile[]
  areas: Area[]
  tasks: Task[]
  completions: Completion[]
  loading: boolean
  error: string | null
  reload: () => void
}

type Table = 'households' | 'profiles' | 'areas' | 'tasks' | 'completions'

export function useHousehold(householdId: string): HouseholdData {
  const [household, setHousehold] = useState<Household | null>(null)
  const [members, setMembers] = useState<Profile[]>([])
  const [areas, setAreas] = useState<Area[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [completions, setCompletions] = useState<Completion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(
    async (table: Table) => {
      const since = addDays(todayISO(), -400)
      if (table === 'households') {
        const { data, error } = await supabase.from('households').select('*').eq('id', householdId).single()
        if (error) throw error
        setHousehold(data)
      } else if (table === 'profiles') {
        const { data, error } = await supabase.from('profiles').select('*').eq('household_id', householdId).order('created_at')
        if (error) throw error
        setMembers(data ?? [])
      } else if (table === 'areas') {
        const { data, error } = await supabase.from('areas').select('*').eq('household_id', householdId).order('created_at')
        if (error) throw error
        setAreas(data ?? [])
      } else if (table === 'tasks') {
        const { data, error } = await supabase.from('tasks').select('*').eq('household_id', householdId).order('next_due')
        if (error) throw error
        setTasks(data ?? [])
      } else {
        const { data, error } = await supabase
          .from('completions')
          .select('*')
          .eq('household_id', householdId)
          .gte('done_on', since)
          .order('done_on', { ascending: false })
          .limit(5000)
        if (error) throw error
        setCompletions(data ?? [])
      }
    },
    [householdId],
  )

  const reload = useCallback(() => {
    const all: Table[] = ['households', 'profiles', 'areas', 'tasks', 'completions']
    Promise.all(all.map(load))
      .then(() => setError(null))
      .catch((e) => setError(e.message ?? String(e)))
      .finally(() => setLoading(false))
  }, [load])

  useEffect(() => {
    reload()
    const channel = supabase.channel(`household-${householdId}`)
    const tables: Table[] = ['profiles', 'areas', 'tasks', 'completions']
    for (const table of tables) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table, filter: `household_id=eq.${householdId}` }, () => {
        load(table).catch(() => {})
      })
    }
    channel.on('postgres_changes', { event: '*', schema: 'public', table: 'households', filter: `id=eq.${householdId}` }, () => {
      load('households').catch(() => {})
    })
    channel.subscribe()
    // Beim Zurückkehren in die App frisch laden (falls Live-Verbindung geschlafen hat)
    const onVisible = () => document.visibilityState === 'visible' && reload()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      supabase.removeChannel(channel)
    }
  }, [householdId, load, reload])

  return { household, members, areas, tasks, completions, loading, error, reload }
}
