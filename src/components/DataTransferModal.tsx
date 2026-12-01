import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Check, Copy, Download, Upload, X } from 'lucide-react';
import type { OptionLetter } from '../types/question';
import {
  buildTransferPayload,
  formatDefaultStarredSnippet,
  parseTransferPayload,
} from '../utils/starredTransfer';

interface DataTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  starredIdList: string[];
  selectedAnswers: Record<string, OptionLetter>;
  validQuestionIds: Set<string>;
  onImportData: (starredIds: string[], selectedAnswers: Record<string, OptionLetter>) => void;
}

export function DataTransferModal({
  isOpen,
  onClose,
  starredIdList,
  selectedAnswers,
  validQuestionIds,
  onImportData,
}: DataTransferModalProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [pasteInput, setPasteInput] = useState('');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const codeAreaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  const codeSnippet = useMemo(
    () => formatDefaultStarredSnippet(starredIdList),
    [starredIdList]
  );

  const solvedCount = useMemo(() => Object.keys(selectedAnswers).length, [selectedAnswers]);

  if (!isOpen) return null;

  const handleCopyCode = async () => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(codeSnippet);
      } else if (codeAreaRef.current) {
        codeAreaRef.current.select();
        document.execCommand('copy');
      }
      setCopiedCode(true);
      setStatusMessage({
        type: 'success',
        text: 'تم نسخ قائمة الأسئلة المميزة. يمكنك إرسالها هنا لأضيفها لك داخل الكود أو لصقها في src/data/defaultStarred.ts على GitHub.',
      });
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      codeAreaRef.current?.select();
      setStatusMessage({
        type: 'success',
        text: 'تم تحديد الكود في الصندوق أدناه — اضغط نسخ (Ctrl+C) ثم أرسله هنا أو الصقه في GitHub.',
      });
    }
  };

  const handleDownloadBackup = () => {
    const payload = buildTransferPayload(starredIdList, selectedAnswers);
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'dental-bank-data.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setStatusMessage({
      type: 'success',
      text: 'تم تنزيل ملف البيانات بنجاح. يمكنك استيراده مباشرة في موقعك على الاستضافة.',
    });
  };

  const applyImportedText = (text: string) => {
    const parsed = parseTransferPayload(text, validQuestionIds);
    if (!parsed) {
      setStatusMessage({
        type: 'error',
        text: 'لم يتم العثور على بيانات صالحة للاستيراد. تأكد من اختيار ملف النسخة أو لصق الكود الصحيح.',
      });
      return;
    }

    onImportData(parsed.starredIds, parsed.selectedAnswers);
    const importedAnswersCount = Object.keys(parsed.selectedAnswers).length;
    setPasteInput('');
    setStatusMessage({
      type: 'success',
      text: `تم استيراد ${parsed.starredIds.length} سؤالاً مميزاً و${importedAnswersCount} إجابة محفوظة بنجاح.`,
    });
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      applyImportedText(text);
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'تعذّر قراءة الملف المحدد.',
      });
    } finally {
      event.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="transfer-modal-title"
    >
      <div
        className="w-full max-w-2xl bg-[#f4f6f5] border-2 border-[#9eb0a7] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-[#e4ebe7] border-b border-[#b8c4be]">
          <h2 id="transfer-modal-title" className="text-base sm:text-lg font-extrabold text-slate-950">
            نقل الأسئلة المميزة والبيانات إلى GitHub والاستضافة
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة نقل البيانات"
            className="w-8 h-8 rounded-lg border border-[#9eb0a7] bg-[#f4f6f5] text-slate-800 hover:bg-rose-600 hover:text-white hover:border-rose-600 flex items-center justify-center text-lg font-bold leading-none transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {statusMessage && (
            <div
              role="status"
              className={`rounded-xl border px-4 py-3 text-xs sm:text-sm font-semibold ${
                statusMessage.type === 'success'
                  ? 'border-emerald-600 bg-[#d8f1e2] text-emerald-950'
                  : 'border-rose-500 bg-[#fae5e5] text-rose-950'
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          <section className="rounded-xl border border-[#bec8c3] bg-[#ebf0ed] p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-slate-950">
                1. نسخ الأسئلة المميزة لتضمينها في الكود ({starredIdList.length})
              </h3>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 text-white text-xs font-bold hover:bg-teal-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>تم النسخ</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>نسخ للكود</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              انسخ هذا الكود وأرسله في المحادثة لأضيفه مباشرة في الملفات، أو الصقه في ملف{' '}
              <span dir="ltr" className="font-mono-num font-bold">src/data/defaultStarred.ts</span>
            </p>

            <textarea
              ref={codeAreaRef}
              readOnly
              dir="ltr"
              rows={4}
              value={codeSnippet}
              onClick={(e) => e.currentTarget.select()}
              aria-label="كود الأسئلة المميزة للتضمين"
              className="w-full rounded-lg border border-[#aeb9b4] bg-[#f8faf9] p-3 text-xs font-mono-num text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </section>

          <section className="rounded-xl border border-[#bec8c3] bg-[#ebf0ed] p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-slate-950">
                2. تصدير أو استيراد نسخة احتياطية كاملة
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadBackup}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-teal-700 bg-[#dff0ec] text-teal-900 text-xs font-bold hover:bg-teal-700 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>تنزيل ملف البيانات</span>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json,.txt"
                  onChange={handleFileChange}
                  className="sr-only"
                  aria-label="اختيار ملف نسخة احتياطية للاستيراد"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#9eb0a7] bg-[#f4f6f5] text-slate-900 text-xs font-bold hover:bg-[#e1e8e4] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>استيراد من ملف</span>
                </button>
              </div>
            </div>
            <p className="text-xs text-slate-700">
              تشمل {starredIdList.length} سؤالاً مميزاً و{solvedCount} إجابة محفوظة في المحاور.
            </p>

            <div className="space-y-2 pt-1">
              <label htmlFor="import-paste-box" className="block text-xs font-bold text-slate-800">
                أو الصق محتوى ملف النسخة الاحتياطية / كود المميزة لاستيراده مباشرة:
              </label>
              <textarea
                id="import-paste-box"
                dir="ltr"
                rows={3}
                value={pasteInput}
                onChange={(e) => setPasteInput(e.target.value)}
                placeholder='{"starredIds": [...], "selectedAnswers": {...}}'
                className="w-full rounded-lg border border-[#aeb9b4] bg-[#f8faf9] p-3 text-xs font-mono-num text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
              <button
                type="button"
                disabled={!pasteInput.trim()}
                onClick={() => applyImportedText(pasteInput)}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                استيراد البيانات الملصقة
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
