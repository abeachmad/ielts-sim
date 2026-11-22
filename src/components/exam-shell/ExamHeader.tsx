'use client';

import { useEffect, useMemo, useState } from 'react';
import { ContrastTheme, TextScale } from '@/types/ielts';
import { useExamStore } from '@/store/useExamStore';

interface ExamHeaderProps {
  moduleTitle: string;
  onFinish: () => void;
}

export default function ExamHeader({ moduleTitle, onFinish }: ExamHeaderProps) {
  const {
    candidateName,
    candidateId,
    sectionEndTimestamp,
    contrastTheme,
    textScale,
    setContrastTheme,
    setTextScale,
  } = useExamStore();
  const [remainingMs, setRemainingMs] = useState(
    sectionEndTimestamp ? Math.max(0, sectionEndTimestamp - Date.now()) : 0,
  );

  useEffect(() => {
    if (!sectionEndTimestamp) return;
    const update = () => setRemainingMs(Math.max(0, sectionEndTimestamp - Date.now()));
    update();
    const interval = window.setInterval(update, 250);
    return () => window.clearInterval(interval);
  }, [sectionEndTimestamp]);

  const timer = useMemo(() => {
    const totalSeconds = Math.ceil(remainingMs / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }, [remainingMs]);

  const scaleOptions: Array<{ value: TextScale; label: string }> = [
    { value: 'small', label: 'A-' },
    { value: 'medium', label: 'A' },
    { value: 'large', label: 'A+' },
  ];

  return (
    <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-gray-400 bg-white px-4 text-gray-900">
      <div className="min-w-0">
        <div className="truncate text-sm font-semibold">{candidateName || 'Candidate'}{candidateId ? ` · ${candidateId}` : ''}</div>
        <div className="truncate text-xs text-gray-600">{moduleTitle}</div>
      </div>

      <div
        className={`mx-3 tabular-nums text-lg font-bold ${remainingMs > 0 && remainingMs < 120_000 ? 'animate-pulse text-red-600' : ''}`}
        aria-live="polite"
      >
        {timer}
      </div>

      <div className="flex items-center gap-2">
        <select
          aria-label="Contrast theme"
          value={contrastTheme}
          onChange={(event) => setContrastTheme(event.target.value as ContrastTheme)}
          className="h-8 rounded-sm border border-gray-400 bg-white px-2 text-sm"
        >
          <option value="default">Default</option>
          <option value="inverted">Inverted</option>
          <option value="yellow">Yellow</option>
        </select>
        <div className="flex border border-gray-400" aria-label="Text size">
          {scaleOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-label={`Text size ${option.label}`}
              aria-pressed={textScale === option.value}
              onClick={() => setTextScale(option.value)}
              className={`h-8 min-w-8 px-2 text-sm ${textScale === option.value ? 'bg-blue-700 text-white' : 'bg-white text-gray-900'}`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onFinish}
          className="h-8 rounded-sm border border-blue-800 bg-blue-700 px-3 text-sm font-semibold text-white hover:bg-blue-800"
        >
          Finish Section
        </button>
      </div>
    </header>
  );
}
