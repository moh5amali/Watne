import { ArrowLeft, Play } from 'lucide-react';
import { AXES } from '../data/axes';
import type { CycleSummary } from '../data/index';
import type { AxisBankPartition, AxisId, OptionLetter } from '../types/question';
import { countAnsweredInIds } from '../utils/progressStorage';

interface AxesOverviewProps {
  partitions: Record<AxisId, AxisBankPartition>;
  cycles: CycleSummary[];
  totalQuestions: number;
  gradableQuestions: number;
  selectedAnswers: Record<string, OptionLetter>;
  onSelectAxis: (axisId: AxisId, initialTab?: 'repeated' | 'unique') => void;
  onStartExam: () => void;
}

export function AxesOverview({
  partitions,
  cycles,
  totalQuestions,
  gradableQuestions,
  selectedAnswers,
  onSelectAxis,
  onStartExam,
}: AxesOverviewProps) {
  const totalRepeatedGroups = AXES.reduce(
    (sum, a) => sum + partitions[a.id].repeatedGroups.length,
    0
  );
  const totalRepeatedQuestions = AXES.reduce(
    (sum, a) => sum + partitions[a.id].repeatedTotalQuestions,
    0
  );
  const totalUniqueQuestions = AXES.reduce(
    (sum, a) => sum + partitions[a.id].uniqueQuestions.length,
    0
  );

  return (
    <div className="space-y-10">
      <section className="bg-[#f4f6f5] border border-[#bec8c3] rounded-2xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight text-balance">
              بنك أسئلة الامتحان الوطني الموحد لطب الأسنان
            </h1>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              تجميع شامل لجميع الأسئلة الواردة في ملفات الدورات العشر، مصنفة حسب المحاور الستة
              إلى أسئلة متشابهة ومتكررة وأسئلة غير مكررة، مع اعتماد الإجابات حصراً على الحلول
              الموثقة في الملفات.
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-700 pt-1">
              <span className="font-mono-num font-bold text-slate-900">
                {totalQuestions} سؤالاً
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono-num">{cycles.length} دورات رسمية</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono-num">{totalRepeatedGroups} مجموعة متكررة ({totalRepeatedQuestions} سؤالاً)</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono-num">{totalUniqueQuestions} سؤالاً غير مكرر</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono-num">{gradableQuestions} سؤالاً معتمداً للاختبار</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onStartExam}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-700 text-white text-sm font-bold hover:bg-teal-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              <span>بدء اختبار عشوائي (120 سؤال)</span>
            </button>
          </div>
        </div>
      </section>

      <section aria-labelledby="axes-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="axes-heading" className="text-xl font-bold text-slate-900">
            المحاور الدراسية
          </h2>
          <p className="text-xs text-slate-500">
            اختر أي محور لفتح قسم الأسئلة المتشابهة والمتكررة وقسم الأسئلة غير المكررة
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {AXES.map((axis, idx) => {
            const part = partitions[axis.id];
            const cardTotal = part.repeatedGroups.length + part.uniqueQuestions.length;
            const answeredCount = countAnsweredInIds(selectedAnswers, [
              ...part.repeatedGroups.map((g) => g.canonicalQuestion.id),
              ...part.uniqueQuestions.map((q) => q.id),
            ]);
            return (
              <button
                key={axis.id}
                type="button"
                onClick={() => onSelectAxis(axis.id, 'repeated')}
                className="group text-right bg-[#f4f6f5] border border-[#bec8c3] rounded-xl p-6 shadow-xs hover:border-teal-700 hover:bg-[#f0f3f1] hover:shadow-sm transition-all flex flex-col justify-between gap-5 cursor-pointer"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono-num text-xs font-semibold text-slate-500">
                      0{idx + 1}
                    </span>
                    <span className="font-mono-num text-xs font-semibold text-teal-700">
                      وزن الامتحان {axis.examWeightPercent}%
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-950 group-hover:text-teal-800 transition-colors">
                    {axis.title}
                  </h3>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 w-full">
                  <div className="text-xs text-slate-600 font-mono-num">
                    <span className="font-bold text-slate-900">{part.totalQuestions}</span> سؤال
                    <span className="mx-1.5 text-slate-300">·</span>
                    <span>{part.repeatedGroups.length} متكرر ({part.repeatedTotalQuestions})</span>
                    <span className="mx-1.5 text-slate-300">·</span>
                    <span>{part.uniqueQuestions.length} فريد</span>
                    {answeredCount > 0 && (
                      <>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span className="font-bold text-teal-800">
                          محلول {answeredCount}/{cardTotal}
                        </span>
                      </>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 group-hover:translate-x-[-2px] transition-transform shrink-0 whitespace-nowrap">
                    <span>فتح المحور</span>
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="cycles-heading" className="bg-[#f4f6f5] border border-[#bec8c3] rounded-xl p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="cycles-heading" className="text-lg font-bold text-slate-900">
            الملفات والدورات المقروءة ({cycles.length} دورات)
          </h2>
          <span className="text-xs text-slate-600 font-mono-num">
            المجموع الكلي: {totalQuestions} سؤالاً
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#c8d1cc] text-xs text-slate-600">
                <th className="py-2.5 px-3 font-semibold">الدورة الامتحانية</th>
                <th className="py-2.5 px-3 font-semibold">إجمالي الأسئلة</th>
                <th className="py-2.5 px-3 font-semibold">أسئلة بحل معتمد</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d8dfdb]">
              {cycles.map((cycle) => (
                <tr key={cycle.id} className="hover:bg-[#eaf0ed]">
                  <td className="py-2.5 px-3 font-medium text-slate-900">{cycle.name}</td>
                  <td className="py-2.5 px-3 font-mono-num text-slate-700">{cycle.totalQuestions}</td>
                  <td className="py-2.5 px-3 font-mono-num text-slate-700">{cycle.gradableQuestions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
