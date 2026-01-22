import { BrowserWindow, app } from 'electron'
import { google } from 'googleapis'
import Store from 'electron-store'
import * as fs from 'fs'
import * as path from 'path'

const store = new Store<{
  tokens?: {
    access_token: string
    refresh_token: string
    expiry_date: number
  }
}>()

const SCOPES = [
  'https://www.googleapis.com/auth/calendar.readonly',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile'
]

let oauth2Client: InstanceType<typeof google.auth.OAuth2> | null = null

function findCredentialsPath(): string | null {
  // Check multiple locations for credentials.json
  const possiblePaths = [
    // User data directory (recommended for packaged apps)
    path.join(app.getPath('userData'), 'credentials.json'),
    // Home directory
    path.join(app.getPath('home'), '.calendar-scheduler', 'credentials.json'),
    // Next to the executable (for packaged app)
    path.join(path.dirname(app.getPath('exe')), 'credentials.json'),
    // App resources (for bundled credentials)
    path.join(process.resourcesPath || '', 'credentials.json'),
    // Current working directory (for development)
    path.join(process.cwd(), 'credentials.json'),
    // Project directory (for development)
    path.join(__dirname, '..', 'credentials.json'),
  ]

  for (const credPath of possiblePaths) {
    if (fs.existsSync(credPath)) {
      console.log('Found credentials at:', credPath)
      return credPath
    }
  }

  console.error('credentials.json not found. Checked locations:', possiblePaths)
  return null
}

export function getCredentialsLocation(): string {
  // Return the recommended location for the user to place credentials
  return path.join(app.getPath('userData'), 'credentials.json')
}

function loadCredentials(): { client_id: string; client_secret: string; redirect_uris: string[] } | null {
  try {
    const credPath = findCredentialsPath()
    if (credPath) {
      const content = fs.readFileSync(credPath, 'utf-8')
      const parsed = JSON.parse(content)
      return parsed.installed || parsed.web
    }
  } catch (err) {
    console.error('Error loading credentials:', err)
  }
  return null
}

export function initializeOAuth2(): boolean {
  const credentials = loadCredentials()
  if (!credentials) {
    console.error('No credentials.json found. Please download from Google Cloud Console.')
    return false
  }

  oauth2Client = new google.auth.OAuth2(
    credentials.client_id,
    credentials.client_secret,
    'http://localhost:8085/oauth2callback'
  )

  const savedTokens = store.get('tokens')
  if (savedTokens) {
    oauth2Client.setCredentials(savedTokens)
  }

  return true
}

export function getOAuth2Client() {
  return oauth2Client
}

export function isAuthenticated(): boolean {
  const tokens = store.get('tokens')
  return !!(tokens && tokens.refresh_token)
}

export async function startAuthFlow(): Promise<{ success: boolean; error?: string }> {
  if (!oauth2Client) {
    return { success: false, error: 'OAuth2 client not initialized' }
  }

  return new Promise((resolve) => {
    const authUrl = oauth2Client!.generateAuthUrl({
      access_type: 'offline',
      scope: SCOPES,
      prompt: 'consent'
    })

    const authWindow = new BrowserWindow({
      width: 500,
      height: 700,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true
      }
    })

    // Create a simple HTTP server to handle the OAuth callback
    const http = require('http')
    const server = http.createServer(async (req: any, res: any) => {
      const url = new URL(req.url, 'http://localhost:8085')

      if (url.pathname === '/oauth2callback') {
        const code = url.searchParams.get('code')

        if (code) {
          try {
            const { tokens } = await oauth2Client!.getToken(code)
            oauth2Client!.setCredentials(tokens)

            store.set('tokens', {
              access_token: tokens.access_token!,
              refresh_token: tokens.refresh_token!,
              expiry_date: tokens.expiry_date!
            })

            res.writeHead(200, { 'Content-Type': 'text/html' })
            res.end('<html><body><h1>Authentication successful!</h1><p>You can close this window.</p><script>window.close()</script></body></html>')

            authWindow.close()
            server.close()
            resolve({ success: true })
          } catch (err) {
            res.writeHead(500, { 'Content-Type': 'text/html' })
            res.end('<html><body><h1>Authentication failed</h1></body></html>')

            authWindow.close()
            server.close()
            resolve({ success: false, error: String(err) })
          }
        } else {
          const error = url.searchParams.get('error')
          res.writeHead(400, { 'Content-Type': 'text/html' })
          res.end(`<html><body><h1>Authentication failed</h1><p>${error}</p></body></html>`)

          authWindow.close()
          server.close()
          resolve({ success: false, error: error || 'No code received' })
        }
      }
    })

    server.listen(8085, () => {
      authWindow.loadURL(authUrl)
    })

    authWindow.on('closed', () => {
      server.close()
    })
  })
}

