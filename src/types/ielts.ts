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
  questionNumber: number;
  type: QuestionType;
  prompt: string;
  options?: string[];
  correctAnswer: string | string[];
  explanation?: string;
}

export interface ListeningSection {
  sectionNumber: 1 | 2 | 3 | 4;
  title: string;
  audioUrl: string;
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
  minWords: number;
  imageUrl?: string;
}

export interface SpeakingPart {
  partNumber: 1 | 2 | 3;
  title: string;
  instructions: string;
  questions: string[];
  cueCard?: {
    topic: string;
    bulletPoints: string[];
    prepSeconds: number;
    speakSeconds: number;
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
  bandScore: number;
  rawScore?: number;
  criteriaScores?: Record<string, number>;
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
