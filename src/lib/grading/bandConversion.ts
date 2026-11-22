export type ObjectiveSkill = 'listening' | 'reading';

export function roundToHalf(value: number): number {
  return Math.round(value * 2) / 2;
}

export function listeningBand(rawScore: number): number {
  if (rawScore >= 39) return 9;
  if (rawScore >= 37) return 8.5;
  if (rawScore >= 35) return 8;
  if (rawScore >= 32) return 7.5;
  if (rawScore >= 30) return 7;
  if (rawScore >= 26) return 6.5;
  if (rawScore >= 23) return 6;
  if (rawScore >= 18) return 5.5;
  if (rawScore >= 16) return 5;
  if (rawScore >= 13) return 4.5;
  if (rawScore >= 10) return 4;
  return 3.5;
}

export function readingBand(rawScore: number): number {
  if (rawScore >= 39) return 9;
  if (rawScore >= 37) return 8.5;
  if (rawScore >= 35) return 8;
  if (rawScore >= 33) return 7.5;
  if (rawScore >= 30) return 7;
  if (rawScore >= 27) return 6.5;
  if (rawScore >= 23) return 6;
  if (rawScore >= 19) return 5.5;
  if (rawScore >= 15) return 5;
  if (rawScore >= 13) return 4.5;
  if (rawScore >= 10) return 4;
  return 3.5;
}

export function objectiveBand(skill: ObjectiveSkill, rawScore: number): number {
  return skill === 'listening' ? listeningBand(rawScore) : readingBand(rawScore);
}
