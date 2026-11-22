'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import catalogData from '@/data/tests-catalog.json';
import officialManifest from '@/data/tests/official-mock-001/manifest.json';
import drillManifest from '@/data/tests/drill-listening-band-8-001/manifest.json';
import AudioPreflight from '@/components/listening/AudioPreflight';
import LockedAudioPlayer from '@/components/listening/LockedAudioPlayer';
import QuestionPalette from '@/components/exam-shell/QuestionPalette';
import type { IELTSQuestion, TestCatalogItem } from '@/types/ielts';
import { useExamStore } from '@/store/useExamStore';

type RawQuestion = {
  question_order: number;
  text: string;
  options?: string[];
  answer: string | string[];
  accepted_answers?: Array<string | { id: string; text: string }>;
};

type RawSection = {
  section_number: 1 | 2 | 3 | 4;
  title: string;
  question_groups: Array<{
    question_type: string;
    instructions: string;
    questions: RawQuestion[];
  }>;
};

type RawManifest = { title: string; sections: RawSection[] };

function mapQuestionType(type: string): IELTSQuestion['type'] {
  if (type === 'multiple-choice') return 'multiple-choice';
  if (type === 'true-false-not-given') return 'true-false-not-given';
  if (type === 'yes-no-not-given') return 'yes-no-not-given';
  if (type === 'matching-headings') return 'matching-headings';
  if (type === 'matching-features') return 'matching-features';
  if (type === 'diagram-labeling') return 'diagram-labeling';
  return 'fill-in-blank';
}

