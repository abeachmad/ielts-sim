import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import catalog from '@/data/tests-catalog.json';
import { gradeObjective, ObjectiveQuestion } from '@/lib/grading/objectiveGrader';
import { roundToHalf } from '@/lib/grading/bandConversion';
import { buildIELTSExaminerPrompt } from '@/lib/grading/aiExaminerPrompt';
import { writingHeuristic, speakingHeuristic } from '@/lib/grading/heuristicScorer';
import type { ModuleResult, TestCatalogItem } from '@/types/ielts';

interface GradePayload {
  activeTestId: string;
  listeningAnswers: Record<number, string>;
  readingAnswers: Record<number, string>;
  writingEssays: { task1: string; task2: string };
  speakingTranscripts: Record<string, string>;
}

type RawQuestion = {
  question_order: number;
  answer?: string | string[];
  accepted_answers?: Array<string | { text: string }>;
};

function flattenAnswerKey(raw: unknown): ObjectiveQuestion[] {
  if (!raw || typeof raw !== 'object') return [];
  const root = raw as { sections?: unknown[]; passages?: unknown[] };
  const containers = root.sections ?? root.passages ?? [];
  const questions: ObjectiveQuestion[] = [];

  containers.forEach((container) => {
    if (!container || typeof container !== 'object') return;
    const item = container as {
      question_groups?: Array<{ questions: RawQuestion[] }>;
      groups?: Array<{ questions: RawQuestion[] }>;
    };
    const groups = item.question_groups ?? item.groups ?? [];
    groups.forEach((group) => {
      group.questions.forEach((question) => {
        const accepted = question.accepted_answers?.map((answer) =>
          typeof answer === 'string' ? answer : answer.text,
        );
        const correctAnswer = accepted?.length
          ? accepted
          : question.answer ?? '';
        questions.push({
          questionNumber: question.question_order,
          correctAnswer,
        });
      });
    });
  });

  return questions;
}

async function callExaminer(payload: GradePayload): Promise<Record<string, unknown> | null> {
  const prompt = buildIELTSExaminerPrompt(payload);

  if (process.env.OPENAI_API_KEY) {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL ?? 'gpt-4o-mini',
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    if (response.ok) {
      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;
      if (typeof content === 'string') return JSON.parse(content);
    }
  }

  if (process.env.GEMINI_API_KEY) {
    const model = process.env.GEMINI_MODEL ?? 'gemini-1.5-flash';
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      },
    );
    if (response.ok) {
      const data = await response.json();
      const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof content === 'string') return JSON.parse(content);
    }
  }

  return null;
}

export async function POST(request: NextRequest) {
  const payload = await request.json() as GradePayload;
  const test = (catalog as TestCatalogItem[]).find((item) => item.id === payload.activeTestId);

  let listening: ModuleResult = { bandScore: 0, rawScore: 0, questionBreakdown: [] };
  let reading: ModuleResult = { bandScore: 0, rawScore: 0, questionBreakdown: [] };

  if (test) {
    const testDirectory = path.join(process.cwd(), test.dataPath);
    const files = fs.readdirSync(testDirectory).filter((file) => file.endsWith('.json'));

    const listeningFile = files.find((file) => file.includes('manifest') && !file.includes('tts-config'));
    if (listeningFile) {
      const raw = JSON.parse(fs.readFileSync(path.join(testDirectory, listeningFile), 'utf8'));
      const questions = flattenAnswerKey(raw);
      listening = gradeObjective('listening', payload.listeningAnswers, questions);
    }

    const readingFile = files.find((file) => file.includes('reading') || file === '01-ielts-practice-test.json');
    if (readingFile) {
      const raw = JSON.parse(fs.readFileSync(path.join(testDirectory, readingFile), 'utf8'));
      const questions = flattenAnswerKey(raw);
      reading = gradeObjective('reading', payload.readingAnswers, questions);
    }
  }

  let writingBand = 0;
  let speakingBand = 0;
  let writingCriteria: Record<string, number> = {};
  let speakingCriteria: Record<string, number> = {};
  let feedback = 'Heuristic Local Score (Add API Key for Full AI Examiner)';

  const ai = await callExaminer(payload).catch(() => null);
  if (ai) {
    const task1 = ai.writingTask1 as Record<string, number> | undefined;
    const task2 = ai.writingTask2 as Record<string, number> | undefined;
    const speaking = ai.speaking as Record<string, number> | undefined;

    const task1Values = task1 ? Object.values(task1) : [];
    const task2Values = task2 ? Object.values(task2) : [];
    const task1Band = task1Values.length
      ? roundToHalf(task1Values.reduce((sum, value) => sum + value, 0) / task1Values.length)
      : 0;
    const task2Band = task2Values.length
      ? roundToHalf(task2Values.reduce((sum, value) => sum + value, 0) / task2Values.length)
      : 0;

    writingBand = roundToHalf((task1Band + task2Band * 2) / 3);
    speakingBand = typeof ai.speakingBand === 'number'
      ? ai.speakingBand
      : speaking
        ? roundToHalf(Object.values(speaking).reduce((sum, value) => sum + value, 0) / Object.values(speaking).length)
        : 0;
    writingCriteria = {
      ...(task1 ?? {}),
      ...(task2 ?? {}),
    };
    speakingCriteria = speaking ?? {};
    feedback = typeof ai.feedback === 'string'
      ? ai.feedback
      : 'Official-style AI examiner assessment';
  } else {
    const writing = writingHeuristic(payload.writingEssays.task1, payload.writingEssays.task2);
    const speaking = speakingHeuristic(payload.speakingTranscripts);
    writingBand = writing.writingBand;
    writingCriteria = {
      'Task 1 band': writing.task1Band,
      'Task 2 band': writing.task2Band,
      'Lexical Resource': writing.writingBand,
      'Grammatical Range & Accuracy': writing.writingBand,
    };
    speakingBand = speaking.speakingBand;
    speakingCriteria = speaking.criteriaScores;
  }

  const skillBands = [listening.bandScore, reading.bandScore, writingBand, speakingBand].filter((value) => value > 0);
  const overallBand = skillBands.length
    ? roundToHalf(skillBands.reduce((sum, value) => sum + value, 0) / skillBands.length)
    : 0;

  return NextResponse.json({
    listening,
    reading,
    writing: {
      bandScore: writingBand,
      criteriaScores: writingCriteria,
      feedback,
    },
    speaking: {
      bandScore: speakingBand,
      criteriaScores: speakingCriteria,
      feedback,
    },
    overallBand,
    feedback,
  });
}
