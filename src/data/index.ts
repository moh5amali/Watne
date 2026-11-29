import type { Question } from '../types/question';
import { AYLOL_2020_QUESTIONS } from './cycle_aylol_2020';
import { AYLOL_2021_QUESTIONS } from './cycle_aylol_2021';
import { APRIL_2022_QUESTIONS } from './cycle_april_2022';
import { APRIL_2023_QUESTIONS } from './cycle_april_2023';
import { DEC_2023_QUESTIONS } from './cycle_dec_2023';
import { JAN_2026_QUESTIONS } from './cycle_jan_2026';
import { MARCH_2024_QUESTIONS } from './cycle_march_2024';
import { NOV_2022_QUESTIONS } from './cycle_nov_2022';
import { SHABAT_2021_QUESTIONS } from './cycle_shabat_2021';
import { TISHREEN_2024_QUESTIONS } from './cycle_tishreen_2024';

export interface CycleSummary {
  id: string;
  name: string;
  totalQuestions: number;
  gradableQuestions: number;
}

export const CYCLE_DATASETS: { id: string; name: string; questions: Question[] }[] = [
  { id: 'jan_2026', name: 'دورة وطني أسنان 2026', questions: JAN_2026_QUESTIONS },
  { id: 'tishreen_2024', name: 'دورة تشرين 2024', questions: TISHREEN_2024_QUESTIONS },
  { id: 'march_2024', name: 'دورة أسنان ٣ - ٢٠٢٤', questions: MARCH_2024_QUESTIONS },
  { id: 'dec_2023', name: 'دورة كانون أول 2023', questions: DEC_2023_QUESTIONS },
  { id: 'april_2023', name: 'دورة نيسان 2023 المعدلة', questions: APRIL_2023_QUESTIONS },
  { id: 'nov_2022', name: 'دورة تشرين الثاني 2022', questions: NOV_2022_QUESTIONS },
  { id: 'april_2022', name: 'دورة نيسان 2022', questions: APRIL_2022_QUESTIONS },
  { id: 'aylol_2021', name: 'دورة أيلول 2021', questions: AYLOL_2021_QUESTIONS },
  { id: 'shabat_2021', name: 'دورة شباط 2021', questions: SHABAT_2021_QUESTIONS },
  { id: 'aylol_2020', name: 'دورة أيلول 2020', questions: AYLOL_2020_QUESTIONS },
];

export const CYCLES: CycleSummary[] = CYCLE_DATASETS.map((cycle) => ({
  id: cycle.id,
  name: cycle.name,
  totalQuestions: cycle.questions.length,
  gradableQuestions: cycle.questions.filter((q) => q.correctOption !== null).length,
}));

export const ALL_QUESTIONS: Question[] = CYCLE_DATASETS.flatMap((cycle) => cycle.questions);

export const GRADABLE_QUESTIONS: Question[] = ALL_QUESTIONS.filter((q) => q.correctOption !== null);
