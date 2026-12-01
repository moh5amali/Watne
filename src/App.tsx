import { useEffect, useMemo, useState } from 'react';
import { Menu, Play, Star, X } from 'lucide-react';
import { AxesOverview } from './components/AxesOverview';
import { AxisWorkspace } from './components/AxisWorkspace';
import { ExamSimulator } from './components/ExamSimulator';
import { StarredWorkspace } from './components/StarredWorkspace';
import { AXES } from './data/axes';
import { ALL_QUESTIONS, CYCLES, GRADABLE_QUESTIONS } from './data/index';
import { useAxisProgress } from './hooks/useAxisProgress';
import { useStarredQuestions } from './hooks/useStarredQuestions';
import type { AxisId } from './types/question';
import { buildFullBankPartitions } from './utils/bankLogic';
import { readStoredNavState, writeStoredNavState } from './utils/progressStorage';

type ActiveView = 'overview' | 'axis' | 'starred' | 'exam';

const VALID_AXIS_IDS = new Set<string>(AXES.map((a) => a.id));

function getInitialNavState(): {
  view: ActiveView;
  selectedAxisId: AxisId;
  axisTab: 'repeated' | 'unique';
} {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' || params.get('view') === 'exam') {
      return {
        view: 'exam',
        selectedAxisId: 'pediatric_prev',
        axisTab: 'repeated',
      };
    }
    const stored = readStoredNavState(VALID_AXIS_IDS);
    if (stored) {
      return stored;
    }
  }
  return {
    view: 'overview',
    selectedAxisId: 'pediatric_prev',
    axisTab: 'repeated',
  };
}

