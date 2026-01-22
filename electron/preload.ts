import { contextBridge, ipcRenderer } from 'electron'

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

export interface AppStatus {
  oauthInitialized: boolean
  credentialsLocation: string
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

export interface AISlotScore {
  slotIndex: number
  score: number
  reason: string
  tags: string[]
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

export interface ElectronAPI {
  auth: {
    isAuthenticated: () => Promise<boolean>
    signIn: () => Promise<{ success: boolean; error?: string }>
    signOut: () => Promise<void>
    getUserInfo: () => Promise<UserInfo | null>
  }
  calendar: {
    getCalendarList: () => Promise<CalendarInfo[]>
    getFreeBusy: (
      calendarIds: string[],
      timeMin: string,
      timeMax: string
    ) => Promise<Record<string, BusyPeriod[]>>
    getEvents: (
      calendarIds: string[],
      timeMin: string,
      timeMax: string
    ) => Promise<CalendarEvent[]>
  }
  clipboard: {
    writeText: (text: string) => Promise<void>
  }
  app: {
    getStatus: () => Promise<AppStatus>
  }
  ai: {
    isConfigured: () => Promise<boolean>
    setConfig: (config: AIConfig) => Promise<void>
    getConfig: () => Promise<AIConfig | null>
    testConnection: () => Promise<{ success: boolean; error?: string }>
    analyzeSlots: (context: AIAnalysisContext) => Promise<AIAnalysisResult>
  }
}

const electronAPI: ElectronAPI = {
  auth: {
    isAuthenticated: () => ipcRenderer.invoke('auth:isAuthenticated'),
    signIn: () => ipcRenderer.invoke('auth:signIn'),
    signOut: () => ipcRenderer.invoke('auth:signOut'),
    getUserInfo: () => ipcRenderer.invoke('auth:getUserInfo')
  },
  calendar: {
    getCalendarList: () => ipcRenderer.invoke('calendar:getList'),
    getFreeBusy: (calendarIds, timeMin, timeMax) =>
      ipcRenderer.invoke('calendar:getFreeBusy', calendarIds, timeMin, timeMax),
    getEvents: (calendarIds, timeMin, timeMax) =>
      ipcRenderer.invoke('calendar:getEvents', calendarIds, timeMin, timeMax)
  },
  clipboard: {
    writeText: (text) => ipcRenderer.invoke('clipboard:writeText', text)
  },
  app: {
    getStatus: () => ipcRenderer.invoke('app:getStatus')
  },
  ai: {
    isConfigured: () => ipcRenderer.invoke('ai:isConfigured'),
    setConfig: (config) => ipcRenderer.invoke('ai:setConfig', config),
    getConfig: () => ipcRenderer.invoke('ai:getConfig'),
    testConnection: () => ipcRenderer.invoke('ai:testConnection'),
    analyzeSlots: (context) => ipcRenderer.invoke('ai:analyzeSlots', context)
  }
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
