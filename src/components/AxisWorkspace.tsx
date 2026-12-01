import { useMemo, useState } from 'react';
import { ArrowRight, Eye, EyeOff, Search, Trash2, X } from 'lucide-react';
import { AXES } from '../data/axes';
import type { CycleSummary } from '../data/index';
import type { AxisBankPartition, AxisId, DuplicateGroup, OptionLetter } from '../types/question';
import { normalizeArabicText } from '../utils/bankLogic';
import { countAnsweredInIds } from '../utils/progressStorage';
import { QuestionCard } from './QuestionCard';

interface AxisWorkspaceProps {
  partition: AxisBankPartition;
  cycles: CycleSummary[];
  initialTab?: 'repeated' | 'unique';
  selectedAnswers: Record<string, OptionLetter>;
  onSelectAnswer: (questionId: string, option: OptionLetter) => void;
  onClearProgress: (targetIds: string[]) => void;
  onTabChange?: (tab: 'repeated' | 'unique') => void;
  starredSet: Set<string>;
  onToggleStar: (questionId: string, repeatGroup?: DuplicateGroup) => void;
  onBackToAxes: () => void;
  onChangeAxis: (axisId: AxisId) => void;
}

const PAGE_BATCH_SIZE = 25;

export function AxisWorkspace({
  partition,
  cycles,
  initialTab = 'repeated',
  selectedAnswers,
  onSelectAnswer,
  onClearProgress,
  onTabChange,
  starredSet,
  onToggleStar,
  onBackToAxes,
  onChangeAxis,
}: AxisWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<'repeated' | 'unique'>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [cycleFilter, setCycleFilter] = useState<string>('all');
  const [revealAll, setRevealAll] = useState(false);
  const [confirmClearProgress, setConfirmClearProgress] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_BATCH_SIZE);

  const axisAnswerIds = useMemo(
    () => [
      ...partition.repeatedGroups.map((grp) => grp.canonicalQuestion.id),
      ...partition.uniqueQuestions.map((q) => q.id),
    ],
    [partition]
  );

  const axisAnsweredCount = useMemo(
    () => countAnsweredInIds(selectedAnswers, axisAnswerIds),
    [selectedAnswers, axisAnswerIds]
  );

  const normalizedQuery = useMemo(() => normalizeArabicText(searchQuery), [searchQuery]);

  const filteredRepeated = useMemo(() => {
    return partition.repeatedGroups.filter((grp) => {
      const matchesCycle =
        cycleFilter === 'all' || grp.occurrences.some((o) => o.cycleId === cycleFilter);
      if (!matchesCycle) return false;
      if (!normalizedQuery) return true;
      return grp.occurrences.some(
        (o) =>
          normalizeArabicText(o.text).includes(normalizedQuery) ||
          o.options.some((opt) => normalizeArabicText(opt.text).includes(normalizedQuery))
      );
    });
  }, [partition.repeatedGroups, cycleFilter, normalizedQuery]);

  const filteredUnique = useMemo(() => {
    return partition.uniqueQuestions.filter((q) => {
      const matchesCycle = cycleFilter === 'all' || q.cycleId === cycleFilter;
      if (!matchesCycle) return false;
      if (!normalizedQuery) return true;
      return (
        normalizeArabicText(q.text).includes(normalizedQuery) ||
        q.options.some((opt) => normalizeArabicText(opt.text).includes(normalizedQuery))
      );
    });
  }, [partition.uniqueQuestions, cycleFilter, normalizedQuery]);

  const activeItemsCount =
    activeTab === 'repeated' ? filteredRepeated.length : filteredUnique.length;

  const handleTabChange = (tab: 'repeated' | 'unique') => {
    setActiveTab(tab);
    setVisibleCount(PAGE_BATCH_SIZE);
    onTabChange?.(tab);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setCycleFilter('all');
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

          <div className="flex items-center gap-2">
            <label htmlFor="axis-switcher" className="text-xs font-semibold text-slate-700 whitespace-nowrap">
              تبديل المحور:
            </label>
            <select
              id="axis-switcher"
              value={partition.axis.id}
              onChange={(e) => {
                onChangeAxis(e.target.value as AxisId);
                setConfirmClearProgress(false);
                setVisibleCount(PAGE_BATCH_SIZE);
              }}
              className="rounded-lg border border-[#aeb9b4] bg-[#f8faf9] px-3 py-1.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              {AXES.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold text-slate-950">{partition.axis.title}</h1>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-slate-700 font-mono-num pt-1">
            <span>
              الإجمالي: <strong className="text-slate-950">{partition.totalQuestions}</strong> سؤالاً
            </span>
            <span aria-hidden="true" className="text-slate-400">·</span>
            <span>
              المتشابهة والمتكررة:{' '}
              <strong className="text-slate-950">{partition.repeatedGroups.length}</strong> مجموعة (
              {partition.repeatedTotalQuestions} سؤالاً)
            </span>
            <span aria-hidden="true" className="text-slate-400">·</span>
            <span>
              غير المتشابهة وغير المكررة:{' '}
              <strong className="text-slate-950">{partition.uniqueQuestions.length}</strong> سؤالاً
            </span>
            <span aria-hidden="true" className="text-slate-400">·</span>
            <span>
              المحـلول:{' '}
              <strong className="text-teal-800">{axisAnsweredCount}</strong> / {axisAnswerIds.length}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-4 pt-3 border-t border-[#d2dad6]">
          <div
            role="tablist"
            aria-label="أقسام أسئلة المحور"
            className="inline-flex flex-wrap p-1 bg-[#e3e8e5] rounded-xl self-start gap-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'repeated'}
              onClick={() => handleTabChange('repeated')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'repeated'
                  ? 'bg-[#f8faf9] text-teal-900 shadow-xs'
                  : 'text-slate-700 hover:text-slate-950'
              }`}
            >
              الأسئلة المتشابهة والمتكررة ({partition.repeatedGroups.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'unique'}
              onClick={() => handleTabChange('unique')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'unique'
                  ? 'bg-[#f8faf9] text-teal-900 shadow-xs'
                  : 'text-slate-700 hover:text-slate-950'
              }`}
            >
              الأسئلة غير المتشابهة وغير المكررة ({partition.uniqueQuestions.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[260px]">
              <label htmlFor="axis-search" className="sr-only">
                ابحث داخل أسئلة المحور
              </label>
              <Search
                className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="axis-search"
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
              <label htmlFor="cycle-filter" className="sr-only">
                تصفية حسب الدورة
              </label>
              <select
                id="cycle-filter"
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
      </div>

      {activeItemsCount === 0 ? (
        <div className="bg-[#f4f6f5] border border-[#bec8c3] rounded-xl p-10 text-center space-y-3">
          <p className="text-base font-bold text-slate-900">
            لا توجد أسئلة مطابقة لخيارات البحث الحالية
          </p>
          <p className="text-sm text-slate-600">
            جرّب تغيير كلمة البحث أو اختيار جميع الدورات.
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
          {activeTab === 'repeated'
            ? filteredRepeated.slice(0, visibleCount).map((grp, idx) => (
                <QuestionCard
                  key={grp.groupId}
                  question={grp.canonicalQuestion}
                  index={idx}
                  repeatGroup={grp}
                  forceShowSolution={revealAll}
                  selectedOption={selectedAnswers[grp.canonicalQuestion.id] ?? null}
                  onSelectOption={(letter) => onSelectAnswer(grp.canonicalQuestion.id, letter)}
                  isStarred={grp.occurrences.some((o) => starredSet.has(o.id))}
                  onToggleStar={() => onToggleStar(grp.canonicalQuestion.id, grp)}
                />
              ))
            : filteredUnique.slice(0, visibleCount).map((q, idx) => (
                <QuestionCard
                  key={q.id}
                  question={q}
                  index={idx}
                  forceShowSolution={revealAll}
                  selectedOption={selectedAnswers[q.id] ?? null}
                  onSelectOption={(letter) => onSelectAnswer(q.id, letter)}
                  isStarred={starredSet.has(q.id)}
                  onToggleStar={() => onToggleStar(q.id)}
                />
              ))}

          {visibleCount < activeItemsCount && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_BATCH_SIZE)}
                className="px-5 py-2.5 rounded-xl bg-[#f4f6f5] border border-[#aeb9b4] text-sm font-bold text-slate-900 hover:bg-[#e9eeec] transition-colors cursor-pointer"
              >
                عرض {Math.min(PAGE_BATCH_SIZE, activeItemsCount - visibleCount)} إضافي (المتبقي{' '}
                {activeItemsCount - visibleCount})
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(activeItemsCount)}
                className="px-5 py-2.5 rounded-xl bg-teal-700 text-white text-sm font-bold hover:bg-teal-800 transition-colors cursor-pointer"
              >
                عرض الكل ({activeItemsCount})
              </button>
            </div>
          )}
        </div>
      )}

      <div className="fixed bottom-5 left-5 z-40 max-w-[calc(100vw-2rem)] flex flex-col items-end gap-2">
        {confirmClearProgress && axisAnsweredCount > 0 && (
          <div
            role="alertdialog"
            aria-label="تأكيد حذف التقدم"
            className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-rose-500 bg-[#f4f6f5] px-3.5 py-2.5 text-xs shadow-xl"
          >
            <span className="font-bold text-rose-950">
              حذف التقدم المحفوظ ({axisAnsweredCount}) في هذا المحور؟
            </span>
            <button
              type="button"
              onClick={() => {
                onClearProgress(axisAnswerIds);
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
              if (axisAnsweredCount === 0) return;
              setConfirmClearProgress((prev) => !prev);
            }}
            disabled={axisAnsweredCount === 0}
            aria-label={
              axisAnsweredCount > 0
                ? `حذف التقدم المحفوظ في هذا المحور (${axisAnsweredCount})`
                : 'حذف التقدم — لا توجد إجابات محفوظة في هذا المحور'
            }
            title={
              axisAnsweredCount > 0
                ? 'حذف الإجابات المحفوظة في هذا المحور'
                : 'لا يوجد تقدم محفوظ في هذا المحور بعد'
            }
            className={`inline-flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-extrabold border-2 shadow-lg transition-colors whitespace-nowrap ${
              axisAnsweredCount > 0
                ? 'border-rose-700 bg-[#f4f6f5] text-rose-800 hover:bg-rose-700 hover:text-white cursor-pointer'
                : 'border-[#aeb9b4] bg-[#eef2ef] text-slate-500 cursor-not-allowed'
            }`}
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>
              حذف التقدم{axisAnsweredCount > 0 ? ` (${axisAnsweredCount})` : ''}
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
    </div>
  );
}