export default function App() {
  const partitions = useMemo(() => buildFullBankPartitions(ALL_QUESTIONS), []);
  const validQuestionIds = useMemo(
    () => new Set(ALL_QUESTIONS.map((q) => q.id)),
    []
  );
  const groupByOccurrenceId = useMemo(() => {
    const map = new Map<string, string>();
    for (const axis of AXES) {
      for (const grp of partitions[axis.id].repeatedGroups) {
        for (const occ of grp.occurrences) {
          map.set(occ.id, grp.groupId);
        }
      }
    }
    return map;
  }, [partitions]);

  const {
    starredIdList,
    starredSet,
    toggleStar,
    restoreStars,
    clearAllStars,
  } = useStarredQuestions(validQuestionIds);

  const starredBadgeCount = useMemo(() => {
    const seenGroups = new Set<string>();
    let count = 0;
    for (const id of starredIdList) {
      const grpId = groupByOccurrenceId.get(id);
      if (grpId) {
        if (seenGroups.has(grpId)) continue;
        seenGroups.add(grpId);
      }
      count++;
    }
    return count;
  }, [starredIdList, groupByOccurrenceId]);

  const {
    selectedAnswers,
    selectAnswer,
    clearProgressForIds,
    mergeAnswers,
  } = useAxisProgress(validQuestionIds);

  const initialNav = useMemo(() => getInitialNavState(), []);
  const [view, setView] = useState<ActiveView>(initialNav.view);
  const [selectedAxisId, setSelectedAxisId] = useState<AxisId>(initialNav.selectedAxisId);
  const [axisInitialTab, setAxisInitialTab] = useState<'repeated' | 'unique'>(
    initialNav.axisTab
  );
  const [axisSessionKey, setAxisSessionKey] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (view === 'exam') return;
    writeStoredNavState({
      view,
      selectedAxisId,
      axisTab: axisInitialTab,
    });
  }, [view, selectedAxisId, axisInitialTab]);

  const handleOpenOverview = () => {
    setView('overview');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectAxis = (axisId: AxisId, initialTab: 'repeated' | 'unique' = 'repeated') => {
    setSelectedAxisId(axisId);
    setAxisInitialTab(initialTab);
    setAxisSessionKey((k) => k + 1);
    setView('axis');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenStarred = () => {
    setView('starred');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartExam = () => {
    setView('exam');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#e6eae8] text-slate-900">
      <header className="sticky top-0 z-30 bg-[#f3f5f4]/95 backdrop-blur border-b border-[#c2cbc6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 md:gap-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleOpenOverview}
              className="text-base sm:text-lg font-extrabold text-slate-900 hover:text-teal-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              بنك أسئلة طب الأسنان
            </button>
          </div>

          <nav aria-label="التنقل الرئيسي" className="hidden md:flex items-center gap-7">
            <button
              type="button"
              onClick={handleOpenOverview}
              className={`py-5 text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                view === 'overview'
                  ? 'border-teal-700 text-teal-800'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              المحاور الدراسية
            </button>
            <button
              type="button"
              onClick={() => handleSelectAxis(selectedAxisId, 'repeated')}
              className={`py-5 text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                view === 'axis'
                  ? 'border-teal-700 text-teal-800'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              الأسئلة المتكررة
            </button>
            <button
              type="button"
              onClick={handleOpenStarred}
              className={`py-5 text-sm font-semibold border-b-2 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                view === 'starred'
                  ? 'border-teal-700 text-teal-800'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 ${
                  starredBadgeCount > 0
                    ? 'fill-amber-500 text-amber-600'
                    : 'text-slate-500'
                }`}
                aria-hidden="true"
              />
              <span>المميزة بنجمة</span>
              {starredBadgeCount > 0 && (
                <span className="font-mono-num text-xs text-slate-600">
                  ({starredBadgeCount})
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={handleStartExam}
              className={`py-5 text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                view === 'exam'
                  ? 'border-teal-700 text-teal-800'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              اختبار 120 سؤال
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleStartExam}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-700 text-white text-xs sm:text-sm font-bold hover:bg-teal-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>بدء اختبار 120 سؤال</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
              className="md:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="قائمة الجوال"
            className="md:hidden border-t border-[#c2cbc6] bg-[#f3f5f4] px-4 py-3 flex flex-col gap-1.5"
          >
            <button
              type="button"
              onClick={handleOpenOverview}
              className={`w-full text-right px-3 py-2.5 rounded-lg text-sm font-semibold cursor-pointer ${
                view === 'overview' ? 'bg-teal-800/10 text-teal-900' : 'text-slate-800 hover:bg-[#e7ece9]'
              }`}
            >
              المحاور الدراسية
            </button>
            <button
              type="button"
              onClick={() => handleSelectAxis(selectedAxisId, 'repeated')}
              className={`w-full text-right px-3 py-2.5 rounded-lg text-sm font-semibold cursor-pointer ${
                view === 'axis' ? 'bg-teal-800/10 text-teal-900' : 'text-slate-800 hover:bg-[#e7ece9]'
              }`}
            >
              الأسئلة المتكررة وغير المكررة
            </button>
            <button
              type="button"
              onClick={handleOpenStarred}
              className={`w-full text-right px-3 py-2.5 rounded-lg text-sm font-semibold flex items-center justify-between cursor-pointer ${
                view === 'starred' ? 'bg-teal-800/10 text-teal-900' : 'text-slate-800 hover:bg-[#e7ece9]'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Star
                  className={`w-4 h-4 ${
                    starredBadgeCount > 0
                      ? 'fill-amber-500 text-amber-600'
                      : 'text-slate-500'
                  }`}
                  aria-hidden="true"
                />
                <span>الأسئلة المميزة بنجمة</span>
              </span>
              {starredBadgeCount > 0 && (
                <span className="font-mono-num text-xs font-bold text-slate-700">
                  ({starredBadgeCount})
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={handleStartExam}
              className={`w-full text-right px-3 py-2.5 rounded-lg text-sm font-semibold cursor-pointer ${
                view === 'exam' ? 'bg-teal-800/10 text-teal-900' : 'text-slate-800 hover:bg-[#e7ece9]'
              }`}
            >
              بدء اختبار عشوائي (120 سؤال)
            </button>
          </nav>
        )}
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {view === 'overview' && (
          <AxesOverview
            partitions={partitions}
            cycles={CYCLES}
            totalQuestions={ALL_QUESTIONS.length}
            gradableQuestions={GRADABLE_QUESTIONS.length}
            selectedAnswers={selectedAnswers}
            onSelectAxis={handleSelectAxis}
            onStartExam={handleStartExam}
          />
        )}

        {view === 'axis' && (
          <AxisWorkspace
            key={`${selectedAxisId}-${axisSessionKey}`}
            partition={partitions[selectedAxisId]}
            cycles={CYCLES}
            initialTab={axisInitialTab}
            selectedAnswers={selectedAnswers}
            onSelectAnswer={selectAnswer}
            onClearProgress={clearProgressForIds}
            onTabChange={setAxisInitialTab}
            starredSet={starredSet}
            onToggleStar={toggleStar}
            onBackToAxes={handleOpenOverview}
            onChangeAxis={(nextAxisId) => {
              setSelectedAxisId(nextAxisId);
            }}
          />
        )}

        {view === 'starred' && (
          <StarredWorkspace
            allQuestions={ALL_QUESTIONS}
            partitions={partitions}
            cycles={CYCLES}
            starredIdList={starredIdList}
            selectedAnswers={selectedAnswers}
            onSelectAnswer={selectAnswer}
            onClearProgress={clearProgressForIds}
            onToggleStar={toggleStar}
            onRestoreStars={restoreStars}
            onClearAllStars={clearAllStars}
            validQuestionIds={validQuestionIds}
            onImportData={(ids, ans) => {
              restoreStars(ids);
              mergeAnswers(ans);
            }}
            onBackToAxes={handleOpenOverview}
          />
        )}

        {view === 'exam' && (
          <ExamSimulator
            allQuestions={ALL_QUESTIONS}
            starredSet={starredSet}
            onToggleStar={toggleStar}
            onBackToAxes={handleOpenOverview}
          />
        )}
      </main>

      <footer className="border-t border-[#c2cbc6] bg-[#f3f5f4] py-5 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-xs text-slate-700">
          بنك أسئلة الامتحان الوطني الموحد لطب الأسنان · الإجابات معتمدة حصراً على الحلول الموثقة في ملفات الدورات
        </div>
      </footer>
    </div>
  );
}
