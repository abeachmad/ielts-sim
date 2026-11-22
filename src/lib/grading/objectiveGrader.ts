import type { ModuleResult } from '@/types/ielts';
import { objectiveBand, ObjectiveSkill } from './bandConversion';

export interface ObjectiveQuestion {
  questionNumber: number;
  correctAnswer: string | string[];
}

const spellingEquivalences: Record<string, string> = {
  colour: 'color',
  color: 'color',
  centre: 'center',
  center: 'center',
  programme: 'program',
  program: 'program',
  cancelled: 'canceled',
  canceled: 'canceled',
  travelling: 'traveling',
  traveling: 'traveling',
  recognise: 'recognize',
  recognize: 'recognize',
  realise: 'realize',
  realize: 'realize',
  behaviour: 'behavior',
  behavior: 'behavior',
};

export function normalizeAnswer(answer: string): string {
  let normalized = answer
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/\.$/, '')
    .replace(/^£/, '');

  normalized = normalized
    .split(' ')
    .map((word) => spellingEquivalences[word] ?? word)
    .join(' ');

  return normalized;
}

export function answersMatch(candidate: string, answerKey: string | string[]): boolean {
  const candidateNormalized = normalizeAnswer(candidate);

  const keys = Array.isArray(answerKey) ? answerKey : [answerKey];
  return keys.some((key) => {
    const variants = key.split('/').map((variant) => variant.trim()).filter(Boolean);
    return variants.some((variant) => normalizeAnswer(variant) === candidateNormalized);
  });
}

export function gradeObjective(
  skill: ObjectiveSkill,
  answers: Record<number, string>,
  questions: ObjectiveQuestion[],
): ModuleResult {
  let rawScore = 0;
  const questionBreakdown = questions.map((question) => {
    const userAnswer = answers[question.questionNumber] ?? '';
    const correctAnswer = Array.isArray(question.correctAnswer)
      ? question.correctAnswer.join(' / ')
      : question.correctAnswer;
    const isCorrect = answersMatch(userAnswer, question.correctAnswer);
    if (isCorrect) rawScore += 1;

    return {
      questionNumber: question.questionNumber,
      userAnswer,
      correctAnswer,
      isCorrect,
    };
  });

  return {
    bandScore: objectiveBand(skill, rawScore),
    rawScore,
    questionBreakdown,
  };
}
