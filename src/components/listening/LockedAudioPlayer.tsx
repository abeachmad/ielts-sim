'use client';

import { useEffect, useRef, useState } from 'react';
import { useExamStore } from '@/store/useExamStore';

interface ListeningSectionTab {
  sectionNumber: number;
  title: string;
  audioUrl: string;
}

interface LockedAudioPlayerProps {
  sections: ListeningSectionTab[];
  activeSection: number;
  onSectionChange: (sectionNumber: number) => void;
  onAudioFinished: () => void;
}

export default function LockedAudioPlayer({
  sections,
  activeSection,
  onSectionChange,
  onAudioFinished,
}: LockedAudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const { audioVolume, setAudioVolume } = useExamStore();
  const [playing, setPlaying] = useState(false);

  const active = sections.find((section) => section.sectionNumber === activeSection) ?? sections[0];

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = audioVolume;
    audio.load();
    setPlaying(false);
    void audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }, [active?.audioUrl]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = audioVolume;
  }, [audioVolume]);

  if (!active) return null;

  const handleEnded = () => {
    setPlaying(false);
    const currentIndex = sections.findIndex((section) => section.sectionNumber === activeSection);
    const next = sections[currentIndex + 1];
    if (next) {
      onSectionChange(next.sectionNumber);
    } else {
      onAudioFinished();
    }
  };

  return (
    <div className="border-b border-gray-300 bg-gray-100">
      <div className="flex h-12 items-center justify-between px-4">
        <div className="text-sm font-bold">
          Section {active.sectionNumber} of {sections.length}
          <span className="ml-2 font-normal text-gray-600">{active.title}</span>
        </div>

        <div className="flex items-center gap-3">
          <span className="flex items-center gap-2 text-xs font-semibold">
            <span
              className={`h-2 w-2 rounded-full ${playing ? 'animate-pulse bg-green-700' : 'bg-gray-400'}`}
              aria-hidden="true"
            />
            {playing ? 'Audio playing' : 'Audio paused'}
          </span>
          <label className="flex items-center gap-2 text-xs">
            Volume
            <input
              type="range"
              min="0"
              max="100"
              value={Math.round(audioVolume * 100)}
              onChange={(event) => setAudioVolume(Number(event.target.value) / 100)}
              className="w-28"
              aria-label="Volume"
            />
            <span className="w-8 tabular-nums">{Math.round(audioVolume * 100)}%</span>
          </label>
        </div>
      </div>

      <div className="flex border-t border-gray-300">
        {sections.map((section) => (
          <button
            key={section.sectionNumber}
            type="button"
            onClick={() => onSectionChange(section.sectionNumber)}
            className={`h-10 border-r border-gray-300 px-4 text-sm ${
              activeSection === section.sectionNumber
                ? 'border-b-2 border-b-blue-800 bg-white font-bold text-blue-900'
                : 'bg-gray-100 text-gray-700'
            }`}
          >
            Section {section.sectionNumber}
          </button>
        ))}
      </div>

      <audio
        ref={audioRef}
        src={active.audioUrl}
        preload="auto"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={handleEnded}
        className="hidden"
      />
    </div>
  );
}
