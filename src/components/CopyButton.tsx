import { useState } from 'react'
import type { CopyFormat, TimeSlot } from '../types'
import { formatSlotsForCopy } from '../lib/availability'
import { copyToClipboard } from '../lib/calendar-api'

interface CopyButtonProps {
  slots: TimeSlot[]
}

export function CopyButton({ slots }: CopyButtonProps) {
  const [format, setFormat] = useState<CopyFormat>('plain')
  const [copied, setCopied] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  const handleCopy = async () => {
    if (slots.length === 0) return

    const text = formatSlotsForCopy(slots, format)
    await copyToClipboard(text)

    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (slots.length === 0) {
    return null
  }

  return (
    <div className="flex items-center gap-2">
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 bg-white border border-gray-300 rounded-l-lg hover:bg-gray-50"
        >
          <span>{format === 'plain' ? 'Plain Text' : 'Markdown'}</span>
          <svg
            className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </button>

        {isOpen && (
          <div className="absolute bottom-full left-0 mb-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden z-10">
            <button
              onClick={() => {
                setFormat('plain')
                setIsOpen(false)
              }}
              className={`block w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                format === 'plain' ? 'bg-blue-50 text-blue-700' : 'text-gray-700'
              }`}
            >
              Plain Text
            </button>
            <button
              onClick={() => {
                setFormat('markdown')
                setIsOpen(false)
              }}
              className={`block w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                format === 'markdown' ? 'bg-blue-50 text-blue-700' : 'text-gray-700'
              }`}
            >
              Markdown
            </button>
          </div>
        )}
      </div>

      <button
        onClick={handleCopy}
        className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-r-lg transition-colors ${
          copied
            ? 'bg-green-600 text-white'
            : 'bg-blue-600 text-white hover:bg-blue-700'
        }`}
      >
        {copied ? (
          <>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
            <span>Copied!</span>
          </>
        ) : (
          <>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
            <span>Copy {slots.length} slot{slots.length !== 1 ? 's' : ''}</span>
          </>
        )}
      </button>
    </div>
  )
}
