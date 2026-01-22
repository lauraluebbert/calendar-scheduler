import { useState, useEffect, useCallback } from 'react'
import { addDays, format } from 'date-fns'
import { Login } from './components/Login'
import { CalendarPicker } from './components/CalendarPicker'
import { TimeWindow } from './components/TimeWindow'
import { Suggestions } from './components/Suggestions'
import { CopyButton } from './components/CopyButton'
import { AIToggle } from './components/AIToggle'
import { AISettings } from './components/AISettings'
import {
  checkAuthentication,
  signIn,
  signOut,
  getUserInfo,
  getCalendarList,
  getFreeBusy
} from './lib/calendar-api'
import {
  isAIConfigured,
  getAIConfig,
  setAIConfig,
  analyzeSlots,
  getCalendarEvents
} from './lib/ai-api'
import { findAvailableSlots } from './lib/availability'
import type {
  UserInfo,
  CalendarInfo,
  EnhancedTimeSlot,
  TimeWindow as TimeWindowType
} from './types'

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [user, setUser] = useState<UserInfo | null>(null)
  const [calendars, setCalendars] = useState<CalendarInfo[]>([])
  const [selectedCalendarIds, setSelectedCalendarIds] = useState<string[]>([])
  const [timeWindow, setTimeWindow] = useState<TimeWindowType>({
    startDate: new Date(),
    endDate: addDays(new Date(), 7),
    durationMinutes: 60,
    workingHoursStart: 9,
    workingHoursEnd: 17
  })
  const [enhancedSlots, setEnhancedSlots] = useState<EnhancedTimeSlot[]>([])
  const [selectedSlots, setSelectedSlots] = useState<EnhancedTimeSlot[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isInitializing, setIsInitializing] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [credentialsLocation, setCredentialsLocation] = useState<string | null>(null)
  const [oauthReady, setOauthReady] = useState(true)

  // AI Mode state
  const [aiEnabled, setAiEnabled] = useState(false)
  const [aiConfigured, setAiConfigured] = useState(false)
  const [isAIAnalyzing, setIsAIAnalyzing] = useState(false)
  const [showAISettings, setShowAISettings] = useState(false)

  // Check authentication status on mount
  useEffect(() => {
    const init = async () => {
      try {
        // Check app status first
        const status = await window.electronAPI.app.getStatus()
        setCredentialsLocation(status.credentialsLocation)
        setOauthReady(status.oauthInitialized)

        // Check AI configuration
        const configured = await isAIConfigured()
        setAiConfigured(configured)
        if (configured) {
          const config = await getAIConfig()
          setAiEnabled(config?.enabled ?? false)
        }

        if (!status.oauthInitialized) {
          setIsInitializing(false)
          return
        }

        const authenticated = await checkAuthentication()
        setIsAuthenticated(authenticated)

        if (authenticated) {
          const [userInfo, calendarList] = await Promise.all([
            getUserInfo(),
            getCalendarList()
          ])
          setUser(userInfo)
          setCalendars(calendarList)

          // Auto-select primary calendar
          const primary = calendarList.find(c => c.primary)
          if (primary) {
            setSelectedCalendarIds([primary.id])
          }
        }
      } catch (err) {
        console.error('Initialization error:', err)
        setError('Failed to initialize. Please try again.')
      } finally {
        setIsInitializing(false)
      }
    }

    init()
  }, [])

  const handleSignIn = useCallback(async () => {
    setError(null)
    const result = await signIn()

    if (result.success) {
      setIsAuthenticated(true)

      const [userInfo, calendarList] = await Promise.all([
        getUserInfo(),
        getCalendarList()
      ])
      setUser(userInfo)
      setCalendars(calendarList)

      // Auto-select primary calendar
      const primary = calendarList.find(c => c.primary)
      if (primary) {
        setSelectedCalendarIds([primary.id])
      }
    } else {
      setError(result.error || 'Sign in failed')
    }
  }, [])

  const handleSignOut = useCallback(async () => {
    await signOut()
    setIsAuthenticated(false)
    setUser(null)
    setCalendars([])
    setSelectedCalendarIds([])
    setEnhancedSlots([])
    setSelectedSlots([])
  }, [])

  const handleFindTimes = useCallback(async () => {
    if (selectedCalendarIds.length === 0) {
      setError('Please select at least one calendar')
      return
    }

    setIsLoading(true)
    setError(null)
    setEnhancedSlots([])
    setSelectedSlots([])

    try {
      const busyData = await getFreeBusy(
        selectedCalendarIds,
        timeWindow.startDate,
        timeWindow.endDate
      )

      const slots = findAvailableSlots(busyData, timeWindow)

      // If AI is enabled, analyze the slots
      if (aiEnabled && aiConfigured && slots.length > 0) {
        setIsAIAnalyzing(true)
        try {
          // Fetch calendar events for context
          const events = await getCalendarEvents(
            selectedCalendarIds,
            timeWindow.startDate,
            timeWindow.endDate
          )

          // Prepare slots for AI analysis
          const slotsForAI = slots.map((slot, index) => ({
            index,
            start: format(slot.start, 'h:mm a'),
            end: format(slot.end, 'h:mm a'),
            dayOfWeek: format(slot.start, 'EEEE, MMM d')
          }))

          // Prepare events for context
          const eventsForAI = events.map(event => ({
            title: event.title,
            start: event.start,
            end: event.end
          }))

          const result = await analyzeSlots({
            slots: slotsForAI,
            existingEvents: eventsForAI
          })

          if (result.success) {
            // Create enhanced slots with AI data
            // Only mark as "AI Recommended" if score is 85 or higher
            const enhanced: EnhancedTimeSlot[] = slots.map((slot, index) => {
              const scoreData = result.scores.find(s => s.slotIndex === index)
              const score = scoreData?.score ?? 0
              const isRecommended = score >= 85

              return {
                ...slot,
                aiScore: scoreData?.score,
                aiReason: scoreData?.reason,
                isAIRecommended: isRecommended
              }
            })

            setEnhancedSlots(enhanced)
          } else {
            // AI failed, just use regular slots
            console.error('AI analysis failed:', result.error)
            setEnhancedSlots(slots.map(slot => ({ ...slot })))
          }
        } catch (aiErr) {
          console.error('AI analysis error:', aiErr)
          // Fall back to regular slots on error
          setEnhancedSlots(slots.map(slot => ({ ...slot })))
        } finally {
          setIsAIAnalyzing(false)
        }
      } else {
        // No AI, just use regular slots as enhanced
        setEnhancedSlots(slots.map(slot => ({ ...slot })))
      }
    } catch (err) {
      console.error('Error finding times:', err)
      setError('Failed to fetch calendar data. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [selectedCalendarIds, timeWindow, aiEnabled, aiConfigured])

  const handleSlotToggle = useCallback((slot: EnhancedTimeSlot) => {
    setSelectedSlots(prev => {
      const exists = prev.some(
        s => s.start.getTime() === slot.start.getTime() && s.end.getTime() === slot.end.getTime()
      )

      if (exists) {
        return prev.filter(
          s => !(s.start.getTime() === slot.start.getTime() && s.end.getTime() === slot.end.getTime())
        )
      } else {
        return [...prev, slot].sort((a, b) => a.start.getTime() - b.start.getTime())
      }
    })
  }, [])

  const handleAIToggle = useCallback(async (enabled: boolean) => {
    setAiEnabled(enabled)
    // Persist the enabled state
    const config = await getAIConfig()
    if (config) {
      await setAIConfig({ ...config, enabled })
    }
  }, [])

  const handleAIConfigChange = useCallback((configured: boolean) => {
    setAiConfigured(configured)
  }, [])

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Draggable title bar area for macOS */}
      <div className="h-8 bg-gray-100 -webkit-app-region-drag" />

      <div className="max-w-4xl mx-auto px-4 pb-8">
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Calendar Scheduler</h1>
          <p className="text-sm text-gray-600">Find available meeting times across calendars</p>
        </header>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {!oauthReady ? (
          <div className="bg-white rounded-lg shadow-sm border border-amber-200 p-6">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0">
                <svg className="w-8 h-8 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900 mb-2">Google Credentials Required</h2>
                <p className="text-sm text-gray-600 mb-4">
                  To use this app, you need to set up Google Cloud credentials:
                </p>
                <ol className="text-sm text-gray-600 space-y-2 list-decimal list-inside mb-4">
                  <li>Go to <span className="font-mono text-blue-600">console.cloud.google.com</span></li>
                  <li>Create a project and enable the Google Calendar API</li>
                  <li>Create OAuth 2.0 credentials (Desktop app type)</li>
                  <li>Download the credentials JSON file</li>
                  <li>Save it to the location below</li>
                </ol>
                <div className="bg-gray-100 rounded-md p-3">
                  <p className="text-xs text-gray-500 mb-1">Save credentials.json to:</p>
                  <code className="text-sm text-gray-800 break-all">{credentialsLocation}</code>
                </div>
                <p className="text-sm text-gray-500 mt-4">
                  After placing the file, restart the app.
                </p>
              </div>
            </div>
          </div>
        ) : !isAuthenticated ? (
          <Login user={null} onSignIn={handleSignIn} onSignOut={handleSignOut} />
        ) : (
          <div className="space-y-4">
            <Login user={user} onSignIn={handleSignIn} onSignOut={handleSignOut} />

            <AIToggle
              enabled={aiEnabled}
              configured={aiConfigured}
              onToggle={handleAIToggle}
              onOpenSettings={() => setShowAISettings(true)}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <CalendarPicker
                calendars={calendars}
                selectedIds={selectedCalendarIds}
                onSelectionChange={setSelectedCalendarIds}
              />
              <TimeWindow value={timeWindow} onChange={setTimeWindow} />
            </div>

            <div className="flex justify-center">
              <button
                onClick={handleFindTimes}
                disabled={isLoading || selectedCalendarIds.length === 0}
                className="px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading ? 'Finding Times...' : 'Find Available Times'}
              </button>
            </div>

            <Suggestions
              slots={enhancedSlots}
              selectedSlots={selectedSlots}
              onSlotToggle={handleSlotToggle}
              isLoading={isLoading}
              aiEnabled={aiEnabled}
              isAIAnalyzing={isAIAnalyzing}
            />

            {selectedSlots.length > 0 && (
              <div className="flex justify-end">
                <CopyButton slots={selectedSlots} />
              </div>
            )}

            <AISettings
              isOpen={showAISettings}
              onClose={() => setShowAISettings(false)}
              onConfigChange={handleAIConfigChange}
            />
          </div>
        )}

        <footer className="mt-8 pt-4 border-t border-gray-200">
          <p className="text-xs text-gray-400 text-center">
            Note: You need to set up Google Cloud credentials to use this app.
            See the README for instructions.
          </p>
        </footer>
      </div>
    </div>
  )
}

export default App
