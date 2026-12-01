import { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Info, Star, XCircle } from 'lucide-react';
import { AXIS_MAP } from '../data/axes';
import type { DuplicateGroup, OptionLetter, Question } from '../types/question';
import { ExplanationModal, type ExplanationItem } from './ExplanationModal';

interface QuestionCardProps {
  question: Question;
  index: number;
  repeatGroup?: DuplicateGroup;
  forceShowSolution?: boolean;
  selectedOption?: OptionLetter | null;
  onSelectOption?: (letter: OptionLetter) => void;
  isStarred?: boolean;
  onToggleStar?: () => void;
  showAxisInMeta?: boolean;
}

export function QuestionCard({
  question,
  index,
  repeatGroup,
  forceShowSolution = false,
  selectedOption: controlledSelectedOption,
  onSelectOption,
  isStarred = false,
  onToggleStar,
  showAxisInMeta = false,
}: QuestionCardProps) {
  const [localSelectedOption, setLocalSelectedOption] = useState<OptionLetter | null>(null);
  const [showVariants, setShowVariants] = useState(false);
  const [modalPayload, setModalPayload] = useState<{
    questionText: string;
    items: ExplanationItem[];
  } | null>(null);

  const selectedOption =
    controlledSelectedOption !== undefined ? controlledSelectedOption : localSelectedOption;

  const isRevealed = forceShowSolution;

  const handleSelectOption = (letter: OptionLetter) => {
    if (onSelectOption) {
      onSelectOption(letter);
    } else {
      setLocalSelectedOption(letter);
    }
  };

  const cardExplanations: ExplanationItem[] = repeatGroup
    ? repeatGroup.occurrences
        .filter((occ) => Boolean(occ.explanation))
        .map((occ) => ({
          id: occ.id,
          sourceLabel: `${occ.cycleName} · سؤال ${occ.numberInCycle}`,
          text: occ.explanation!,
        }))
    : question.explanation
    ? [
        {
          id: question.id,
          sourceLabel: `${question.cycleName} · سؤال ${question.numberInCycle}`,
          text: question.explanation,
        },
      ]
    : [];

  const baseMetaText = repeatGroup
    ? `تكرر ${repeatGroup.repeatCount} مرات · ${
        repeatGroup.similarityKind === 'exact' ? 'تطابق تام' : 'صيغة متشابهة'
      } · ${repeatGroup.occurrences
        .map((o) => `${o.cycleName} (س${o.numberInCycle})`)
        .join(' · ')}`
    : `${question.cycleName} · سؤال ${question.numberInCycle}`;

  const cycleMetaText = showAxisInMeta
    ? `${AXIS_MAP[question.axis].title} · ${baseMetaText}`
    : baseMetaText;

  const hasVariants = Boolean(repeatGroup && repeatGroup.occurrences.length > 1);

  return (
    <article className="bg-[#f4f6f5] border-2 border-[#b5c1bb] rounded-xl p-5 sm:p-6 shadow-sm transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-3.5 border-b border-[#d0d9d4]">
        <p className="text-xs font-medium text-slate-700 leading-relaxed">{cycleMetaText}</p>
        <div className="flex items-center gap-2 shrink-0">
          {onToggleStar && (
            <button
              type="button"
              onClick={onToggleStar}
              aria-pressed={isStarred}
              aria-label={
                isStarred
                  ? 'إزالة السؤال من المميزة بنجمة'
                  : 'تمييز السؤال بنجمة للعودة لاحقاً'
              }
              title={isStarred ? 'إزالة من المميزة بنجمة' : 'تمييز بنجمة للعودة لاحقاً'}
              className={`h-7 px-2 rounded-lg border inline-flex items-center gap-1 text-xs font-bold transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                isStarred
                  ? 'border-amber-600 bg-amber-100 text-amber-900 hover:bg-amber-200'
                  : 'border-[#b5c1bb] bg-[#e6ece9] text-slate-700 hover:border-amber-600 hover:bg-amber-50 hover:text-amber-900'
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 ${
                  isStarred ? 'fill-amber-500 text-amber-600' : 'text-slate-600'
                }`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline whitespace-nowrap">
                {isStarred ? 'مميز' : 'نجمة'}
              </span>
            </button>
          )}
          {cardExplanations.length > 0 && (
            <button
              type="button"
              onClick={() =>
                setModalPayload({
                  questionText: question.text,
                  items: cardExplanations,
                })
              }
              aria-label="عرض شرح السؤال"
              title="عرض شرح السؤال"
              className="w-7 h-7 rounded-full border-2 border-teal-700 bg-[#dff0ec] text-teal-900 hover:bg-teal-700 hover:text-white font-mono-num text-sm font-extrabold flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              ?
            </button>
          )}
          <span className="font-mono-num text-xs font-bold text-slate-800 bg-[#e6ece9] border border-[#b5c1bb] px-2 py-0.5 rounded-md shrink-0">
            #{index + 1}
          </span>
        </div>
      </div>

      <h3 className="text-base sm:text-[17px] font-extrabold text-slate-950 leading-relaxed mb-4">
        {question.text}
      </h3>

      <div className="space-y-2.5">
        {question.options.map((opt) => {
          const isPdfCorrect = question.correctOption === opt.letter;
          const isSelected = selectedOption === opt.letter;

          let rowStyle =
            'border-[#b8c4be] bg-[#eaefec] text-slate-950 font-medium hover:border-slate-600 hover:bg-[#e1e8e4]';

          if (isRevealed) {
            if (isPdfCorrect) {
              rowStyle =
                'border-2 border-emerald-700 bg-[#d8f1e2] text-emerald-950 font-bold shadow-xs';
            } else if (isSelected && !isPdfCorrect) {
              rowStyle = 'border-2 border-rose-500 bg-[#fae5e5] text-rose-950 font-semibold';
            } else {
              rowStyle = 'border-[#cad3ce] bg-[#eef2ef] text-slate-800';
            }
          } else if (isSelected) {
            rowStyle = 'border-2 border-teal-800 bg-[#d5ebe7] text-slate-950 font-bold';
          }

          return (
            <button
              key={opt.letter}
              type="button"
              onClick={() => handleSelectOption(opt.letter)}
              aria-pressed={isSelected}
              className={`w-full text-right flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-sm transition-colors cursor-pointer ${rowStyle}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`font-mono-num w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 transition-colors ${
                    isRevealed && isPdfCorrect
                      ? 'border-2 border-emerald-800 bg-emerald-600 text-white'
                      : isRevealed && isSelected && !isPdfCorrect
                      ? 'border-2 border-rose-600 bg-rose-600 text-white'
                      : isSelected
                      ? 'border-2 border-teal-800 bg-teal-700 text-white'
                      : 'border-2 border-slate-500 bg-[#f6f8f7] text-slate-900'
                  }`}
                >
                  {opt.letter}
                </span>
                <span className="leading-relaxed break-words">{opt.text}</span>
              </div>

              {isRevealed && isPdfCorrect && (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-900 shrink-0 whitespace-nowrap">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  <span>الحل الصحيح</span>
                </span>
              )}

              {isRevealed && isSelected && !isPdfCorrect && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-800 shrink-0 whitespace-nowrap">
                  <XCircle className="w-4 h-4 text-rose-700" aria-hidden="true" />
                  <span>اختيارك</span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {isRevealed && question.correctOption === null && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-400 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-950 font-medium">
          <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            لا توجد إجابة منفردة محددة في الملف لهذا السؤال.
            {question.note ? ` (${question.note})` : ''}
          </span>
        </div>
      )}

      {isRevealed && question.correctOption !== null && question.note && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#b8c4be] bg-[#eaeef0] px-3.5 py-2 text-xs text-slate-800">
          <Info className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{question.note}</span>
        </div>
      )}

      {isRevealed && selectedOption !== null && question.correctOption !== null && (
        <div
          className={`mt-3 flex items-center gap-2 text-xs font-bold ${
            selectedOption === question.correctOption ? 'text-emerald-800' : 'text-rose-800'
          }`}
        >
          {selectedOption === question.correctOption ? (
            <>
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>إجابتك صحيحة ({question.correctOption})</span>
            </>
          ) : (
            <>
              <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                إجابتك ({selectedOption}) — الحل الصحيح من الملف هو ({question.correctOption})
              </span>
            </>
          )}
        </div>
      )}

      {hasVariants && repeatGroup && (
        <div className="mt-4 pt-3 border-t border-[#d0d9d4] flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setShowVariants((prev) => !prev)}
            aria-expanded={showVariants}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 hover:text-teal-950 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>عرض جميع صيغ التكرار ({repeatGroup.occurrences.length})</span>
            {showVariants ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      )}

      {repeatGroup && showVariants && (
        <div className="mt-3 pt-3 border-t border-[#d0d9d4] space-y-2.5">
          {repeatGroup.occurrences.map((occ) => {
            const correctText = occ.correctOption
              ? occ.options.find((o) => o.letter === occ.correctOption)?.text
              : null;
            return (
              <div
                key={occ.id}
                className="rounded-lg bg-[#e8eeeb] border border-[#b8c4be] p-3 text-xs space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-slate-700 font-semibold">
                  <div className="flex items-center gap-2">
                    <span>
                      {occ.cycleName} · سؤال {occ.numberInCycle}
                    </span>
                    {occ.explanation && (
                      <button
                        type="button"
                        onClick={() =>
                          setModalPayload({
                            questionText: occ.text,
                            items: [
                              {
                                id: occ.id,
                                sourceLabel: `${occ.cycleName} · سؤال ${occ.numberInCycle}`,
                                text: occ.explanation!,
                              },
                            ],
                          })
                        }
                        aria-label="عرض شرح هذه الصيغة"
                        title="عرض شرح هذه الصيغة"
                        className="w-6 h-6 rounded-full border-2 border-teal-700 bg-[#dff0ec] text-teal-900 hover:bg-teal-700 hover:text-white font-mono-num text-xs font-extrabold flex items-center justify-center transition-colors cursor-pointer shrink-0"
                      >
                        ?
                      </button>
                    )}
                  </div>
                  {occ.correctOption ? (
                    <span className="text-emerald-800 font-bold font-mono-num">
                      الحل الصحيح: {occ.correctOption}
                    </span>
                  ) : (
                    <span className="text-amber-800">بدون إجابة منفردة</span>
                  )}
                </div>
                <p className="text-slate-950 font-semibold leading-relaxed">{occ.text}</p>
                {correctText && (
                  <p className="text-slate-800">
                    <span className="font-bold text-emerald-800">الجواب: </span>
                    {correctText}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ExplanationModal
        isOpen={Boolean(modalPayload)}
        onClose={() => setModalPayload(null)}
        questionText={modalPayload?.questionText ?? ''}
        items={modalPayload?.items ?? []}
      />
    </article>
  );
}
