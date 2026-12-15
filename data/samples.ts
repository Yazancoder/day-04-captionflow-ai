import type { TargetLanguage, TranscriptSegment } from '@/lib/types'

export const LANGUAGE_OPTIONS: { value: TargetLanguage; label: string }[] = [
  { value: 'auto', label: 'Auto / Original' },
  { value: 'en', label: 'English' },
  { value: 'ar', label: 'Arabic (العربية)' },
  { value: 'es', label: 'Spanish (Español)' },
  { value: 'fr', label: 'French (Français)' },
]

export const SAMPLE_CC_VIDEO = {
  label: 'Sample: Video with CC',
  url: 'https://www.youtube.com/watch?v=aircAruvnKk',
  description: '3Blue1Brown — But what is a neural network?',
}

export const SAMPLE_AI_FALLBACK = {
  label: 'Sample: AI Audio Fallback',
  description: 'Instant demo transcript simulating Gemini 2.5 Flash audio fallback',
  title: 'CaptionFlow AI — Multilingual Audio Fallback Demo',
  channel: 'Local Studio Recording',
  duration: 28,
  detectedLanguage: 'English',
  segments: [
    {
      id: 'sample-1',
      start: 0.0,
      duration: 4.5,
      text: 'Welcome to CaptionFlow AI. When a YouTube video has captions disabled,',
    },
    {
      id: 'sample-2',
      start: 4.5,
      duration: 5.2,
      text: 'our fallback pipeline routes your audio directly to Gemini 2.5 Flash.',
    },
    {
      id: 'sample-3',
      start: 9.7,
      duration: 6.1,
      text: 'Using structured outputs, every spoken phrase is aligned to exact millisecond timestamps.',
    },
    {
      id: 'sample-4',
      start: 15.8,
      duration: 6.4,
      text: 'You can edit any line inline, translate into Arabic or English, and export SRT or VTT instantly.',
    },
    {
      id: 'sample-5',
      start: 22.2,
      duration: 5.8,
      text: 'Zero external database required—everything runs fast, clean, and ready for production.',
    },
  ] satisfies TranscriptSegment[],
}

export const SUPPORTED_AUDIO_ACCEPT =
  '.mp3,.wav,.m4a,.mp4,.webm,audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/x-m4a,video/mp4,video/webm,audio/webm'

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024 // 20 MB
