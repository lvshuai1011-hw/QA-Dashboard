import { describe, expect, it } from 'vitest';
import { calculateAccuracy, diffQuestionBank, findDuplicateIds, findRegressions } from '../utils/workflow';
import type { Judgement, Question } from '../data/types';
import { getJudgements, rootClusters } from '../data/mock';

const judgement = (test_id: string, result: Judgement['result']): Judgement => ({
  test_id,
  question: `合成问题 ${test_id}`,
  result,
  reason: '合成判定理由',
  root_layer: 'prompt',
  gt_status: 'correct',
  model_value: '42',
  actual_value: '42',
  gt_correction: '无',
  evidence: ['trace.json'],
});

const question = (test_id: string, prompt = '合成问题'): Question => ({
  test_id,
  question: prompt,
  expected: '42',
  gt_status: 'correct',
  root_layer: 'prompt',
  domain: '数值核对',
  updated_at: '2026-12-20',
});

describe('回归指标', () => {
  it('按 PASS / (PASS + FAIL) 计算准确率', () => {
    expect(calculateAccuracy(47, 29)).toBe(61.8);
    expect(calculateAccuracy(44, 32)).toBe(57.9);
    expect(calculateAccuracy(0, 0)).toBe(0);
  });

  it('只把基线 PASS 且本版 FAIL 识别为回退', () => {
    const baseline = [judgement('TC-001', 'PASS'), judgement('TC-002', 'PASS'), judgement('TC-003', 'FAIL')];
    const current = [judgement('TC-001', 'FAIL'), judgement('TC-002', 'ENV'), judgement('TC-003', 'FAIL')];
    expect(findRegressions(baseline, current)).toEqual(['TC-001']);
  });
});

describe('失败聚类', () => {
  it('每个 FAIL 只属于一个统一问题，且归因层一致', () => {
    const failedIds = getJudgements('v8').filter((item) => item.result === 'FAIL').map((item) => item.test_id);
    const clusteredIds = rootClusters.flatMap((cluster) => cluster.testIds);
    expect(new Set(clusteredIds).size).toBe(clusteredIds.length);
    expect([...clusteredIds].sort()).toEqual([...failedIds].sort());
    rootClusters.forEach((cluster) => {
      cluster.testIds.forEach((id) => {
        expect(getJudgements('v8').find((item) => item.test_id === id)?.root_layer).toBe(cluster.layer);
      });
    });
  });
});

describe('题库规则', () => {
  it('返回重复 test_id 且不重复报告', () => {
    expect(findDuplicateIds(['TC-001', 'TC-002', 'TC-001', 'TC-002', 'TC-002'])).toEqual(['TC-001', 'TC-002']);
  });

  it('区分新增、冲突和未变化题目', () => {
    const current = [question('TC-001'), question('TC-002')];
    const incoming = [question('TC-001'), question('TC-002', '修改后的合成问题'), question('TC-003')];
    const result = diffQuestionBank(current, incoming);
    expect(result.newItems.map((item) => item.test_id)).toEqual(['TC-003']);
    expect(result.conflicts.map((item) => item.test_id)).toEqual(['TC-002']);
    expect(result.unchanged).toBe(1);
  });
});
