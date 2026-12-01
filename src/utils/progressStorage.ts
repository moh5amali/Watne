import type { AxisId, OptionLetter } from '../types/question';

export const AXIS_ANSWERS_STORAGE_KEY = 'dental_bank_axis_answers_v1';
export const NAV_STATE_STORAGE_KEY = 'dental_bank_nav_state_v1';

const VALID_OPTION_LETTERS = new Set<OptionLetter>(['A', 'B', 'C', 'D', 'E']);

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface PersistedNavState {
  view: 'overview' | 'axis' | 'starred';
  selectedAxisId: AxisId;
  axisTab: 'repeated' | 'unique';
}

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage !== undefined) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function isValidOptionLetter(value: unknown): value is OptionLetter {
  return typeof value === 'string' && VALID_OPTION_LETTERS.has(value as OptionLetter);
}

export function readStoredAxisAnswers(
  validIds: Set<string>,
  storage?: StorageLike | null
): Record<string, OptionLetter> {
  const target = resolveStorage(storage);
  if (!target) return {};

  try {
    const raw = target.getItem(AXIS_ANSWERS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }

    const result: Record<string, OptionLetter> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (validIds.has(key) && isValidOptionLetter(value)) {
        result[key] = value;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function writeStoredAxisAnswers(
  answers: Record<string, OptionLetter>,
  storage?: StorageLike | null
): void {
  const target = resolveStorage(storage);
  if (!target) return;

  try {
    target.setItem(AXIS_ANSWERS_STORAGE_KEY, JSON.stringify(answers));
  } catch {
    // Ignore quota or restricted storage errors
  }
}

export function clearAnswersForIds(
  answers: Record<string, OptionLetter>,
  targetIds: Iterable<string>
): Record<string, OptionLetter> {
  const toRemove = new Set(targetIds);
  if (toRemove.size === 0) return answers;

  let changed = false;
  const next: Record<string, OptionLetter> = {};
  for (const [id, option] of Object.entries(answers)) {
    if (toRemove.has(id)) {
      changed = true;
    } else {
      next[id] = option;
    }
  }
  return changed ? next : answers;
}

export function countAnsweredInIds(
  answers: Record<string, OptionLetter>,
  targetIds: Iterable<string>
): number {
  let count = 0;
  for (const id of targetIds) {
    if (answers[id] !== undefined) {
      count++;
    }
  }
  return count;
}

export function readStoredNavState(
  validAxes: Set<string>,
  storage?: StorageLike | null
): PersistedNavState | null {
  const target = resolveStorage(storage);
  if (!target) return null;

  try {
    const raw = target.getItem(NAV_STATE_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;

    const record = parsed as Record<string, unknown>;
    const view =
      record.view === 'overview' || record.view === 'axis' || record.view === 'starred'
        ? record.view
        : null;
    const selectedAxisId =
      typeof record.selectedAxisId === 'string' && validAxes.has(record.selectedAxisId)
        ? (record.selectedAxisId as AxisId)
        : null;
    const axisTab =
      record.axisTab === 'repeated' || record.axisTab === 'unique'
        ? record.axisTab
        : 'repeated';

    if (!view || !selectedAxisId) return null;
    return { view, selectedAxisId, axisTab };
  } catch {
    return null;
  }
}

export function writeStoredNavState(
  state: PersistedNavState,
  storage?: StorageLike | null
): void {
  const target = resolveStorage(storage);
  if (!target) return;

  try {
    target.setItem(NAV_STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or restricted storage errors
  }
}
