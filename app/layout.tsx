import type { Metadata } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import { ThemeProvider } from '@/components/theme-provider'
import { cn } from '@/lib/utils'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
})

export const metadata: Metadata = {
  title: 'CaptionFlow AI — YouTube CC Extractor & Gemini Audio Transcriber',
  description:
    'Extract YouTube closed captions in milliseconds or fall back to Gemini 2.5 Flash AI audio transcription, translation, smart chapters, and instant SRT/VTT/TXT export.',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        'antialiased',
        inter.variable,
        jetbrainsMono.variable,
        'font-sans'
      )}
    >
      <body className="min-h-screen bg-background text-foreground selection:bg-emerald-500/20 selection:text-emerald-400">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  )
}
