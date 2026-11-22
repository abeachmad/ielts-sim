'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Mic, Volume2 } from 'lucide-react';
import catalogData from '@/data/tests-catalog.json';
import type { SkillModule, TestCatalogItem } from '@/types/ielts';
import { useExamStore } from '@/store/useExamStore';

const catalog = catalogData as TestCatalogItem[];

export default function LobbyPage() {
  const router = useRouter();
  const { candidateName, candidateId, setCandidate, startTest, startModule } = useExamStore();
  const [tab, setTab] = useState<'official-mock' | 'practice-drill'>('official-mock');
  const [selectedTestId, setSelectedTestId] = useState<string | null>(catalog[0]?.id ?? null);
  const [selectedBand, setSelectedBand] = useState<string>('all');
  const [nameInput, setNameInput] = useState(candidateName);
  const [idInput, setIdInput] = useState(candidateId);
  const [audioReady, setAudioReady] = useState(false);
  const [micReady, setMicReady] = useState(false);

  const visibleTests = useMemo(() => catalog.filter((test) => {
    if (test.category !== tab) return false;
    return tab !== 'practice-drill' || selectedBand === 'all' || test.targetBand === selectedBand;
  }), [tab, selectedBand]);

  const selectedTest = catalog.find((test) => test.id === selectedTestId) ?? null;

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
    setAudioReady(true);
  };

  const checkMicrophone = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      setMicReady(true);
    } catch {
      setMicReady(false);
    }
  };

  const beginTest = () => {
    if (!selectedTest || !nameInput.trim()) return;

    setCandidate(nameInput.trim(), idInput.trim());
    const mode = tab === 'official-mock' ? 'full-mock' : 'single-drill';
    startTest(selectedTest.id, mode);

    const firstModule = (selectedTest.availableSkills[0] ?? 'listening') as SkillModule;
    const duration = firstModule === 'reading' || firstModule === 'writing'
      ? 3_600_000
      : firstModule === 'speaking'
        ? 900_000
        : 1_800_000;

    if (firstModule !== 'listening') {
      startModule(firstModule, duration);
    }
    router.push(`/test/${firstModule}`);
  };

  return (
    <main className="min-h-screen bg-gray-100 text-gray-900">
      <div className="border-b-2 border-blue-800 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-6">
          <div className="border-l-4 border-blue-800 pl-3">
            <h1 className="text-lg font-bold">IELTS CD Practice</h1>
            <p className="text-xs text-gray-600">Computer-delivered test environment</p>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-6 px-6 py-8 lg:grid-cols-[1fr_280px]">
        <section className="border border-gray-300 bg-white">
          <div className="grid grid-cols-2 border-b border-gray-300">
            <button
              type="button"
              onClick={() => { setTab('official-mock'); setSelectedBand('all'); setSelectedTestId(catalog.find((test) => test.category === 'official-mock')?.id ?? null); }}
              className={`h-12 text-sm font-semibold ${tab === 'official-mock' ? 'border-b-2 border-blue-800 bg-blue-50 text-blue-900' : 'text-gray-600'}`}
            >
              Full Official Mocks
            </button>
            <button
              type="button"
              onClick={() => { setTab('practice-drill'); setSelectedBand('all'); setSelectedTestId(catalog.find((test) => test.category === 'practice-drill')?.id ?? null); }}
              className={`h-12 text-sm font-semibold ${tab === 'practice-drill' ? 'border-b-2 border-blue-800 bg-blue-50 text-blue-900' : 'text-gray-600'}`}
            >
              Band-Targeted Practice Drills
            </button>
          </div>

          {tab === 'practice-drill' && (
            <div className="flex gap-2 border-b border-gray-300 px-5 py-3">
              {['all', '7.0', '8.0', '9.0'].map((band) => (
                <button
                  key={band}
                  type="button"
                  onClick={() => setSelectedBand(band)}
                  className={`rounded-sm border px-3 py-1 text-sm ${selectedBand === band ? 'border-blue-800 bg-blue-800 text-white' : 'border-gray-400 bg-white'}`}
                >
                  {band === 'all' ? 'All bands' : `Band ${band}`}
                </button>
              ))}
            </div>
          )}

          <div className="divide-y divide-gray-200">
            {visibleTests.map((test) => (
              <button
                key={test.id}
                type="button"
                onClick={() => setSelectedTestId(test.id)}
                className={`flex w-full items-center justify-between px-5 py-4 text-left ${selectedTestId === test.id ? 'bg-blue-50' : 'hover:bg-gray-50'}`}
              >
                <div>
                  <div className="font-semibold">{test.title}</div>
                  <div className="mt-1 text-xs text-gray-600">
                    {test.availableSkills.join(' · ').replace(/\b\w/g, (letter) => letter.toUpperCase())}
                    {test.targetBand ? ` · Band ${test.targetBand}` : ' · Full Academic Simulation'}
                  </div>
                </div>
                {selectedTestId === test.id && <CheckCircle2 className="h-5 w-5 text-blue-800" />}
              </button>
            ))}
            {visibleTests.length === 0 && (
              <div className="px-5 py-8 text-sm text-gray-600">No practice drills are available for this band.</div>
            )}
          </div>
        </section>

        <aside className="space-y-4">
          <section className="border border-gray-300 bg-white p-4">
            <h2 className="text-sm font-bold">Candidate details</h2>
            <label className="mt-3 block text-xs font-semibold text-gray-700" htmlFor="candidate-name">Candidate name</label>
            <input id="candidate-name" value={nameInput} onChange={(event) => setNameInput(event.target.value)} className="mt-1 h-9 w-full rounded-sm border border-gray-400 px-2 text-sm" />
            <label className="mt-3 block text-xs font-semibold text-gray-700" htmlFor="candidate-id">Candidate ID (optional)</label>
            <input id="candidate-id" value={idInput} onChange={(event) => setIdInput(event.target.value)} className="mt-1 h-9 w-full rounded-sm border border-gray-400 px-2 text-sm" />
          </section>

          <section className="border border-gray-300 bg-white p-4">
            <h2 className="text-sm font-bold">System check</h2>
            <button type="button" onClick={testSound} className="mt-3 flex h-9 w-full items-center gap-2 rounded-sm border border-gray-400 px-3 text-sm">
              <Volume2 className="h-4 w-4" /> Test audio
              {audioReady && <CheckCircle2 className="ml-auto h-4 w-4 text-green-700" />}
            </button>
            <button type="button" onClick={checkMicrophone} className="mt-2 flex h-9 w-full items-center gap-2 rounded-sm border border-gray-400 px-3 text-sm">
              <Mic className="h-4 w-4" /> Microphone
              {micReady && <CheckCircle2 className="ml-auto h-4 w-4 text-green-700" />}
            </button>
          </section>

          <button
            type="button"
            disabled={!selectedTest || !nameInput.trim()}
            onClick={beginTest}
            className="h-11 w-full rounded-sm border border-blue-800 bg-blue-800 px-4 text-sm font-bold text-white disabled:border-gray-400 disabled:bg-gray-300 disabled:text-gray-600"
          >
            Start Test
          </button>
        </aside>
      </div>
    </main>
  );
}
