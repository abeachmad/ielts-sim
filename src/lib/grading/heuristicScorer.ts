import { roundToHalf } from './bandConversion';

function textMetrics(text: string) {
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/) : [];
  const lowerWords = words.map((word) => word.toLowerCase().replace(/[^a-z]/g, '')).filter(Boolean);
  const unique = new Set(lowerWords);
  const sentences = trimmed
    ? trimmed.split(/[.!?]+/).map((sentence) => sentence.trim()).filter(Boolean)
    : [];
  const lexicalDiversity = lowerWords.length ? unique.size / lowerWords.length : 0;
  return { words: words.length, lexicalDiversity, sentences: sentences.length };
}

export function writingHeuristic(task1: string, task2: string) {
  const scoreTask = (text: string, minimumWords: number) => {
    const metrics = textMetrics(text);
    let band = 4;
    if (metrics.words >= minimumWords) band += 2;
    else if (metrics.words >= minimumWords * 0.7) band += 1;
    else if (metrics.words >= minimumWords * 0.4) band += 0.5;
    if (metrics.lexicalDiversity >= 0.55) band += 1;
    else if (metrics.lexicalDiversity >= 0.4) band += 0.5;
    if (metrics.sentences >= 5) band += 0.5;
    return Math.min(9, roundToHalf(band));
  };

  const task1Band = scoreTask(task1, 150);
  const task2Band = scoreTask(task2, 250);
  const writingBand = roundToHalf((task1Band + task2Band * 2) / 3);

  return {
    task1Band,
    task2Band,
    writingBand,
  };
}

export function speakingHeuristic(transcripts: Record<string, string>) {
  const text = Object.entries(transcripts)
    .filter(([key]) => key !== 'scratchpad')
    .map(([, value]) => value)
    .join(' ');
  const metrics = textMetrics(text);
  let band = 4;
  if (metrics.words >= 180) band += 2;
  else if (metrics.words >= 100) band += 1.5;
  else if (metrics.words >= 50) band += 1;
  if (metrics.lexicalDiversity >= 0.55) band += 1;
  else if (metrics.lexicalDiversity >= 0.4) band += 0.5;
  if (metrics.sentences >= 8) band += 1;
  else if (metrics.sentences >= 4) band += 0.5;

  const speakingBand = Math.min(9, roundToHalf(band));
  return {
    speakingBand,
    criteriaScores: {
      'Fluency & Coherence': speakingBand,
      'Lexical Resource': Math.min(9, roundToHalf(speakingBand - 0.5)),
      'Grammatical Range & Accuracy': Math.min(9, roundToHalf(speakingBand - 0.5)),
      Pronunciation: speakingBand,
    },
  };
}
