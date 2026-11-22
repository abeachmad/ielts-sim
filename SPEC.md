# Product & Technical Specification: Authentic CD-IELTS Simulator

## 1. Project Overview & Objective
Build a high-fidelity **Computer-Delivered IELTS (CD-IELTS)** mock test web application modeled after the official British Council / IDP Inspera test delivery interface. The application runs completely in the browser, ingests open-source IELTS datasets (`LuchoBazz/ielts-ai-dataset` for Listening/Reading/Writing and `Luxshan2000/ielts-prep` for Speaking), enforces authentic exam constraints, and evaluates candidate performance using deterministic grading (Listening/Reading) and AI-assisted IELTS Band Descriptor rubrics (Writing/Speaking).

---

## 2. Tech Stack & Dependencies
- **Framework:** Next.js 14+ (App Router) with strict TypeScript (`src/` directory).
- **Styling:** Tailwind CSS (utilitarian, sharp-edged Inspera exam UI; zero external heavy UI kits).
- **Icons:** `lucide-react`.
- **State Management:** `zustand` with `persist` middleware (`localStorage`) for crash-resilient exam sessions.
- **Audio & Media:** Native HTML5 `<audio>`, Web Audio API (beep synthesis & microphone level meter), and `MediaRecorder` API.

---

## 3. Directory Structure & Dataset Mapping
All implementation files must adhere to this exact structure:

```text
├── .github/
│   └── copilot-instructions.md
├── public/
│   └── assets/
│       └── tests/
│           └── [testId]/
│               ├── *.mp3
│               └── *.{png,jpeg,jpg,webp}
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx                       # Exam Lobby, System Check, & Test Mode Selection
│   │   ├── test/
│   │   │   ├── layout.tsx                 # Global CD-IELTS Exam Shell (Header + Bottom Palette)
│   │   │   ├── listening/page.tsx         # Audio Preflight + Locked 4-Section Sequential Player
│   │   │   ├── reading/page.tsx           # Resizable Split-Screen + Declarative Highlighter
│   │   │   ├── writing/page.tsx           # Shared 60-min Timer + Task 1/2 Split-Screen Editor
│   │   │   └── speaking/page.tsx          # Part 1–3 Automated Flow + Cue Card Prep/Record Timer
│   │   ├── result/
│   │   │   └── [sessionId]/page.tsx       # Overall & Per-Skill Band Score Report (0.0–9.0)
│   │   └── api/
│   │       └── grade/route.ts             # Objective Grader + LLM Writing/Speaking Examiner
│   ├── components/
│   │   ├── exam-shell/
│   │   │   ├── ExamHeader.tsx
│   │   │   ├── QuestionPalette.tsx
│   │   │   └── ConfirmSubmitModal.tsx
│   │   ├── listening/
│   │   │   ├── AudioPreflight.tsx
│   │   │   └── LockedAudioPlayer.tsx
│   │   ├── reading/
│   │   │   ├── SplitPane.tsx
│   │   │   ├── HighlightableText.tsx
│   │   │   └── QuestionRenderer.tsx
│   │   ├── writing/
│   │   │   └── WritingWorkspace.tsx
│   │   └── speaking/
│   │       └── SpeakingRecorder.tsx
│   ├── data/
│   │   ├── tests-catalog.json
│   │   └── tests/
│   │       └── [testId]/
│   │           └── *.json
│   ├── lib/
│   │   ├── grading/
│   │   │   ├── objectiveGrader.ts
│   │   │   ├── bandConversion.ts
│   │   │   └── aiExaminerPrompt.ts
│   │   └── utils/
│   │       └── textHighlight.ts
│   ├── store/
│   │   └── useExamStore.ts
│   └── types/
│       └── ielts.ts
└── SPEC.md
```

---

## 4. Core TypeScript Interfaces (`src/types/ielts.ts`)

