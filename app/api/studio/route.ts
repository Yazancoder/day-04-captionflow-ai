import { NextResponse } from 'next/server'
import { GoogleGenAI, Type } from '@google/genai'
import { formatTimestampShort } from '@/lib/captions'
import type {
  StudioAction,
  StudioResponse,
  SummaryResult,
  TranscriptSegment,
} from '@/lib/types'

export const runtime = 'nodejs'

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  ar: 'Arabic',
  es: 'Spanish',
  fr: 'French',
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      return NextResponse.json<StudioResponse>(
        {
          status: 'error',
          action: 'clean',
          message:
            'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY to .env.local to use AI Studio actions.',
        },
        { status: 500 }
      )
    }

    const body = (await request.json()) as {
      action?: StudioAction
      segments?: TranscriptSegment[]
      targetLang?: string
    }

    const action = body.action
    const segments = body.segments ?? []

    if (!action || !['clean', 'translate', 'summarize'].includes(action)) {
      return NextResponse.json<StudioResponse>(
        { status: 'error', action: 'clean', message: 'Invalid studio action.' },
        { status: 400 }
      )
    }

    if (segments.length === 0) {
      return NextResponse.json<StudioResponse>(
        {
          status: 'error',
          action,
          message: 'Load a transcript before running AI Studio actions.',
        },
        { status: 400 }
      )
    }

    const ai = new GoogleGenAI({ apiKey })

    if (action === 'summarize') {
      const compactTranscript = segments
        .map((s) => `[${formatTimestampShort(s.start)}] (${Math.floor(s.start)}s) ${s.text}`)
        .join('\n')

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Analyze this timestamped transcript and produce:
1. A concise TL;DR (2-3 sentences).
2. 3 to 6 crisp key takeaways.
3. Clickable timestamp chapters (at least 3 if the video is long enough) with timeSeconds (integer seconds matching the transcript) and a short chapter title.

Transcript:
${compactTranscript}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              tldr: { type: Type.STRING },
              takeaways: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              chapters: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    timeSeconds: { type: Type.NUMBER },
                    title: { type: Type.STRING },
                  },
                  required: ['timeSeconds', 'title'],
                },
              },
            },
            required: ['tldr', 'takeaways', 'chapters'],
          },
        },
      })

      const raw = response.text
      if (!raw) {
        throw new Error('Empty summary response from Gemini.')
      }

      const parsed = JSON.parse(raw) as {
        tldr: string
        takeaways: string[]
        chapters: { timeSeconds: number; title: string }[]
      }

      const summary: SummaryResult = {
        tldr: parsed.tldr,
        takeaways: parsed.takeaways ?? [],
        chapters: (parsed.chapters ?? []).map((ch) => ({
          timeSeconds: Math.max(0, Math.floor(ch.timeSeconds || 0)),
          timestamp: formatTimestampShort(Math.max(0, ch.timeSeconds || 0)),
          title: ch.title,
        })),
      }

      return NextResponse.json<StudioResponse>({
        status: 'ok',
        action: 'summarize',
        summary,
      })
    }

    // Clean or Translate: preserve exact segment count, IDs, and timestamps
    const indexedInput = segments.map((s, idx) => ({
      index: idx,
      text: s.text,
    }))

    const targetLanguageLabel =
      LANGUAGE_NAMES[body.targetLang ?? 'en'] ?? body.targetLang ?? 'English'

    const prompt =
      action === 'clean'
        ? `Fix capitalization, punctuation, and auto-caption run-on sentences for every caption segment below.
Keep the exact same number of items (${indexedInput.length}) and the exact same index for each item. Do not merge or split segments. Preserve the original language.`
        : `Translate every caption segment below into natural, accurate ${targetLanguageLabel}.
Keep the exact same number of items (${indexedInput.length}) and the exact same index for each item so subtitle timestamps remain 100% aligned. Do not merge or split segments.`

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `${prompt}\n\nInput segments JSON:\n${JSON.stringify(indexedInput)}`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  index: { type: Type.INTEGER },
                  text: { type: Type.STRING },
                },
                required: ['index', 'text'],
              },
            },
          },
          required: ['items'],
        },
      },
    })

    const raw = response.text
    if (!raw) {
      throw new Error('Empty response from Gemini.')
    }

    const parsed = JSON.parse(raw) as {
      items?: { index: number; text: string }[]
    }

    const byIndex = new Map<number, string>()
    for (const item of parsed.items ?? []) {
      if (typeof item.index === 'number' && typeof item.text === 'string') {
        byIndex.set(item.index, item.text.trim())
      }
    }

    const updatedSegments: TranscriptSegment[] = segments.map((seg, idx) => ({
      ...seg,
      text: byIndex.get(idx) || seg.text,
    }))

    return NextResponse.json<StudioResponse>({
      status: 'ok',
      action,
      segments: updatedSegments,
    })
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'AI Studio processing failed.'
    return NextResponse.json<StudioResponse>(
      { status: 'error', action: 'clean', message },
      { status: 500 }
    )
  }
}
