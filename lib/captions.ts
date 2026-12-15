import type { TranscriptSegment } from './types'

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/

/**
 * Extracts an 11-character YouTube video ID from standard watch, short, embed, live, or raw ID inputs.
 */
export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) return null

  if (YOUTUBE_ID_REGEX.test(trimmed)) {
    return trimmed
  }

  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`)
    const hostname = url.hostname.replace(/^www\./, '').toLowerCase()

    if (hostname === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0]
      return id && YOUTUBE_ID_REGEX.test(id) ? id : null
    }

    if (
      hostname === 'youtube.com' ||
      hostname === 'm.youtube.com' ||
      hostname === 'music.youtube.com' ||
      hostname === 'youtube-nocookie.com'
    ) {
      const vParam = url.searchParams.get('v')
      if (vParam && YOUTUBE_ID_REGEX.test(vParam)) {
        return vParam
      }

      const parts = url.pathname.split('/').filter(Boolean)
      if (parts.length >= 2 && ['shorts', 'embed', 'live', 'v'].includes(parts[0])) {
        const id = parts[1]
        return id && YOUTUBE_ID_REGEX.test(id) ? id : null
      }
    }
  } catch {
    return null
  }

  return null
}

/**
 * Decodes common HTML entities returned in YouTube caption XML tracks.
 */
export function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/\s+/g, ' ')
    .trim()
}

function pad2(n: number): string {
  return String(Math.floor(n)).padStart(2, '0')
}

function pad3(n: number): string {
  return String(Math.floor(n)).padStart(3, '0')
}

/**
 * Formats seconds as SRT timestamp: HH:MM:SS,mmm
 */
export function formatTimestampSRT(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds)
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = Math.floor(safe % 60)
  const millis = Math.round((safe - Math.floor(safe)) * 1000)

  if (millis === 1000) {
    return formatTimestampSRT(Math.floor(safe) + 1)
  }

  return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)},${pad3(millis)}`
}

/**
 * Formats seconds as WebVTT timestamp: HH:MM:SS.mmm
 */
export function formatTimestampVTT(totalSeconds: number): string {
  return formatTimestampSRT(totalSeconds).replace(',', '.')
}

/**
 * Formats seconds as compact MM:SS or HH:MM:SS for UI pills and chapters.
 */
export function formatTimestampShort(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = safe % 60

  if (hours > 0) {
    return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`
  }
  return `${pad2(minutes)}:${pad2(seconds)}`
}

/**
 * Generates standard .SRT subtitle file contents.
 */
export function generateSRT(segments: TranscriptSegment[]): string {
  return segments
    .map((seg, idx) => {
      const start = formatTimestampSRT(seg.start)
      const end = formatTimestampSRT(seg.start + Math.max(0.2, seg.duration))
      return `${idx + 1}\n${start} --> ${end}\n${seg.text.trim()}`
    })
    .join('\n\n')
}

/**
 * Generates standard .VTT (WebVTT) subtitle file contents.
 */
export function generateVTT(segments: TranscriptSegment[]): string {
  const body = segments
    .map((seg) => {
      const start = formatTimestampVTT(seg.start)
      const end = formatTimestampVTT(seg.start + Math.max(0.2, seg.duration))
      return `${start} --> ${end}\n${seg.text.trim()}`
    })
    .join('\n\n')

  return `WEBVTT\n\n${body}`
}

/**
 * Generates .TXT transcript contents (with timestamps or clean plain text).
 */
export function generateTXT(
  segments: TranscriptSegment[],
  includeTimestamps: boolean
): string {
  if (!includeTimestamps) {
    return segments
      .map((s) => s.text.trim())
      .filter(Boolean)
      .join(' ')
  }

  return segments
    .map((s) => `[${formatTimestampShort(s.start)}] ${s.text.trim()}`)
    .join('\n')
}

/**
 * Triggers a client-side file download safely.
 */
export function downloadTextFile(
  content: string,
  filename: string,
  mimeType = 'text/plain;charset=utf-8'
): void {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}
