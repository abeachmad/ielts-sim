import type { TextHighlight } from '@/types/ielts';

export interface HighlightSegment {
  text: string;
  highlighted: boolean;
}

export function mergeParagraphHighlights(
  text: string,
  highlights: TextHighlight[],
): HighlightSegment[] {
  const boundaries = new Set<number>([0, text.length]);

  highlights.forEach((highlight) => {
    const start = Math.max(0, Math.min(text.length, highlight.startOffset));
    const end = Math.max(start, Math.min(text.length, highlight.endOffset));
    boundaries.add(start);
    boundaries.add(end);
  });

  const sorted = [...boundaries].sort((a, b) => a - b);
  const segments: HighlightSegment[] = [];

  for (let index = 0; index < sorted.length - 1; index += 1) {
    const start = sorted[index];
    const end = sorted[index + 1];
    if (start === end) continue;

    const highlighted = highlights.some((highlight) =>
      start >= highlight.startOffset && end <= highlight.endOffset,
    );

    segments.push({ text: text.slice(start, end), highlighted });
  }

  return segments;
}
