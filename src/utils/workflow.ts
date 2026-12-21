import type { Judgement, Question, QuestionConflict } from '../data/types';

export function calculateAccuracy(pass: number, fail: number): number {
  const total = pass + fail;
  return total === 0 ? 0 : Math.round((pass / total) * 1000) / 10;
}

export function findRegressions(baseline: Judgement[], current: Judgement[]): string[] {
  const currentById = new Map(current.map((item) => [item.test_id, item.result]));
  return baseline
    .filter((item) => item.result === 'PASS' && currentById.get(item.test_id) === 'FAIL')
    .map((item) => item.test_id);
}

export function findDuplicateIds(ids: string[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  ids.forEach((id) => {
    if (seen.has(id)) duplicates.add(id);
    seen.add(id);
  });
  return [...duplicates];
}

const questionFields: (keyof Question)[] = ['question', 'expected', 'gt_status', 'root_layer', 'domain', 'updated_at'];

export function diffQuestionBank(current: Question[], incoming: Question[]) {
  const currentById = new Map(current.map((item) => [item.test_id, item]));
  const newItems: Question[] = [];
  const conflicts: QuestionConflict[] = [];
  let unchanged = 0;

  incoming.forEach((item) => {
    const existing = currentById.get(item.test_id);
    if (!existing) {
      newItems.push(item);
      return;
    }
    const changedFields = questionFields.filter((field) => existing[field] !== item[field]);
    if (changedFields.length === 0) unchanged += 1;
    else conflicts.push({ test_id: item.test_id, current: existing, incoming: item, changedFields });
  });

  return { newItems, conflicts, unchanged };
}

export function mergeQuestions(current: Question[], incoming: Question[], mode: 'merge' | 'replace'): Question[] {
  if (mode === 'replace') return incoming;
  const incomingById = new Map(incoming.map((item) => [item.test_id, item]));
  const merged = current.map((item) => incomingById.get(item.test_id) ?? item);
  const currentIds = new Set(current.map((item) => item.test_id));
  return [...merged, ...incoming.filter((item) => !currentIds.has(item.test_id))];
}
