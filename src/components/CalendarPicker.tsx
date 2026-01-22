import { useState, useMemo } from 'react'
import type { CalendarInfo } from '../types'

interface CalendarPickerProps {
  calendars: CalendarInfo[]
  selectedIds: string[]
  onSelectionChange: (ids: string[]) => void
}

export function CalendarPicker({ calendars, selectedIds, onSelectionChange }: CalendarPickerProps) {
  const [searchQuery, setSearchQuery] = useState('')

  const filteredCalendars = useMemo(() => {
    if (!searchQuery) return calendars
    const query = searchQuery.toLowerCase()
    return calendars.filter(cal =>
      cal.summary.toLowerCase().includes(query)
    )
  }, [calendars, searchQuery])

  const handleToggle = (calendarId: string) => {
    if (selectedIds.includes(calendarId)) {
      onSelectionChange(selectedIds.filter(id => id !== calendarId))
    } else {
      onSelectionChange([...selectedIds, calendarId])
    }
  }

  const handleSelectAll = () => {
    const allIds = filteredCalendars.map(cal => cal.id)
    onSelectionChange(allIds)
  }

  const handleClearAll = () => {
    onSelectionChange([])
  }

  if (calendars.length === 0) {
    return (
      <div className="p-4 bg-white rounded-lg shadow-sm border border-gray-200">
        <p className="text-sm text-gray-500 text-center">No calendars found</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      <div className="p-4 border-b border-gray-200">
        <h3 className="text-sm font-medium text-gray-900 mb-3">Select Calendars</h3>
        <input
          type="text"
          placeholder="Search calendars..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <div className="flex gap-2 mt-2">
          <button
            onClick={handleSelectAll}
            className="text-xs text-blue-600 hover:text-blue-800"
          >
            Select all
          </button>
          <span className="text-gray-300">|</span>
          <button
            onClick={handleClearAll}
            className="text-xs text-blue-600 hover:text-blue-800"
          >
            Clear all
          </button>
        </div>
      </div>

      <div className="max-h-64 overflow-y-auto p-2">
        {filteredCalendars.map((calendar) => (
          <label
            key={calendar.id}
            className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-gray-50 cursor-pointer"
          >
            <input
              type="checkbox"
              checked={selectedIds.includes(calendar.id)}
              onChange={() => handleToggle(calendar.id)}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-sm text-gray-700 truncate flex-1">
              {calendar.summary}
            </span>
            {calendar.primary && (
              <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded">
                Primary
              </span>
            )}
          </label>
        ))}
      </div>

      <div className="px-4 py-2 border-t border-gray-200 bg-gray-50 rounded-b-lg">
        <p className="text-xs text-gray-500">
          {selectedIds.length} of {calendars.length} calendars selected
        </p>
      </div>
    </div>
  )
}
