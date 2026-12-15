# Project Rules — Daily AI App Challenge Starter

## 1. Core Stack & Architecture
- **Framework:** Next.js (App Router), React, TypeScript (strict mode), Tailwind CSS.
- **UI Library:** Always reuse existing primitives in `src/components/ui/` (shadcn/ui) and `lucide-react` icons before creating custom UI elements.
- **Zero-Cost & Zero-Lock-In:** Never add paid SaaS dependencies, subscription SDKs, or external databases unless explicitly requested. Prefer client-side state, `localStorage`, URL search params, or static TypeScript data files.
- **AI Integration:** When adding Gemini AI features, use the official `@google/genai` TypeScript SDK. Default to a "Bring Your Own Free Key" input stored only in browser `localStorage` so public deployments never exhaust host rate limits.

## 2. Mobile-First & Recording-Friendly UI Standards
- **Viewport:** Design mobile-first (`max-w-lg mx-auto` or clean responsive grids) so apps look crisp inside a `1080x960` vertical split-screen video frame.
- **Theme & Readability:** Default to a clean, high-contrast dark theme (`zinc`/`slate` surfaces with vibrant emerald, cyan, or amber accents). Keep typography large enough to remain legible after social media video compression (`text-base` body, `text-xl`+ headings).
- **Touch Targets:** Ensure all interactive buttons, copy triggers, and inputs have generous padding (`min-h-10` or `h-11`) and clear hover/active/copied feedback states.

## 3. Code Quality & Speed (Daily Shipping Workflow)
- **Single-File Data Separation:** Keep configurable content, presets, or daily app entries in a dedicated `src/data/` TypeScript file so updates take seconds.
- **No Unnecessary Boilerplate:** Do not generate multi-page marketing funnels, fake auth screens, or bloated placeholder text unless requested. Ship functional, single-purpose utility immediately.
- **Error Handling:** Wrap browser APIs (`navigator.clipboard`, `localStorage`, file readers, `fetch`) in clean `try/catch` blocks with user-friendly inline feedback instead of silent failures.

## 4. Agent Behavior & Safety
- **Stay Focused:** Only modify files directly relevant to the current prompt. Do not refactor unrelated starter files or alter `tailwind.config` / `components.json` unless necessary.
- **Terminal & Destructive Actions:** Never run destructive shell commands (`rm -rf`, `git push --force`) or overwrite `.env` files without explicit confirmation.
- **Verify Builds:** Before finishing a feature, ensure there are no TypeScript or Next.js build errors.