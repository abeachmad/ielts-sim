'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import catalogData from '@/data/tests-catalog.json';
import officialReading from '@/data/tests/official-mock-001/ielts-reading-academic-001.json';
import drill7Reading from '@/data/tests/drill-reading-band-7-001/ielts-reading-academic-band-7.0-test-001.json';
import drill8AReading from '@/data/tests/drill-reading-band-8-001/01-ielts-practice-test.json';
import drill8BReading from '@/data/tests/drill-reading-band-8-002/ielts-reading-academic-band-8.0-test-001.json';
import drill9Reading from '@/data/tests/drill-reading-band-9-001/ielts-reading-academic-band-9.0-test-001.json';
import SplitPane from '@/components/reading/SplitPane';
import HighlightableText from '@/components/reading/HighlightableText';
import QuestionRenderer from '@/components/reading/QuestionRenderer';
import QuestionPalette from '@/components/exam-shell/QuestionPalette';
import type { IELTSQuestion, ReadingPassage, TestCatalogItem } from '@/types/ielts';
import { useExamStore } from '@/store/useExamStore';

type RawQuestion = {
  question_order: number;
  text: string;
  options?: string[];
  answer?: string | string[];
  accepted_answers?: Array<string | { id: string; text: string }>;
  completion_gaps?: Array<{ gap_text: string; answer: string }>;
};

type RawPassage = {
  passage_number: 1 | 2 | 3;
  title: string;
  content: string;
  question_groups?: Array<{ question_type: string; instructions: string; questions: RawQuestion[] }>;
  groups?: Array<{ question_type: string; instructions: string; questions: RawQuestion[] }>;
};

type RawReading = { title: string; passages: RawPassage[] };

function mapQuestionType(type: string): IELTSQuestion['type'] {
  if (type === 'multiple-choice') return 'multiple-choice';
  if (type === 'true-false-not-given') return 'true-false-not-given';
  if (type === 'yes-no-not-given') return 'yes-no-not-given';
  if (type === 'matching-headings') return 'matching-headings';
  if (type === 'matching-features') return 'matching-features';
  if (type === 'diagram-labeling') return 'diagram-labeling';
  return 'fill-in-blank';
}