```typescript
export type SkillModule = 'listening' | 'reading' | 'writing' | 'speaking';
export type ContrastTheme = 'default' | 'inverted' | 'yellow';
export type TextScale = 'small' | 'medium' | 'large';
export type ExamMode = 'full-simulation' | 'single-module';
export type TestMode = 'full-mock' | 'single-drill';

export type QuestionType =
  | 'multiple-choice'
  | 'true-false-not-given'
  | 'yes-no-not-given'
  | 'fill-in-blank'
  | 'matching-headings'
  | 'matching-features'
  | 'diagram-labeling';

export interface IELTSQuestion {
  id: string;
  questionNumber: number; // 1 to 40
  type: QuestionType;
  prompt: string;
  options?: string[];
  correctAnswer: string | string[]; // Supports variants e.g. ["20", "twenty"]
  explanation?: string;
}

export interface ListeningSection {
  sectionNumber: 1 | 2 | 3 | 4;
  title: string;
  audioUrl: string; // resolved as `${activeCatalogItem.assetsBaseUrl}/section-1.mp3`
  instructions: string;
  questions: IELTSQuestion[];
}

export interface ReadingPassage {
  passageNumber: 1 | 2 | 3;
  title: string;
  subtitle?: string;
  paragraphs: { id: string; label?: string; text: string }[];
  questions: IELTSQuestion[];
}

export interface WritingTask {
  taskNumber: 1 | 2;
  title: string;
  prompt: string;
  minWords: number; // 150 for Task 1, 250 for Task 2
  imageUrl?: string; // resolved as `${activeCatalogItem.assetsBaseUrl}/<figure-file>`
}

export interface SpeakingPart {
  partNumber: 1 | 2 | 3;
  title: string;
  instructions: string;
  questions: string[];
  cueCard?: {
    topic: string;
    bulletPoints: string[];
    prepSeconds: number; // 60
    speakSeconds: number; // 120
  };
}

export interface TextHighlight {
  id: string;
  passageNumber: 1 | 2 | 3;
  paragraphId: string;
  startOffset: number;
  endOffset: number;
}

export interface ModuleResult {
  bandScore: number; // 0.0 to 9.0 in 0.5 increments
  rawScore?: number; // 0 to 40 for Listening/Reading
  criteriaScores?: Record<string, number>; // 4 official IELTS criteria
  feedback?: string;
  questionBreakdown?: {
    questionNumber: number;
    userAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
  }[];
}

export interface TestCatalogItem {
  id: string;
  title: string;
  category: 'official-mock' | 'practice-drill';
  targetBand: '7.0' | '8.0' | '9.0' | null;
  availableSkills: SkillModule[];
  dataPath: string;
  assetsBaseUrl: string;
}
```

---

## 5. Global Exam Shell & State Rules (`src/store/useExamStore.ts` & `src/components/exam-shell/`)

### 5.1 Zustand Store State & Actions
- **Persisted State:** `sessionId`, `candidateName`, `candidateId`, `examMode`, `activeTestId: string | null`, `testMode: "full-mock" | "single-drill"`, `examStatus` (`idle` | `in-progress` | `completed`), `currentModule`, `sectionEndTimestamp` (epoch ms), `contrastTheme`, `textScale`, `audioVolume` (`0.0` to `1.0`), `listeningAnswers` (`Record<number, string>`), `readingAnswers` (`Record<number, string>`), `writingEssays` (`{ task1: string; task2: string }`), `speakingTranscripts` (`Record<string, string>`), `flaggedQuestions` (`Record<string, boolean>`), `highlights` (`TextHighlight[]`), `results` (`Partial<Record<SkillModule, ModuleResult>>`).
- `startTest(testId, testMode)` must create a new session ID and reset answers, transcripts, essays, highlights, flags, results, module, and timer before beginning a test.
- **Wall-Clock Timer Integrity:**
  - Never decrement seconds using `setInterval` alone.
  - When a module starts, set `sectionEndTimestamp = Date.now() + durationMs`.
  - Compute remaining time every `250ms` via `Math.max(0, sectionEndTimestamp - Date.now())`.
  - Automatically trigger module submission when remaining time reaches `0`.

### 5.2 Visual & Accessibility Theme Tokens
Apply theme classes to the root wrapper of `/test/*`:
- `default`: `bg-white text-gray-900 border-gray-300` (Secondary panels: `bg-gray-100`).
- `inverted`: `bg-black text-white border-gray-600` (Secondary panels: `bg-neutral-900`).
- `yellow`: `bg-black text-[#FFFF00] border-[#FFFF00]` (Secondary panels: `bg-neutral-950`).
- Text Scaling (`textScale`):
  - `small`: `text-sm leading-relaxed`
  - `medium`: `text-base leading-relaxed`
  - `large`: `text-xl leading-relaxed`
- **Aesthetics Rule:** Strict Inspera CD-IELTS utilitarian layout (`rounded-none` or `rounded-sm`, crisp `1px` borders, zero drop-shadows, zero bouncy animations).

### 5.3 Persistent Header & Bottom Question Palette
- **`ExamHeader.tsx`:** Fixed top bar (`h-14`) displaying Candidate ID/Name, Module Title, live `MM:SS` countdown timer (turns red/blinking under `02:00`), Contrast dropdown/toggle, Text Size buttons (`A-`, `A`, `A+`), and `"Finish Section"` button (opens `ConfirmSubmitModal`).
- **`QuestionPalette.tsx`:** Fixed bottom bar (`h-14`) for Listening and Reading displaying clickable buttons `1` through `40`:
  - Unanswered: Hollow box with border.
  - Answered: Solid high-contrast background fill.
  - Flagged (`Review` checkbox): Distinct orange/red corner triangle or circle badge.
  - Active question: Thick focus ring.
