import { NextResponse } from 'next/server'
import { GoogleGenAI, Type } from '@google/genai'
import { MAX_UPLOAD_BYTES } from '@/data/samples'
import type { TranscribeResponse, TranscriptSegment } from '@/lib/types'

export const runtime = 'nodejs'

const EXTENSION_MIME_MAP: Record<string, string> = {
  mp3: 'audio/mp3',
  wav: 'audio/wav',
  m4a: 'audio/mp4',
  mp4: 'video/mp4',
  webm: 'video/webm',
}

function resolveMimeType(file: File): string | null {
  if (file.type && (file.type.startsWith('audio/') || file.type.startsWith('video/'))) {
    return file.type
  }
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  return EXTENSION_MIME_MAP[ext] ?? null
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      return NextResponse.json<TranscribeResponse>(
        {
          status: 'error',
          message:
            'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY to .env.local and restart the dev server.',
        },
        { status: 500 }
      )
    }

    const formData = await request.formData()
    const file = formData.get('file')
    const targetLang = (formData.get('targetLang') as string | null) ?? 'auto'

    if (!(file instanceof File)) {
      return NextResponse.json<TranscribeResponse>(
        { status: 'error', message: 'Please attach an audio or video file.' },
        { status: 400 }
      )
    }

    if (file.size === 0) {
      return NextResponse.json<TranscribeResponse>(
        { status: 'error', message: 'The uploaded file is empty.' },
        { status: 400 }
      )
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json<TranscribeResponse>(
        {
          status: 'error',
          message: 'File exceeds the 20MB inline upload limit.',
        },
        { status: 413 }
      )
    }

    const mimeType = resolveMimeType(file)
    if (!mimeType) {
      return NextResponse.json<TranscribeResponse>(
        {
          status: 'error',
          message: 'Unsupported media format. Use .mp3, .wav, .m4a, .mp4, or .webm.',
        },
        { status: 400 }
      )
    }

    const buffer = await file.arrayBuffer()
    const base64Data = Buffer.from(buffer).toString('base64')

    const ai = new GoogleGenAI({ apiKey })

    const langInstruction =
      targetLang && targetLang !== 'auto'
        ? `If possible, transcribe in or translate directly to language code "${targetLang}".`
        : 'Transcribe faithfully in the original spoken language (supporting English, Arabic, Spanish, French, or multilingual speech).'

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          inlineData: {
            mimeType,
            data: base64Data,
          },
        },
        {
          text: `You are an expert subtitle and closed-caption transcriber.
Transcribe all spoken dialogue from this media into clean, well-paced subtitle segments (roughly 1 to 2 sentences or up to ~12 words per segment) with accurate startSeconds and endSeconds timestamps.
${langInstruction}
Ensure endSeconds is always strictly greater than startSeconds and segments are ordered chronologically without overlapping.`,
        },
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detectedLanguage: {
              type: Type.STRING,
              description: 'Primary spoken language detected in the media.',
            },
            segments: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  startSeconds: { type: Type.NUMBER },
                  endSeconds: { type: Type.NUMBER },
                  text: { type: Type.STRING },
                },
                required: ['startSeconds', 'endSeconds', 'text'],
              },
            },
          },
          required: ['detectedLanguage', 'segments'],
        },
      },
    })

    const rawText = response.text
    if (!rawText) {
      return NextResponse.json<TranscribeResponse>(
        {
          status: 'error',
          message: 'Gemini returned an empty transcription response.',
        },
        { status: 502 }
      )
    }

    const parsed = JSON.parse(rawText) as {
      detectedLanguage?: string
      segments?: { startSeconds: number; endSeconds: number; text: string }[]
    }

    const segments: TranscriptSegment[] = (parsed.segments ?? [])
      .filter((s) => s.text && s.text.trim().length > 0)
      .map((s, idx) => {
        const start = Math.max(0, Number(s.startSeconds) || 0)
        const end = Math.max(start + 0.5, Number(s.endSeconds) || start + 2)
        return {
          id: `ai-${idx}-${Math.round(start * 1000)}`,
          start,
          duration: Number((end - start).toFixed(3)),
          text: s.text.trim(),
        }
      })

    if (segments.length === 0) {
      return NextResponse.json<TranscribeResponse>(
        {
          status: 'error',
          message: 'No speech could be detected in the uploaded media.',
        },
        { status: 200 }
      )
    }

    return NextResponse.json<TranscribeResponse>({
      status: 'ok',
      source: 'ai-transcription',
      badge: 'Source: Gemini 2.5 Flash AI',
      detectedLanguage: parsed.detectedLanguage || 'Detected Speech',
      segments,
    })
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to transcribe media with Gemini.'
    return NextResponse.json<TranscribeResponse>(
      { status: 'error', message },
      { status: 500 }
    )
  }
}
