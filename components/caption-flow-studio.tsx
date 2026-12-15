'use client'

import * as React from 'react'
import { useTheme } from 'next-themes'
import {
  AlertTriangle,
  Captions,
  Check,
  Copy,
  FileAudio,
  Loader2,
  Moon,
  Sparkles,
  Sun,
  Terminal,
  UploadCloud,
  Video,
} from 'lucide-react'
import { AiStudioPanel } from '@/components/ai-studio-panel'
import { PipelineStepper } from '@/components/pipeline-stepper'
import { TranscriptViewer } from '@/components/transcript-viewer'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  LANGUAGE_OPTIONS,
  MAX_UPLOAD_BYTES,
  SAMPLE_AI_FALLBACK,
  SAMPLE_CC_VIDEO,
  SUPPORTED_AUDIO_ACCEPT,
} from '@/data/samples'
import type {
  ExtractResponse,
  PipelineStep,
  StudioAction,
  StudioResponse,
  SummaryResult,
  TargetLanguage,
  TranscribeResponse,
  TranscriptSegment,
  TranscriptSource,
  VideoMetadata,
} from '@/lib/types'

export function CaptionFlowStudio() {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)

  const [activeTab, setActiveTab] = React.useState<'youtube' | 'upload'>('youtube')
  const [youtubeUrl, setYoutubeUrl] = React.useState('')
  const [targetLang, setTargetLang] = React.useState<TargetLanguage>('auto')
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null)
  const [isDragging, setIsDragging] = React.useState(false)
  const [showCliBridge, setShowCliBridge] = React.useState(false)
  const [cliCopied, setCliCopied] = React.useState(false)

  const [pipelineStep, setPipelineStep] = React.useState<PipelineStep>('idle')
  const [source, setSource] = React.useState<TranscriptSource | null>(null)
  const [badgeText, setBadgeText] = React.useState<string | null>(null)
  const [metadata, setMetadata] = React.useState<VideoMetadata | null>(null)
  const [segments, setSegments] = React.useState<TranscriptSegment[]>([])
  const [activeSegmentId, setActiveSegmentId] = React.useState<string | null>(null)
  const [summary, setSummary] = React.useState<SummaryResult | null>(null)

  const [fallbackPrompt, setFallbackPrompt] = React.useState<{
    message: string
    metadata?: VideoMetadata
  } | null>(null)
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null)
  const [studioLoading, setStudioLoading] = React.useState<StudioAction | null>(null)
  const [toast, setToast] = React.useState<string | null>(null)

  const fileInputRef = React.useRef<HTMLInputElement | null>(null)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => {
      setToast((current) => (current === msg ? null : current))
    }, 3000)
  }

  async function handleExtractYouTube(overrideUrl?: string) {
    const urlToUse = (overrideUrl ?? youtubeUrl).trim()
    if (!urlToUse) {
      setErrorMessage('Please paste a YouTube video URL first.')
      return
    }

    setErrorMessage(null)
    setFallbackPrompt(null)
    setSummary(null)
    setSegments([])
    setSource(null)
    setBadgeText(null)
    setPipelineStep('checking-cc')

    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: urlToUse, lang: targetLang }),
      })

      const data = (await res.json()) as ExtractResponse

      if (data.status === 'ok' && data.segments) {
        setSegments(data.segments)
        setMetadata(data.metadata ?? null)
        setSource(data.source ?? 'youtube-cc')
        setBadgeText(data.badge ?? 'Source: Official YouTube CC')
        setActiveSegmentId(data.segments[0]?.id ?? null)
        setPipelineStep('ready')
        showToast(`Extracted ${data.segments.length} caption segments.`)
        return
      }

      if (data.status === 'no_captions' || data.needsAiFallback) {
        setMetadata(data.metadata ?? null)
        setFallbackPrompt({
          message:
            data.message ||
            'Captions are disabled or missing for this video. Use AI Audio Fallback to transcribe.',
          metadata: data.metadata,
        })
        setPipelineStep('ai-fallback')
        return
      }

      setErrorMessage(data.message || 'Could not extract captions.')
      setPipelineStep('error')
    } catch {
      setErrorMessage('Network error while contacting /api/extract.')
      setPipelineStep('error')
    }
  }

  async function handleTranscribeFile() {
    if (!selectedFile) {
      setErrorMessage('Please select or drop an audio/video file first.')
      return
    }

    if (selectedFile.size > MAX_UPLOAD_BYTES) {
      setErrorMessage('File exceeds the 20MB upload limit.')
      return
    }

    setErrorMessage(null)
    setFallbackPrompt(null)
    setSummary(null)
    setSegments([])
    setPipelineStep('ai-fallback')

    try {
      const formData = new FormData()
      formData.append('file', selectedFile)
      formData.append('targetLang', targetLang)

      const res = await fetch('/api/transcribe', {
        method: 'POST',
        body: formData,
      })

      const data = (await res.json()) as TranscribeResponse

      if (data.status === 'ok' && data.segments) {
        setSegments(data.segments)
        setSource('ai-transcription')
        setBadgeText(data.badge ?? 'Source: Gemini 2.5 Flash AI')
        setMetadata({
          videoId: 'local-upload',
          title: selectedFile.name,
          channel: 'Local Media Upload',
          thumbnail: '',
          duration: Math.ceil(
            (data.segments.at(-1)?.start ?? 0) + (data.segments.at(-1)?.duration ?? 0)
          ),
          language: data.detectedLanguage,
        })
        setActiveSegmentId(data.segments[0]?.id ?? null)
        setPipelineStep('ready')
        showToast(`Transcribed ${data.segments.length} segments with Gemini 2.5 Flash.`)
        return
      }

      setErrorMessage(data.message || 'AI transcription failed.')
      setPipelineStep('error')
    } catch {
      setErrorMessage('Network error while uploading media to /api/transcribe.')
      setPipelineStep('error')
    }
  }

  function handleLoadSampleCC() {
    setActiveTab('youtube')
    setYoutubeUrl(SAMPLE_CC_VIDEO.url)
    void handleExtractYouTube(SAMPLE_CC_VIDEO.url)
  }

  function handleLoadSampleFallback() {
    setErrorMessage(null)
    setFallbackPrompt(null)
    setSummary(null)
    setSource('sample')
    setBadgeText('Source: Gemini 2.5 Flash AI (Sample)')
    setMetadata({
      videoId: 'ai-fallback-demo',
      title: SAMPLE_AI_FALLBACK.title,
      channel: SAMPLE_AI_FALLBACK.channel,
      thumbnail: '',
      duration: SAMPLE_AI_FALLBACK.duration,
      language: SAMPLE_AI_FALLBACK.detectedLanguage,
    })
    setSegments(SAMPLE_AI_FALLBACK.segments)
    setActiveSegmentId(SAMPLE_AI_FALLBACK.segments[0]?.id ?? null)
    setPipelineStep('ready')
    showToast('Loaded AI Audio Fallback sample transcript.')
  }

  async function handleRunStudioAction(
    action: StudioAction,
    translateLang?: 'en' | 'ar'
  ) {
    if (segments.length === 0) return
    setStudioLoading(action)
    setErrorMessage(null)

    try {
      const res = await fetch('/api/studio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          segments,
          targetLang: translateLang,
        }),
      })

      const data = (await res.json()) as StudioResponse
      if (data.status === 'ok') {
        if (action === 'summarize' && data.summary) {
          setSummary(data.summary)
          showToast('Generated Smart Summary & Chapters.')
        } else if (data.segments) {
          setSegments(data.segments)
          showToast(
            action === 'clean'
              ? 'Cleaned & punctuated captions.'
              : `Translated captions to ${translateLang === 'ar' ? 'Arabic' : 'English'}.`
          )
        }
      } else {
        setErrorMessage(data.message || 'AI Studio action failed.')
      }
    } catch {
      setErrorMessage('Network error while calling /api/studio.')
    } finally {
      setStudioLoading(null)
    }
  }

  function handleUpdateSegmentText(id: string, newText: string) {
    setSegments((prev) =>
      prev.map((seg) => (seg.id === id ? { ...seg, text: newText } : seg))
    )
    showToast('Updated caption line.')
  }

  function handleJumpToTime(seconds: number) {
    if (segments.length === 0) return
    let closest = segments[0]
    let minDiff = Math.abs(closest.start - seconds)
    for (const seg of segments) {
      const diff = Math.abs(seg.start - seconds)
      if (diff < minDiff) {
        minDiff = diff
        closest = seg
      }
    }
    setActiveSegmentId(closest.id)
  }

  function onFilePicked(file: File | undefined) {
    if (!file) return
    if (file.size > MAX_UPLOAD_BYTES) {
      setErrorMessage('File is larger than 20MB. Please choose a smaller clip.')
      return
    }
    setErrorMessage(null)
    setSelectedFile(file)
  }

  const ytdlpCommand = `yt-dlp -x --audio-format mp3 -o "audio.%(ext)s" "${youtubeUrl.trim() || 'https://www.youtube.com/watch?v=VIDEO_ID'}"`

  async function copyCliCommand() {
    try {
      await navigator.clipboard.writeText(ytdlpCommand)
      setCliCopied(true)
      showToast('Copied yt-dlp command.')
      setTimeout(() => setCliCopied(false), 2000)
    } catch {
      showToast('Could not copy command.')
    }
  }

  const fileBaseName =
    metadata?.videoId && metadata.videoId !== 'local-upload'
      ? `captionflow-${metadata.videoId}`
      : 'captionflow-transcript'

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Subtle top gradient accent */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-48 bg-gradient-to-b from-emerald-500/10 via-cyan-500/5 to-transparent" />

      <div className="relative mx-auto max-w-5xl space-y-5 px-4 py-5 sm:px-6 sm:py-8">
        {/* Top Bar */}
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-400">
              <Captions className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                  CaptionFlow AI
                </h1>
                <Badge
                  variant="secondary"
                  className="hidden border border-emerald-500/30 bg-emerald-500/10 font-mono text-[11px] text-emerald-400 sm:inline-flex"
                >
                  v1.0
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Instant YouTube CC Extractor &amp; Gemini 2.5 Flash Fallback
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Toggle dark or light theme"
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            className="h-10 w-10 shrink-0 rounded-xl"
          >
            {mounted && resolvedTheme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-slate-700" />
            )}
          </Button>
        </header>

        {/* Toast Notification */}
        {toast && (
          <div
            role="status"
            className="fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-card px-4 py-2.5 text-sm font-medium text-foreground shadow-lg"
          >
            <Check className="h-4 w-4 text-emerald-400" />
            {toast}
          </div>
        )}

        {/* Hero Input Card */}
        <Card className="border-border/80 bg-card/95 shadow-sm">
          <CardContent className="space-y-4 pt-5">
            <Tabs
              value={activeTab}
              onValueChange={(val) => setActiveTab(val as 'youtube' | 'upload')}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <TabsList className="grid w-full grid-cols-2 sm:w-auto">
                  <TabsTrigger value="youtube" className="h-9 gap-2 px-4">
                    <Video className="h-4 w-4 text-red-400" />
                    YouTube URL
                  </TabsTrigger>
                  <TabsTrigger value="upload" className="h-9 gap-2 px-4">
                    <FileAudio className="h-4 w-4 text-cyan-400" />
                    Upload Audio / Video
                  </TabsTrigger>
                </TabsList>

                {/* Instant Sample Demo Buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleLoadSampleCC}
                    className="h-9 gap-1.5 border-emerald-500/30 text-xs hover:bg-emerald-500/10"
                  >
                    <Video className="h-3.5 w-3.5 text-emerald-400" />
                    {SAMPLE_CC_VIDEO.label}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleLoadSampleFallback}
                    className="h-9 gap-1.5 border-cyan-500/30 text-xs hover:bg-cyan-500/10"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
                    {SAMPLE_AI_FALLBACK.label}
                  </Button>
                </div>
              </div>

              {/* Tab 1: YouTube URL Fast Path */}
              <TabsContent value="youtube" className="mt-4 space-y-3">
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    void handleExtractYouTube()
                  }}
                  className="flex flex-col gap-2.5 sm:flex-row"
                >
                  <Input
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="Paste YouTube URL (watch?v=..., youtu.be/..., /shorts/...)"
                    aria-label="YouTube URL"
                    className="h-11 flex-1 text-base"
                  />

                  <select
                    value={targetLang}
                    onChange={(e) => setTargetLang(e.target.value as TargetLanguage)}
                    aria-label="Target language"
                    className="h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    {LANGUAGE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>

                  <Button
                    type="submit"
                    disabled={pipelineStep === 'checking-cc'}
                    className="h-11 shrink-0 gap-2 bg-emerald-600 px-5 font-semibold text-white hover:bg-emerald-500"
                  >
                    {pipelineStep === 'checking-cc' ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Extracting...
                      </>
                    ) : (
                      <>
                        <Captions className="h-4 w-4" />
                        Extract Captions
                      </>
                    )}
                  </Button>
                </form>
              </TabsContent>

              {/* Tab 2: AI Fallback Audio / Video Upload */}
              <TabsContent value="upload" className="mt-4 space-y-3">
                <div
                  onDragOver={(e) => {
                    e.preventDefault()
                    setIsDragging(true)
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setIsDragging(false)
                    onFilePicked(e.dataTransfer.files[0])
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      fileInputRef.current?.click()
                    }
                  }}
                  className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-7 text-center transition-colors ${
                    isDragging
                      ? 'border-cyan-400 bg-cyan-500/10'
                      : 'border-border/80 bg-muted/20 hover:border-cyan-500/50 hover:bg-muted/40'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={SUPPORTED_AUDIO_ACCEPT}
                    className="hidden"
                    onChange={(e) => onFilePicked(e.target.files?.[0])}
                  />
                  <UploadCloud className="h-8 w-8 text-cyan-400" />
                  {selectedFile ? (
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-foreground">
                        {selectedFile.name}
                      </p>
                      <p className="font-mono text-xs text-muted-foreground">
                        {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · Ready for
                        Gemini 2.5 Flash
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-foreground">
                        Drop audio or video here, or click to browse
                      </p>
                      <p className="font-mono text-xs text-muted-foreground">
                        .mp3, .wav, .m4a, .mp4, .webm · Max 20MB
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    onClick={() => setShowCliBridge((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                  >
                    <Terminal className="h-3.5 w-3.5 text-amber-400" />
                    {showCliBridge ? 'Hide' : 'Show'} Local CLI Audio Bridge (yt-dlp)
                  </button>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <select
                      value={targetLang}
                      onChange={(e) => setTargetLang(e.target.value as TargetLanguage)}
                      aria-label="Transcription target language"
                      className="h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground"
                    >
                      {LANGUAGE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <Button
                      type="button"
                      disabled={!selectedFile || pipelineStep === 'ai-fallback'}
                      onClick={handleTranscribeFile}
                      className="h-11 gap-2 bg-cyan-600 px-5 font-semibold text-white hover:bg-cyan-500"
                    >
                      {pipelineStep === 'ai-fallback' ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Transcribing...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4" />
                          Transcribe with Gemini AI
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {showCliBridge && (
                  <div className="space-y-2 rounded-lg border border-border/70 bg-muted/40 p-3">
                    <p className="text-xs text-muted-foreground">
                      For captionless YouTube videos, extract audio locally in 1 command
                      and drop the resulting MP3 above:
                    </p>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 overflow-x-auto rounded bg-background px-2.5 py-2 font-mono text-xs text-emerald-400">
                        {ytdlpCommand}
                      </code>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={copyCliCommand}
                        className="h-9 shrink-0 gap-1.5"
                      >
                        {cliCopied ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        Copy
                      </Button>
                    </div>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* 3-Step Pipeline Indicator */}
        <PipelineStepper step={pipelineStep} source={source} />

        {/* Error Banner */}
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* No Captions -> AI Fallback Prompt */}
        {fallbackPrompt && (
          <Card className="border-amber-500/40 bg-amber-500/10">
            <CardContent className="flex flex-col gap-4 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                {fallbackPrompt.metadata?.thumbnail && (
                  <img
                    src={fallbackPrompt.metadata.thumbnail}
                    alt={fallbackPrompt.metadata.title}
                    className="hidden h-14 w-24 rounded-md border border-border/60 object-cover sm:block"
                  />
                )}
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
                    <AlertTriangle className="h-4 w-4" />
                    No YouTube CC Found — AI Fallback Ready
                  </div>
                  <p className="text-xs text-foreground/85 sm:text-sm">
                    {fallbackPrompt.message}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                onClick={() => {
                  setActiveTab('upload')
                  setShowCliBridge(true)
                }}
                className="h-11 shrink-0 gap-2 bg-cyan-600 text-white hover:bg-cyan-500"
              >
                <Sparkles className="h-4 w-4" />
                Switch to AI Fallback
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Main Workspace: Transcript Viewer + AI Studio & Export */}
        {segments.length > 0 && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <TranscriptViewer
                segments={segments}
                metadata={metadata}
                source={source}
                badgeText={badgeText}
                activeSegmentId={activeSegmentId}
                onSelectSegment={setActiveSegmentId}
                onUpdateSegmentText={handleUpdateSegmentText}
              />
            </div>
            <div className="lg:col-span-5">
              <AiStudioPanel
                segments={segments}
                fileBaseName={fileBaseName}
                summary={summary}
                studioLoading={studioLoading}
                onRunStudioAction={handleRunStudioAction}
                onJumpToTime={handleJumpToTime}
                onNotify={showToast}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