export default function ReadingPage() {
  const router = useRouter();
  const {
    activeTestId,
    testMode,
    sessionId,
    sectionEndTimestamp,
    readingAnswers,
    startModule,
    getRemainingMs,
    completeExam,
  } = useExamStore();
  const [activePassage, setActivePassage] = useState<1 | 2 | 3>(1);
  const [activeQuestion, setActiveQuestion] = useState(1);

  const test = (catalogData as TestCatalogItem[]).find((item) => item.id === activeTestId);

  const manifest = useMemo(() => {
    switch (activeTestId) {
      case 'drill-reading-band-7-001': return drill7Reading as unknown as RawReading;
      case 'drill-reading-band-8-001': return drill8AReading as unknown as RawReading;
      case 'drill-reading-band-8-002': return drill8BReading as unknown as RawReading;
      case 'drill-reading-band-9-001': return drill9Reading as unknown as RawReading;
      default: return officialReading as unknown as RawReading;
    }
  }, [activeTestId]);

  const passages = useMemo<ReadingPassage[]>(() => manifest.passages.map((passage) => {
    const rawParagraphs = passage.content
      .split(/\n\n+/)
      .map((text) => text.trim())
      .filter(Boolean);

    const paragraphs = rawParagraphs.map((text, index) => {
      const match = text.match(/^\(([A-Z])\)\s*/);
      const label = match?.[1];
      return {
        id: `${passage.passage_number}-${index + 1}-${label ?? 'text'}`,
        label,
        text: match ? text.slice(match[0].length) : text,
      };
    });

    const questions: IELTSQuestion[] = [];
    const groups = passage.question_groups ?? passage.groups ?? [];
    groups.forEach((group) => {
      group.questions.forEach((question) => {
        const accepted = question.accepted_answers?.map((answer) =>
          typeof answer === 'string' ? answer : answer.text,
        );
        let correctAnswer: string | string[] = accepted?.length
          ? accepted
          : question.answer ?? '';

        if (question.completion_gaps?.length) {
          const gapAnswers = question.completion_gaps.map((gap) => gap.answer).filter(Boolean);
          if (gapAnswers.length) correctAnswer = gapAnswers;
        }

        questions.push({
          id: String(question.question_order),
          questionNumber: question.question_order,
          type: mapQuestionType(group.question_type),
          prompt: question.text,
          options: question.options,
          correctAnswer,
          explanation: group.instructions,
        });
      });
    });

    return {
      passageNumber: passage.passage_number,
      title: passage.title,
      paragraphs,
      questions,
    };
  }), [manifest]);

  const active = passages.find((passage) => passage.passageNumber === activePassage) ?? passages[0];
  const allQuestions = passages.flatMap((passage) => passage.questions);

  useEffect(() => {
    if (!sectionEndTimestamp) {
      startModule('reading', 3_600_000);
    }
  }, [sectionEndTimestamp, startModule]);

  const submitReading = () => {
    if (testMode === 'single-drill') {
      completeExam();
      router.push(`/result/${sessionId}`);
    } else {
      startModule('writing', 3_600_000);
      router.push('/test/writing');
    }
  };

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (getRemainingMs() <= 0) submitReading();
    }, 250);
    return () => window.clearInterval(interval);
  }, [getRemainingMs, submitReading]);

  if (!test || !active) {
    return (
      <div className="px-6 py-10">
        <div className="border border-red-300 bg-red-50 p-5 text-sm text-red-900">
          No reading data is available for the selected test.
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex h-12 items-center justify-between border-b border-gray-300 bg-white px-5">
        <div className="text-sm">
          <span className="font-bold">{manifest.title}</span>
          <span className="ml-2 text-gray-600">Academic Reading</span>
        </div>
        <div className="flex border border-gray-300">
          {passages.map((passage) => (
            <button
              key={passage.passageNumber}
              type="button"
              onClick={() => {
                setActivePassage(passage.passageNumber);
                setActiveQuestion(passage.questions[0]?.questionNumber ?? 1);
              }}
              className={`h-8 px-4 text-sm ${activePassage === passage.passageNumber ? 'bg-blue-800 text-white' : 'bg-white text-gray-900'}`}
            >
              Passage {passage.passageNumber}
            </button>
          ))}
        </div>
      </div>

      <SplitPane
        left={(
          <article className="p-6">
            <h1 className="text-2xl font-bold">{active.title}</h1>
            {active.paragraphs.map((paragraph) => (
              <div key={paragraph.id} className="mt-5">
                <HighlightableText
                  passageNumber={active.passageNumber}
                  paragraphId={paragraph.id}
                  label={paragraph.label}
                  text={paragraph.text}
                />
              </div>
            ))}
          </article>
        )}
        right={(
          <div className="p-5">
            <h2 className="mb-4 text-lg font-bold">Questions</h2>
            <div className="space-y-4">
              {active.questions.map((question) => (
                <QuestionRenderer
                  key={question.id}
                  question={question}
                  active={activeQuestion === question.questionNumber}
                  onActivate={() => setActiveQuestion(question.questionNumber)}
                />
              ))}
            </div>
          </div>
        )}
      />

      <QuestionPalette
        count={Math.max(40, allQuestions.length)}
        activeQuestion={activeQuestion}
        moduleAnswers={readingAnswers}
        onQuestionClick={(questionNumber) => {
          setActiveQuestion(questionNumber);
          const target = passages.find((passage) =>
            passage.questions.some((question) => question.questionNumber === questionNumber),
          );
          if (target) setActivePassage(target.passageNumber);
          window.setTimeout(() => {
            document.getElementById(`reading-question-${questionNumber}`)?.scrollIntoView({ block: 'start' });
          }, 0);
        }}
      />
    </div>
  );
}
