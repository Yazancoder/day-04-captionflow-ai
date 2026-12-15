'use client'

import * as React from 'react'
import {
  Check,
  Clock,
  Edit3,
  FileText,
  Hash,
  Search,
  Sparkles,
  User,
  X,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { formatTimestampShort } from '@/lib/captions'
import { cn } from '@/lib/utils'
import type { TranscriptSegment, TranscriptSource, VideoMetadata } from '@/lib/types'

interface TranscriptViewerProps {
  segments: TranscriptSegment[]
  metadata: VideoMetadata | null
  source: TranscriptSource | null
  badgeText: string | null
  activeSegmentId: string | null
  onSelectSegment: (id: string) => void
  onUpdateSegmentText: (id: string, newText: string) => void
}

export function TranscriptViewer({
  segments,
  metadata,
  source,
  badgeText,
  activeSegmentId,
  onSelectSegment,
  onUpdateSegmentText,
}: TranscriptViewerProps) {
  const [searchQuery, setSearchQuery] = React.useState('')
  const [editingId, setEditingId] = React.useState<string | null>(null)
  const [draftText, setDraftText] = React.useState('')
  const segmentRefs = React.useRef<Record<string, HTMLDivElement | null>>({})

  React.useEffect(() => {
    if (activeSegmentId && segmentRefs.current[activeSegmentId]) {
      segmentRefs.current[activeSegmentId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      })
    }
  }, [activeSegmentId])

  const filteredSegments = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return segments
    return segments.filter((seg) => seg.text.toLowerCase().includes(q))
  }, [segments, searchQuery])

  const stats = React.useMemo(() => {
    const fullText = segments.map((s) => s.text.trim()).join(' ')
    const words = fullText ? fullText.split(/\s+/).filter(Boolean).length : 0
    const chars = fullText.length
    const last = segments[segments.length - 1]
    const durationSec = metadata?.duration || (last ? Math.ceil(last.start + last.duration) : 0)
    return {
      count: segments.length,
      words,
      chars,
      durationLabel: formatTimestampShort(durationSec),
    }
  }, [segments, metadata])

  function startEditing(seg: TranscriptSegment) {
    onSelectSegment(seg.id)
    setEditingId(seg.id)
    setDraftText(seg.text)
  }

  function saveEditing(id: string) {
    const trimmed = draftText.trim()
    if (trimmed) {
      onUpdateSegmentText(id, trimmed)
    }
    setEditingId(null)
  }

  return (
    <Card className="border-border/80 bg-card/90 shadow-sm">
      <CardHeader className="space-y-4 border-b border-border/60 pb-4">
        {/* Video / Media Metadata Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          {metadata?.thumbnail && (
            <img
              src={metadata.thumbnail}
              alt={metadata.title}
              className="h-24 w-full shrink-0 rounded-lg border border-border/60 object-cover sm:h-20 sm:w-36"
            />
          )}
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {badgeText && (
                <Badge
                  variant="secondary"
                  className={cn(
                    'font-mono text-[11px]',
                    source === 'ai-transcription' || source === 'sample'
                      ? 'border border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                      : 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  )}
                >
                  {source === 'ai-transcription' || source === 'sample' ? (
                    <Sparkles className="mr-1 h-3 w-3" />
                  ) : null}
                  {badgeText}
                </Badge>
              )}
              {metadata?.language && (
                <Badge variant="outline" className="font-mono text-[11px]">
                  {metadata.language}
                </Badge>
              )}
            </div>

            <h2 className="line-clamp-2 text-base font-semibold leading-snug text-foreground sm:text-lg">
              {metadata?.title || 'Transcribed Media'}
            </h2>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {metadata?.channel && (
                <span className="inline-flex items-center gap-1">
                  <User className="h-3.5 w-3.5" />
                  {metadata.channel}
                </span>
              )}
              <span className="inline-flex items-center gap-1 font-mono">
                <Clock className="h-3.5 w-3.5" />
                {stats.durationLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Stats + Search */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Hash className="h-3.5 w-3.5 text-emerald-400" />
              {stats.count} lines
            </span>
            <span className="inline-flex items-center gap-1">
              <FileText className="h-3.5 w-3.5 text-cyan-400" />
              {stats.words.toLocaleString()} words
            </span>
            <span>{stats.chars.toLocaleString()} chars</span>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search transcript..."
              aria-label="Search transcript"
              className="h-10 pl-9 pr-8 text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <div className="max-h-[480px] divide-y divide-border/50 overflow-y-auto">
          {filteredSegments.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No transcript segments match &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            filteredSegments.map((seg) => {
              const isActive = seg.id === activeSegmentId
              const isEditing = seg.id === editingId

              return (
                <div
                  key={seg.id}
                  ref={(el) => {
                    segmentRefs.current[seg.id] = el
                  }}
                  className={cn(
                    'group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/40',
                    isActive && 'bg-emerald-500/10 hover:bg-emerald-500/15'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => onSelectSegment(seg.id)}
                    title="Click to highlight segment"
                    className={cn(
                      'mt-0.5 shrink-0 rounded-md border px-2 py-1 font-mono text-xs font-medium transition-colors',
                      isActive
                        ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-300'
                        : 'border-border/70 bg-muted/60 text-muted-foreground hover:border-emerald-500/40 hover:text-foreground'
                    )}
                  >
                    {formatTimestampShort(seg.start)}
                  </button>

                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <Input
                          value={draftText}
                          onChange={(e) => setDraftText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveEditing(seg.id)
                            if (e.key === 'Escape') setEditingId(null)
                          }}
                          autoFocus
                          className="h-10 flex-1 text-base"
                        />
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => saveEditing(seg.id)}
                            className="h-9 bg-emerald-600 text-white hover:bg-emerald-500"
                          >
                            <Check className="mr-1 h-3.5 w-3.5" />
                            Save
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditingId(null)}
                            className="h-9"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div
                        onClick={() => startEditing(seg)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            startEditing(seg)
                          }
                        }}
                        className="flex cursor-pointer items-start justify-between gap-2 rounded px-1 py-0.5 text-base leading-relaxed text-foreground/95 transition-colors hover:bg-muted/50"
                      >
                        <span>{seg.text}</span>
                        <Edit3 className="mt-1 h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                      </div>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </CardContent>
    </Card>
  )
}
