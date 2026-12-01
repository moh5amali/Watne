import { useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULT_STARRED_QUESTION_IDS } from '../data/defaultStarred';
import type { DuplicateGroup } from '../types/question';
import {
  STARRED_STORAGE_KEY,
  loadAndSeedStarredIds,
  writeStoredStarredIds,
} from '../utils/starredTransfer';

export function useStarredQuestions(validIds: Set<string>) {
  const [starredIdList, setStarredIdList] = useState<string[]>(() =>
    loadAndSeedStarredIds(validIds, DEFAULT_STARRED_QUESTION_IDS)
  );

  useEffect(() => {
    writeStoredStarredIds(starredIdList);
  }, [starredIdList]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STARRED_STORAGE_KEY) {
        setStarredIdList(loadAndSeedStarredIds(validIds, DEFAULT_STARRED_QUESTION_IDS));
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
