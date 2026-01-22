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

// AI Mode Types
export interface AISlotScore {
  slotIndex: number
  score: number               // 0-100
  reason: string
  tags: string[]
}

export interface EnhancedTimeSlot extends TimeSlot {
  aiScore?: number
  aiReason?: string
  isAIRecommended?: boolean
}

export interface AIConfig {
  apiKey: string
  enabled: boolean
  customPrompt?: string
}

export interface AIAnalysisContext {
  slots: Array<{ index: number; start: string; end: string; dayOfWeek: string }>
  existingEvents: Array<{ title: string; start: string; end: string }>
  meetingContext?: string
  customPrompt?: string
}

export interface AIAnalysisResult {
  success: boolean
  scores: AISlotScore[]
  topRecommendations: number[]
  error?: string
}

export interface CalendarEvent {
  title: string
  start: string
  end: string
}
