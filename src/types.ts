export interface Household {
  id: string
  name: string
  invite_code: string
  vacation_since: string | null
}

export interface Profile {
  user_id: string
  household_id: string | null
  display_name: string
  color: string
}

export interface Area {
  id: string
  household_id: string
  name: string
  color: string
}

export interface Task {
  id: string
  household_id: string
  area_id: string | null
  name: string
  assignee: string | null
  interval_days: number
  next_due: string
}

export interface Completion {
  id: string
  household_id: string
  task_id: string | null
  task_name: string
  area_id: string | null
  done_by: string | null
  done_on: string
}
