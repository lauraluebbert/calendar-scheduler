import {
  addMinutes,
  eachDayOfInterval,
  setHours,
  setMinutes,
  isAfter,
  isBefore,
  max,
  min,
  format as formatDate
} from 'date-fns'
import type { BusyPeriod, TimeSlot, TimeWindow } from '../types'

interface BusyInterval {
  start: Date
  end: Date
}

/**
 * Merges overlapping busy periods into a unified timeline
 */
function mergeBusyPeriods(busyPeriods: BusyInterval[]): BusyInterval[] {
  if (busyPeriods.length === 0) return []

  // Sort by start time
  const sorted = [...busyPeriods].sort((a, b) => a.start.getTime() - b.start.getTime())

  const merged: BusyInterval[] = [sorted[0]]

  for (let i = 1; i < sorted.length; i++) {
    const current = sorted[i]
    const last = merged[merged.length - 1]

    if (current.start <= last.end) {
      // Overlapping or adjacent - extend the last interval
      last.end = max([last.end, current.end])
    } else {
      // No overlap - add as new interval
      merged.push(current)
    }
  }

  return merged
}

/**
 * Finds available time slots based on busy periods and constraints
 */
export function findAvailableSlots(
  busyData: Record<string, BusyPeriod[]>,
  timeWindow: TimeWindow
): TimeSlot[] {
  const { startDate, endDate, durationMinutes, workingHoursStart, workingHoursEnd } = timeWindow

  // Collect all busy periods from all calendars
  const allBusyPeriods: BusyInterval[] = []

  for (const periods of Object.values(busyData)) {
    for (const period of periods) {
      allBusyPeriods.push({
        start: new Date(period.start),
        end: new Date(period.end)
      })
    }
  }

  // Merge overlapping busy periods
  const mergedBusy = mergeBusyPeriods(allBusyPeriods)

  // Find available slots for each day
  const availableSlots: TimeSlot[] = []
  const days = eachDayOfInterval({ start: startDate, end: endDate })

  for (const day of days) {
    // Skip weekends
    const dayOfWeek = day.getDay()
    if (dayOfWeek === 0 || dayOfWeek === 6) continue

    // Define working hours for this day
    const dayStart = setMinutes(setHours(day, workingHoursStart), 0)
    const dayEnd = setMinutes(setHours(day, workingHoursEnd), 0)

    // Get busy periods that overlap with this day's working hours
    const dayBusy = mergedBusy.filter(
      period => isBefore(period.start, dayEnd) && isAfter(period.end, dayStart)
    )

    // Find gaps in the busy periods
    let currentTime = dayStart

    for (const busy of dayBusy) {
      // Constrain busy period to working hours
      const busyStart = max([busy.start, dayStart])
      const busyEnd = min([busy.end, dayEnd])

      // Check if there's a gap before this busy period
      if (isBefore(currentTime, busyStart)) {
        const gapDuration = (busyStart.getTime() - currentTime.getTime()) / (1000 * 60)

        if (gapDuration >= durationMinutes) {
          // Find all possible slots in this gap
          let slotStart = currentTime
          while (true) {
            const slotEnd = addMinutes(slotStart, durationMinutes)
            if (isAfter(slotEnd, busyStart)) break

            availableSlots.push({
              start: new Date(slotStart),
              end: new Date(slotEnd)
            })

            // Move to next possible slot (30-minute increments)
            slotStart = addMinutes(slotStart, 30)
          }
        }
      }

      currentTime = max([currentTime, busyEnd])
    }

    // Check for remaining time at end of day
    if (isBefore(currentTime, dayEnd)) {
      const remainingMinutes = (dayEnd.getTime() - currentTime.getTime()) / (1000 * 60)

      if (remainingMinutes >= durationMinutes) {
        let slotStart = currentTime
        while (true) {
          const slotEnd = addMinutes(slotStart, durationMinutes)
          if (isAfter(slotEnd, dayEnd)) break

          availableSlots.push({
            start: new Date(slotStart),
            end: new Date(slotEnd)
          })

          slotStart = addMinutes(slotStart, 30)
        }
      }
    }
  }

  // Filter out slots that are in the past
  const now = new Date()
  return availableSlots.filter(slot => isAfter(slot.start, now))
}

/**
 * Formats a time slot for display
 */
export function formatTimeSlot(slot: TimeSlot, outputFormat: 'plain' | 'markdown'): string {
  const dayName = formatDate(slot.start, 'EEEE')
  const date = formatDate(slot.start, 'MMM d')
  const startTime = formatDate(slot.start, 'h:mm a')
  const endTime = formatDate(slot.end, 'h:mm a')

  if (outputFormat === 'markdown') {
    return `**${dayName}, ${date}** - ${startTime} to ${endTime}`
  }

  return `${dayName}, ${date} - ${startTime} to ${endTime}`
}

/**
 * Formats multiple time slots for copying to clipboard
 * Groups slots by date for better readability
 */
export function formatSlotsForCopy(slots: TimeSlot[], outputFormat: 'plain' | 'markdown'): string {
  // Group slots by date
  const slotsByDate: Record<string, TimeSlot[]> = {}

  for (const slot of slots) {
    const dateKey = formatDate(slot.start, 'yyyy-MM-dd')
    if (!slotsByDate[dateKey]) {
      slotsByDate[dateKey] = []
    }
    slotsByDate[dateKey].push(slot)
  }

  const lines: string[] = []

  for (const dateKey of Object.keys(slotsByDate).sort()) {
    const dateSlots = slotsByDate[dateKey]
    const firstSlot = dateSlots[0]
    const dayName = formatDate(firstSlot.start, 'EEEE')
    const date = formatDate(firstSlot.start, 'MMM d')

    if (outputFormat === 'markdown') {
      lines.push(`**${dayName}, ${date}:**`)
      for (const slot of dateSlots) {
        const startTime = formatDate(slot.start, 'h:mm a')
        const endTime = formatDate(slot.end, 'h:mm a')
        lines.push(`- ${startTime} to ${endTime}`)
      }
    } else {
      lines.push(`- ${dayName}, ${date}:`)
      for (const slot of dateSlots) {
        const startTime = formatDate(slot.start, 'h:mm a')
        const endTime = formatDate(slot.end, 'h:mm a')
        lines.push(`${startTime} to ${endTime}`)
      }
    }
  }

  return lines.join('\n')
}
