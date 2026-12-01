import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AXIS_ANSWERS_STORAGE_KEY,
  NAV_STATE_STORAGE_KEY,
  clearAnswersForIds,
  countAnsweredInIds,
  readStoredAxisAnswers,
  readStoredNavState,
  writeStoredAxisAnswers,
  writeStoredNavState,
  type StorageLike,
} from './progressStorage';

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

test('readStoredAxisAnswers filters invalid IDs, invalid option letters, and malformed JSON', () => {
  const validIds = new Set(['q1', 'q2', 'q3']);
  const storage = createMemoryStorage({
    [AXIS_ANSWERS_STORAGE_KEY]: JSON.stringify({
      q1: 'A',
      q2: 'Z',
      unknown_id: 'B',
      q3: 'C',
    }),
  });

  assert.deepEqual(readStoredAxisAnswers(validIds, storage), {
    q1: 'A',
    q3: 'C',
  });

  const corruptStorage = createMemoryStorage({
    [AXIS_ANSWERS_STORAGE_KEY]: '{not valid json',
  });
  assert.deepEqual(readStoredAxisAnswers(validIds, corruptStorage), {});

  const throwingStorage: StorageLike = {
    getItem() {
      throw new Error('SecurityError');
    },
    setItem() {
      throw new Error('SecurityError');
    },
  };
  assert.deepEqual(readStoredAxisAnswers(validIds, throwingStorage), {});
});

test('writeStoredAxisAnswers persists answers and clearAnswersForIds removes only target axis IDs', () => {
  const validIds = new Set(['endo_1', 'endo_2', 'perio_1', 'surgery_1']);
  const storage = createMemoryStorage();
  const initial = {
    endo_1: 'B' as const,
    endo_2: 'D' as const,
    perio_1: 'A' as const,
    surgery_1: 'C' as const,
  };

  writeStoredAxisAnswers(initial, storage);
  assert.deepEqual(readStoredAxisAnswers(validIds, storage), initial);

  const afterClearEndo = clearAnswersForIds(initial, ['endo_1', 'endo_2']);
  assert.deepEqual(afterClearEndo, {
    perio_1: 'A',
    surgery_1: 'C',
  });
  assert.equal(countAnsweredInIds(afterClearEndo, ['endo_1', 'endo_2']), 0);
  assert.equal(countAnsweredInIds(afterClearEndo, ['perio_1', 'surgery_1']), 2);
});

test('readStoredNavState and writeStoredNavState round-trip valid navigation state safely', () => {
  const validAxes = new Set(['endo_restorative', 'surgery', 'perio']);
  const storage = createMemoryStorage();

  writeStoredNavState(
    {
      view: 'axis',
      selectedAxisId: 'surgery',
      axisTab: 'unique',
    },
    storage
  );

  assert.deepEqual(readStoredNavState(validAxes, storage), {
    view: 'axis',
    selectedAxisId: 'surgery',
    axisTab: 'unique',
  });

  const invalidStorage = createMemoryStorage({
    [NAV_STATE_STORAGE_KEY]: JSON.stringify({
      view: 'axis',
      selectedAxisId: 'nonexistent',
      axisTab: 'unique',
    }),
  });
  assert.equal(readStoredNavState(validAxes, invalidStorage), null);
});