- **Browser Exit Guard:** Register `window.addEventListener('beforeunload', ...)` whenever `examStatus === 'in-progress'`.

---

## 6. Module Specifications

### 6.1 Lobby (`/`)
- Form to enter Candidate Name and choose a test from `src/data/tests-catalog.json`.
- Display separate tabs: **Full Official Mocks** and **Band-Targeted Practice Drills**.
- Official mocks use `category: "official-mock"`; drills use `category: "practice-drill"` and may be filtered by `targetBand`.
- Store the selected test ID as persisted `activeTestId: string | null` and set `testMode` to `"full-mock"` or `"single-drill"` through `startTest(testId, testMode)`.
- Resolve module JSON from the selected catalog entry's `dataPath` and media from its `assetsBaseUrl`; all runtime URLs must be derived from `activeTestId`.
- In `"single-drill"` mode, finishing the selected module routes directly to `/result/[sessionId]` instead of opening the next IELTS module.
- In `"full-mock"` mode, retain the sequential Listening → Reading → Writing → Speaking flow.

### 6.2 Listening (`/test/listening`)
- **Stage 1 — `AudioPreflight.tsx`:**
  - Must appear before the 30-minute timer starts.
  - Preloads `section-1.mp3` through `section-4.mp3` via `fetch` / `<audio preload="auto">` and shows buffer progress (`0%` to `100%`).
  - Includes a `"Test Sound"` button playing a sample chime so the user clicks and unlocks browser autoplay policies.
  - `"Start Listening Test"` button activates once all 4 files are buffered.
- **Stage 2 — `LockedAudioPlayer.tsx`:**
  - **CRITICAL:** NO play button, NO pause button, NO rewind/fast-forward, NO playback speed, NO interactive progress scrubber.
  - Render ONLY: Current Section label (`Section 1 of 4`), live audio playing indicator, and a Volume slider (`0%–100%`).
  - Auto-plays `section-1.mp3`. On `ended`, automatically switches tab to Section 2 and plays `section-2.mp3`, continuing through `section-4.mp3`.
  - When `section-4.mp3` ends, start a **2-minute final review countdown** (`120,000ms`) before auto-submitting Listening.
  - Section tabs (`Section 1`–`4`) remain clickable so candidates can review/edit answers across sections while audio plays.

### 6.3 Reading (`/test/reading`)
- **Duration:** `60 minutes` (`3,600,000ms`) across 3 Passages (40 questions total).
- **`SplitPane.tsx`:** 50/50 side-by-side desktop layout with a draggable vertical resizer handle (`min-width: 30%` per pane). Left pane (`Passage`) and right pane (`Questions`) scroll independently (`overflow-y-auto`).
- **`HighlightableText.tsx` (Declarative DOM-Safe Highlighting):**
  - **FORBIDDEN:** Do NOT use `document.execCommand` or mutate `innerHTML`.
  - On `onMouseUp` inside a passage paragraph, detect `window.getSelection()`. If non-empty, display a compact floating action menu (`Highlight` | `Clear`) right above the selection.
  - Compute exact character offsets (`startOffset`, `endOffset`) relative to the paragraph's plain text string and save to `useExamStore.highlights`.
  - Render paragraphs by slicing plain text at sorted highlight boundaries and wrapping highlighted segments in `<mark className="bg-yellow-300 text-black px-0.5">`.

### 6.4 Writing (`/test/writing`)
- **Duration:** Shared `60 minutes` (`3,600,000ms`) for both Task 1 and Task 2.
- **Workspace (`WritingWorkspace.tsx`):**
  - Top sub-tabs: `Task 1 (Suggested: 20 mins)` and `Task 2 (Suggested: 40 mins)`.
  - Split-screen: Left pane renders task instructions + Task 1 chart/diagram (`<img>` with zoom modal); Right pane renders full-height `<textarea>`.
  - **Disabled Browser Assistance:** `<textarea>` MUST set `spellCheck={false} autoComplete="off" autoCorrect="off" autoCapitalize="off"`.
  - **Live Word Count:** Display `Words: X` directly below the textarea using `text.trim() === '' ? 0 : text.trim().split(/\s+/).length`.

### 6.5 Speaking (`/test/speaking`)
- **Audio Capture (`SpeakingRecorder.tsx`):** Uses `navigator.mediaDevices.getUserMedia({ audio: true })` and `MediaRecorder` (`audio/webm`), plus `AnalyserNode` for a real-time volume bar.
- **Automated Flow:**
  - **Part 1 (Interview):** Displays examiner questions one by one; candidate clicks `"Start Answer"` / `"Stop Answer"` per question.
  - **Part 2 (Long Turn):** Displays the Cue Card alongside a digital scratchpad `<textarea>`. Automatically starts a **60-second preparation countdown**. At `00:00`, plays a `440Hz` Web Audio API beep for `0.4s` and automatically starts recording for **120 seconds**, stopping automatically when the 2-minute timer hits `00:00`.
  - **Part 3 (Discussion):** Displays abstract follow-up questions with per-question recording controls.
  - Note: Include an optional Web Speech API (`SpeechRecognition`) live fallback transcription or mock transcript field so local grading works seamlessly even without Whisper API keys.

