# FocusWise

A responsive, browser-based study planner built for **IAIB 2026** that puts an auto-saving focus timer at the center, surfaces date-aware reminders at the top, visualizes weekly goal completion with animated water glasses, and stores all logs locally in browser storage with zero login or backend required.

## Core Features (F1–F6)

- **Unified Logging Section (`Timer` Default | `Custom`)**
  - **Focus Timer**: Centered study timer (`15m`, `25m`, `45m`, `60m`, or custom minutes `1–240`) that automatically saves completed sessions (or mid-session finishes) straight into Saved History and plays an aesthetic ~45-second stoppable completion chime.
  - **F1 — Custom Validation Mode**: Switch to `Custom` inside the same card to log backdated or manual entries (`Date`, `Subject`, optional `Topic`, `Minutes studied`, `Confidence 1–5`). Inline validation rejects blank fields, zero/negative/excessive minutes (`> 1,440`), invalid calendar dates, and future dates.
- **F2 — Scrollable Saved History**: Displays saved logs newest first inside a dedicated scrollable container so the page stays compact as history grows.
- **F3 — Instant Edit & Delete**: Edit any saved session in a validated modal or delete with an immediate top notification and **Undo** action; dashboard totals, charts, water glasses, and reminders recalculate immediately.
- **F4 — Search & Multi-Facet Filtering**: Search across subject, topic, date, or confidence and filter by subject, `From`/`To` date range, `Last 7 Days`, or `Low Confidence`.
- **F5 — Weekly Goal & Interactive Dashboard**:
  - Inline editable weekly hours target (`0.5–168` hrs) visualized with animated **Water Glass** fill levels
  - Last 7 days total hours, weakest subject (lowest recorded confidence), clickable glowing **Fire Streak** 14-day hover dialog, and interactive **Study Time by Subject** (showing full `Confidence` averages) & **Last 7 Days** charts
- **F6 — Top Reminders**: Date-based inactivity reminders (e.g. *"You haven't studied Science for 3 days. Time to revise it!"*), weekly target shortfall reminders (*"You're 7 hours short of this week's target."*), low-confidence alerts, and exam countdown pace (including `Science Preboard`).

## Settings, Visuals & Audio

- **Pitch-Black & Crimson Theme** with **Light/Dark** toggle in **Settings**
- **Demo Mode vs Personal Workspace** toggle in **Settings** (isolated browser storage so turning Demo Mode off starts a clean personal workspace)
- **Web Audio Sound Effects** (toggleable in Settings) with distinct sounds for clicks, close/dismiss, edit, tabs, timer start/pause/reset, notifications, and a stoppable timer completion chime
- **2.5s Full-Screen Splash Screen**, **3D Tilt & Scroll Reveal**, **Color-Inverting Desktop Mouse Trailer** (with fade-out on cursor exit), and **Top Action Notifications**

## Tech Stack & Tools Used

- **React 19** + **TypeScript**
- **Vite** + **Tailwind CSS (`@tailwindcss/vite`)**
- **Lucide React**
- **Google Fonts** (`DM Sans`, `Sora`)
- **Web Audio API** (synthesized UI & alarm audio)
- **Vitest** + **Testing Library (`@testing-library/react`, `@testing-library/jest-dom`, `jsdom`)**
- **AI Tooling Used**: Google Antigravity AI coding assistant

## Local Commands

```bash
npm install
npm run dev
npm run typecheck
npm test
npm run build
```
