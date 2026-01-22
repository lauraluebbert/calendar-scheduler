import { useState, useEffect } from 'react'
import { getAIConfig, setAIConfig, testAIConnection } from '../lib/ai-api'
import type { AIConfig } from '../types'

interface AISettingsProps {
  isOpen: boolean
  onClose: () => void
  onConfigChange: (configured: boolean) => void
}

const DEFAULT_PROMPT = `Consider these factors:
1. CLUSTER MEETINGS: Prefer slots that group meetings together
2. BACK-TO-BACK AWARENESS: Avoid slots right after intensive meetings
3. WORK PATTERNS: Morning slots (9-11am) are often good for focused meetings
4. TRANSITION TIME: Prefer slots that allow buffer time between meetings
5. ENERGY LEVELS: Avoid scheduling after lunch (1-2pm) for important meetings`

export function AISettings({ isOpen, onClose, onConfigChange }: AISettingsProps) {
  const [apiKey, setApiKey] = useState('')
  const [enabled, setEnabled] = useState(true)
  const [customPrompt, setCustomPrompt] = useState('')
  const [isTesting, setIsTesting] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [testResult, setTestResult] = useState<{ success: boolean; error?: string } | null>(null)

  useEffect(() => {
    if (isOpen) {
      loadConfig()
    }
  }, [isOpen])

  const loadConfig = async () => {
    const config = await getAIConfig()
    if (config) {
      setApiKey(config.apiKey)
      setEnabled(config.enabled)
      setCustomPrompt(config.customPrompt || '')
    }
    setTestResult(null)
  }

  const handleApiKeyChange = (value: string) => {
    setApiKey(value)
    setTestResult(null)
  }

  const handleEnabledChange = (value: boolean) => {
    setEnabled(value)
  }

  const handleTestConnection = async () => {
    if (!apiKey.trim()) {
      setTestResult({ success: false, error: 'Please enter an API key' })
      return
    }

    setIsTesting(true)
    setTestResult(null)

    // Save temporarily to test
    await setAIConfig({ apiKey: apiKey.trim(), enabled, customPrompt: customPrompt.trim() || undefined })

    const result = await testAIConnection()
    setTestResult(result)
    setIsTesting(false)
  }

  const handleSave = async () => {
    setIsSaving(true)

    const config: AIConfig = {
      apiKey: apiKey.trim(),
      enabled,
      customPrompt: customPrompt.trim() || undefined
    }

    await setAIConfig(config)
    onConfigChange(config.apiKey.length > 0)
    setIsSaving(false)
    onClose()
  }

  const handleCancel = () => {
    setTestResult(null)
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">AI Settings</h2>
            <button
              onClick={handleCancel}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="px-6 py-4 space-y-4 overflow-y-auto flex-1">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Anthropic API Key
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => handleApiKeyChange(e.target.value)}
              placeholder="sk-ant-..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
            />
            <p className="mt-1 text-xs text-gray-500">
              Get your API key from{' '}
              <span className="text-purple-600">console.anthropic.com</span>
            </p>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">Enable AI Mode</span>
            <button
              onClick={() => handleEnabledChange(!enabled)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                enabled ? 'bg-purple-600' : 'bg-gray-200'
              }`}
              role="switch"
              aria-checked={enabled}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Custom Preferences (optional)
            </label>
            <textarea
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder={DEFAULT_PROMPT}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-xs font-mono"
            />
            <p className="mt-1 text-xs text-gray-500">
              Customize how AI prioritizes slots. Leave empty for defaults.
            </p>
          </div>

          <div className="pt-2">
            <button
              onClick={handleTestConnection}
              disabled={isTesting || !apiKey.trim()}
              className="w-full px-4 py-2 text-sm font-medium text-purple-600 bg-purple-50 rounded-md hover:bg-purple-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isTesting ? 'Testing...' : 'Test Connection'}
            </button>

            {testResult && (
              <div className={`mt-2 p-2 rounded-md text-sm ${
                testResult.success
                  ? 'bg-green-50 text-green-700'
                  : 'bg-red-50 text-red-700'
              }`}>
                {testResult.success
                  ? 'Connection successful!'
                  : `Error: ${testResult.error}`
                }
              </div>
            )}
          </div>

          <div className="bg-gray-50 rounded-md p-3">
            <h4 className="text-xs font-medium text-gray-700 mb-2">What AI Mode does:</h4>
            <ul className="text-xs text-gray-600 space-y-1">
              <li>- Analyzes available time slots using Claude</li>
              <li>- Recommends optimal meeting times</li>
              <li>- Considers existing calendar context</li>
              <li>- Highlights AI-recommended slots with badges</li>
            </ul>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
          <button
            onClick={handleCancel}
            className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-md hover:bg-purple-700 disabled:opacity-50 transition-colors"
          >
            {isSaving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}