---

## 7. Grading Engine & Result Report (`src/lib/grading/` & `/api/grade`)

### 7.1 Deterministic Objective Grader (`objectiveGrader.ts`)
- Normalize both candidate answer and answer key: `str.trim().toLowerCase().replace(/\s+/g, ' ').replace(/\.$/, '')`.
- Support slash-separated variants in answer keys (e.g., `"20 / twenty"` matches `"20"` or `"twenty"`).
- Support a built-in UK/US spelling equivalence map (`colour/color`, `centre/center`, `programme/program`, `cancelled/canceled`, `travelling/traveling`, `recognise/recognize`, etc.).
- **Official Raw-to-Band Conversion (`bandConversion.ts`):**
  - **Listening (40 Qs):** `39-40: 9.0`, `37-38: 8.5`, `35-36: 8.0`, `32-34: 7.5`, `30-31: 7.0`, `26-29: 6.5`, `23-25: 6.0`, `18-22: 5.5`, `16-17: 5.0`, `13-15: 4.5`, `10-12: 4.0`, `<10: 3.5`.
  - **Academic Reading (40 Qs):** `39-40: 9.0`, `37-38: 8.5`, `35-36: 8.0`, `33-34: 7.5`, `30-32: 7.0`, `27-29: 6.5`, `23-26: 6.0`, `19-22: 5.5`, `15-18: 5.0`, `13-14: 4.5`, `10-12: 4.0`, `<10: 3.5`.

### 7.2 AI Examiner Route (`/api/grade`)
- Accepts POST payload containing `writingEssays` and `speakingTranscripts`.
- If `OPENAI_API_KEY` or `GEMINI_API_KEY` is configured in `.env.local`, calls the LLM with strict JSON schema output calibrated to official IELTS Band Descriptors:
  - **Writing Task 1 & Task 2:** Scores `Task Achievement/Response`, `Coherence & Cohesion`, `Lexical Resource`, and `Grammatical Range & Accuracy` (`0.0–9.0` in `0.5` steps). Final Writing Band = `roundToHalf((task1Band + task2Band * 2) / 3)`.
  - **Speaking:** Scores `Fluency & Coherence`, `Lexical Resource`, `Grammatical Range & Accuracy`, and `Pronunciation` (`0.0–9.0` in `0.5` steps).
- **Offline/No-Key Fallback:** If no API key is present in `.env.local`, compute a deterministic heuristic baseline score (based on word count thresholds, lexical diversity ratio, and sentence structure) with a clear notice `"Heuristic Local Score (Add API Key for Full AI Examiner)"` so the app never crashes when tested locally without paid keys.
- **Overall Band Score:** Mean of the 4 skill bands rounded to the nearest `0.5` (`Math.round(avg * 2) / 2`).

---

## 8. Phased Implementation Plan for GitHub Copilot
Execute these phases sequentially. Do not skip phases or leave placeholder `TODO` comments.

- **Phase 1 — Foundation & Types:** Create `src/types/ielts.ts`, the catalog-backed `src/data/tests/<testId>/` datasets, `src/data/tests-catalog.json`, and `src/store/useExamStore.ts`.
- **Phase 2 — Global CD-IELTS Exam Shell:** Create `ExamHeader.tsx`, `QuestionPalette.tsx`, `ConfirmSubmitModal.tsx`, `src/app/test/layout.tsx`, and the Lobby page `src/app/page.tsx`.
- **Phase 3 — Listening Module:** Create `AudioPreflight.tsx`, `LockedAudioPlayer.tsx`, and `src/app/test/listening/page.tsx` with sequential 4-section auto-playback and 2-minute final review timer.
- **Phase 4 — Reading Module:** Create `SplitPane.tsx`, `textHighlight.ts`, `HighlightableText.tsx`, `QuestionRenderer.tsx`, and `src/app/test/reading/page.tsx`.
- **Phase 5 — Writing & Speaking Modules:** Create `WritingWorkspace.tsx`, `src/app/test/writing/page.tsx`, `SpeakingRecorder.tsx`, and `src/app/test/speaking/page.tsx`.
- **Phase 6 — Grading Engine & Score Report:** Create `objectiveGrader.ts`, `bandConversion.ts`, `aiExaminerPrompt.ts`, `src/app/api/grade/route.ts`, and the full diagnostic report page `src/app/result/[sessionId]/page.tsx`.