'use client';

import { useExamStore } from '@/store/useExamStore';

interface QuestionPaletteProps {
  count?: number;
  activeQuestion?: number;
  onQuestionClick?: (questionNumber: number) => void;
  moduleAnswers?: Record<number, string>;
}

export default function QuestionPalette({
  count = 40,
  activeQuestion,
  onQuestionClick,
  moduleAnswers,
}: QuestionPaletteProps) {
  const store = useExamStore();
  const answers = moduleAnswers ?? (
    store.currentModule === 'reading' ? store.readingAnswers : store.listeningAnswers
  );

  return (
    <nav
      aria-label="Question palette"
      className="fixed inset-x-0 bottom-0 z-30 flex h-14 items-center gap-1 overflow-x-auto border-t border-gray-400 bg-gray-100 px-3"
    >
      {Array.from({ length: count }, (_, index) => index + 1).map((questionNumber) => {
        const key = `${store.currentModule}-${questionNumber}`;
        const answered = Boolean(answers[questionNumber]?.trim());
        const flagged = store.flaggedQuestions[key];
        const active = activeQuestion === questionNumber;

        return (
          <button
            key={questionNumber}
            type="button"
            aria-label={`Question ${questionNumber}${answered ? ', answered' : ''}${flagged ? ', flagged for review' : ''}`}
            aria-current={active ? 'step' : undefined}
            onClick={() => onQuestionClick?.(questionNumber)}
            className={`relative h-8 min-w-8 border px-1 text-sm font-semibold leading-8 ${
              answered
                ? 'border-blue-700 bg-blue-700 text-white'
                : 'border-gray-500 bg-white text-gray-900'
            } ${active ? 'ring-2 ring-offset-1 ring-yellow-500' : ''}`}
          >
            {questionNumber}
            {flagged && (
              <span
                aria-hidden="true"
                className="absolute -right-1 -top-1 h-3 w-3 rotate-45 border border-red-900 bg-orange-500"
              />
            )}
          </button>
        );
      })}
    </nav>
  );
}
