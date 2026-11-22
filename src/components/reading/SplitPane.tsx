'use client';

import { useRef, useState } from 'react';

interface SplitPaneProps {
  left: React.ReactNode;
  right: React.ReactNode;
}

export default function SplitPane({ left, right }: SplitPaneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [leftWidth, setLeftWidth] = useState(50);
  const [dragging, setDragging] = useState(false);

  const beginDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  };

  const drag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const percent = ((event.clientX - rect.left) / rect.width) * 100;
    setLeftWidth(Math.min(70, Math.max(30, percent)));
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setDragging(false);
  };

  return (
    <div ref={containerRef} className="flex h-[calc(100vh-112px)] min-h-[520px] border-t border-b border-gray-300">
      <section
        className="overflow-y-auto bg-white"
        style={{ width: `${leftWidth}%` }}
      >
        {left}
      </section>

      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize reading panes"
        tabIndex={0}
        onPointerDown={beginDrag}
        onPointerMove={drag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className="w-1 shrink-0 cursor-col-resize border-x border-gray-400 bg-gray-200"
      />

      <section
        className="overflow-y-auto bg-gray-50"
        style={{ width: `${100 - leftWidth}%` }}
      >
        {right}
      </section>
    </div>
  );
}
