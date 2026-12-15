'use client'

import * as React from 'react'
import {
  Check,
  Copy,
  Download,
  Languages,
  ListTree,
  Loader2,
  Sparkles,
  Wand2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  downloadTextFile,
  generateSRT,
  generateTXT,
  generateVTT,
} from '@/lib/captions'
import type { StudioAction, SummaryResult, TranscriptSegment } from '@/lib/types'

interface AiStudioPanelProps {
  segments: TranscriptSegment[]
  fileBaseName: string
  summary: SummaryResult | null
  studioLoading: StudioAction | null
  onRunStudioAction: (action: StudioAction, targetLang?: 'en' | 'ar') => void
  onJumpToTime: (seconds: number) => void
  onNotify: (message: string) => void
}

export function AiStudioPanel({
  segments,
  fileBaseName,
  summary,
  studioLoading,
  onRunStudioAction,
  onJumpToTime,
  onNotify,
}: AiStudioPanelProps) {
  const [txtWithTimestamps, setTxtWithTimestamps] = React.useState(true)
  const [copied, setCopied] = React.useState(false)

  const disabled = segments.length === 0 || studioLoading !== null

  async function handleCopyAll() {
    try {
      const content = generateTXT(segments, txtWithTimestamps)
      await navigator.clipboard.writeText(content)
      setCopied(true)
      onNotify('Copied full transcript to clipboard.')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      onNotify('Clipboard access blocked. Please copy manually.')
    }
  }

  function handleDownloadSRT() {
    const content = generateSRT(segments)
    downloadTextFile(content, `${fileBaseName}.srt`, 'application/x-subrip;charset=utf-8')
    onNotify(`Downloaded ${fileBaseName}.srt`)
  }

  function handleDownloadVTT() {
    const content = generateVTT(segments)
    downloadTextFile(content, `${fileBaseName}.vtt`, 'text/vtt;charset=utf-8')
    onNotify(`Downloaded ${fileBaseName}.vtt`)
  }

  function handleDownloadTXT() {
    const content = generateTXT(segments, txtWithTimestamps)
    downloadTextFile(content, `${fileBaseName}.txt`, 'text/plain;charset=utf-8')
    onNotify(`Downloaded ${fileBaseName}.txt`)
  }

  return (
    <div className="space-y-4">
      {/* Instant Export Bar */}
      <Card className="border-border/80 bg-card/90 shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Download className="h-4 w-4 text-emerald-400" />
              Instant Export
            </CardTitle>
            <button
              type="button"
              onClick={() => setTxtWithTimestamps((prev) => !prev)}
              className="rounded-md border border-border/80 bg-muted/50 px-2.5 py-1 font-mono text-xs text-muted-foreground transition-colors hover:border-emerald-500/40 hover:text-foreground"
            >
              TXT: {txtWithTimestamps ? 'With Timestamps' : 'Clean Plain Text'}
            </button>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2">
          <Button
            type="button"
            variant="outline"
            disabled={segments.length === 0}
            onClick={handleDownloadSRT}
            className="h-11 justify-start gap-2 font-mono text-xs sm:text-sm"
          >
            <Download className="h-4 w-4 text-emerald-400" />
            Download .SRT
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={segments.length === 0}
            onClick={handleDownloadVTT}
            className="h-11 justify-start gap-2 font-mono text-xs sm:text-sm"
          >
            <Download className="h-4 w-4 text-cyan-400" />
            Download .VTT
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={segments.length === 0}
            onClick={handleDownloadTXT}
            className="h-11 justify-start gap-2 font-mono text-xs sm:text-sm"
          >
            <Download className="h-4 w-4 text-amber-400" />
            Download .TXT
          </Button>
          <Button
            type="button"
            disabled={segments.length === 0}
            onClick={handleCopyAll}
            className="h-11 justify-start gap-2 bg-emerald-600 text-white hover:bg-emerald-500"
          >
            {copied ? (
              <Check className="h-4 w-4" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            {copied ? 'Copied!' : 'Copy Full'}
          </Button>
        </CardContent>
      </Card>

      {/* AI Post-Processing Studio */}
      <Card className="border-border/80 bg-card/90 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Sparkles className="h-4 w-4 text-cyan-400" />
            AI Post-Processing Studio
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Powered by Gemini 2.5 Flash — preserves exact subtitle timing.
          </p>
        </CardHeader>
        <CardContent className="space-y-2.5">
          <Button
            type="button"
            variant="secondary"
            disabled={disabled}
            onClick={() => onRunStudioAction('clean')}
            className="h-11 w-full justify-start gap-2.5 text-sm font-medium"
          >
            {studioLoading === 'clean' ? (
              <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
            ) : (
              <Wand2 className="h-4 w-4 text-emerald-400" />
            )}
            Clean &amp; Punctuate Captions
          </Button>

          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={disabled}
              onClick={() => onRunStudioAction('translate', 'en')}
              className="h-11 justify-start gap-2 text-xs sm:text-sm"
            >
              {studioLoading === 'translate' ? (
                <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
              ) : (
                <Languages className="h-4 w-4 text-cyan-400" />
              )}
              Translate → EN
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={disabled}
              onClick={() => onRunStudioAction('translate', 'ar')}
              className="h-11 justify-start gap-2 text-xs sm:text-sm"
            >
              {studioLoading === 'translate' ? (
                <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
              ) : (
                <Languages className="h-4 w-4 text-cyan-400" />
              )}
              Translate → AR
            </Button>
          </div>

          <Button
            type="button"
            variant="secondary"
            disabled={disabled}
            onClick={() => onRunStudioAction('summarize')}
            className="h-11 w-full justify-start gap-2.5 text-sm font-medium"
          >
            {studioLoading === 'summarize' ? (
              <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
            ) : (
              <ListTree className="h-4 w-4 text-amber-400" />
            )}
            Smart Summary &amp; Chapters
          </Button>
        </CardContent>
      </Card>

      {/* Summary & Clickable Chapters Output */}
      {summary && (
        <Card className="border-emerald-500/30 bg-card/95 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold text-emerald-400">
              Smart Summary &amp; Chapters
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="space-y-1">
              <div className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                TL;DR
              </div>
              <p className="leading-relaxed text-foreground/90">{summary.tldr}</p>
            </div>

            {summary.takeaways.length > 0 && (
              <div className="space-y-1.5">
                <div className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Key Takeaways
                </div>
                <ul className="space-y-1.5 text-foreground/90">
                  {summary.takeaways.map((point, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {summary.chapters.length > 0 && (
              <div className="space-y-1.5">
                <div className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Clickable Chapters
                </div>
                <div className="space-y-1">
                  {summary.chapters.map((ch, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => onJumpToTime(ch.timeSeconds)}
                      className="flex w-full items-center gap-2.5 rounded-lg border border-border/50 bg-muted/40 px-3 py-2 text-left transition-colors hover:border-emerald-500/40 hover:bg-emerald-500/10"
                    >
                      <span className="shrink-0 rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-xs font-medium text-emerald-400">
                        {ch.timestamp}
                      </span>
                      <span className="truncate text-sm font-medium text-foreground">
                        {ch.title}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
