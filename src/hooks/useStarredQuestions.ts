import { useCallback, useEffect, useMemo, useState } from 'react';
import type { DuplicateGroup } from '../types/question';

const STORAGE_KEY = 'dental_bank_starred_questions_v1';

function readStoredStarredIds(validIds: Set<string>): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const result: string[] = [];
    for (const item of parsed) {
      if (typeof item === 'string' && validIds.has(item) && !seen.has(item)) {
        seen.add(item);
        result.push(item);
      }
    }
    return result;
  } catch {
    return [];
  }
}

export function useStarredQuestions(validIds: Set<string>) {
  const [starredIdList, setStarredIdList] = useState<string[]>(() =>
    readStoredStarredIds(validIds)
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(starredIdList));
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }, [starredIdList]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        setStarredIdList(readStoredStarredIds(validIds));
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [validIds]);

  const starredSet = useMemo(() => new Set(starredIdList), [starredIdList]);

  const toggleStar = useCallback((questionId: string, repeatGroup?: DuplicateGroup) => {
    setStarredIdList((prev) => {
      const prevSet = new Set(prev);
      if (repeatGroup) {
        const occIds = new Set(repeatGroup.occurrences.map((o) => o.id));
        const hasAnyStarred = repeatGroup.occurrences.some((o) => prevSet.has(o.id));
        if (hasAnyStarred) {
          return prev.filter((id) => !occIds.has(id));
        }
        return [questionId, ...prev.filter((id) => id !== questionId)];
      }

      if (prevSet.has(questionId)) {
        return prev.filter((id) => id !== questionId);
      }
      return [questionId, ...prev];
    });
  }, []);

  const restoreStars = useCallback(
    (ids: string[]) => {
      setStarredIdList((prev) => {
        const next = [...prev];
        const nextSet = new Set(next);
        for (const id of ids) {
          if (validIds.has(id) && !nextSet.has(id)) {
            nextSet.add(id);
            next.unshift(id);
          }
        }
        return next;
      });
    },
    [validIds]
  );

  const clearAllStars = useCallback(() => {
    setStarredIdList([]);
  }, []);

  return {
    starredIdList,
    starredSet,
    toggleStar,
    restoreStars,
    clearAllStars,
  };
}
