import type { AIConfig, AIAnalysisContext, AIAnalysisResult, CalendarEvent } from '../types'

export async function isAIConfigured(): Promise<boolean> {
  return window.electronAPI.ai.isConfigured()
}

export async function getAIConfig(): Promise<AIConfig | null> {
  return window.electronAPI.ai.getConfig()
}

export async function setAIConfig(config: AIConfig): Promise<void> {
  return window.electronAPI.ai.setConfig(config)
}

export async function testAIConnection(): Promise<{ success: boolean; error?: string }> {
  return window.electronAPI.ai.testConnection()
}

export async function analyzeSlots(context: AIAnalysisContext): Promise<AIAnalysisResult> {
  return window.electronAPI.ai.analyzeSlots(context)
}

export async function getCalendarEvents(
  calendarIds: string[],
  startDate: Date,
  endDate: Date
): Promise<CalendarEvent[]> {
  return window.electronAPI.calendar.getEvents(
    calendarIds,
    startDate.toISOString(),
    endDate.toISOString()
  )
}
