'use client';

import { useEffect, useMemo, useState } from 'react';

interface AudioPreflightProps {
  assetBaseUrl: string;
  sectionCount: number;
  onReady: (availableSectionUrls: string[]) => void;
}

export default function AudioPreflight({
  assetBaseUrl,
  sectionCount,
  onReady,
}: AudioPreflightProps) {
  const urls = useMemo(
    () => Array.from({ length: sectionCount }, (_, index) =>
      `${assetBaseUrl}/section-${index + 1}.mp3`,
    ),
    [assetBaseUrl, sectionCount],
  );
  const [progress, setProgress] = useState(0);
  const [availableUrls, setAvailableUrls] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const preload = async () => {
      setLoading(true);
      setProgress(0);
      const found: string[] = [];

      for (let index = 0; index < urls.length; index += 1) {
        try {
          const response = await fetch(urls[index], { cache: 'force-cache' });
          if (response.ok) found.push(urls[index]);
        } catch {
          // An unavailable section is skipped without blocking the remaining sections.
        }

        if (!cancelled) {
          setProgress(Math.round(((index + 1) / urls.length) * 100));
        }
      }

      if (!cancelled) {
        setAvailableUrls(found);
        setLoading(false);
      }
    };

    void preload();
    return () => {
      cancelled = true;
    };
  }, [urls]);

  const testSound = () => {
    const context = new AudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = 440;
    gain.gain.value = 0.08;
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.25);
    oscillator.onended = () => void context.close();
  };

  return (
    <div className="mx-auto max-w-2xl border border-gray-300 bg-white">
      <div className="border-b border-gray-300 px-6 py-5">
        <h1 className="text-xl font-bold">Listening Audio Preflight</h1>
        <p className="mt-2 text-sm text-gray-600">
          Check your sound, then start when all available audio sections have loaded.
        </p>
      </div>

      <div className="px-6 py-6">
        <div className="mb-2 flex justify-between text-sm">
          <span>Audio buffer</span>
          <span className="tabular-nums">{progress}%</span>
        </div>
        <div className="h-3 border border-gray-400 bg-gray-100">
          <div
            className="h-full bg-blue-700 transition-none"
            style={{ width: `${progress}%` }}
            aria-label={`Audio loading ${progress}%`}
          />
        </div>

        <button
          type="button"
          onClick={testSound}
          className="mt-5 h-10 rounded-sm border border-gray-500 px-4 text-sm font-semibold"
        >
          Test Sound
        </button>

        <button
          type="button"
          disabled={loading || availableUrls.length === 0}
          onClick={() => onReady(availableUrls)}
          className="mt-5 ml-3 h-10 rounded-sm border border-blue-800 bg-blue-800 px-5 text-sm font-semibold text-white disabled:border-gray-400 disabled:bg-gray-300 disabled:text-gray-600"
        >
          Start Listening Test
        </button>

        {progress === 100 && availableUrls.length < sectionCount && (
          <p className="mt-4 text-sm text-amber-800">
            {availableUrls.length} of {sectionCount} audio sections were available. The test will continue with the loaded sections.
          </p>
        )}
      </div>

      {urls.map((url) => (
        <audio key={url} src={url} preload="auto" className="hidden" />
      ))}
    </div>
  );
}
