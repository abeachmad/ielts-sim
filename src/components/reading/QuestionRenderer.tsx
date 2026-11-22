'use client';

import type { IELTSQuestion } from '@/types/ielts';
import { useExamStore } from '@/store/useExamStore';

interface QuestionRendererProps {
  question: IELTSQuestion;
  active: boolean;
  onActivate: () => void;
}

export default function QuestionRenderer({ question, active, onActivate }: QuestionRendererProps) {
  const { readingAnswers, setReadingAnswer, flaggedQuestions, toggleFlag } = useExamStore();
  const answer = readingAnswers[question.questionNumber] ?? '';
  const flagKey = `reading-${question.questionNumber}`;

  const options = question.options ?? (
    question.type === 'true-false-not-given'
      ? ['TRUE', 'FALSE', 'NOT GIVEN']
      : question.type === 'yes-no-not-given'
        ? ['YES', 'NO', 'NOT GIVEN']
        : []
  );

  const isChoice = options.length > 0;

  return (
    <section
      id={`reading-question-${question.questionNumber}`}
      onClick={onActivate}
      className={`border p-4 ${active ? 'border-blue-700 bg-white ring-1 ring-blue-700' : 'border-gray-300 bg-white'}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-sm font-bold">Question {question.questionNumber}</span>
        </div>
        <label className="flex shrink-0 items-center gap-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={Boolean(flaggedQuestions[flagKey])}
            onChange={() => toggleFlag(flagKey)}
          />
          Review
        </label>
      </div>

      <p className="mt-2 text-sm leading-relaxed">{question.prompt}</p>

      {isChoice ? (
        <div className="mt-3 space-y-2">
          {options.map((option) => {
            const value = /^[A-Z]\.\s/.test(option) ? option.charAt(0) : option;
            return (
              <label key={option} className="flex items-start gap-2 text-sm leading-relaxed">
                <input
                  type="radio"
                  name={`reading-${question.questionNumber}`}
                  value={value}
                  checked={answer === value}
                  onChange={() => setReadingAnswer(question.questionNumber, value)}
                  className="mt-1"
                />
                <span>{option}</span>
              </label>
            );
          })}
        </div>
      ) : (
        <input
          type="text"
          value={answer}
          onChange={(event) => setReadingAnswer(question.questionNumber, event.target.value)}
          onFocus={onActivate}
          spellCheck={false}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          className="mt-3 h-9 w-full max-w-md rounded-sm border border-gray-400 px-3 text-sm"
          aria-label={`Answer for question ${question.questionNumber}`}
        />
      )}
    </section>
  );
}
