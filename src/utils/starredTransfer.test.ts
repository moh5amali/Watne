import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STARRED_SEEDED_KEY,
  STARRED_STORAGE_KEY,
  buildTransferPayload,
  formatDefaultStarredSnippet,
  loadAndSeedStarredIds,
  parseTransferPayload,
} from './starredTransfer';
import type { StorageLike } from './progressStorage';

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

test('loadAndSeedStarredIds seeds default IDs once and respects later unstarring', () => {
  const validIds = new Set(['q1', 'q2', 'q3', 'q4']);
  const storage = createMemoryStorage();

  // Initial load seeds default IDs
  const initial = loadAndSeedStarredIds(validIds, ['q1', 'q2'], storage);
  assert.deepEqual(initial, ['q1', 'q2']);

  // User unstars q1 -> q1 remains in seeded set so reload does not resurrect q1
  storage.setItem(STARRED_STORAGE_KEY, JSON.stringify(['q2']));
  const afterUnstar = loadAndSeedStarredIds(validIds, ['q1', 'q2'], storage);
  assert.deepEqual(afterUnstar, ['q2']);

  // Adding a brand new default ID (q3) in code merges q3 once while preserving user's choice on q1
  const afterNewDefault = loadAndSeedStarredIds(validIds, ['q1', 'q2', 'q3'], storage);
  assert.deepEqual(afterNewDefault, ['q2', 'q3']);
  assert.ok(JSON.parse(storage.getItem(STARRED_SEEDED_KEY)!).includes('q3'));
});

test('buildTransferPayload, formatDefaultStarredSnippet, and parseTransferPayload round-trip cleanly', () => {
  const validIds = new Set(['q1', 'q2', 'q3']);
  const payload = buildTransferPayload(['q1', 'q3'], { q1: 'B', q2: 'D' });
  const json = JSON.stringify(payload);

  const parsedJson = parseTransferPayload(json, validIds);
  assert.deepEqual(parsedJson, {
    starredIds: ['q1', 'q3'],
    selectedAnswers: { q1: 'B', q2: 'D' },
  });

  const snippet = formatDefaultStarredSnippet(['q1', 'q3']);
  const parsedSnippet = parseTransferPayload(snippet, validIds);
  assert.deepEqual(parsedSnippet, {
    starredIds: ['q1', 'q3'],
    selectedAnswers: {},
  });

  assert.equal(parseTransferPayload('invalid text', validIds), null);
});
