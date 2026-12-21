import type { AppSettings, EnvironmentConfig, Judgement, Question, Result, RootCluster, RootLayer, ScheduleRecord, Version } from './types';
import { calculateAccuracy, findRegressions } from '../utils/workflow';

const layers: RootLayer[] = ['prompt', 'skill', 'js', 'ontology', 'rdb-mapping', 'csv', 'knowledge', 'tool-failure', 'data', 'env', 'eval'];
const domains = ['数值核对', '实体消歧', '时间推断', '多表联查', '文本归纳'];

export const questions: Question[] = Array.from({ length: 79 }, (_, index) => {
  const n = index + 1;
  const id = `TC-${String(n).padStart(3, '0')}`;
  return {
    test_id: id,
    question: `${domains[index % domains.length]}场景 ${String(n).padStart(2, '0')}：根据合成业务记录完成计算并说明依据`,
    expected: index % 3 === 0 ? '42.00' : index % 3 === 1 ? '华东样例主体' : '2026-11-30',
    gt_status: n === 52 ? 'needs_review' : n === 63 ? 'incorrect' : 'correct',
    root_layer: layers[index % layers.length],
    domain: domains[index % domains.length],
    updated_at: `2026-12-${String((index % 18) + 1).padStart(2, '0')}`,
  };
});

function makeJudgement(question: Question, result: Result, version: string): Judgement {
  const n = Number(question.test_id.slice(-3));
  const isPass = result === 'PASS';
  const isEnv = result === 'ENV';
  return {
    test_id: question.test_id,
    question: question.question,
    result,
    reason: isPass
      ? `模型值与实算值一致；已核对第 ${((n % 4) + 1)} 条合成证据，单位与时间窗口均正确。`
      : isEnv
        ? '执行器在设定超时内未收到工具响应，本题不参与准确率分母，需检查环境后系统侧重跑。'
        : n % 2 === 0
          ? '模型将汇总口径理解为含未结算记录，实算时仅应纳入已结算记录，导致终值偏差。'
          : '实体消歧时选中了同名历史主体，当前问题指定的是有效主体；证据链在第 2 步发生偏移。',
    root_layer: isEnv ? 'env' : isPass ? question.root_layer : n % 3 === 0 ? 'rdb-mapping' : n % 3 === 1 ? 'skill' : 'ontology',
    gt_status: question.gt_status,
    model_value: isPass ? question.expected : isEnv ? '—' : question.expected === '42.00' ? '46.00' : '历史样例主体',
    actual_value: isEnv ? '—' : question.expected,
    gt_correction: question.gt_status === 'correct' ? '无，GT 已确认' : question.gt_status === 'needs_review' ? '需复核统计截止日期，暂按 2026-11-30' : 'GT 原值遗漏过滤条件，已建议改为 42.00',
    evidence: [`${version}/${question.test_id}/trace.json`, `${version}/${question.test_id}/evidence.md`],
  };
}

function resultFor(version: string, n: number): Result {
  if (n >= 77) return 'ENV';
  if (version === 'v8') return n <= 47 ? 'PASS' : 'FAIL';
  if (version === 'v7') return n <= 42 || n === 48 || n === 49 ? 'PASS' : 'FAIL';
  return n <= 41 ? 'PASS' : 'FAIL';
}

export function getJudgements(version: string): Judgement[] {
  return questions.map((question, index) => makeJudgement(question, resultFor(version, index + 1), version));
}

const countsFor = (items: Judgement[]): Record<Result, number> => ({
  PASS: items.filter((item) => item.result === 'PASS').length,
  FAIL: items.filter((item) => item.result === 'FAIL').length,
  ENV: items.filter((item) => item.result === 'ENV').length,
  MISSING: items.filter((item) => item.result === 'MISSING').length,
});

const v8Items = getJudgements('v8');
const v7Items = getJudgements('v7');
const v6Items = getJudgements('v6');
const v8Counts = countsFor(v8Items);
const v7Counts = countsFor(v7Items);
const v6Counts = countsFor(v6Items);

export const initialVersions: Version[] = [
  { id: 'v9', status: '待运行', baseline: 'v8', accuracy: 0, change: 0, regressions: 0, reason: '验证提示词泛化修复', created_at: '2026-12-21 09:30', environment: '合成日常环境', asset_version: 'agent@9f2c7a1', counts: { PASS: 0, FAIL: 0, ENV: 0, MISSING: 79 }, review: '停在待审核' },
  { id: 'v8', status: '修复中', baseline: 'v7', accuracy: calculateAccuracy(v8Counts.PASS, v8Counts.FAIL), change: Math.round((calculateAccuracy(v8Counts.PASS, v8Counts.FAIL) - calculateAccuracy(v7Counts.PASS, v7Counts.FAIL)) * 10) / 10, regressions: findRegressions(v7Items, v8Items).length, reason: '修复多表联查与实体消歧回退', created_at: '2026-12-20 22:15', environment: '合成日常环境', asset_version: 'agent@7ad41c9', counts: v8Counts, review: '停在待审核' },
  { id: 'v7', status: '已关闭', baseline: 'v6', accuracy: calculateAccuracy(v7Counts.PASS, v7Counts.FAIL), change: 4.7, regressions: 4, reason: '每日全量回归', created_at: '2026-12-19 22:00', environment: '合成日常环境', asset_version: 'agent@51b82de', counts: v7Counts, review: '自动采纳' },
  { id: 'v6', status: '已上传', baseline: 'v5', accuracy: 53.2, change: 2.1, regressions: 3, reason: '修复时间窗口解析', created_at: '2026-12-18 22:00', environment: '合成归档环境', asset_version: 'agent@304fa11', counts: v6Counts, review: '自动采纳' },
  { id: 'v5', status: '批跑中', baseline: 'v4', accuracy: 0, change: 0, regressions: 0, reason: '每日全量回归', created_at: '2026-12-17 22:00', environment: '合成日常环境', asset_version: 'agent@c219a6f', counts: { PASS: 18, FAIL: 9, ENV: 0, MISSING: 52 }, review: '自动采纳' },
  { id: 'v4', status: '判定中', baseline: 'v3', accuracy: 51.1, change: -1.4, regressions: 5, reason: '核对本体映射改动', created_at: '2026-12-16 22:00', environment: '合成日常环境', asset_version: 'agent@1fd730b', counts: { PASS: 39, FAIL: 37, ENV: 3, MISSING: 0 }, review: '停在待审核' },
];

