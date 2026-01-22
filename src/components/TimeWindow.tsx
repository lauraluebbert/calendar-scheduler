import { format } from 'date-fns'
import type { TimeWindow as TimeWindowType } from '../types'

interface TimeWindowProps {
  value: TimeWindowType
  onChange: (value: TimeWindowType) => void
}

export function TimeWindow({ value, onChange }: TimeWindowProps) {
  const parseDateInput = (dateString: string): Date | null => {
    // Parse YYYY-MM-DD format as local date (not UTC)
    const parts = dateString.split('-')
    if (parts.length !== 3) return null
    const year = parseInt(parts[0], 10)
    const month = parseInt(parts[1], 10) - 1 // months are 0-indexed
    const day = parseInt(parts[2], 10)
    const date = new Date(year, month, day)
    return isNaN(date.getTime()) ? null : date
  }

  const handleStartDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const date = parseDateInput(e.target.value)
    if (date) {
      onChange({ ...value, startDate: date })
    }
  }

  const handleEndDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const date = parseDateInput(e.target.value)
    if (date) {
      onChange({ ...value, endDate: date })
    }
  }

  const handleDurationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const duration = parseInt(e.target.value, 10)
    if (!isNaN(duration) && duration > 0) {
      onChange({ ...value, durationMinutes: duration })
    }
  }

  const handleWorkingHoursStartChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const hour = parseInt(e.target.value, 10)
    onChange({ ...value, workingHoursStart: hour })
  }

  const handleWorkingHoursEndChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const hour = parseInt(e.target.value, 10)
    onChange({ ...value, workingHoursEnd: hour })
  }

  const formatDateForInput = (date: Date) => {
    return format(date, 'yyyy-MM-dd')
  }

  const hourOptions = Array.from({ length: 24 }, (_, i) => i)

  const formatHour = (hour: number) => {
    const suffix = hour >= 12 ? 'PM' : 'AM'
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour
    return `${displayHour}:00 ${suffix}`
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      <h3 className="text-sm font-medium text-gray-900 mb-4">Time Window</h3>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Start Date
          </label>
          <input
            type="date"
            value={formatDateForInput(value.startDate)}
            onChange={handleStartDateChange}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            End Date
          </label>
          <input
            type="date"
            value={formatDateForInput(value.endDate)}
            onChange={handleEndDateChange}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      <div className="mb-4">
        <label className="block text-xs font-medium text-gray-600 mb-1">
          Meeting Duration (minutes)
        </label>
        <input
          type="number"
          min="15"
          max="480"
          step="15"
          value={value.durationMinutes}
          onChange={handleDurationChange}
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <div className="flex gap-2 mt-2">
          {[30, 60, 90].map((mins) => (
            <button
              key={mins}
              onClick={() => onChange({ ...value, durationMinutes: mins })}
              className={`px-3 py-1 text-xs rounded-md border transition-colors ${
                value.durationMinutes === mins
                  ? 'bg-blue-50 border-blue-300 text-blue-700'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              {mins} min
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Working Hours Start
          </label>
          <select
            value={value.workingHoursStart}
            onChange={handleWorkingHoursStartChange}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {hourOptions.map((hour) => (
              <option key={hour} value={hour}>
                {formatHour(hour)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Working Hours End
          </label>
          <select
            value={value.workingHoursEnd}
            onChange={handleWorkingHoursEndChange}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {hourOptions.map((hour) => (
              <option key={hour} value={hour}>
                {formatHour(hour)}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  )
}
