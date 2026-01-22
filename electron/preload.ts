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
  }
  clipboard: {
    writeText: (text: string) => Promise<void>
  }
  app: {
    getStatus: () => Promise<AppStatus>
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
      ipcRenderer.invoke('calendar:getFreeBusy', calendarIds, timeMin, timeMax)
  },
  clipboard: {
    writeText: (text) => ipcRenderer.invoke('clipboard:writeText', text)
  },
  app: {
    getStatus: () => ipcRenderer.invoke('app:getStatus')
  }
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
