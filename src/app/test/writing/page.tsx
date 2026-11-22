'use client';

import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import catalogData from '@/data/tests-catalog.json';
import officialWriting from '@/data/tests/official-mock-001/ielts-writing-academic-001.json';
import drillWriting from '@/data/tests/drill-writing-band-8-001/ielts-writing-academic-band-8.0-test-001.json';
import WritingWorkspace from '@/components/writing/WritingWorkspace';
import type { TestCatalogItem, WritingTask } from '@/types/ielts';
import { useExamStore } from '@/store/useExamStore';

type RawWritingTask = {
  task_number: 1 | 2;
  title: string;
  prompt: string;
  min_words: number;
  image_url?: string;
};

type RawWritingManifest = { title: string; tasks: RawWritingTask[] };

export default function WritingPage() {
  const router = useRouter();
  const {
    activeTestId,
    testMode,
    sessionId,
    sectionEndTimestamp,
    startModule,
    getRemainingMs,
    completeExam,
  } = useExamStore();

  const test = (catalogData as TestCatalogItem[]).find((item) => item.id === activeTestId);
  const raw = (activeTestId === 'drill-writing-band-8-001'
    ? drillWriting
    : officialWriting) as unknown as RawWritingManifest;

  const tasks = useMemo<WritingTask[]>(() => raw.tasks.map((task) => {
    let imageUrl: string | undefined;
    if (task.task_number === 1) {
      if (activeTestId === 'drill-writing-band-8-001') {
        imageUrl = `${test?.assetsBaseUrl}/ielts-writing-academic-band-8.0-test-001.jpeg`;
      } else {
        imageUrl = `${test?.assetsBaseUrl}/ielts-writing-academic-001.jpeg`;
      }
    }

    return {
      taskNumber: task.task_number,
      title: task.title,
      prompt: task.prompt,
      minWords: task.min_words,
      imageUrl,
    };
  }), [raw, activeTestId, test]);

  useEffect(() => {
    if (!sectionEndTimestamp) startModule('writing', 3_600_000);
  }, [sectionEndTimestamp, startModule]);

  const submitWriting = () => {
    if (testMode === 'single-drill') {
      completeExam();
      router.push(`/result/${sessionId}`);
    } else {
      startModule('speaking', 900_000);
      router.push('/test/speaking');
    }
  };

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (getRemainingMs() <= 0) submitWriting();
    }, 250);
    return () => window.clearInterval(interval);
  }, [getRemainingMs, submitWriting]);

  if (!test || tasks.length === 0) {
    return (
      <div className="px-6 py-10">
        <div className="border border-red-300 bg-red-50 p-5 text-sm text-red-900">
          No writing data is available for the selected test.
        </div>
      </div>
    );
  }

  return (
    <div>
      <WritingWorkspace tasks={tasks} />
    </div>
  );
}
