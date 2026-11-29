import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  Star,
  XCircle,
} from 'lucide-react';
import { AXES, AXIS_MAP } from '../data/axes';
import type { AxisInfo, OptionLetter, Question } from '../types/question';
import { generateRandomExam, gradeExam } from '../utils/bankLogic';
import { ExplanationModal } from './ExplanationModal';

interface ExamSimulatorProps {
  allQuestions: Question[];
  starredSet: Set<string>;
  onToggleStar: (questionId: string) => void;
  onBackToAxes: () => void;
}

interface AxisSection {
  axis: AxisInfo;
  startIndex: number;
  items: { question: Question; globalIndex: number }[];
}

export function ExamSimulator({
  allQuestions,
  starredSet,
  onToggleStar,
  onBackToAxes,
}: ExamSimulatorProps) {
  const [examQuestions, setExamQuestions] = useState<Question[]>(() =>
    generateRandomExam(allQuestions, 120, { mode: 'weighted' })
  );
  const [answers, setAnswers] = useState<Record<string, OptionLetter>>({});
  const [currentAxisIndex, setCurrentAxisIndex] = useState(0);
  const [confirmEarlySubmit, setConfirmEarlySubmit] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [resultFilter, setResultFilter] = useState<'all' | 'wrong' | 'correct' | 'unanswered'>('all');
  const [activeExplanationQuestion, setActiveExplanationQuestion] = useState<Question | null>(null);

  const axisSections = useMemo<AxisSection[]>(() => {
    const sections: AxisSection[] = [];
    let runningIdx = 0;

    for (const axis of AXES) {
      const axisItems: { question: Question; globalIndex: number }[] = [];
      for (let i = 0; i < examQuestions.length; i++) {
        if (examQuestions[i].axis === axis.id) {
          axisItems.push({ question: examQuestions[i], globalIndex: runningIdx++ });
        }
      }
      if (axisItems.length > 0) {
        sections.push({
          axis,
          startIndex: axisItems[0].globalIndex,
          items: axisItems,
        });
      }
    }

    return sections;
  }, [examQuestions]);

  const orderedExamQuestions = useMemo(
    () => axisSections.flatMap((sec) => sec.items.map((it) => it.question)),
    [axisSections]
  );

  const answeredCount = useMemo(() => Object.keys(answers).length, [answers]);
  const totalCount = orderedExamQuestions.length;
  const totalSections = axisSections.length;
  const activeSection = axisSections[currentAxisIndex] ?? axisSections[0];
  const nextSection = axisSections[currentAxisIndex + 1];

  const report = useMemo(() => {
    if (!isSubmitted) return null;
    return gradeExam(orderedExamQuestions, answers);
  }, [isSubmitted, orderedExamQuestions, answers]);

  const handleStartNewExam = () => {
    setExamQuestions(generateRandomExam(allQuestions, 120, { mode: 'weighted' }));
    setAnswers({});
    setCurrentAxisIndex(0);
    setConfirmEarlySubmit(false);
    setIsSubmitted(false);
    setResultFilter('all');
    setActiveExplanationQuestion(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectOption = (questionId: string, letter: OptionLetter) => {
    if (isSubmitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: letter }));
    setConfirmEarlySubmit(false);
  };

  const handleRequestGrade = () => {
    if (answeredCount < totalCount && !confirmEarlySubmit) {
      setConfirmEarlySubmit(true);
      return;
    }
    setConfirmEarlySubmit(false);
    setIsSubmitted(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToQuestion = (sectionIdx: number, globalIndex: number) => {
    setCurrentAxisIndex(sectionIdx);
    setTimeout(() => {
      const el = document.getElementById(`exam-q-${globalIndex}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 40);
  };

  if (isSubmitted && report) {
    const filteredItems = report.items.filter((item) => {
      if (resultFilter === 'wrong') return !item.isUnanswered && !item.isCorrect;
      if (resultFilter === 'correct') return item.isCorrect;
      if (resultFilter === 'unanswered') return item.isUnanswered;
      return true;
    });

    return (
      <div className="space-y-6">
        <section className="bg-[#f4f6f5] border border-[#bec8c3] rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={onBackToAxes}
              className="inline-flex items-center gap-2 text-sm font-semibold text-teal-800 hover:text-teal-950 transition-colors cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
              <span>العودة إلى المحاور</span>
            </button>

            <button
              type="button"
              onClick={handleStartNewExam}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 text-white text-sm font-bold hover:bg-teal-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>بدء اختبار عشوائي جديد (120 سؤال)</span>
            </button>
          </div>

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 border-t border-[#d0d9d4] pt-6">
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950">
                نتيجة تصحيح الاختبار العشوائي
              </h1>
              <p className="text-sm text-slate-700">
                تم التصحيح بالاعتماد الحصري على الحلول الموثقة في ملفات الدورات.
              </p>
              <div className="inline-flex items-center gap-2 pt-1">
                {report.passed ? (
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-emerald-700">
                    <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                    <span>ناجح (أكثر من 60%)</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-rose-700">
                    <XCircle className="w-5 h-5" aria-hidden="true" />
                    <span>دون علامة النجاح (أقل من 60%)</span>
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-baseline gap-6 bg-[#e9eeeb] border border-[#b5c1bb] rounded-xl px-6 py-4 shrink-0">
              <div>
                <div className="text-xs text-slate-600 font-semibold">العلامة النهائية</div>
                <div dir="ltr" className="text-3xl font-extrabold font-mono-num text-slate-950 inline-block">
                  {report.correctCount}{' '}
                  <span className="text-lg font-semibold text-slate-500">/ {report.totalQuestions}</span>
                </div>
              </div>
              <div className="h-10 w-px bg-slate-300" aria-hidden="true" />
              <div>
                <div className="text-xs text-slate-600 font-semibold">النسبة المئوية</div>
                <div className="text-3xl font-extrabold font-mono-num text-teal-700">
                  {report.percentage}%
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-700 font-mono-num pt-2">
            <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>إجابات صحيحة: {report.correctCount}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-rose-700 font-semibold">
              <XCircle className="w-4 h-4" aria-hidden="true" />
              <span>إجابات خاطئة: {report.wrongCount}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-600 font-semibold">
              <AlertCircle className="w-4 h-4" aria-hidden="true" />
              <span>غير مجاب عنها: {report.unansweredCount}</span>
            </span>
          </div>

          <div className="overflow-x-auto pt-2">
            <table className="w-full text-right text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-300 text-xs text-slate-600">
                  <th className="py-2.5 px-3 font-semibold">المحور</th>
                  <th className="py-2.5 px-3 font-semibold">عدد الأسئلة</th>
                  <th className="py-2.5 px-3 font-semibold">صحيح</th>
                  <th className="py-2.5 px-3 font-semibold">خطأ</th>
                  <th className="py-2.5 px-3 font-semibold">غير مجاب</th>
                  <th className="py-2.5 px-3 font-semibold">النسبة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {report.axisBreakdown.map((row) => (
                  <tr key={row.axisId} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-semibold text-slate-900">{row.axisTitle}</td>
                    <td className="py-2.5 px-3 font-mono-num text-slate-700">{row.total}</td>
                    <td className="py-2.5 px-3 font-mono-num text-emerald-700 font-semibold">{row.correct}</td>
                    <td className="py-2.5 px-3 font-mono-num text-rose-700">{row.wrong}</td>
                    <td className="py-2.5 px-3 font-mono-num text-slate-500">{row.unanswered}</td>
                    <td className="py-2.5 px-3 font-mono-num font-bold text-slate-900">{row.percentage}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-950">مراجعة الأسئلة والأجوبة المعتمدة</h2>
            <div className="inline-flex flex-wrap p-1 bg-[#dce3df] rounded-xl gap-1">
              <button
                type="button"
                onClick={() => setResultFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                  resultFilter === 'all' ? 'bg-[#f4f6f5] text-slate-950 shadow-xs' : 'text-slate-700'
                }`}
              >
                الكل ({report.totalQuestions})
              </button>
              <button
                type="button"
                onClick={() => setResultFilter('wrong')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                  resultFilter === 'wrong' ? 'bg-[#f4f6f5] text-rose-700 shadow-xs' : 'text-slate-700'
                }`}
              >
                الخاطئة ({report.wrongCount})
              </button>
              <button
                type="button"
                onClick={() => setResultFilter('correct')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                  resultFilter === 'correct' ? 'bg-[#f4f6f5] text-emerald-700 shadow-xs' : 'text-slate-700'
                }`}
              >
                الصحيحة ({report.correctCount})
              </button>
              <button
                type="button"
                onClick={() => setResultFilter('unanswered')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                  resultFilter === 'unanswered' ? 'bg-[#f4f6f5] text-slate-950 shadow-xs' : 'text-slate-700'
                }`}
              >
                غير المجاب عنها ({report.unansweredCount})
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {filteredItems.map((item, idx) => {
              const originalIndex = report.items.indexOf(item);
              const q = item.question;
              const prevAxis = idx > 0 ? filteredItems[idx - 1].question.axis : null;
              const showAxisBanner = prevAxis !== q.axis;
              const axisInfo = AXIS_MAP[q.axis];

              return (
                <div key={q.id} className="space-y-3">
                  {showAxisBanner && (
                    <div className="bg-teal-800 text-white rounded-xl px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-sm sm:text-base">{axisInfo.title}</span>
                      <span className="font-mono-num text-xs text-teal-100">
                        وزن المحور {axisInfo.examWeightPercent}%
                      </span>
                    </div>
                  )}

                  <article className="bg-[#f4f6f5] border-2 border-[#b5c1bb] rounded-xl p-5 sm:p-6 shadow-sm space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs pb-2.5 border-b border-[#d0d9d4]">
                      <span className="text-slate-700 font-medium">
                        سؤال {originalIndex + 1} من {report.totalQuestions} · {axisInfo.title} ·{' '}
                        {q.cycleName} (س{q.numberInCycle})
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleStar(q.id)}
                          aria-pressed={starredSet.has(q.id)}
                          aria-label={
                            starredSet.has(q.id)
                              ? 'إزالة السؤال من المميزة بنجمة'
                              : 'تمييز السؤال بنجمة للعودة لاحقاً'
                          }
                          title={
                            starredSet.has(q.id)
                              ? 'إزالة من المميزة بنجمة'
                              : 'تمييز بنجمة للعودة لاحقاً'
                          }
                          className={`h-7 px-2 rounded-lg border inline-flex items-center gap-1 text-xs font-bold transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                            starredSet.has(q.id)
                              ? 'border-amber-600 bg-amber-100 text-amber-900 hover:bg-amber-200'
                              : 'border-[#b5c1bb] bg-[#e6ece9] text-slate-700 hover:border-amber-600 hover:bg-amber-50 hover:text-amber-900'
                          }`}
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              starredSet.has(q.id)
                                ? 'fill-amber-500 text-amber-600'
                                : 'text-slate-600'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="hidden sm:inline whitespace-nowrap">
                            {starredSet.has(q.id) ? 'مميز' : 'نجمة'}
                          </span>
                        </button>
                        {q.explanation && (
                          <button
                            type="button"
                            onClick={() => setActiveExplanationQuestion(q)}
                            aria-label="عرض شرح السؤال"
                            title="عرض شرح السؤال"
                            className="w-7 h-7 rounded-full border-2 border-teal-700 bg-[#dff0ec] text-teal-900 hover:bg-teal-700 hover:text-white font-mono-num text-sm font-extrabold flex items-center justify-center transition-colors cursor-pointer shrink-0"
                          >
                            ?
                          </button>
                        )}
                        {item.isCorrect ? (
                          <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                            <span>إجابة صحيحة</span>
                          </span>
                        ) : item.isUnanswered ? (
                          <span className="inline-flex items-center gap-1 font-bold text-slate-700">
                            <AlertCircle className="w-4 h-4" aria-hidden="true" />
                            <span>لم تتم الإجابة</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-bold text-rose-700">
                            <XCircle className="w-4 h-4" aria-hidden="true" />
                            <span>إجابة خاطئة</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <h3 className="text-base sm:text-[17px] font-extrabold text-slate-950 leading-relaxed">
                      {q.text}
                    </h3>

                    <div className="space-y-2.5">
                      {q.options.map((opt) => {
                        const isPdfCorrect = q.correctOption === opt.letter;
                        const isUserSelected = item.selectedOption === opt.letter;

                        let style = 'border-[#b8c4be] bg-[#eaefec] text-slate-950 font-medium';
                        if (isPdfCorrect) {
                          style =
                            'border-2 border-emerald-700 bg-[#d8f1e2] text-emerald-950 font-bold shadow-xs';
                        } else if (isUserSelected && !isPdfCorrect) {
                          style = 'border-2 border-rose-500 bg-[#fae5e5] text-rose-950 font-semibold';
                        }

                        return (
                          <div
                            key={opt.letter}
                            className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-sm ${style}`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className={`font-mono-num w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${
                                  isPdfCorrect
                                    ? 'border-2 border-emerald-800 bg-emerald-600 text-white'
                                    : isUserSelected
                                    ? 'border-2 border-rose-600 bg-rose-600 text-white'
                                    : 'border-2 border-slate-500 bg-[#f6f8f7] text-slate-900'
                                }`}
                              >
                                {opt.letter}
                              </span>
                              <span>{opt.text}</span>
                            </div>
                            {isPdfCorrect && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 shrink-0">
                                <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                                <span>الحل الصحيح</span>
                              </span>
                            )}
                            {isUserSelected && !isPdfCorrect && (
                              <span className="text-xs font-semibold text-rose-700 shrink-0">
                                إجابتك
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </article>
                </div>
              );
            })}
          </div>
        </section>

        <ExplanationModal
          isOpen={Boolean(activeExplanationQuestion)}
          onClose={() => setActiveExplanationQuestion(null)}
          questionText={activeExplanationQuestion?.text ?? ''}
          items={
            activeExplanationQuestion?.explanation
              ? [
                  {
                    id: activeExplanationQuestion.id,
                    sourceLabel: `${activeExplanationQuestion.cycleName} · سؤال ${activeExplanationQuestion.numberInCycle}`,
                    text: activeExplanationQuestion.explanation,
                  },
                ]
              : []
          }
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 space-y-5">
        <div className="bg-[#f4f6f5] border border-[#bec8c3] rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onBackToAxes}
              className="inline-flex items-center gap-2 text-sm font-semibold text-teal-800 hover:text-teal-950 transition-colors cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
              <span>العودة إلى المحاور</span>
            </button>
            <span className="font-mono-num text-xs font-semibold text-slate-700">
              المحور {currentAxisIndex + 1} من {totalSections}
            </span>
          </div>

          <h1 className="text-2xl font-extrabold text-slate-950">
            الاختبار العشوائي الشامل (120 سؤالاً)
          </h1>
          <p className="text-sm text-slate-700">
            امتحان يحاكي توزيع وترتيب الدورات الرسمية: أسئلة كل محور متتالية تحت بعضها حسب نسب
            الامتحان الوطني، وعند الانتهاء اضغط على زر <strong className="text-slate-950">تصحيح</strong>.
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            {axisSections.map((sec, sIdx) => {
              const secAnswered = sec.items.filter((it) => answers[it.question.id] !== undefined).length;
              const isCurrent = sIdx === currentAxisIndex;
              return (
                <button
                  key={sec.axis.id}
                  type="button"
                  onClick={() => {
                    setCurrentAxisIndex(sIdx);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                    isCurrent
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-[#e9eeeb] text-slate-800 border-[#b5c1bb] hover:bg-[#dfe6e2]'
                  }`}
                >
                  {sec.axis.shortTitle} ({secAnswered}/{sec.items.length})
                </button>
              );
            })}
          </div>
        </div>

        {activeSection && (
          <div className="bg-teal-800 text-white rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 shadow-xs">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold">
                المحور {currentAxisIndex + 1}: {activeSection.axis.title}
              </h2>
            </div>
            <span className="font-mono-num text-xs sm:text-sm font-semibold text-teal-100">
              {activeSection.items.length} سؤالاً ({activeSection.axis.examWeightPercent}% من الامتحان)
            </span>
          </div>
        )}

        <div className="space-y-4">
          {activeSection?.items.map(({ question: q, globalIndex }) => {
            const selected = answers[q.id];
            return (
              <article
                id={`exam-q-${globalIndex}`}
                key={q.id}
                className="bg-[#f4f6f5] border-2 border-[#b5c1bb] rounded-xl p-5 sm:p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 pb-2.5 border-b border-[#d0d9d4]">
                  <span className="font-medium">
                    {AXIS_MAP[q.axis].title} · {q.cycleName} (س{q.numberInCycle})
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleStar(q.id)}
                      aria-pressed={starredSet.has(q.id)}
                      aria-label={
                        starredSet.has(q.id)
                          ? 'إزالة السؤال من المميزة بنجمة'
                          : 'تمييز السؤال بنجمة للعودة لاحقاً'
                      }
                      title={
                        starredSet.has(q.id)
                          ? 'إزالة من المميزة بنجمة'
                          : 'تمييز بنجمة للعودة لاحقاً'
                      }
                      className={`h-7 px-2 rounded-lg border inline-flex items-center gap-1 text-xs font-bold transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                        starredSet.has(q.id)
                          ? 'border-amber-600 bg-amber-100 text-amber-900 hover:bg-amber-200'
                          : 'border-[#b5c1bb] bg-[#e6ece9] text-slate-700 hover:border-amber-600 hover:bg-amber-50 hover:text-amber-900'
                      }`}
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          starredSet.has(q.id)
                            ? 'fill-amber-500 text-amber-600'
                            : 'text-slate-600'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="hidden sm:inline whitespace-nowrap">
                        {starredSet.has(q.id) ? 'مميز' : 'نجمة'}
                      </span>
                    </button>
                    <span className="font-mono-num font-bold text-slate-900 bg-[#e6ece9] border border-[#b5c1bb] px-2 py-0.5 rounded-md">
                      سؤال <span dir="ltr" className="inline-block">{globalIndex + 1} / {totalCount}</span>
                    </span>
                  </div>
                </div>

                <h3 className="text-base sm:text-[17px] font-extrabold text-slate-950 leading-relaxed">
                  {q.text}
                </h3>

                <div className="space-y-2.5">
                  {q.options.map((opt) => {
                    const isSelected = selected === opt.letter;
                    return (
                      <button
                        key={opt.letter}
                        type="button"
                        onClick={() => handleSelectOption(q.id, opt.letter)}
                        aria-pressed={isSelected}
                        className={`w-full text-right flex items-center gap-3 px-4 py-3 rounded-lg border text-sm transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-2 border-teal-800 bg-[#d5ebe7] text-slate-950 font-bold'
                            : 'border-[#b8c4be] bg-[#eaefec] text-slate-950 font-medium hover:border-slate-600 hover:bg-[#e1e8e4]'
                        }`}
                      >
                        <span
                          className={`font-mono-num w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${
                            isSelected
                              ? 'border-2 border-teal-800 bg-teal-700 text-white'
                              : 'border-2 border-slate-500 bg-[#f6f8f7] text-slate-900'
                          }`}
                        >
                          {opt.letter}
                        </span>
                        <span className="leading-relaxed">{opt.text}</span>
                      </button>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>

        <div className="bg-[#f4f6f5] border border-[#bec8c3] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={currentAxisIndex === 0}
              onClick={() => {
                setCurrentAxisIndex((p) => Math.max(0, p - 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-4 py-2 rounded-lg border border-[#aeb9b4] bg-[#eaefec] text-sm font-semibold text-slate-900 disabled:opacity-40 hover:bg-[#dfe6e2] cursor-pointer disabled:cursor-not-allowed"
            >
              المحور السابق
            </button>
            {nextSection && (
              <button
                type="button"
                onClick={() => {
                  setCurrentAxisIndex((p) => Math.min(totalSections - 1, p + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-4 py-2 rounded-lg border border-teal-700 bg-[#d5ebe7] text-sm font-bold text-teal-900 hover:bg-[#c5e3de] cursor-pointer"
              >
                المحور التالي: {nextSection.axis.shortTitle}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleRequestGrade}
            className="px-6 py-2.5 rounded-xl bg-red-700 text-white text-sm font-bold hover:bg-red-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            تصحيح الاختبار ({answeredCount}/{totalCount})
          </button>
        </div>
      </div>

      <aside className="lg:col-span-4 lg:sticky lg:top-20 bg-[#f4f6f5] border border-[#bec8c3] rounded-2xl p-5 shadow-xs space-y-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm font-bold text-slate-950">
            <span>تقدم الإجابة</span>
            <span dir="ltr" className="font-mono-num text-teal-800 inline-block">
              {answeredCount} / {totalCount}
            </span>
          </div>
          <div className="w-full h-2.5 bg-[#d9e0dc] rounded-full overflow-hidden">
            <div
              className="h-full bg-teal-700 transition-all"
              style={{ width: `${Math.round((answeredCount / totalCount) * 100)}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleStartNewExam}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-[#aeb9b4] bg-[#eaefec] text-slate-900 text-xs font-bold hover:bg-[#dfe6e2] transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>توليد نموذج امتحان جديد (120 سؤال)</span>
        </button>

        <div className="space-y-3 max-h-[420px] overflow-y-auto pl-1">
          <div className="text-xs font-bold text-slate-800">خريطة الأسئلة حسب المحاور (1 – 120)</div>
          {axisSections.map((sec, sIdx) => (
            <div key={sec.axis.id} className="space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  setCurrentAxisIndex(sIdx);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`w-full flex items-center justify-between text-[11px] font-bold px-2 py-1 rounded cursor-pointer ${
                  sIdx === currentAxisIndex
                    ? 'bg-[#d5ebe7] text-teal-900'
                    : 'text-slate-700 hover:bg-[#e9eeeb]'
                }`}
              >
                <span>{sec.axis.shortTitle}</span>
                <span className="font-mono-num">{sec.axis.examWeightPercent}%</span>
              </button>
              <div className="grid grid-cols-8 gap-1">
                {sec.items.map(({ question: q, globalIndex }) => {
                  const isAnswered = answers[q.id] !== undefined;
                  const isCurrentSection = sIdx === currentAxisIndex;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => handleJumpToQuestion(sIdx, globalIndex)}
                      aria-label={`الانتقال إلى السؤال ${globalIndex + 1}`}
                      className={`h-7 rounded text-[11px] font-mono-num font-semibold transition-colors cursor-pointer ${
                        isAnswered
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : isCurrentSection
                          ? 'bg-[#d4dcd8] text-slate-950 hover:bg-[#c5d0ca]'
                          : 'bg-[#eaefec] text-slate-800 border border-[#b5c1bb] hover:bg-[#dce4e0]'
                      }`}
                    >
                      {globalIndex + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {confirmEarlySubmit && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 space-y-2.5 text-xs text-amber-950">
            <p className="font-semibold leading-relaxed">
              لم تُجب عن <span className="font-mono-num">{totalCount - answeredCount}</span> سؤالاً
              بعد. هل تريد التصحيح الآن أم متابعة الحل؟
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmEarlySubmit(false);
                  setIsSubmitted(true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex-1 py-2 px-3 rounded-lg bg-red-700 text-white font-bold hover:bg-red-800 cursor-pointer"
              >
                تأكيد التصحيح
              </button>
              <button
                type="button"
                onClick={() => setConfirmEarlySubmit(false)}
                className="flex-1 py-2 px-3 rounded-lg border border-amber-400 bg-white text-amber-950 font-semibold hover:bg-amber-100 cursor-pointer"
              >
                متابعة الحل
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleRequestGrade}
          className="w-full py-3 px-4 rounded-xl bg-red-700 text-white text-sm font-bold hover:bg-red-800 transition-colors cursor-pointer"
        >
          تصحيح
        </button>
      </aside>
    </div>
  );
}
