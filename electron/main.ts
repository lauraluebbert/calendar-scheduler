import { app, BrowserWindow, ipcMain, clipboard } from 'electron'
import path from 'path'
import {
  initializeOAuth2,
  isAuthenticated,
  startAuthFlow,
  signOut,
  getUserInfo,
  getCalendarList,
  getFreeBusy,
  getCalendarEvents,
  getCredentialsLocation
} from './google-auth'
import {
  isAIConfigured,
  getAIConfig,
  setAIConfig,
  testConnection,
  analyzeSlots
} from './ai-service'

let mainWindow: BrowserWindow | null = null

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1000,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#f3f4f6'
  })

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    const indexPath = path.join(app.getAppPath(), 'dist', 'index.html')
    mainWindow.loadFile(indexPath)
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

let oauthInitialized = false

app.whenReady().then(() => {
  oauthInitialized = initializeOAuth2()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// IPC Handlers - Authentication
ipcMain.handle('auth:isAuthenticated', () => {
  return isAuthenticated()
})

ipcMain.handle('auth:signIn', async () => {
  return await startAuthFlow()
})

ipcMain.handle('auth:signOut', () => {
  signOut()
})

ipcMain.handle('auth:getUserInfo', async () => {
  return await getUserInfo()
})

// IPC Handlers - Calendar
ipcMain.handle('calendar:getList', async () => {
  return await getCalendarList()
})

ipcMain.handle('calendar:getFreeBusy', async (_event, calendarIds: string[], timeMin: string, timeMax: string) => {
  return await getFreeBusy(calendarIds, timeMin, timeMax)
})

// IPC Handlers - Clipboard
ipcMain.handle('clipboard:writeText', (_event, text: string) => {
  clipboard.writeText(text)
})

// IPC Handlers - App status
ipcMain.handle('app:getStatus', () => {
  return {
    oauthInitialized,
    credentialsLocation: getCredentialsLocation()
  }
})

// IPC Handlers - Calendar Events (for AI context)
ipcMain.handle('calendar:getEvents', async (_event, calendarIds: string[], timeMin: string, timeMax: string) => {
  return await getCalendarEvents(calendarIds, timeMin, timeMax)
})

// IPC Handlers - AI
ipcMain.handle('ai:isConfigured', () => {
  return isAIConfigured()
})

ipcMain.handle('ai:getConfig', () => {
  return getAIConfig()
})

ipcMain.handle('ai:setConfig', (_event, config: { apiKey: string; enabled: boolean }) => {
  setAIConfig(config)
})

ipcMain.handle('ai:testConnection', async () => {
  return await testConnection()
})

ipcMain.handle('ai:analyzeSlots', async (_event, context: {
  slots: Array<{ index: number; start: string; end: string; dayOfWeek: string }>
  existingEvents: Array<{ title: string; start: string; end: string }>
  meetingContext?: string
}) => {
  return await analyzeSlots(context)
})
