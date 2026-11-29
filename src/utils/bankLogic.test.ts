import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_QUESTIONS, CYCLES, GRADABLE_QUESTIONS } from '../data/index';
import { AXES } from '../data/axes';
import {
  buildFullBankPartitions,
  generateRandomExam,
  gradeExam,
  normalizeArabicText,
} from './bankLogic';

function makeSeededRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test('full bank loads all 10 exam cycles with at least 1100 questions', () => {
  assert.equal(CYCLES.length, 10);
  assert.ok(
    ALL_QUESTIONS.length >= 1100,
    `Expected >= 1100 questions, got ${ALL_QUESTIONS.length}`
  );
  assert.ok(
    GRADABLE_QUESTIONS.length >= 1100,
    `Expected >= 1100 gradable questions, got ${GRADABLE_QUESTIONS.length}`
  );

  // Every question has unique ID and valid options + red-circle answer if non-null
  const ids = new Set<string>();
  for (const q of ALL_QUESTIONS) {
    assert.ok(!ids.has(q.id), `Duplicate question id: ${q.id}`);
    ids.add(q.id);
    assert.ok(q.options.length >= 3, `Too few options on ${q.id}`);
    if (q.correctOption !== null) {
      assert.ok(
        q.options.some((o) => o.letter === q.correctOption),
        `Correct option ${q.correctOption} missing from options on ${q.id}`
      );
    }
  }
});

test('all 6 axes partition questions losslessly into repeated groups and unique questions', () => {
  const partitions = buildFullBankPartitions(ALL_QUESTIONS);
  let accountedTotal = 0;

  for (const axis of AXES) {
    const part = partitions[axis.id];
    assert.ok(part.totalQuestions >= 100, `Axis ${axis.id} has ${part.totalQuestions} questions`);
    assert.ok(
      part.repeatedGroups.length > 0,
      `Expected repeated groups in axis ${axis.id}`
    );
    assert.ok(
      part.uniqueQuestions.length > 0,
      `Expected unique questions in axis ${axis.id}`
    );
    assert.equal(
      part.repeatedTotalQuestions + part.uniqueQuestions.length,
      part.totalQuestions,
      `Partition invariant failed for axis ${axis.id}`
    );
    accountedTotal += part.totalQuestions;
  }

  assert.equal(accountedTotal, ALL_QUESTIONS.length);
});

test('similarity clustering groups known recurring national exam questions across cycles', () => {
  const partitions = buildFullBankPartitions(ALL_QUESTIONS);

  // Oral med: trigeminal neuralgia carbamazepine question repeats many times
  const trigeminalGroup = partitions.oral_med_rad.repeatedGroups.find((grp) =>
    grp.canonicalQuestion.text.includes('مثلث التوائم')
  );
  assert.ok(trigeminalGroup, 'Expected trigeminal neuralgia cluster in oral_med_rad');
  assert.ok(
    trigeminalGroup.repeatCount >= 4,
    `Expected >= 4 repeats for trigeminal neuralgia, got ${trigeminalGroup.repeatCount}`
  );

  // Pediatric: early childhood caries / night milk feeding repeats across cycles
  const eccGroup = partitions.pediatric_prev.repeatedGroups.find((grp) =>
    normalizeArabicText(grp.canonicalQuestion.text).includes('الطفوله المبكره')
  );
  assert.ok(eccGroup, 'Expected early childhood caries cluster in pediatric_prev');
  assert.ok(eccGroup.repeatCount >= 2);
});

test('generateRandomExam draws 120 unique gradable questions grouped consecutively by axis weights', () => {
  const weightedExam = generateRandomExam(ALL_QUESTIONS, 120, {
    mode: 'weighted',
    rng: makeSeededRng(42),
  });
  assert.equal(weightedExam.length, 120);

  const uniqueIds = new Set(weightedExam.map((q) => q.id));
  assert.equal(uniqueIds.size, 120);

  for (const q of weightedExam) {
    assert.notEqual(q.correctOption, null);
  }

  // Verify questions appear in contiguous blocks per axis matching AXES order & weights
  const seenAxes: string[] = [];
  let prevAxis = '';
  for (const q of weightedExam) {
    if (q.axis !== prevAxis) {
      assert.ok(!seenAxes.includes(q.axis), `Axis ${q.axis} appeared non-contiguously`);
      seenAxes.push(q.axis);
      prevAxis = q.axis;
    }
  }
  assert.deepEqual(
    seenAxes,
    AXES.map((a) => a.id)
  );
  assert.equal(weightedExam.filter((q) => q.axis === 'endo_restorative').length, 24);
  assert.equal(weightedExam.filter((q) => q.axis === 'oral_med_rad').length, 18);
  assert.equal(weightedExam.filter((q) => q.axis === 'pediatric_prev').length, 18);
  assert.equal(weightedExam.filter((q) => q.axis === 'perio').length, 12);
  assert.equal(weightedExam.filter((q) => q.axis === 'prosth').length, 24);
  assert.equal(weightedExam.filter((q) => q.axis === 'surgery').length, 24);
});

test('gradeExam scores answers strictly against PDF red-circle correctOption', () => {
  const exam = generateRandomExam(ALL_QUESTIONS, 120, {
    mode: 'weighted',
    rng: makeSeededRng(7),
  });

  const answers: Record<string, typeof exam[number]['correctOption']> = {};
  // First 75 correct, next 25 wrong, last 20 unanswered
  exam.forEach((q, idx) => {
    if (idx < 75) {
      answers[q.id] = q.correctOption!;
    } else if (idx < 100) {
      const wrongOpt = q.options.find((o) => o.letter !== q.correctOption)!;
      answers[q.id] = wrongOpt.letter;
    }
  });

  const report = gradeExam(exam, answers as Record<string, any>);
  assert.equal(report.totalQuestions, 120);
  assert.equal(report.correctCount, 75);
  assert.equal(report.wrongCount, 25);
  assert.equal(report.unansweredCount, 20);
  assert.equal(report.percentage, 62.5);
  assert.equal(report.passed, true);

  const axisSum = report.axisBreakdown.reduce((s, a) => s + a.total, 0);
  assert.equal(axisSum, 120);
});
