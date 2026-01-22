export interface CalendarInfo {
  id: string
  summary: string
  primary: boolean
}

export interface UserInfo {
  email: string
  name: string
  picture: string
}

export interface BusyPeriod {
  start: string
  end: string
}

export interface TimeSlot {
  start: Date
  end: Date
}

export interface TimeWindow {
  startDate: Date
  endDate: Date
  durationMinutes: number
  workingHoursStart: number // Hour in 24h format (e.g., 9 for 9am)
  workingHoursEnd: number   // Hour in 24h format (e.g., 17 for 5pm)
}

export type CopyFormat = 'plain' | 'markdown'

export interface AppState {
  isAuthenticated: boolean
  user: UserInfo | null
  calendars: CalendarInfo[]
  selectedCalendarIds: string[]
  timeWindow: TimeWindow
  availableSlots: TimeSlot[]
  isLoading: boolean
  error: string | null
}
