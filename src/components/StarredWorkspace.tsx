import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  RotateCcw,
  Search,
  Share2,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { AXES } from '../data/axes';
import type { CycleSummary } from '../data/index';
import type {
  AxisBankPartition,
  AxisId,
  DuplicateGroup,
  OptionLetter,
  Question,
} from '../types/question';
import { normalizeArabicText } from '../utils/bankLogic';
import { countAnsweredInIds } from '../utils/progressStorage';
import { DataTransferModal } from './DataTransferModal';
import { QuestionCard } from './QuestionCard';

interface StarredWorkspaceProps {
  allQuestions: Question[];
  partitions: Record<AxisId, AxisBankPartition>;
  cycles: CycleSummary[];
  starredIdList: string[];
  selectedAnswers: Record<string, OptionLetter>;
  onSelectAnswer: (questionId: string, option: OptionLetter) => void;
  onClearProgress: (targetIds: string[]) => void;
  onToggleStar: (questionId: string, repeatGroup?: DuplicateGroup) => void;
  onRestoreStars: (ids: string[]) => void;
  onClearAllStars: () => void;
  validQuestionIds: Set<string>;
  onImportData: (starredIds: string[], selectedAnswers: Record<string, OptionLetter>) => void;
  onBackToAxes: () => void;
}

interface StarredEntry {
  key: string;
  question: Question;
  repeatGroup?: DuplicateGroup;
  removedIds: string[];
}

const PAGE_BATCH_SIZE = 25;