export async function getUserInfo(): Promise<{ email: string; name: string; picture: string } | null> {
  if (!oauth2Client || !isAuthenticated()) {
    return null
  }

  try {
    const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client })
    const { data } = await oauth2.userinfo.get()
    return {
      email: data.email || '',
      name: data.name || '',
      picture: data.picture || ''
    }
  } catch (err) {
    console.error('Error getting user info:', err)
    return null
  }
}

export function signOut(): void {
  store.delete('tokens')
  if (oauth2Client) {
    oauth2Client.revokeCredentials()
  }
}

export async function getCalendarList(): Promise<Array<{ id: string; summary: string; primary: boolean }>> {
  if (!oauth2Client || !isAuthenticated()) {
    return []
  }

  try {
    const calendar = google.calendar({ version: 'v3', auth: oauth2Client })
    const { data } = await calendar.calendarList.list()

    return (data.items || []).map(cal => ({
      id: cal.id || '',
      summary: cal.summary || 'Unnamed Calendar',
      primary: cal.primary || false
    }))
  } catch (err) {
    console.error('Error fetching calendar list:', err)
    return []
  }
}

export async function getFreeBusy(
  calendarIds: string[],
  timeMin: string,
  timeMax: string
): Promise<Record<string, Array<{ start: string; end: string }>>> {
  if (!oauth2Client || !isAuthenticated()) {
    return {}
  }

  try {
    const calendar = google.calendar({ version: 'v3', auth: oauth2Client })
    const { data } = await calendar.freebusy.query({
      requestBody: {
        timeMin,
        timeMax,
        items: calendarIds.map(id => ({ id }))
      }
    })

    const result: Record<string, Array<{ start: string; end: string }>> = {}

    if (data.calendars) {
      for (const [calId, calData] of Object.entries(data.calendars)) {
        result[calId] = (calData.busy || []).map(period => ({
          start: period.start || '',
          end: period.end || ''
        }))
      }
    }

    return result
  } catch (err) {
    console.error('Error fetching free/busy:', err)
    return {}
  }
}

export async function getCalendarEvents(
  calendarIds: string[],
  timeMin: string,
  timeMax: string
): Promise<Array<{ title: string; start: string; end: string }>> {
  if (!oauth2Client || !isAuthenticated()) {
    return []
  }

  try {
    const calendar = google.calendar({ version: 'v3', auth: oauth2Client })
    const allEvents: Array<{ title: string; start: string; end: string }> = []

    // Fetch events from each calendar
    for (const calendarId of calendarIds) {
      try {
        const { data } = await calendar.events.list({
          calendarId,
          timeMin,
          timeMax,
          singleEvents: true,
          orderBy: 'startTime',
          maxResults: 50 // Limit to avoid too much data
        })

        if (data.items) {
          for (const event of data.items) {
            // Skip events without a summary (title)
            if (!event.summary) continue

            const start = event.start?.dateTime || event.start?.date || ''
            const end = event.end?.dateTime || event.end?.date || ''

            if (start && end) {
              allEvents.push({
                title: event.summary,
                start,
                end
              })
            }
          }
        }
      } catch (calErr) {
        // Log but continue with other calendars
        console.error(`Error fetching events from calendar ${calendarId}:`, calErr)
      }
    }

    // Sort by start time
    allEvents.sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())

    return allEvents
  } catch (err) {
    console.error('Error fetching calendar events:', err)
    return []
  }
}
