export type AxisId =
  | 'endo_restorative'
  | 'oral_med_rad'
  | 'pediatric_prev'
  | 'perio'
  | 'prosth'
  | 'surgery';

export type OptionLetter = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export interface QuestionOption {
  letter: OptionLetter;
  text: string;
}

export interface Question {
  id: string;
  cycleId: string;
  cycleName: string;
  numberInCycle: number;
  axis: AxisId;
  text: string;
  options: QuestionOption[];
  /** Strictly from the red circle in the PDF; null if the PDF had no unambiguous red circle */
  correctOption: OptionLetter | null;
  note?: string;
  explanation?: string;
}

export interface AxisInfo {
  id: AxisId;
  title: string;
  shortTitle: string;
  description: string;
  examWeightPercent: number;
}

export interface DuplicateGroup {
  groupId: string;
  axis: AxisId;
  canonicalQuestion: Question;
  occurrences: Question[];
  repeatCount: number;
  similarityKind: 'exact' | 'similar';
}

export interface AxisBankPartition {
  axis: AxisInfo;
  totalQuestions: number;
  repeatedGroups: DuplicateGroup[];
  repeatedTotalQuestions: number;
  uniqueQuestions: Question[];
}

export interface ExamAnswerRecord {
  questionId: string;
  selectedOption: OptionLetter | null;
}

export interface ExamAxisBreakdown {
  axisId: AxisId;
  axisTitle: string;
  total: number;
  correct: number;
  wrong: number;
  unanswered: number;
  percentage: number;
}

export interface GradedQuestionResult {
  question: Question;
  selectedOption: OptionLetter | null;
  isCorrect: boolean;
  isUnanswered: boolean;
}

export interface ExamGradeReport {
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  percentage: number;
  passed: boolean;
  axisBreakdown: ExamAxisBreakdown[];
  items: GradedQuestionResult[];
}
