import type { AxisId, OptionLetter, Question } from '../types/question';

const LETTERS: OptionLetter[] = ['A', 'B', 'C', 'D', 'E', 'F'];

export type RawQuestionTuple = [
  numberInCycle: number,
  axis: AxisId,
  text: string,
  options: string[],
  correctOption: OptionLetter | null,
  note?: string,
];

export function buildCycleQuestions(
  cycleId: string,
  cycleName: string,
  rows: RawQuestionTuple[],
  explanations?: Record<number, string>
): Question[] {
  return rows.map(([numberInCycle, axis, text, options, correctOption, note]) => {
    const explanation = explanations?.[numberInCycle];
    return {
      id: `${cycleId}_q${numberInCycle}`,
      cycleId,
      cycleName,
      numberInCycle,
      axis,
      text: text.trim(),
      options: options.map((optText, idx) => ({
        letter: LETTERS[idx],
        text: optText.trim(),
      })),
      correctOption,
      ...(note ? { note } : {}),
      ...(explanation ? { explanation } : {}),
    };
  });
}