export const rootClusters: RootCluster[] = [
  { id: 'RC-01', title: '结算状态过滤条件遗漏', phenomenon: '汇总值系统性偏高，均包含未结算记录', layer: 'rdb-mapping', testIds: ['TC-048', 'TC-051', 'TC-054', 'TC-057', 'TC-060'], fix: '在通用聚合技能中增加结算状态检查，并将过滤条件下推到业务查询。', adopted: true, files: ['skills/aggregate_check/SKILL.md', 'rdb-mapping/synthetic_orders.yaml'] },
  { id: 'RC-02', title: '同名实体选择偏移', phenomenon: '历史主体与有效主体同名时优先选择历史记录', layer: 'ontology', testIds: ['TC-049', 'TC-053', 'TC-056', 'TC-059'], fix: '本体约束增加有效状态优先规则，保留候选实体及排除原因到证据链。', adopted: false, files: ['ontology/synthetic_entity.yaml'] },
  { id: 'RC-03', title: '日期窗口右边界误用', phenomenon: '跨月问题多计入次月首日数据', layer: 'skill', testIds: ['TC-055', 'TC-062', 'TC-068'], fix: '统一为左闭右开区间，并在日期归一化后输出规范化窗口。', adopted: true, files: ['skills/date_window/SKILL.md'] },
];

export const scheduleRecords: ScheduleRecord[] = [
  { id: 'S-1042', time: '2026-12-21 02:00', scope: '全量 · 79 题', result: '执行', reason: '生成 v9，等待运行', version: 'v9' },
  { id: 'S-1041', time: '2026-12-20 02:00', scope: '全量 · 79 题', result: '执行', reason: '生成 v8，已完成判定', version: 'v8' },
  { id: 'S-1040', time: '2026-12-19 02:00', scope: '全量 · 79 题', result: '跳过', reason: '上一批跑尚未关闭', version: '—' },
  { id: 'S-1039', time: '2026-12-18 02:00', scope: '全量 · 79 题', result: '失败', reason: '合成环境同步超时，未创建版本', version: '—' },
];

export const assetFiles = [
  { path: 'skills/aggregate_check/SKILL.md', type: 'SKILL', change: 'M', summary: '+18 −6' },
  { path: 'skills/date_window/SKILL.md', type: 'SKILL', change: 'M', summary: '+9 −3' },
  { path: 'scripts/normalize_window.js', type: 'JS', change: 'M', summary: '+12 −4' },
  { path: 'ontology/synthetic_entity.yaml', type: '本体', change: 'M', summary: '+7 −1' },
  { path: 'rdb-mapping/synthetic_orders.yaml', type: 'rdb-mapping', change: 'M', summary: '+5 −2' },
  { path: 'prompts/judge_system.txt', type: '提示词', change: 'M', summary: '+3 −3' },
];

export const initialEnvironments: EnvironmentConfig[] = [
  { id: 'env-daily', name: '合成日常环境', api_base: 'https://api.synthetic.internal/v1', api_key: 'configured', bastion_host: 'bastion.synthetic.internal', bastion_user: 'runner', bastion_password: 'configured', business_db: 'postgresql://db.synthetic.internal:5432/business', business_user: 'readonly', business_password: 'configured', graph_db: 'bolt://graph.synthetic.internal:7687', graph_password: 'configured', trace_service: 'https://trace.synthetic.internal', is_default: true },
  { id: 'env-archive', name: '合成归档环境', api_base: 'https://archive-api.synthetic.internal/v1', api_key: 'configured', bastion_host: 'archive-bastion.synthetic.internal', bastion_user: 'runner', bastion_password: 'configured', business_db: 'postgresql://archive-db.synthetic.internal:5432/business', business_user: 'readonly', business_password: 'configured', graph_db: 'bolt://archive-graph.synthetic.internal:7687', graph_password: '', trace_service: 'https://archive-trace.synthetic.internal', is_default: false },
];

export const defaultSettings: AppSettings = {
  work_root: '/workspace/vsa_synthetic',
  question_file: '/workspace/vsa_synthetic/data/questions.xlsx',
  asset_repo: '/workspace/vsa_synthetic/agent_assets',
  executor: 'dsh',
  custom_executor: '',
  judge_concurrency: 4,
  concurrency: 6,
  budget: 80,
  timeout: 180,
};
