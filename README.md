# CaptionFlow AI

Fast YouTube Closed Caption Extractor & Gemini 2.5 Flash AI Fallback Transcriber built with Next.js (App Router), TypeScript, and Tailwind CSS.

## Features

- **Primary Fast Path (`/api/extract`)**: Extracts official or auto-generated YouTube captions (`youtube.com/watch?v=...`, `youtu.be/...`, `/shorts/...`) with metadata (title, channel, thumbnail, duration) using `youtube-transcript-plus`.
- **AI Fallback Path (`/api/transcribe`)**: When a video has no captions or you upload `.mp3`, `.wav`, `.m4a`, `.mp4`, or `.webm` (up to 20MB), routes media to `gemini-2.5-flash` via `@google/genai` with `inlineData` and Structured Outputs (`responseSchema`). Includes a 1-click `yt-dlp` local CLI bridge command.
- **AI Post-Processing Studio (`/api/studio`)**:
  - **Clean & Punctuate**: Fixes auto-caption run-on sentences and capitalization while preserving timestamps.
  - **Translate Captions**: Translates every timestamped block into English or Arabic with exact `.srt` timing preserved.
  - **Smart Summary & Chapters**: Generates TL;DR, key takeaways, and clickable timestamp chapters.
- **Instant Client-Side Export**: Download `.SRT`, `.VTT`, `.TXT` (with timestamps or clean plain text), or copy the full transcript in one click.
- **Interactive Transcript Viewer**: Live search/filter, inline segment editing, clickable timestamp pills, and word/character/duration stats.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure your server-side Gemini API key:
   ```bash
   cp .env.example .env.local
   ```
   Add your `GEMINI_API_KEY` from [Google AI Studio](https://aistudio.google.com/apikey) into `.env.local`. The key is read strictly on the server (`process.env.GEMINI_API_KEY`) and never exposed to the browser.

3. Run the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).
