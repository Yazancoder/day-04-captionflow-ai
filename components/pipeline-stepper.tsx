'use client'

import { CheckCircle2, Circle, Loader2, Sparkles, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { PipelineStep, TranscriptSource } from '@/lib/types'

interface PipelineStepperProps {
  step: PipelineStep
  source: TranscriptSource | null
}

export function PipelineStepper({ step, source }: PipelineStepperProps) {
  const isCheckingCC = step === 'checking-cc'
  const isAiFallback = step === 'ai-fallback'
  const isReady = step === 'ready'
  const isError = step === 'error'

  const step1State = isCheckingCC
    ? 'active'
    : isAiFallback || isReady || (isError && source === null)
      ? step === 'error' && !isAiFallback
        ? 'error'
        : 'done'
      : 'idle'

  const step2State = isAiFallback
    ? 'active'
    : isReady
      ? source === 'ai-transcription' || source === 'sample'
        ? 'done'
        : 'skipped'
      : 'idle'

  const step3State = isReady ? 'done' : 'idle'

  const steps = [
    {
      num: '1',
      label: 'Checking YouTube CC',
      state: step1State,
      sub:
        step1State === 'done' && (source === 'youtube-cc' || source === 'youtube-auto-cc')
          ? 'Captions found'
          : step1State === 'active'
            ? 'Querying tracks...'
            : undefined,
    },
    {
      num: '2',
      label: 'Fallback AI Transcription',
      state: step2State,
      sub:
        step2State === 'skipped'
          ? 'Bypassed (CC ready)'
          : step2State === 'active'
            ? 'Gemini 2.5 Flash...'
            : step2State === 'done'
              ? 'AI transcribed'
              : undefined,
    },
    {
      num: '3',
      label: 'Ready to Export',
      state: step3State,
      sub: step3State === 'done' ? 'SRT · VTT · TXT' : undefined,
    },
  ] as const

  return (
    <div
      aria-label="Caption pipeline status"
      className="grid grid-cols-1 gap-2 rounded-xl border border-border/70 bg-card/60 p-3 sm:grid-cols-3 sm:gap-3"
    >
      {steps.map((item) => {
        const isActive = item.state === 'active'
        const isDone = item.state === 'done'
        const isSkipped = item.state === 'skipped'
        const isErr = item.state === 'error'

        return (
          <div
            key={item.num}
            className={cn(
              'flex items-center gap-2.5 rounded-lg border px-3 py-2 transition-colors',
              isActive && 'border-emerald-500/60 bg-emerald-500/10 text-foreground',
              isDone && 'border-emerald-500/30 bg-emerald-500/5 text-foreground',
              isSkipped && 'border-border/50 bg-muted/30 text-muted-foreground',
              isErr && 'border-destructive/50 bg-destructive/10 text-destructive',
              item.state === 'idle' &&
                'border-transparent bg-muted/20 text-muted-foreground'
            )}
          >
            <div className="shrink-0">
              {isActive ? (
                <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
              ) : isDone ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              ) : isErr ? (
                <AlertCircle className="h-4 w-4 text-destructive" />
              ) : item.num === '2' && isSkipped ? (
                <Sparkles className="h-4 w-4 text-muted-foreground/60" />
              ) : (
                <Circle className="h-4 w-4 text-muted-foreground/50" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold tracking-tight">
                {item.num}. {item.label}
              </div>
              {item.sub && (
                <div className="truncate font-mono text-[11px] text-muted-foreground">
                  {item.sub}
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