export default function ListeningPage() {
  const router = useRouter();
  const {
    activeTestId,
    testMode,
    listeningAnswers,
    setListeningAnswer,
    flaggedQuestions,
    toggleFlag,
    startModule,
    setSectionEndTimestamp,
    getRemainingMs,
    completeExam,
    sessionId,
  } = useExamStore();

  const test = (catalogData as TestCatalogItem[]).find((item) => item.id === activeTestId);
  const manifest = ((activeTestId === 'drill-listening-band-8-001'
    ? drillManifest
    : officialManifest) as unknown) as RawManifest;

  const [preflightComplete, setPreflightComplete] = useState(false);
  const [availableUrls, setAvailableUrls] = useState<string[]>([]);
  const [activeSection, setActiveSection] = useState<1 | 2 | 3 | 4>(1);
  const [activeQuestion, setActiveQuestion] = useState(1);
  const [reviewing, setReviewing] = useState(false);

  const sectionTabs = useMemo(() => {
    const baseUrl = test?.assetsBaseUrl ?? '/assets/tests/official-mock-001';
    return manifest.sections
      .map((section) => ({
        sectionNumber: section.section_number,
        title: section.title,
        audioUrl: `${baseUrl}/section-${section.section_number}.mp3`,
      }))
      .filter((section) => availableUrls.includes(section.audioUrl));
  }, [manifest, test, availableUrls]);

  const sections = useMemo(() => manifest.sections.map((section) => {
    const questions: IELTSQuestion[] = [];
    for (const group of section.question_groups) {
      for (const question of group.questions) {
        const accepted = question.accepted_answers?.map((answer) =>
          typeof answer === 'string' ? answer : answer.text,
        );
        const correctAnswer = accepted?.length
          ? accepted
          : Array.isArray(question.answer)
            ? question.answer
            : question.answer;
        questions.push({
          id: String(question.question_order),
          questionNumber: question.question_order,
          type: mapQuestionType(group.question_type),
          prompt: question.text,
          options: question.options,
          correctAnswer,
        });
      }
    }
    return {
      sectionNumber: section.section_number,
      title: section.title,
      instructions: section.question_groups.map((group) => group.instructions).join(' '),
      questions,
    };
  }), [manifest]);

  const active = sections.find((section) => section.sectionNumber === activeSection) ?? sections[0];
  const flatQuestions = sections.flatMap((section) => section.questions);

  const submitListening = () => {
    if (testMode === 'single-drill') {
      completeExam();
      router.push(`/result/${sessionId}`);
      return;
    }

    startModule('reading', 3_600_000);
    router.push('/test/reading');
  };

  useEffect(() => {
    if (!preflightComplete || reviewing) return;
    const interval = window.setInterval(() => {
      if (getRemainingMs() <= 0) submitListening();
    }, 250);
    return () => window.clearInterval(interval);
  }, [preflightComplete, reviewing, getRemainingMs, submitListening]);

  useEffect(() => {
    if (!reviewing) return;
    const interval = window.setInterval(() => {
      if (getRemainingMs() <= 0) submitListening();
    }, 250);
    return () => window.clearInterval(interval);
  }, [reviewing, getRemainingMs, submitListening]);

  const beginListening = (urls: string[]) => {
    setAvailableUrls(urls);
    setPreflightComplete(true);
    startModule('listening', 1_800_000);

    const matchingSection = manifest.sections.find((section) =>
      urls.includes(`${test?.assetsBaseUrl ?? '/assets/tests/official-mock-001'}/section-${section.section_number}.mp3`),
    );
    if (matchingSection) setActiveSection(matchingSection.section_number);
  };

  const handleAudioFinished = () => {
    setReviewing(true);
    setSectionEndTimestamp(Date.now() + 120_000);
  };

  const changeSection = (sectionNumber: number) => {
    const typed = sectionNumber as 1 | 2 | 3 | 4;
    setActiveSection(typed);
    const section = sections.find((item) => item.sectionNumber === typed);
    if (section?.questions[0]) setActiveQuestion(section.questions[0].questionNumber);
  };

  if (!test || !active) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-10">
        <div className="border border-red-300 bg-red-50 p-5 text-sm text-red-900">
          No listening data is available for the selected test.
        </div>
      </div>
    );
  }

  if (!preflightComplete) {
    return (
      <div className="px-6 py-8">
        <AudioPreflight
          assetBaseUrl={test.assetsBaseUrl}
          sectionCount={manifest.sections.length}
          onReady={beginListening}
        />
      </div>
    );
  }

  const reviewFlagKey = `${activeSection}-${activeQuestion}`;

  return (
    <div className="min-h-[calc(100vh-112px)]">
      {reviewing && (
        <div className="border-b border-amber-700 bg-amber-100 px-5 py-3 text-center text-sm font-bold text-amber-950">
          Final review: 2 minutes remaining
        </div>
      )}
      {sectionTabs.length > 0 && (
        <LockedAudioPlayer
          sections={sectionTabs}
          activeSection={activeSection}
          onSectionChange={changeSection}
          onAudioFinished={handleAudioFinished}
        />
      )}

      <div className="grid min-h-[520px] grid-cols-1 gap-px border-b border-gray-300 bg-gray-300 lg:grid-cols-[1fr_1.15fr]">
        <aside className="overflow-y-auto bg-white p-6">
          <div className="text-xs font-semibold uppercase text-gray-600">Section {active.sectionNumber}</div>
          <h1 className="mt-1 text-xl font-bold">{active.title}</h1>
          <p className="mt-4 border-l-4 border-blue-700 bg-gray-50 p-3 text-sm leading-relaxed">
            {active.instructions}
          </p>
        </aside>

        <main className="overflow-y-auto bg-gray-50 p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold">Questions {active.questions[0]?.questionNumber}–{active.questions.at(-1)?.questionNumber}</h2>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={Boolean(flaggedQuestions[reviewFlagKey])}
                onChange={() => toggleFlag(reviewFlagKey)}
              />
              Review
            </label>
          </div>

          <div className="space-y-5">
            {active.questions.map((question) => (
              <section
                key={question.id}
                id={`question-${question.questionNumber}`}
                onClick={() => setActiveQuestion(question.questionNumber)}
                className={`border p-4 ${activeQuestion === question.questionNumber ? 'border-blue-700 bg-white' : 'border-gray-300 bg-white'}`}
              >
                <div className="mb-2 text-sm font-bold">Question {question.questionNumber}</div>
                <div className="text-sm leading-relaxed">{question.prompt}</div>

                {question.type === 'multiple-choice' || question.type === 'matching-features' || question.type === 'matching-headings' ? (
                  <div className="mt-3 space-y-2">
                    {question.options?.map((option) => (
                      <label key={option} className="flex items-center gap-2 text-sm">
                        <input
                          type="radio"
                          name={`listening-${question.questionNumber}`}
                          value={option.charAt(0)}
                          checked={listeningAnswers[question.questionNumber] === option.charAt(0)}
                          onChange={() => setListeningAnswer(question.questionNumber, option.charAt(0))}
                        />
                        <span>{option}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <input
                    type="text"
                    value={listeningAnswers[question.questionNumber] ?? ''}
                    onChange={(event) => setListeningAnswer(question.questionNumber, event.target.value)}
                    onFocus={() => setActiveQuestion(question.questionNumber)}
                    className="mt-3 h-9 w-full max-w-md rounded-sm border border-gray-400 px-3 text-sm"
                    aria-label={`Answer for question ${question.questionNumber}`}
                  />
                )}
              </section>
            ))}
          </div>
        </main>
      </div>

      <QuestionPalette
        count={flatQuestions.length || 40}
        activeQuestion={activeQuestion}
        moduleAnswers={listeningAnswers}
        onQuestionClick={(questionNumber) => {
          setActiveQuestion(questionNumber);
          const targetSection = sections.find((section) =>
            section.questions.some((question) => question.questionNumber === questionNumber),
          );
          if (targetSection) {
            setActiveSection(targetSection.sectionNumber);
          }
          window.setTimeout(() => {
            document.getElementById(`question-${questionNumber}`)?.scrollIntoView({ block: 'start' });
          }, 0);
        }}
      />
    </div>
  );
}
