import { useEffect, useMemo } from 'react';

export interface ExplanationItem {
  id: string;
  sourceLabel: string;
  text: string;
}

interface ExplanationModalProps {
  isOpen: boolean;
  onClose: () => void;
  questionText: string;
  items: ExplanationItem[];
}

export function ExplanationModal({
  isOpen,
  onClose,
  questionText,
  items,
}: ExplanationModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const groupedItems = useMemo(() => {
    const byText = new Map<string, { id: string; sources: string[]; text: string }>();
    for (const item of items) {
      const normalized = item.text.trim();
      if (!normalized) continue;
      const existing = byText.get(normalized);
      if (existing) {
        if (!existing.sources.includes(item.sourceLabel)) {
          existing.sources.push(item.sourceLabel);
        }
      } else {
        byText.set(normalized, {
          id: item.id,
          sources: [item.sourceLabel],
          text: normalized,
        });
      }
    }
    return Array.from(byText.values());
  }, [items]);

  if (!isOpen || groupedItems.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="explanation-modal-title"
    >
      <div
        className="w-full max-w-xl bg-[#f4f6f5] border-2 border-[#9eb0a7] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-[#e4ebe7] border-b border-[#b8c4be]">
          <div className="flex items-center gap-2.5">
            <span
              className="w-7 h-7 rounded-full bg-teal-700 text-white font-mono-num text-sm font-extrabold flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              ?
            </span>
            <h2 id="explanation-modal-title" className="text-base font-extrabold text-slate-950">
              شرح السؤال من الملف
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="w-8 h-8 rounded-lg border border-[#9eb0a7] bg-[#f4f6f5] text-slate-800 hover:bg-rose-600 hover:text-white hover:border-rose-600 flex items-center justify-center text-lg font-bold leading-none transition-colors cursor-pointer shrink-0"
          >
            ×
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
          <div className="rounded-xl bg-[#e8eeeb] border border-[#c3cfc9] px-4 py-3 text-xs sm:text-sm font-bold text-slate-900 leading-relaxed">
            {questionText}
          </div>

          <div className="space-y-3">
            {groupedItems.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl bg-[#eef3f0] border-2 border-teal-700/35 p-4 space-y-2"
              >
                <div className="text-[11px] font-bold text-teal-900">
                  {entry.sources.join(' · ')}
                </div>
                <p className="text-sm sm:text-[15px] font-medium text-slate-950 leading-loose">
                  {entry.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
