import Store from 'electron-store'
import Anthropic from '@anthropic-ai/sdk'

interface AIConfig {
  apiKey: string
  enabled: boolean
  customPrompt?: string
}

interface AISlotScore {
  slotIndex: number
  score: number
  reason: string
  tags: string[]
}

interface AIAnalysisContext {
  slots: Array<{ index: number; start: string; end: string; dayOfWeek: string }>
  existingEvents: Array<{ title: string; start: string; end: string }>
  meetingContext?: string
  customPrompt?: string
}

interface AIAnalysisResult {
  success: boolean
  scores: AISlotScore[]
  topRecommendations: number[]
  error?: string
}

const store = new Store<{
  aiConfig?: AIConfig
}>()

const DEFAULT_PREFERENCES = `Consider these factors:
1. CLUSTER MEETINGS: Prefer slots that group meetings together to preserve larger blocks of focus time
2. BACK-TO-BACK AWARENESS: Avoid slots right after medical/dental appointments or intensive meetings
3. WORK PATTERNS: Morning slots (9-11am) are often good for focused meetings
4. TRANSITION TIME: Prefer slots that allow buffer time between meetings
5. ENERGY LEVELS: Avoid scheduling after lunch (1-2pm) for important meetings`

function buildSystemPrompt(customPrompt?: string): string {
  const preferences = customPrompt?.trim() || DEFAULT_PREFERENCES

  return `You are a calendar scheduling assistant. Rank time slots and be SELECTIVE - only the truly best slots should get high scores.

${preferences}

SCORING GUIDELINES:
- 90-100: Excellent slot, strongly recommended
- 70-89: Good slot, acceptable
- 50-69: Okay but not ideal
- Below 50: Poor timing

Respond with valid JSON only. Include up to 5 slots, ranked by score:
{
  "topRecommendations": [{"slotIndex": 0, "score": 95, "reason": "Brief reason"}]
}

Be discriminating with scores. A "less ideal" slot should score below 70. Keep reasons under 10 words.`
}

export function isAIConfigured(): boolean {
  const config = store.get('aiConfig')
  return !!(config && config.apiKey && config.apiKey.length > 0)
}

export function getAIConfig(): AIConfig | null {
  return store.get('aiConfig') || null
}

export function setAIConfig(config: AIConfig): void {
  store.set('aiConfig', config)
}

export async function testConnection(): Promise<{ success: boolean; error?: string }> {
  const config = store.get('aiConfig')
  if (!config || !config.apiKey) {
    return { success: false, error: 'No API key configured' }
  }

  try {
    const client = new Anthropic({ apiKey: config.apiKey })
    await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 10,
      messages: [{ role: 'user', content: 'Hi' }]
    })
    return { success: true }
  } catch (err) {
    const error = err instanceof Error ? err.message : 'Unknown error'
    if (error.includes('401') || error.includes('invalid_api_key')) {
      return { success: false, error: 'Invalid API key' }
    }
    return { success: false, error }
  }
}

async function callAnthropicWithRetry(
  client: Anthropic,
  userPrompt: string,
  systemPrompt: string,
  maxRetries: number = 3
): Promise<string> {
  let lastError: Error | null = null

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const response = await client.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 512,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }]
      })

      const textBlock = response.content.find(block => block.type === 'text')
      if (textBlock && textBlock.type === 'text') {
        return textBlock.text
      }
      throw new Error('No text response from API')
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err))

      // Don't retry on auth errors
      if (lastError.message.includes('401') || lastError.message.includes('invalid_api_key')) {
        throw lastError
      }

      // Rate limit - wait before retry
      if (lastError.message.includes('429') || lastError.message.includes('rate')) {
        const delay = Math.pow(2, attempt) * 1000
        await new Promise(resolve => setTimeout(resolve, delay))
        continue
      }

      // Other errors - retry with backoff
      if (attempt < maxRetries - 1) {
        const delay = Math.pow(2, attempt) * 500
        await new Promise(resolve => setTimeout(resolve, delay))
      }
    }
  }

  throw lastError || new Error('Max retries exceeded')
}

export async function analyzeSlots(context: AIAnalysisContext): Promise<AIAnalysisResult> {
  const config = store.get('aiConfig')
  if (!config || !config.apiKey || !config.enabled) {
    return { success: false, scores: [], topRecommendations: [], error: 'AI not configured or disabled' }
  }

  try {
    const client = new Anthropic({ apiKey: config.apiKey })

    // Build system prompt with custom preferences
    const systemPrompt = buildSystemPrompt(context.customPrompt || config.customPrompt)

    // Build user prompt with slot and event context
    let userPrompt = 'Rank these meeting slots. Be selective with high scores:\n\n'

    userPrompt += 'SLOTS:\n'
    for (const slot of context.slots) {
      userPrompt += `${slot.index}: ${slot.dayOfWeek} ${slot.start}-${slot.end}\n`
    }

    if (context.existingEvents.length > 0) {
      // Limit events to most relevant (nearby in time)
      const relevantEvents = context.existingEvents.slice(0, 20)
      userPrompt += '\nEXISTING EVENTS:\n'
      for (const event of relevantEvents) {
        userPrompt += `"${event.title}": ${event.start} to ${event.end}\n`
      }
    }

    if (context.meetingContext) {
      userPrompt += `\nCONTEXT: ${context.meetingContext}\n`
    }

    userPrompt += '\nReturn JSON ranking. Only top slots (score 85+) deserve "excellent" ratings.'

    // Call API with timeout (20 seconds for larger requests)
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('Request timeout')), 20000)
    })

    const responseText = await Promise.race([
      callAnthropicWithRetry(client, userPrompt, systemPrompt),
      timeoutPromise
    ])

    // Parse JSON response
    const jsonMatch = responseText.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      console.error('Failed to parse AI response:', responseText)
      return { success: false, scores: [], topRecommendations: [], error: 'Failed to parse AI response' }
    }

    const parsed = JSON.parse(jsonMatch[0])

    // Handle new response format: topRecommendations contains objects with slotIndex, score, reason
    const topRecs = parsed.topRecommendations || []

    // Convert to the expected format
    const scores: AISlotScore[] = topRecs.map((rec: { slotIndex: number; score: number; reason: string }) => ({
      slotIndex: rec.slotIndex,
      score: rec.score || 80,
      reason: rec.reason || 'Recommended',
      tags: []
    }))

    const topIndices = topRecs.map((rec: { slotIndex: number }) => rec.slotIndex)

    return {
      success: true,
      scores,
      topRecommendations: topIndices
    }
  } catch (err) {
    const error = err instanceof Error ? err.message : 'Unknown error'
    console.error('AI analysis error:', error)
    return { success: false, scores: [], topRecommendations: [], error }
  }
}
