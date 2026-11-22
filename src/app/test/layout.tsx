'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import ExamHeader from '@/components/exam-shell/ExamHeader';
import ConfirmSubmitModal from '@/components/exam-shell/ConfirmSubmitModal';
import QuestionPalette from '@/components/exam-shell/QuestionPalette';
import { useExamStore } from '@/store/useExamStore';

const moduleTitles: Record<string, string> = {
  listening: 'Listening',
  reading: 'Reading',
  writing: 'Writing',
  speaking: 'Speaking',
};

export default function TestLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    examStatus,
    contrastTheme,
    textScale,
    testMode,
    sessionId,
    completeExam,
  } = useExamStore();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const module = useMemo(() => {
    const segment = pathname.split('/').filter(Boolean)[1] ?? 'listening';
    return segment as 'listening' | 'reading' | 'writing' | 'speaking';
  }, [pathname]);

  useEffect(() => {
    if (examStatus !== 'in-progress') return;
    const guard = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', guard);
    return () => window.removeEventListener('beforeunload', guard);
  }, [examStatus]);

  const submitSection = () => {
    setConfirmOpen(false);

    if (testMode === 'single-drill') {
      completeExam();
      router.push(`/result/${sessionId}`);
      return;
    }

    const sequence = ['listening', 'reading', 'writing', 'speaking'] as const;
    const index = sequence.indexOf(module);
    const next = sequence[index + 1];

    if (next) {
      router.push(`/test/${next}`);
    } else {
      completeExam();
      router.push(`/result/${sessionId}`);
    }
  };

  const themeClasses = contrastTheme === 'inverted'
    ? 'bg-black text-white border-gray-600'
    : contrastTheme === 'yellow'
      ? 'bg-black text-[#FFFF00] border-[#FFFF00]'
      : 'bg-white text-gray-900 border-gray-300';

  const scaleClasses = textScale === 'small'
    ? 'text-sm leading-relaxed'
    : textScale === 'large'
      ? 'text-xl leading-relaxed'
      : 'text-base leading-relaxed';

  const showPalette = module === 'listening' || module === 'reading';

  return (
    <div className={`min-h-screen ${themeClasses} ${scaleClasses}`}>
      <ExamHeader
        moduleTitle={moduleTitles[module] ?? 'IELTS Test'}
        onFinish={() => setConfirmOpen(true)}
      />
      <main className={`pt-14 ${showPalette ? 'pb-14' : ''}`}>
        {children}
      </main>
      {showPalette && <QuestionPalette />}
      <ConfirmSubmitModal
        open={confirmOpen}
        title={`Finish ${moduleTitles[module] ?? 'this'} section?`}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={submitSection}
      />
    </div>
  );
}
