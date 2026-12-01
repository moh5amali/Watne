import type { OptionLetter } from '../types/question';
import { isValidOptionLetter, type StorageLike } from './progressStorage';

export const STARRED_STORAGE_KEY = 'dental_bank_starred_questions_v1';
export const STARRED_SEEDED_KEY = 'dental_bank_starred_seeded_v1';

export interface BankTransferPayload {
  version: 1;
  exportedAt: string;
  starredIds: string[];
  selectedAnswers: Record<string, OptionLetter>;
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

function readStringArray(raw: string | null, validIds: Set<string>): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of parsed) {
      if (typeof item === 'string' && validIds.has(item) && !seen.has(item)) {
        seen.add(item);
        out.push(item);
      }
    }
    return out;
  } catch {
    return [];
  }
}

export function loadAndSeedStarredIds(
  validIds: Set<string>,
  defaultIds: string[],
  storage?: StorageLike | null
): string[] {
  const target = resolveStorage(storage);
  const validDefaults = defaultIds.filter((id, idx) => validIds.has(id) && defaultIds.indexOf(id) === idx);
  if (!target) return validDefaults;

  try {
    const existing = readStringArray(target.getItem(STARRED_STORAGE_KEY), validIds);
    const seeded = new Set(readStringArray(target.getItem(STARRED_SEEDED_KEY), validIds));

    const existingSet = new Set(existing);
    const newlyAddedDefaults: string[] = [];
    let seededChanged = false;

    for (const id of validDefaults) {
      if (!seeded.has(id)) {
        seeded.add(id);
        seededChanged = true;
        if (!existingSet.has(id)) {
          existingSet.add(id);
          newlyAddedDefaults.push(id);
        }
      }
    }

    const merged = [...existing, ...newlyAddedDefaults];
    if (seededChanged || (newlyAddedDefaults.length > 0 && target.getItem(STARRED_STORAGE_KEY) === null)) {
      target.setItem(STARRED_SEEDED_KEY, JSON.stringify(Array.from(seeded)));
      target.setItem(STARRED_STORAGE_KEY, JSON.stringify(merged));
    }
    return merged;
  } catch {
    return validDefaults;
  }
}

export function writeStoredStarredIds(ids: string[], storage?: StorageLike | null): void {
  const target = resolveStorage(storage);
  if (!target) return;
  try {
    target.setItem(STARRED_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore quota or restricted storage errors
  }
}

export function buildTransferPayload(
  starredIds: string[],
  selectedAnswers: Record<string, OptionLetter>
): BankTransferPayload {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    starredIds: [...starredIds],
    selectedAnswers: { ...selectedAnswers },
  };
}

export function parseTransferPayload(
  rawText: string,
  validIds: Set<string>
): { starredIds: string[]; selectedAnswers: Record<string, OptionLetter> } | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  // Support pasting either JSON backup, JSON array, or TypeScript snippet from defaultStarred.ts
  let candidateText = trimmed;
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
    const eqArrayMatch = trimmed.match(/=\s*(\[[\s\S]*\])/);
    const bracketMatch = eqArrayMatch ? eqArrayMatch[1] : trimmed.match(/\[[\s\S]*\]/)?.[0];
    if (!bracketMatch) return null;
    candidateText = bracketMatch.replace(/'/g, '"').replace(/,\s*\]/g, ']');
  } else if (trimmed.startsWith('[')) {
    candidateText = trimmed.replace(/'/g, '"').replace(/,\s*\]/g, ']');
  }

  try {
    const parsed: unknown = JSON.parse(candidateText);
    if (Array.isArray(parsed)) {
      const seen = new Set<string>();
      const starredIds: string[] = [];
      for (const item of parsed) {
        if (typeof item === 'string' && validIds.has(item) && !seen.has(item)) {
          seen.add(item);
          starredIds.push(item);
        }
      }
      if (starredIds.length === 0) return null;
      return { starredIds, selectedAnswers: {} };
    }

    if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;
      const starredIds: string[] = [];
      const seen = new Set<string>();
      if (Array.isArray(obj.starredIds)) {
        for (const item of obj.starredIds) {
          if (typeof item === 'string' && validIds.has(item) && !seen.has(item)) {
            seen.add(item);
            starredIds.push(item);
          }
        }
      }

      const selectedAnswers: Record<string, OptionLetter> = {};
      if (obj.selectedAnswers && typeof obj.selectedAnswers === 'object' && !Array.isArray(obj.selectedAnswers)) {
        for (const [key, val] of Object.entries(obj.selectedAnswers)) {
          if (validIds.has(key) && isValidOptionLetter(val)) {
            selectedAnswers[key] = val;
          }
        }
      }

      if (starredIds.length === 0 && Object.keys(selectedAnswers).length === 0) {
        return null;
      }
      return { starredIds, selectedAnswers };
    }

    return null;
  } catch {
    return null;
  }
}

export function formatDefaultStarredSnippet(starredIds: string[]): string {
  if (starredIds.length === 0) {
    return 'export const DEFAULT_STARRED_QUESTION_IDS: string[] = [];';
  }
  const lines = starredIds.map((id) => `  '${id}',`).join('\n');
  return `export const DEFAULT_STARRED_QUESTION_IDS: string[] = [\n${lines}\n];`;
}
