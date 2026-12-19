import { createContext, useContext } from 'react'
import type { HouseholdData } from './useHousehold'
import type { Profile, Task } from '../types'

export interface AppCtx extends HouseholdData {
  me: Profile
  today: string
  paused: boolean
  complete: (task: Task) => void
  toast: (msg: string) => void
  editTask: (task?: Task, areaId?: string) => void
}

export const Ctx = createContext<AppCtx | null>(null)

export function useApp(): AppCtx {
  const c = useContext(Ctx)
  if (!c) throw new Error('no context')
  return c
}
