import type { CalendarInfo, UserInfo, BusyPeriod } from '../types'

export async function checkAuthentication(): Promise<boolean> {
  return window.electronAPI.auth.isAuthenticated()
}

export async function signIn(): Promise<{ success: boolean; error?: string }> {
  return window.electronAPI.auth.signIn()
}

export async function signOut(): Promise<void> {
  return window.electronAPI.auth.signOut()
}

export async function getUserInfo(): Promise<UserInfo | null> {
  return window.electronAPI.auth.getUserInfo()
}

export async function getCalendarList(): Promise<CalendarInfo[]> {
  return window.electronAPI.calendar.getCalendarList()
}

export async function getFreeBusy(
  calendarIds: string[],
  startDate: Date,
  endDate: Date
): Promise<Record<string, BusyPeriod[]>> {
  return window.electronAPI.calendar.getFreeBusy(
    calendarIds,
    startDate.toISOString(),
    endDate.toISOString()
  )
}

export async function copyToClipboard(text: string): Promise<void> {
  return window.electronAPI.clipboard.writeText(text)
}
