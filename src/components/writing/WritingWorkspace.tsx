'use client';

import { useState } from 'react';
import type { WritingTask } from '@/types/ielts';
import { useExamStore } from '@/store/useExamStore';

interface WritingWorkspaceProps {
  tasks: WritingTask[];
}

export default function WritingWorkspace({ tasks }: WritingWorkspaceProps) {
  const { writingEssays, setWritingEssay } = useExamStore();
  const [activeTask, setActiveTask] = useState<1 | 2>(1);
  const [zoomOpen, setZoomOpen] = useState(false);
  const task = tasks.find((item) => item.taskNumber === activeTask) ?? tasks[0];

  if (!task) return null;

  const essay = activeTask === 1 ? writingEssays.task1 : writingEssays.task2;
  const wordCount = essay.trim() === '' ? 0 : essay.trim().split(/\s+/).length;

  return (
    <div>
      <div className="flex border-b border-gray-300 bg-white">
        {tasks.map((item) => (
          <button
            key={item.taskNumber}
            type="button"
            onClick={() => setActiveTask(item.taskNumber)}
            className={`h-11 border-r border-gray-300 px-5 text-sm ${
              activeTask === item.taskNumber
                ? 'border-b-2 border-b-blue-800 font-bold text-blue-900'
                : 'text-gray-600'
            }`}
          >
            Task {item.taskNumber} (Suggested: {item.taskNumber === 1 ? '20' : '40'} mins)
          </button>
        ))}
      </div>

      <div className="grid h-[calc(100vh-156px)] min-h-[560px] grid-cols-1 gap-px bg-gray-300 md:grid-cols-2">
        <section className="overflow-y-auto bg-white p-6">
          <div className="text-xs font-semibold uppercase text-gray-600">{task.title}</div>
          <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed">{task.prompt}</p>

          {task.imageUrl && (
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              className="mt-5 block max-w-full border border-gray-400 bg-white p-2"
              aria-label="Open chart at larger size"
            >
              <img src={task.imageUrl} alt="Writing Task 1 figure" className="max-h-72 w-full object-contain" />
              <span className="mt-2 block text-xs font-semibold text-blue-800">View larger</span>
            </button>
          )}
        </section>

        <section className="flex min-h-0 flex-col bg-white p-4">
          <textarea
            value={essay}
            onChange={(event) => setWritingEssay(activeTask === 1 ? 'task1' : 'task2', event.target.value)}
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            placeholder="Write your response here"
            className="min-h-0 w-full flex-1 resize-none border border-gray-400 p-4 leading-relaxed"
            aria-label={`Writing Task ${activeTask} response`}
          />
          <div className="pt-2 text-sm text-gray-700">Words: {wordCount}</div>
        </section>
      </div>

      {zoomOpen && task.imageUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6" role="dialog" aria-modal="true">
          <div className="max-h-[90vh] max-w-5xl overflow-auto border border-white bg-white p-3">
            <div className="mb-2 flex justify-end">
              <button type="button" onClick={() => setZoomOpen(false)} className="border border-gray-500 px-3 py-1 text-sm">
                Close
              </button>
            </div>
            <img src={task.imageUrl} alt="Writing Task 1 figure enlarged" className="max-h-[78vh] max-w-full object-contain" />
          </div>
        </div>
      )}
    </div>
  );
}
