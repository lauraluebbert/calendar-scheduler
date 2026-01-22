import { format } from 'date-fns'
import type { TimeSlot } from '../types'

interface SuggestionsProps {
  slots: TimeSlot[]
  selectedSlots: TimeSlot[]
  onSlotToggle: (slot: TimeSlot) => void
  isLoading: boolean
}

export function Suggestions({ slots, selectedSlots, onSlotToggle, isLoading }: SuggestionsProps) {
  const isSlotSelected = (slot: TimeSlot) => {
    return selectedSlots.some(
      s => s.start.getTime() === slot.start.getTime() && s.end.getTime() === slot.end.getTime()
    )
  }

  const formatSlotDate = (slot: TimeSlot) => {
    return format(slot.start, 'EEEE, MMM d')
  }

  const formatSlotTime = (slot: TimeSlot) => {
    return `${format(slot.start, 'h:mm a')} - ${format(slot.end, 'h:mm a')}`
  }

  // Group slots by date
  const slotsByDate = slots.reduce<Record<string, TimeSlot[]>>((acc, slot) => {
    const dateKey = format(slot.start, 'yyyy-MM-dd')
    if (!acc[dateKey]) {
      acc[dateKey] = []
    }
    acc[dateKey].push(slot)
    return acc
  }, {})

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <div className="flex flex-col items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-3"></div>
          <p className="text-sm text-gray-600">Finding available times...</p>
        </div>
      </div>
    )
  }

  if (slots.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <div className="flex flex-col items-center justify-center text-center">
          <svg
            className="w-12 h-12 text-gray-300 mb-3"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <p className="text-sm text-gray-600">
            No available time slots found.
          </p>
          <p className="text-xs text-gray-400 mt-1">
            Try adjusting your date range or working hours.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      <div className="p-4 border-b border-gray-200">
        <h3 className="text-sm font-medium text-gray-900">
          Available Time Slots
        </h3>
        <p className="text-xs text-gray-500 mt-1">
          {slots.length} slots found - {selectedSlots.length} selected
        </p>
      </div>

      <div className="max-h-96 overflow-y-auto">
        {Object.entries(slotsByDate).map(([dateKey, dateSlots]) => (
          <div key={dateKey} className="border-b border-gray-100 last:border-b-0">
            <div className="px-4 py-2 bg-gray-50 sticky top-0">
              <span className="text-xs font-medium text-gray-600">
                {formatSlotDate(dateSlots[0])}
              </span>
            </div>
            <div className="p-2">
              {dateSlots.map((slot, index) => {
                const selected = isSlotSelected(slot)
                return (
                  <button
                    key={index}
                    onClick={() => onSlotToggle(slot)}
                    className={`w-full text-left px-3 py-2 rounded-md mb-1 last:mb-0 transition-colors ${
                      selected
                        ? 'bg-blue-50 border border-blue-200'
                        : 'hover:bg-gray-50 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-sm ${selected ? 'text-blue-700 font-medium' : 'text-gray-700'}`}>
                        {formatSlotTime(slot)}
                      </span>
                      {selected && (
                        <svg
                          className="w-4 h-4 text-blue-600"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
