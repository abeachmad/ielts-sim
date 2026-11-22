import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  ExamMode,
  ContrastTheme,
  SkillModule,
  TextScale,
  TextHighlight,
  ModuleResult,
  TestMode,
} from '@/types/ielts';

interface ExamStore {
  sessionId: string;
  candidateName: string;
  candidateId: string;
  examMode: ExamMode;
  activeTestId: string | null;
  testMode: TestMode;
  examStatus: 'idle' | 'in-progress' | 'completed';
  currentModule: SkillModule;
  sectionEndTimestamp: number | null;
  contrastTheme: ContrastTheme;
  textScale: TextScale;
  audioVolume: number;
  listeningAnswers: Record<number, string>;
  readingAnswers: Record<number, string>;
  writingEssays: { task1: string; task2: string };
  speakingTranscripts: Record<string, string>;
  flaggedQuestions: Record<string, boolean>;
  highlights: TextHighlight[];
  results: Partial<Record<SkillModule, ModuleResult>>;

  setCandidate: (name: string, id?: string) => void;
  setExamMode: (mode: ExamMode) => void;
  setActiveTestId: (testId: string | null) => void;
  startExam: (module: SkillModule, durationMs: number) => void;
  startModule: (module: SkillModule, durationMs: number) => void;
  startTest: (testId: string, mode: TestMode) => void;
  setSectionEndTimestamp: (timestamp: number | null) => void;
  getRemainingMs: () => number;
  setContrastTheme: (theme: ContrastTheme) => void;
  setTextScale: (scale: TextScale) => void;
  setAudioVolume: (volume: number) => void;
  setListeningAnswer: (questionNumber: number, answer: string) => void;
  setReadingAnswer: (questionNumber: number, answer: string) => void;
  setWritingEssay: (task: 'task1' | 'task2', text: string) => void;
  setSpeakingTranscript: (key: string, transcript: string) => void;
  toggleFlag: (questionKey: string) => void;
  addHighlight: (highlight: TextHighlight) => void;
  removeHighlights: (paragraphId: string) => void;
  setResult: (module: SkillModule, result: ModuleResult) => void;
  completeExam: () => void;
  resetExam: () => void;
}

const createSessionId = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `IELTS-${Date.now()}`;
};

export const useExamStore = create<ExamStore>()(
  persist(
    (set, get) => ({
      sessionId: createSessionId(),
      candidateName: '',
      candidateId: '',
      examMode: 'full-simulation',
      activeTestId: null,
      testMode: 'full-mock',
      examStatus: 'idle',
      currentModule: 'listening',
      sectionEndTimestamp: null,
      contrastTheme: 'default',
      textScale: 'medium',
      audioVolume: 1,
      listeningAnswers: {},
      readingAnswers: {},
      writingEssays: { task1: '', task2: '' },
      speakingTranscripts: {},
      flaggedQuestions: {},
      highlights: [],
      results: {},

      setCandidate: (name, id) => set({ candidateName: name, candidateId: id ?? '' }),
      setExamMode: (mode) => set({ examMode: mode }),
      setActiveTestId: (testId) => set({ activeTestId: testId }),
      startExam: (module, durationMs) => set({
        examStatus: 'in-progress',
        currentModule: module,
        sectionEndTimestamp: Date.now() + durationMs,
      }),
      startModule: (module, durationMs) => set({
        examStatus: 'in-progress',
        currentModule: module,
        sectionEndTimestamp: Date.now() + durationMs,
      }),
      startTest: (testId, mode) => set({
        sessionId: createSessionId(),
        activeTestId: testId,
        testMode: mode,
        examStatus: 'idle',
        currentModule: 'listening',
        sectionEndTimestamp: null,
        listeningAnswers: {},
        readingAnswers: {},
        writingEssays: { task1: '', task2: '' },
        speakingTranscripts: {},
        flaggedQuestions: {},
        highlights: [],
        results: {},
      }),
      setSectionEndTimestamp: (timestamp) => set({ sectionEndTimestamp: timestamp }),
      getRemainingMs: () => {
        const end = get().sectionEndTimestamp;
        return end === null ? 0 : Math.max(0, end - Date.now());
      },
      setContrastTheme: (theme) => set({ contrastTheme: theme }),
      setTextScale: (scale) => set({ textScale: scale }),
      setAudioVolume: (volume) => set({ audioVolume: Math.min(1, Math.max(0, volume)) }),
      setListeningAnswer: (questionNumber, answer) => set((state) => ({
        listeningAnswers: { ...state.listeningAnswers, [questionNumber]: answer },
      })),
      setReadingAnswer: (questionNumber, answer) => set((state) => ({
        readingAnswers: { ...state.readingAnswers, [questionNumber]: answer },
      })),
      setWritingEssay: (task, text) => set((state) => ({
        writingEssays: { ...state.writingEssays, [task]: text },
      })),
      setSpeakingTranscript: (key, transcript) => set((state) => ({
        speakingTranscripts: { ...state.speakingTranscripts, [key]: transcript },
      })),
      toggleFlag: (questionKey) => set((state) => ({
        flaggedQuestions: {
          ...state.flaggedQuestions,
          [questionKey]: !state.flaggedQuestions[questionKey],
        },
      })),
      addHighlight: (highlight) => set((state) => ({
        highlights: [...state.highlights.filter((item) => item.id !== highlight.id), highlight],
      })),
      removeHighlights: (paragraphId) => set((state) => ({
        highlights: state.highlights.filter((item) => item.paragraphId !== paragraphId),
      })),
      setResult: (module, result) => set((state) => ({
        results: { ...state.results, [module]: result },
      })),
      completeExam: () => set({ examStatus: 'completed', sectionEndTimestamp: null }),
      resetExam: () => set({
        candidateName: '',
        candidateId: '',
        examMode: 'full-simulation',
        activeTestId: null,
        testMode: 'full-mock',
        examStatus: 'idle',
        currentModule: 'listening',
        sectionEndTimestamp: null,
        listeningAnswers: {},
        readingAnswers: {},
        writingEssays: { task1: '', task2: '' },
        speakingTranscripts: {},
        flaggedQuestions: {},
        highlights: [],
        results: {},
      }),
    }),
    { name: 'cd-ielts-exam-session' },
  ),
);
