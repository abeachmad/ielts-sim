'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import SpeakingRecorder from '@/components/speaking/SpeakingRecorder';
import { useExamStore } from '@/store/useExamStore';

export default function SpeakingPage() {
  const router = useRouter();
  const {
    activeTestId,
    sectionEndTimestamp,
    sessionId,
    startModule,
    getRemainingMs,
    completeExam,
  } = useExamStore();

  useEffect(() => {
    if (!sectionEndTimestamp) startModule('speaking', 900_000);
  }, [sectionEndTimestamp, startModule]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (getRemainingMs() <= 0) {
        completeExam();
        router.push(`/result/${sessionId}`);
      }
    }, 250);
    return () => window.clearInterval(interval);
  }, [getRemainingMs, completeExam, router, sessionId]);

  if (!activeTestId) {
    return (
      <div className="px-6 py-10">
        <div className="border border-red-300 bg-red-50 p-5 text-sm text-red-900">
          No test has been selected.
        </div>
      </div>
    );
  }

  return <SpeakingRecorder />;
}
