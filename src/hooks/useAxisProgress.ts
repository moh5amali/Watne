import { useCallback, useEffect, useState } from 'react';
import type { OptionLetter } from '../types/question';
import {
  AXIS_ANSWERS_STORAGE_KEY,
  clearAnswersForIds,
  readStoredAxisAnswers,
  writeStoredAxisAnswers,
} from '../utils/progressStorage';

export function useAxisProgress(validIds: Set<string>) {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, OptionLetter>>(() =>
    readStoredAxisAnswers(validIds)
  );

  useEffect(() => {
    writeStoredAxisAnswers(selectedAnswers);
  }, [selectedAnswers]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === AXIS_ANSWERS_STORAGE_KEY) {
        setSelectedAnswers(readStoredAxisAnswers(validIds));
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [validIds]);

  const selectAnswer = useCallback((questionId: string, option: OptionLetter) => {
    setSelectedAnswers((prev) => {
      if (prev[questionId] === option) return prev;
      return { ...prev, [questionId]: option };
    });
  }, []);

  const clearProgressForIds = useCallback((targetIds: Iterable<string>) => {
    setSelectedAnswers((prev) => clearAnswersForIds(prev, targetIds));
  }, []);

  const mergeAnswers = useCallback(
    (incoming: Record<string, OptionLetter>) => {
      setSelectedAnswers((prev) => {
        const next = { ...prev };
        let changed = false;
        for (const [id, opt] of Object.entries(incoming)) {
          if (validIds.has(id) && next[id] !== opt) {
            next[id] = opt;
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    },
    [validIds]
  );

  return {
    selectedAnswers,
    selectAnswer,
    clearProgressForIds,
    mergeAnswers,
  };
}