export function StarredWorkspace({
  allQuestions,
  partitions,
  cycles,
  starredIdList,
  selectedAnswers,
  onSelectAnswer,
  onClearProgress,
  onToggleStar,
  onRestoreStars,
  onClearAllStars,
  validQuestionIds,
  onImportData,
  onBackToAxes,
}: StarredWorkspaceProps) {
  const [axisFilter, setAxisFilter] = useState<'all' | AxisId>('all');
  const [cycleFilter, setCycleFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [revealAll, setRevealAll] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_BATCH_SIZE);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [confirmClearProgress, setConfirmClearProgress] = useState(false);
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [lastRemoved, setLastRemoved] = useState<{
    ids: string[];
    previewText: string;
  } | null>(null);

  const lookup = useMemo(() => {
    const questionById = new Map<string, Question>();
    for (const q of allQuestions) {
      questionById.set(q.id, q);
    }

    const groupByOccurrenceId = new Map<string, DuplicateGroup>();
    for (const axis of AXES) {
      for (const grp of partitions[axis.id].repeatedGroups) {
        for (const occ of grp.occurrences) {
          groupByOccurrenceId.set(occ.id, grp);
        }
      }
    }

    return { questionById, groupByOccurrenceId };
  }, [allQuestions, partitions]);

  const starredEntries = useMemo<StarredEntry[]>(() => {
    const entries: StarredEntry[] = [];
    const seenGroupIds = new Set<string>();

    for (const id of starredIdList) {
      const q = lookup.questionById.get(id);
      if (!q) continue;

      const repeatGroup = lookup.groupByOccurrenceId.get(id);
      if (repeatGroup) {
        if (seenGroupIds.has(repeatGroup.groupId)) continue;
        seenGroupIds.add(repeatGroup.groupId);
        entries.push({
          key: repeatGroup.groupId,
          question: q,
          repeatGroup,
          removedIds: repeatGroup.occurrences.map((o) => o.id),
        });
      } else {
        entries.push({
          key: q.id,
          question: q,
          removedIds: [q.id],
        });
      }
    }

    return entries;
  }, [starredIdList, lookup]);

  const axisCounts = useMemo(() => {
    const counts = new Map<AxisId, number>();
    for (const axis of AXES) counts.set(axis.id, 0);
    for (const entry of starredEntries) {
      counts.set(entry.question.axis, (counts.get(entry.question.axis) ?? 0) + 1);
    }
    return counts;
  }, [starredEntries]);

  const coveredAxesCount = useMemo(
    () => AXES.filter((a) => (axisCounts.get(a.id) ?? 0) > 0).length,
    [axisCounts]
  );

  const gradableStarredCount = useMemo(
    () => starredEntries.filter((e) => e.question.correctOption !== null).length,
    [starredEntries]
  );

  const normalizedQuery = useMemo(() => normalizeArabicText(searchQuery), [searchQuery]);

  const effectiveAxisFilter: 'all' | AxisId =
    axisFilter !== 'all' && (axisCounts.get(axisFilter) ?? 0) === 0 ? 'all' : axisFilter;

  const filteredEntries = useMemo(() => {
    return starredEntries.filter((entry) => {
      if (effectiveAxisFilter !== 'all' && entry.question.axis !== effectiveAxisFilter) {
        return false;
      }

      if (cycleFilter !== 'all') {
        const matchesCycle = entry.repeatGroup
          ? entry.repeatGroup.occurrences.some((o) => o.cycleId === cycleFilter)
          : entry.question.cycleId === cycleFilter;
        if (!matchesCycle) return false;
      }

      if (!normalizedQuery) return true;

      if (entry.repeatGroup) {
        return entry.repeatGroup.occurrences.some(
          (o) =>
            normalizeArabicText(o.text).includes(normalizedQuery) ||
            o.options.some((opt) => normalizeArabicText(opt.text).includes(normalizedQuery))
        );
      }

      return (
        normalizeArabicText(entry.question.text).includes(normalizedQuery) ||
        entry.question.options.some((opt) =>
          normalizeArabicText(opt.text).includes(normalizedQuery)
        )
      );
    });
  }, [starredEntries, effectiveAxisFilter, cycleFilter, normalizedQuery]);

  const starredAnswerIds = useMemo(
    () =>
      starredEntries.map((entry) =>
        entry.repeatGroup ? entry.repeatGroup.canonicalQuestion.id : entry.question.id
      ),
    [starredEntries]
  );

  const starredAnsweredCount = useMemo(
    () => countAnsweredInIds(selectedAnswers, starredAnswerIds),
    [selectedAnswers, starredAnswerIds]
  );

  const handleUnstar = (entry: StarredEntry) => {
    const activeRemovedIds = entry.removedIds.filter((id) => starredIdList.includes(id));
    onToggleStar(entry.question.id, entry.repeatGroup);
    setLastRemoved({
      ids: activeRemovedIds.length > 0 ? activeRemovedIds : [entry.question.id],
      previewText: entry.question.text,
    });
  };

  const handleUndo = () => {
    if (!lastRemoved) return;
    onRestoreStars(lastRemoved.ids);
    setLastRemoved(null);
  };

  const handleResetFilters = () => {
    setAxisFilter('all');
    setCycleFilter('all');
    setSearchQuery('');
    setVisibleCount(PAGE_BATCH_SIZE);
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="bg-[#f4f6f5] border border-[#bec8c3] rounded-2xl p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToAxes}
            className="inline-flex items-center gap-2 text-sm font-semibold text-teal-800 hover:text-teal-950 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
            <span>العودة إلى المحاور</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsTransferOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-teal-700 bg-[#dff0ec] text-xs font-bold text-teal-900 hover:bg-teal-700 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>نقل البيانات لغيت هوب</span>
            </button>

            {starredEntries.length > 0 && (
              <>
                {!confirmClearAll ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#b5c1bb] bg-[#e9eeeb] text-xs font-bold text-slate-800 hover:border-rose-400 hover:bg-rose-50 hover:text-rose-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>مسح القائمة</span>
                  </button>
                ) : (
                  <div className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs">
                    <span className="font-semibold text-rose-950">
                      إزالة جميع الأسئلة المميزة ({starredEntries.length})؟
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onClearAllStars();
                        setConfirmClearAll(false);
                        setLastRemoved(null);
                      }}
                      className="px-2.5 py-1 rounded bg-rose-700 text-white font-bold hover:bg-rose-800 cursor-pointer whitespace-nowrap"
                    >
                      تأكيد المسح
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(false)}
                      className="px-2.5 py-1 rounded border border-rose-300 bg-white text-slate-800 font-semibold hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                    >
                      إلغاء
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <Star
              className="w-6 h-6 fill-amber-500 text-amber-600 shrink-0"
              aria-hidden="true"
            />
            <h1 className="text-2xl font-extrabold text-slate-950">
              قائمة الأسئلة المميزة بنجمة
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-slate-700 font-mono-num pt-1">
            <span>
              الإجمالي: <strong className="text-slate-950">{starredEntries.length}</strong> سؤالاً
            </span>
            <span aria-hidden="true" className="text-slate-400">·</span>
            <span>
              المحاور المشمولة: <strong className="text-slate-950">{coveredAxesCount}</strong>
            </span>
            <span aria-hidden="true" className="text-slate-400">·</span>
            <span>
              أسئلة بحل معتمد:{' '}
              <strong className="text-slate-950">{gradableStarredCount}</strong>
            </span>
          </div>
        </div>

        {starredEntries.length > 0 && (
          <div className="flex flex-col gap-4 pt-3 border-t border-[#d2dad6]">
            <div
              role="tablist"
              aria-label="تصفية الأسئلة المميزة بنجمة حسب المحور"
              className="inline-flex flex-wrap p-1 bg-[#e3e8e5] rounded-xl self-start gap-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={effectiveAxisFilter === 'all'}
                onClick={() => {
                  setAxisFilter('all');
                  setVisibleCount(PAGE_BATCH_SIZE);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  effectiveAxisFilter === 'all'
                    ? 'bg-[#f8faf9] text-teal-900 shadow-xs'
                    : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                الكل ({starredEntries.length})
              </button>
              {AXES.map((axis) => {
                const count = axisCounts.get(axis.id) ?? 0;
                if (count === 0) return null;
                return (
                  <button
                    key={axis.id}
                    type="button"
                    role="tab"
                    aria-selected={effectiveAxisFilter === axis.id}
                    onClick={() => {
                      setAxisFilter(axis.id);
                      setVisibleCount(PAGE_BATCH_SIZE);
                    }}
                    className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      effectiveAxisFilter === axis.id
                        ? 'bg-[#f8faf9] text-teal-900 shadow-xs'
                        : 'text-slate-700 hover:text-slate-950'
                    }`}
                  >
                    {axis.shortTitle} ({count})
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[260px]">
                <label htmlFor="starred-search" className="sr-only">
                  ابحث في الأسئلة المميزة بنجمة
                </label>
                <Search
                  className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="starred-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setVisibleCount(PAGE_BATCH_SIZE);
                  }}
                  placeholder="ابحث في نص السؤال أو الخيارات..."
                  className="w-full rounded-lg border border-[#aeb9b4] bg-[#f8faf9] pr-9 pl-3 py-2 text-sm text-slate-950 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>

              <div>
                <label htmlFor="starred-cycle-filter" className="sr-only">
                  تصفية حسب الدورة
                </label>
                <select
                  id="starred-cycle-filter"
                  value={cycleFilter}
                  onChange={(e) => {
                    setCycleFilter(e.target.value);
                    setVisibleCount(PAGE_BATCH_SIZE);
                  }}
                  className="rounded-lg border border-[#aeb9b4] bg-[#f8faf9] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700"
                >
                  <option value="all">جميع الدورات ({cycles.length})</option>
                  {cycles.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {lastRemoved && (
        <div
          role="status"
          className="bg-[#f4f6f5] border border-amber-400 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
        >
          <p className="text-slate-800 font-medium truncate max-w-2xl">
            تمت إزالة السؤال من القائمة المميزة: <span className="text-slate-600">{lastRemoved.previewText}</span>
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-bold hover:bg-teal-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تراجع</span>
            </button>
            <button
              type="button"
              onClick={() => setLastRemoved(null)}
              aria-label="إغلاق التنبيه"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-[#e6ece9] cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {starredEntries.length === 0 ? (
        <div className="bg-[#f4f6f5] border border-[#bec8c3] rounded-2xl p-10 sm:p-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-amber-100 border border-amber-300 text-amber-700 flex items-center justify-center mx-auto">
            <Star className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-lg font-extrabold text-slate-950">
              لا توجد أسئلة مميزة بنجمة بعد
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              اضغط على زر النجمة بجانب أي سؤال داخل المحاور أو أثناء مراجعة الاختبار العشوائي
              لحفظه هنا والعودة إليه لاحقاً.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToAxes}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 text-white text-sm font-bold hover:bg-teal-800 transition-colors cursor-pointer"
          >
            <span>تصفح المحاور الدراسية</span>
          </button>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="bg-[#f4f6f5] border border-[#bec8c3] rounded-xl p-10 text-center space-y-3">
          <p className="text-base font-bold text-slate-900">
            لا توجد أسئلة مميزة مطابقة لخيارات البحث الحالية
          </p>
          <p className="text-sm text-slate-600">
            جرّب تغيير كلمة البحث أو اختيار جميع المحاور والدورات.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>مسح الفلاتر</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredEntries.slice(0, visibleCount).map((entry, idx) => {
            const answerKey = entry.repeatGroup
              ? entry.repeatGroup.canonicalQuestion.id
              : entry.question.id;
            return (
              <QuestionCard
                key={entry.key}
                question={entry.question}
                index={idx}
                repeatGroup={entry.repeatGroup}
                forceShowSolution={revealAll}
                selectedOption={selectedAnswers[answerKey] ?? null}
                onSelectOption={(letter) => onSelectAnswer(answerKey, letter)}
                isStarred={true}
                onToggleStar={() => handleUnstar(entry)}
                showAxisInMeta={true}
              />
            );
          })}

          {visibleCount < filteredEntries.length && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_BATCH_SIZE)}
                className="px-5 py-2.5 rounded-xl bg-[#f4f6f5] border border-[#aeb9b4] text-sm font-bold text-slate-900 hover:bg-[#e9eeec] transition-colors cursor-pointer"
              >
                عرض {Math.min(PAGE_BATCH_SIZE, filteredEntries.length - visibleCount)} إضافي
                (المتبقي {filteredEntries.length - visibleCount})
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(filteredEntries.length)}
                className="px-5 py-2.5 rounded-xl bg-teal-700 text-white text-sm font-bold hover:bg-teal-800 transition-colors cursor-pointer"
              >
                عرض الكل ({filteredEntries.length})
              </button>
            </div>
          )}
        </div>
      )}

      {filteredEntries.length > 0 && (
        <div className="fixed bottom-5 left-5 z-40 max-w-[calc(100vw-2rem)] flex flex-col items-end gap-2">
          {confirmClearProgress && starredAnsweredCount > 0 && (
            <div
              role="alertdialog"
              aria-label="تأكيد حذف التقدم"
              className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-rose-500 bg-[#f4f6f5] px-3.5 py-2.5 text-xs shadow-xl"
            >
              <span className="font-bold text-rose-950">
                حذف التقدم المحفوظ ({starredAnsweredCount}) للأسئلة المميزة؟
              </span>
              <button
                type="button"
                onClick={() => {
                  onClearProgress(starredAnswerIds);
                  setConfirmClearProgress(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-700 text-white font-bold hover:bg-rose-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                تأكيد الحذف
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearProgress(false)}
                className="px-3 py-1.5 rounded-lg border border-[#aeb9b4] bg-white text-slate-800 font-semibold hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
              >
                إلغاء
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (starredAnsweredCount === 0) return;
                setConfirmClearProgress((prev) => !prev);
              }}
              disabled={starredAnsweredCount === 0}
              aria-label={
                starredAnsweredCount > 0
                  ? `حذف التقدم المحفوظ (${starredAnsweredCount})`
                  : 'حذف التقدم — لا توجد إجابات محفوظة'
              }
              className={`inline-flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-extrabold border-2 shadow-lg transition-colors whitespace-nowrap ${
                starredAnsweredCount > 0
                  ? 'border-rose-700 bg-[#f4f6f5] text-rose-800 hover:bg-rose-700 hover:text-white cursor-pointer'
                  : 'border-[#aeb9b4] bg-[#eef2ef] text-slate-500 cursor-not-allowed'
              }`}
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>
                حذف التقدم{starredAnsweredCount > 0 ? ` (${starredAnsweredCount})` : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setRevealAll((prev) => !prev)}
              aria-pressed={revealAll}
              className={`inline-flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-extrabold border-2 shadow-lg transition-colors cursor-pointer whitespace-nowrap ${
                revealAll
                  ? 'border-emerald-800 bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'border-teal-800 bg-teal-700 text-white hover:bg-teal-800'
              }`}
            >
              {revealAll ? (
                <>
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                  <span>إخفاء جميع الحلول</span>
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4" aria-hidden="true" />
                  <span>إظهار جميع الحلول</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      <DataTransferModal
        isOpen={isTransferOpen}
        onClose={() => setIsTransferOpen(false)}
        starredIdList={starredIdList}
        selectedAnswers={selectedAnswers}
        validQuestionIds={validQuestionIds}
        onImportData={onImportData}
      />
    </div>
  );
}
