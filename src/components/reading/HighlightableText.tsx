'use client';

import { useMemo, useState } from 'react';
import type { TextHighlight } from '@/types/ielts';
import { useExamStore } from '@/store/useExamStore';
import { mergeParagraphHighlights } from '@/lib/utils/textHighlight';

interface HighlightableTextProps {
  passageNumber: 1 | 2 | 3;
  paragraphId: string;
  label?: string;
  text: string;
}

export default function HighlightableText({
  passageNumber,
  paragraphId,
  label,
  text,
}: HighlightableTextProps) {
  const { highlights, addHighlight, removeHighlights } = useExamStore();
  const [menu, setMenu] = useState<{ x: number; y: number; start: number; end: number } | null>(null);

  const paragraphHighlights = useMemo(
    () => highlights.filter((highlight) => highlight.paragraphId === paragraphId),
    [highlights, paragraphId],
  );

  const handleMouseUp = (event: React.MouseEvent<HTMLParagraphElement>) => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !selection.toString().trim()) {
      setMenu(null);
      return;
    }

    const range = selection.getRangeAt(0);
    if (!event.currentTarget.contains(range.commonAncestorContainer)) {
      setMenu(null);
      return;
    }

    const beforeRange = document.createRange();
    beforeRange.selectNodeContents(event.currentTarget);
    beforeRange.setEnd(range.startContainer, range.startOffset);
    const startOffset = beforeRange.toString().length;

    const endRange = document.createRange();
    endRange.selectNodeContents(event.currentTarget);
    endRange.setEnd(range.endContainer, range.endOffset);
    const endOffset = endRange.toString().length;

    const rect = range.getBoundingClientRect();
    setMenu({
      x: rect.left + rect.width / 2,
      y: rect.top,
      start: startOffset,
      end: endOffset,
    });
  };

  const highlightSelection = () => {
    if (!menu) return;
    addHighlight({
      id: `${paragraphId}-${menu.start}-${menu.end}`,
      passageNumber,
      paragraphId,
      startOffset: menu.start,
      endOffset: menu.end,
    });
    window.getSelection()?.removeAllRanges();
    setMenu(null);
  };

  const segments = mergeParagraphHighlights(text, paragraphHighlights);

  return (
    <p
      id={`paragraph-${paragraphId}`}
      onMouseUp={handleMouseUp}
      className="relative mb-5 cursor-text text-[0.95em] leading-relaxed"
    >
      {label && <span className="mr-2 font-bold">({label})</span>}
      {segments.map((segment, index) => segment.highlighted ? (
        <mark key={index} className="bg-yellow-300 px-0.5 text-black">{segment.text}</mark>
      ) : (
        <span key={index}>{segment.text}</span>
      ))}

      {menu && (
        <span
          className="fixed z-50 flex -translate-x-1/2 -translate-y-full border border-gray-500 bg-white text-xs shadow-none"
          style={{ left: menu.x, top: menu.y - 6 }}
        >
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={highlightSelection}
            className="px-3 py-2 font-semibold hover:bg-yellow-100"
          >
            Highlight
          </button>
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              removeHighlights(paragraphId);
              window.getSelection()?.removeAllRanges();
              setMenu(null);
            }}
            className="border-l border-gray-400 px-3 py-2 font-semibold hover:bg-gray-100"
          >
            Clear
          </button>
        </span>
      )}
    </p>
  );
}
