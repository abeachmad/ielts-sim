'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { ModuleResult } from '@/types/ielts';
import { useExamStore } from '@/store/useExamStore';

interface GradeResponse {
  listening: ModuleResult;
  reading: ModuleResult;
  writing: ModuleResult;
  speaking: ModuleResult;
  overallBand: number;
  feedback: string;
}

export default function ResultPage({ params }: { params: { sessionId: string } }) {
  const {
    sessionId,
    activeTestId,
    listeningAnswers,
    readingAnswers,
    writingEssays,
    speakingTranscripts,
    setResult,
  } = useExamStore();
  const [grade, setGrade] = useState<GradeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const fetchGrade = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch('/api/grade', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            activeTestId,
            listeningAnswers,
            readingAnswers,
            writingEssays,
            speakingTranscripts,
          }),
        });
        if (!response.ok) throw new Error(`Grading failed (${response.status})`);
        const data = await response.json() as GradeResponse;
        if (!cancelled) {
          setGrade(data);
          setResult('listening', data.listening);
          setResult('reading', data.reading);
          setResult('writing', data.writing);
          setResult('speaking', data.speaking);
        }
      } catch (caught) {
        if (!cancelled) setError(caught instanceof Error ? caught.message : 'Unable to calculate score');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchGrade();
    return () => { cancelled = true; };
  }, [activeTestId, listeningAnswers, readingAnswers, writingEssays, speakingTranscripts, setResult]);

  const displaySessionId = params.sessionId || sessionId;

  const skillRows = grade ? [
    ['Listening', grade.listening],
    ['Reading', grade.reading],
    ['Writing', grade.writing],
    ['Speaking', grade.speaking],
  ] as Array<[string, ModuleResult]> : [];

  return (
    <main className="min-h-screen bg-gray-100 px-6 py-8 text-gray-900">
      <div className="mx-auto max-w-5xl">
        <div className="border border-gray-300 bg-white">
          <div className="flex items-center justify-between border-b border-gray-300 px-6 py-5">
            <div>
              <div className="text-xs font-semibold uppercase text-gray-600">IELTS diagnostic report</div>
              <h1 className="mt-1 text-2xl font-bold">Test session submitted</h1>
            </div>
            {grade && (
              <div className="border-l-4 border-blue-800 pl-4 text-right">
                <div className="text-xs font-semibold text-gray-600">Overall band</div>
                <div className="text-4xl font-bold">{grade.overallBand.toFixed(1)}</div>
              </div>
            )}
          </div>

          <div className="px-6 py-5">
            <p className="text-xs text-gray-600">Session ID</p>
            <p className="mt-1 font-mono text-sm">{displaySessionId}</p>

            {loading && (
              <div className="mt-6 border border-gray-300 bg-gray-50 p-5 text-sm">Calculating band scores…</div>
            )}

            {error && (
              <div className="mt-6 border border-red-300 bg-red-50 p-5 text-sm text-red-900">{error}</div>
            )}

            {grade && (
              <>
                <div className="mt-6 grid grid-cols-1 gap-px border border-gray-300 bg-gray-300 md:grid-cols-4">
                  {skillRows.map(([name, result]) => (
                    <div key={name} className="bg-white p-4">
                      <div className="text-sm font-semibold text-gray-600">{name}</div>
                      <div className="mt-1 text-3xl font-bold">{result.bandScore.toFixed(1)}</div>
                      {typeof result.rawScore === 'number' && (
                        <div className="mt-1 text-xs text-gray-600">Raw score: {result.rawScore}/40</div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="mt-6 grid gap-4 md:grid-cols-2">
                  {(['writing', 'speaking'] as const).map((skill) => {
                    const result = grade[skill];
                    return (
                      <section key={skill} className="border border-gray-300 p-5">
                        <h2 className="font-bold capitalize">{skill} criteria</h2>
                        <div className="mt-3 space-y-2">
                          {Object.entries(result.criteriaScores ?? {}).map(([criterion, score]) => (
                            <div key={criterion} className="flex justify-between border-b border-gray-200 pb-2 text-sm">
                              <span>{criterion}</span>
                              <span className="font-bold">{Number(score).toFixed(1)}</span>
                            </div>
                          ))}
                        </div>
                      </section>
                    );
                  })}
                </div>

                <section className="mt-6 border border-gray-300 p-5">
                  <h2 className="font-bold">Diagnostic notice</h2>
                  <p className="mt-2 text-sm leading-relaxed">{grade.feedback}</p>
                </section>

                {grade.listening.questionBreakdown && (
                  <section className="mt-6 border border-gray-300 p-5">
                    <h2 className="font-bold">Listening question breakdown</h2>
                    <div className="mt-3 grid grid-cols-5 gap-2 text-xs sm:grid-cols-10">
                      {grade.listening.questionBreakdown.map((item) => (
                        <div
                          key={item.questionNumber}
                          title={`Answer: ${item.userAnswer || '(blank)'} — Correct: ${item.correctAnswer}`}
                          className={`border p-2 text-center font-bold ${item.isCorrect ? 'border-green-700 bg-green-100 text-green-900' : 'border-red-700 bg-red-100 text-red-900'}`}
                        >
                          {item.questionNumber}
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {grade.reading.questionBreakdown && (
                  <section className="mt-6 border border-gray-300 p-5">
                    <h2 className="font-bold">Reading question breakdown</h2>
                    <div className="mt-3 grid grid-cols-5 gap-2 text-xs sm:grid-cols-10">
                      {grade.reading.questionBreakdown.map((item) => (
                        <div
                          key={item.questionNumber}
                          title={`Answer: ${item.userAnswer || '(blank)'} — Correct: ${item.correctAnswer}`}
                          className={`border p-2 text-center font-bold ${item.isCorrect ? 'border-green-700 bg-green-100 text-green-900' : 'border-red-700 bg-red-100 text-red-900'}`}
                        >
                          {item.questionNumber}
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </>
            )}

            <Link
              href="/"
              className="mt-6 inline-flex h-10 items-center rounded-sm border border-blue-800 bg-blue-800 px-4 text-sm font-semibold text-white"
            >
              Return to lobby
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
