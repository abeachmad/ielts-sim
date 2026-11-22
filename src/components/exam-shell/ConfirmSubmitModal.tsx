'use client';

interface ConfirmSubmitModalProps {
  open: boolean;
  title?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ConfirmSubmitModal({
  open,
  title = 'Finish this section?',
  onCancel,
  onConfirm,
}: ConfirmSubmitModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4" role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="submit-dialog-title"
        className="w-full max-w-md rounded-sm border border-gray-400 bg-white text-gray-900"
      >
        <div className="border-b border-gray-300 px-5 py-4">
          <h2 id="submit-dialog-title" className="text-lg font-semibold">
            {title}
          </h2>
        </div>
        <div className="px-5 py-5 text-sm leading-relaxed">
          Answers for this section will be saved. You will not be able to continue this timed module after submitting.
        </div>
        <div className="flex justify-end gap-2 border-t border-gray-300 px-5 py-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-sm border border-gray-500 px-4 py-2 text-sm font-semibold hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-sm border border-blue-800 bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Submit
          </button>
        </div>
      </div>
    </div>
  );
}
