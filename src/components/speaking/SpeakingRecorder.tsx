'use client';

import { useEffect, useRef, useState } from 'react';
import { useExamStore } from '@/store/useExamStore';

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

export default function SpeakingRecorder() {
  const { speakingTranscripts, setSpeakingTranscript } = useExamStore();
  const [part, setPart] = useState<1 | 2 | 3>(1);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [recording, setRecording] = useState(false);
  const [level, setLevel] = useState(0);
  const [prepRemaining, setPrepRemaining] = useState(60);
  const [speakRemaining, setSpeakRemaining] = useState(120);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const animationRef = useRef<number | null>(null);

  const part1Questions = [
    'What is your full name?',
    'Where do you live?',
    'Do you prefer travelling alone or with other people? Why?',
    'How often do you use public transport?',
  ];
  const part2 = {
    topic: 'Describe a place you have visited that you would like to go back to.',
    bullets: [
      'where the place is',
      'what you did there',
      'how you felt about the place',
      'and explain why you would like to return',
    ],
  };
  const part3Questions = [
    'Why do some people enjoy revisiting places?',
    'How might tourism affect local communities?',
    'Do you think virtual travel could replace real travel in the future?',
  ];

  const prepareStream = async () => {
    if (streamRef.current) return streamRef.current;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    streamRef.current = stream;

    const AudioContextClass = window.AudioContext;
    const context = new AudioContextClass();
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);

    const updateLevel = () => {
      analyser.getByteFrequencyData(data);
      const average = data.reduce((sum, value) => sum + value, 0) / data.length;
      setLevel(Math.min(100, Math.round((average / 128) * 100)));
      animationRef.current = window.requestAnimationFrame(updateLevel);
    };
    updateLevel();

    return stream;
  };

  const startRecording = async (key: string) => {
    if (recording) return;
    const stream = await prepareStream();
    const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
    const recorder = mimeType
      ? new MediaRecorder(stream, { mimeType })
      : new MediaRecorder(stream);
    chunksRef.current = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunksRef.current.push(event.data);
    };
    recorder.start(250);
    recorderRef.current = recorder;
    setRecording(true);

    const browserWindow = window as typeof window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const Recognition = browserWindow.SpeechRecognition ?? browserWindow.webkitSpeechRecognition;
    if (Recognition) {
      const recognition = new Recognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-GB';
      recognition.onresult = (event) => {
        const text = Array.from({ length: event.results.length }, (_, index) =>
          event.results[index][0]?.transcript ?? '',
        ).join(' ');
        if (text.trim()) setSpeakingTranscript(key, text.trim());
      };
      recognition.onerror = () => undefined;
      recognitionRef.current = recognition;
      try { recognition.start(); } catch { /* The fallback transcript remains available. */ }
    }
  };

  const stopRecording = () => {
    recorderRef.current?.stop();
    recorderRef.current = null;
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setRecording(false);
  };

  useEffect(() => {
    if (part !== 2) return;
    const prepEnd = Date.now() + 60_000;

    const prepInterval = window.setInterval(() => {
      const remaining = Math.max(0, prepEnd - Date.now());
      setPrepRemaining(Math.ceil(remaining / 1000));

      if (remaining <= 0) {
        window.clearInterval(prepInterval);
        const context = new AudioContext();
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.frequency.value = 440;
        gain.gain.value = 0.12;
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start();
        oscillator.stop(context.currentTime + 0.4);
        oscillator.onended = () => void context.close();

        void startRecording('part-2');
        const speakEnd = Date.now() + 120_000;
        const speakInterval = window.setInterval(() => {
          const speakRemainingMs = Math.max(0, speakEnd - Date.now());
          setSpeakRemaining(Math.ceil(speakRemainingMs / 1000));
          if (speakRemainingMs <= 0) {
            window.clearInterval(speakInterval);
            stopRecording();
          }
        }, 250);
      }
    }, 250);

    return () => window.clearInterval(prepInterval);
  }, [part]);

  useEffect(() => () => {
    recorderRef.current?.stop();
    recognitionRef.current?.stop();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    if (animationRef.current !== null) window.cancelAnimationFrame(animationRef.current);
  }, []);

  const questionText = part === 1
    ? part1Questions[questionIndex]
    : part === 3
      ? part3Questions[questionIndex]
      : part2.topic;
  const answerKey = `part-${part}-question-${questionIndex}`;

  const nextQuestion = () => {
    if (recording) stopRecording();
    const list = part === 1 ? part1Questions : part3Questions;
    if (questionIndex < list.length - 1) {
      setQuestionIndex((value) => value + 1);
    } else if (part === 1) {
      setPart(2);
      setQuestionIndex(0);
    } else {
      setPart(3);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-6 py-6">
      <div className="mb-4 flex border-b border-gray-300">
        {[1, 2, 3].map((number) => (
          <button
            key={number}
            type="button"
            onClick={() => { setPart(number as 1 | 2 | 3); setQuestionIndex(0); }}
            className={`h-10 px-5 text-sm ${part === number ? 'border-b-2 border-blue-800 font-bold text-blue-900' : 'text-gray-600'}`}
          >
            Part {number}
          </button>
        ))}
      </div>

      {part === 2 ? (
        <div className="grid gap-px border border-gray-300 bg-gray-300 md:grid-cols-2">
          <section className="bg-white p-6">
            <div className="text-xs font-bold uppercase text-gray-600">Cue card</div>
            <h1 className="mt-3 text-xl font-bold">{part2.topic}</h1>
            <p className="mt-4 text-sm">You should say:</p>
            <ul className="mt-2 list-disc pl-5 text-sm leading-relaxed">
              {part2.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
            </ul>
            <div className="mt-6 border border-gray-300 bg-gray-50 p-4 text-sm">
              {prepRemaining > 0
                ? `Preparation: ${String(Math.floor(prepRemaining / 60)).padStart(2, '0')}:${String(prepRemaining % 60).padStart(2, '0')}`
                : `Speaking: ${String(Math.floor(speakRemaining / 60)).padStart(2, '0')}:${String(speakRemaining % 60).padStart(2, '0')}`}
            </div>
          </section>
          <section className="bg-white p-6">
            <h2 className="text-sm font-bold">Digital scratchpad</h2>
            <textarea
              value={speakingTranscripts['scratchpad'] ?? ''}
              onChange={(event) => setSpeakingTranscript('scratchpad', event.target.value)}
              spellCheck={false}
              autoComplete="off"
              className="mt-3 h-48 w-full resize-none border border-gray-400 p-3 text-sm"
            />
            <TranscriptArea transcriptKey="part-2" />
          </section>
        </div>
      ) : (
        <div className="border border-gray-300 bg-white p-6">
          <div className="text-xs font-bold uppercase text-gray-600">Question {questionIndex + 1}</div>
          <h1 className="mt-3 text-xl font-bold">{questionText}</h1>

          <div className="mt-5 flex items-center gap-4">
            {!recording ? (
              <button type="button" onClick={() => void startRecording(answerKey)} className="h-10 border border-blue-800 bg-blue-800 px-5 text-sm font-bold text-white">
                Start Answer
              </button>
            ) : (
              <button type="button" onClick={stopRecording} className="h-10 border border-red-800 bg-red-800 px-5 text-sm font-bold text-white">
                Stop Answer
              </button>
            )}
            <div className="h-3 w-40 border border-gray-400 bg-gray-100">
              <div className="h-full bg-green-700 transition-none" style={{ width: `${level}%` }} />
            </div>
            <span className="w-10 text-sm tabular-nums">{level}%</span>
          </div>

          <div className="mt-5">
            <TranscriptArea transcriptKey={answerKey} />
          </div>

          <button type="button" onClick={nextQuestion} className="mt-5 h-10 border border-gray-500 px-4 text-sm font-semibold">
            {part === 1 && questionIndex === part1Questions.length - 1
              ? 'Continue to Part 2'
              : part === 3 && questionIndex === part3Questions.length - 1
                ? 'Finish Speaking'
                : 'Next Question'}
          </button>
        </div>
      )}

      {part === 2 && (
        <div className="mt-4 flex items-center gap-4">
          <div className="h-3 w-40 border border-gray-400 bg-gray-100"><div className="h-full bg-green-700" style={{ width: `${level}%` }} /></div>
          <span className="text-sm tabular-nums">Mic level: {level}%</span>
          {recording && <button type="button" onClick={stopRecording} className="h-9 border border-red-800 px-4 text-sm font-bold text-red-800">Stop Recording</button>}
        </div>
      )}
    </div>
  );

  function TranscriptArea({ transcriptKey }: { transcriptKey: string }) {
    return (
      <div>
        <label className="text-xs font-bold text-gray-700" htmlFor={`transcript-${transcriptKey}`}>
          Transcript / fallback field
        </label>
        <textarea
          id={`transcript-${transcriptKey}`}
          value={speakingTranscripts[transcriptKey] ?? ''}
          onChange={(event) => setSpeakingTranscript(transcriptKey, event.target.value)}
          spellCheck={false}
          autoComplete="off"
          placeholder="Live speech transcription appears here"
          className="mt-2 h-28 w-full resize-none border border-gray-400 p-3 text-sm"
        />
      </div>
    );
  }
}
