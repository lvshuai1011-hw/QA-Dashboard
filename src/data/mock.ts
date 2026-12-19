import type { CaseItem, ChangeFile, ConsoleSettings, EnvironmentConfig, GtStatus, QuestionBankItem, RootCluster, RootLayer, RunRecord, ScheduleRecord, Verdict, VersionSummary } from '../types'

export const flowStatusMeta = {
  pending: { label: '待运行', tone: 'neutral' },
  running: { label: '批跑中', tone: 'info' },
  judging: { label: '判定中', tone: 'warning' },
  fixing: { label: '修复中', tone: 'warning' },
  uploaded: { label: '已上传', tone: 'success' },
  closed: { label: '已关闭', tone: 'neutral' },
} as const

export const rootLayerLabels: Record<RootLayer, string> = {
  prompt: 'prompt', skill: 'skill', js: 'js', ontology: 'ontology', 'rdb-mapping': 'rdb-mapping', csv: 'csv', knowledge: 'knowledge', 'tool-failure': 'tool-failure', data: 'data', env: 'env', eval: 'eval',
}

export const initialVersions: VersionSummary[] = [
  { id: 'v9', status: 'judging', baseline: 'v8', environment: '标准验证环境', assetVersion: 'a91c7e2', reason: '每日定时全量回归', createdAt: '2026-12-19 09:42', counts: { PASS: 44, FAIL: 16, ENV: 2, MISSING: 1 }, regressions: 1, reviewMode: 'manual', scope: 'full', progress: 63 },
  { id: 'v8', status: 'uploaded', baseline: 'v7', environment: '标准验证环境', assetVersion: 'a91c7e2', reason: '修正时间窗口与聚合粒度', createdAt: '2026-12-18 02:30', counts: { PASS: 47, FAIL: 29, ENV: 3, MISSING: 0 }, regressions: 2, reviewMode: 'manual', scope: 'full', frozenAt: '2026-12-18 16:20' },
  { id: 'v7', status: 'closed', baseline: 'v6', environment: '标准验证环境', assetVersion: '7bd230c', reason: '统一金额字段精度', createdAt: '2026-12-17 02:30', counts: { PASS: 44, FAIL: 32, ENV: 3, MISSING: 0 }, regressions: 4, reviewMode: 'auto', scope: 'full', frozenAt: '2026-12-17 15:08' },
  { id: 'v6', status: 'fixing', baseline: 'v5', environment: '标准验证环境', assetVersion: '62ef91a', reason: '修复失败用例及上轮回退', createdAt: '2026-12-16 14:12', counts: { PASS: 42, FAIL: 34, ENV: 2, MISSING: 1 }, regressions: 3, reviewMode: 'manual', scope: 'failed' },
  { id: 'v5', status: 'uploaded', baseline: 'v4', environment: '隔离验证环境', assetVersion: 'f28a64d', reason: '更新库存映射与单位词典', createdAt: '2026-12-15 02:30', counts: { PASS: 40, FAIL: 34, ENV: 3, MISSING: 2 }, regressions: 5, reviewMode: 'auto', scope: 'full', frozenAt: '2026-12-15 13:46' },
  { id: 'v4', status: 'running', baseline: 'v3', environment: '标准验证环境', assetVersion: 'd912b08', reason: '自定义题号抽样验证', createdAt: '2026-12-14 17:26', counts: { PASS: 39, FAIL: 34, ENV: 4, MISSING: 2 }, regressions: 2, reviewMode: 'manual', scope: 'custom', progress: 41 },
  { id: 'v3', status: 'pending', baseline: 'v2', environment: '标准验证环境', assetVersion: 'c7441ab', reason: '手动补充全量基线', createdAt: '2026-12-13 11:05', counts: { PASS: 0, FAIL: 0, ENV: 0, MISSING: 79 }, regressions: 0, reviewMode: 'auto', scope: 'full', progress: 0 },
]

const domains = ['订单分析', '库存核算', '费用汇总', '交付跟踪', '采购统计', '经营指标']
const questionTemplates = [
  '统计 2026 年 11 月各仓库的 SKU 出库数量，并按数量降序排列。',
  '计算最近一个完整自然月已闭环订单的平均交付时长。',
  '汇总各产品线本季度的含税金额，保留两位小数。',
  '找出连续三个月库存周转天数上升的物料分组。',
  '按区域统计已发货但未签收的订单数量与占比。',
  '核对采购入账金额与验收金额不一致的记录数。',
  '统计各月度活跃合同的收入确认金额，排除测试单据。',
  '计算各仓库期末可用库存，不包含冻结与待检数量。',
  '列出交付逾期超过七天且尚未关闭的工单数量。',
  '按费用归属部门汇总本季度差旅与运输成本。',
  '计算各品类月度毛利率，并标记低于阈值的品类。',
  '统计上月新增供应商的首次验收通过率。',
]

export const initialQuestions: QuestionBankItem[] = Array.from({ length: 79 }, (_, index) => {
  const n = index + 1
  const gtStatus: GtStatus = [9, 27, 51, 73].includes(n) ? (n === 27 ? 'incorrect' : 'needs_review') : 'correct'
  return {
    testId: `TC-${String(n).padStart(3, '0')}`,
    question: questionTemplates[index % questionTemplates.length].replace('各', n % 3 === 0 ? '各个' : '各'),
    domain: domains[index % domains.length],
    difficulty: n % 7 === 0 ? '困难' : n % 3 === 0 ? '中等' : '简单',
    expected: n % 4 === 0 ? `${(n * 37.16).toFixed(2)} 元` : `${n * 13 + 42} 条`,
    gtStatus,
    sourceSheet: n % 2 === 0 ? '回归集-B' : '回归集-A',
    remark: gtStatus === 'correct' ? '已复核' : '需确认统计口径',
    updatedAt: `2026-12-${String((n % 17) + 1).padStart(2, '0')} ${String(9 + (n % 8)).padStart(2, '0')}:20`,
  }
})

const rootLayers: RootLayer[] = ['prompt', 'skill', 'js', 'ontology', 'rdb-mapping', 'csv', 'knowledge', 'tool-failure', 'data', 'env', 'eval']
const failReasons: Record<RootLayer, string> = {
  prompt: '指令未约束自然月边界，模型使用了最近 30 天；分组字段正确，但统计窗口与 GT 不一致。',
  skill: '指标技能沿用了旧版完成态定义，遗漏“已归档”状态，导致分母少计 6 条记录。',
  js: '后处理脚本在关联明细后未按单据主键去重，重复行进入聚合，实算值被放大。',
  ontology: '本体将“可用库存”映射为期末结存，未扣除冻结与待检数量，语义不满足题意。',
  'rdb-mapping': 'rdb-mapping 将金额字段映射到未含税列，且未应用币种精度规则，因此数值低于 GT。',
  csv: '单位词典缺少“箱→件”的换算项，汇总时混合了两种数量单位，无法与 GT 对齐。',
  knowledge: '知识条目中的组织层级已过期，部分记录归入上级部门，分组结果与当前口径不一致。',
  'tool-failure': '计算工具返回了部分结果但未被识别，流程继续生成结论，缺少最后一组聚合数据。',
  data: '源数据存在两条待确认的重复业务键，当前选择去重策略与 GT 的保留规则不同。',
  env: '业务库只读副本延迟，查询快照缺少目标日期的数据，本轮不计入准确率。',
  eval: '模型结论与业务口径一致，但 GT 将空组纳入平均值，需先修正评测口径再复核。',
}

const caseCache = new Map<string, CaseItem[]>()

export function getVersionCases(versionId: string): CaseItem[] {
  const cached = caseCache.get(versionId)
  if (cached) return cached
  const version = initialVersions.find((item) => item.id === versionId)
  if (!version || version.status === 'pending') return []
  const targetFail = version.counts.FAIL
  const envCount = version.counts.ENV
  const missingCount = version.counts.MISSING
  const envIds = new Set([20, 55, 78].slice(0, envCount))
  while (envIds.size < envCount) envIds.add(60 + envIds.size)
  const failIds = new Set<number>()
  if (versionId === 'v8') [12, 37].forEach((id) => failIds.add(id))
  const offset = Math.max(0, Number(versionId.slice(1)) - 3) * 7
  for (let step = 0; failIds.size < targetFail && step < 200; step += 1) {
    const id = ((step * 7 + offset) % 79) + 1
    if (envIds.has(id) || (versionId === 'v7' && [12, 37].includes(id))) continue
    failIds.add(id)
  }
  const missingIds = new Set<number>()
  for (let id = 79; missingIds.size < missingCount && id > 0; id -= 1) {
    if (!failIds.has(id) && !envIds.has(id)) missingIds.add(id)
  }
  const items = initialQuestions.map((question, index): CaseItem => {
    const n = index + 1
    const verdict: Verdict = envIds.has(n) ? 'ENV' : missingIds.has(n) ? 'MISSING' : failIds.has(n) ? 'FAIL' : 'PASS'
    const layer: RootLayer = rootLayers[index % rootLayers.length]
    const regression = versionId === 'v8' ? [12, 37].includes(n) : verdict === 'FAIL' && n % 17 === 0
    const expectedValue = question.expected
    const modelValue = verdict === 'PASS' ? expectedValue : verdict === 'FAIL' ? `${n * 13 + 48} 条` : '—'
    const reason = verdict === 'PASS'
      ? '过滤条件、指标口径与 GT 一致；关联后按业务主键去重，聚合值和排序均正确，数值误差为 0。'
      : verdict === 'FAIL' ? failReasons[layer]
        : verdict === 'ENV' ? '只读业务库连接在 30 秒后超时，未获得可判定的模型结果；已保留重试与调用链证据。'
          : '执行台账中没有该题的最终产物，任务在结果写出前结束，需重跑后补充判定。'
    return {
      id: question.testId,
      question: question.question,
      verdict,
      reason,
      rootLayer: verdict === 'FAIL' ? layer : verdict === 'ENV' ? 'env' : verdict === 'MISSING' ? 'data' : '—',
      modelValue,
      actualValue: verdict === 'ENV' || verdict === 'MISSING' ? '—' : expectedValue,
      gtStatus: question.gtStatus,
      gtCorrection: question.gtStatus === 'incorrect' ? 'GT 原值包含已作废单据，应排除后重新汇总。' : question.gtStatus === 'needs_review' ? '待确认是否将跨月退货计入原订单月份。' : undefined,
      evidence: [`runs/${versionId}/${question.testId}/trace.json`, `runs/${versionId}/${question.testId}/judge.md`],
      regression,
      duration: `${18 + (n % 37)}.${n % 9}s`,
    }
  })
  caseCache.set(versionId, items)
  return items
}

export function accuracyOf(counts: Record<Verdict, number>): number | null {
  const total = counts.PASS + counts.FAIL
  return total ? (counts.PASS / total) * 100 : null
}

export const rootClusters: RootCluster[] = [
  { id: 'RC-01', title: '时间窗口口径漂移', symptom: '将自然月解释为最近 30 天，或错误沿用订单创建时间。', layer: 'rdb-mapping', caseIds: Array.from({ length: 14 }, (_, i) => `TC-${String(i * 2 + 1).padStart(3, '0')}`), fix: '在指标映射中显式声明自然月边界与业务时间字段；对跨月题增加窗口断言。', adopted: true, confidence: 92 },
  { id: 'RC-02', title: '多表关联粒度放大', symptom: '订单关联多条费用明细后直接聚合，导致单据数与金额重复。', layer: 'js', caseIds: Array.from({ length: 9 }, (_, i) => `TC-${String(i * 3 + 2).padStart(3, '0')}`), fix: '统一在后处理入口按业务主键去重，并保留明细聚合与单据计数两条路径。', adopted: true, confidence: 87 },
  { id: 'RC-03', title: '计量单位换算遗漏', symptom: '箱、件混用时未调用换算词典，部分汇总值数量级异常。', layer: 'ontology', caseIds: Array.from({ length: 6 }, (_, i) => `TC-${String(i * 4 + 4).padStart(3, '0')}`), fix: '在本体层补充标准单位属性，换算失败时中止并返回可判定的数据错误。', adopted: false, confidence: 78 },
]

export const changeFiles: ChangeFile[] = [
  { path: 'skills/metric-query/SKILL.md', category: 'SKILL', summary: '补充自然月边界和去重前置条件', added: 18, removed: 4, diff: `--- a/skills/metric-query/SKILL.md\n+++ b/skills/metric-query/SKILL.md\n@@ -18,7 +18,21 @@\n ## 指标查询约束\n - 按题目指定字段分组\n+- 自然月使用月初 00:00:00 至次月月初 00:00:00\n+- 时间过滤字段优先取业务完成时间\n+- 多表关联后先按 business_id 去重\n+- 禁止将最近 30 天等同于自然月\n  ## 输出要求\n - 给出指标值与过滤条件` },
  { path: 'scripts/normalize_metric.js', category: 'JS', summary: '聚合前按业务主键去重并校验单位', added: 26, removed: 7, diff: `--- a/scripts/normalize_metric.js\n+++ b/scripts/normalize_metric.js\n@@ -42,10 +42,29 @@\n function normalizeRows(rows) {\n-  return rows.map(normalizeMetric)\n+  const unique = new Map()\n+  for (const row of rows) {\n+    if (!unique.has(row.business_id)) {\n+      unique.set(row.business_id, normalizeMetric(row))\n+    }\n+  }\n+  return Array.from(unique.values())\n }\n+\n+function assertSameUnit(rows) {\n+  const units = new Set(rows.map(row => row.unit))\n+  if (units.size > 1) throw new Error('UNIT_CONVERSION_REQUIRED')\n+}` },
]

export const initialRuns: RunRecord[] = [
  { id: 'RUN-0918', version: 'v8', trigger: '每日定时', scope: '全量 79 题', executor: 'dsh', startedAt: '2026-12-18 02:30', duration: '1h 46m', result: '成功', operator: 'schedule' },
  { id: 'RUN-0921', version: 'v8', trigger: '系统侧重跑', scope: 'ENV 3 题', executor: 'dsh', startedAt: '2026-12-18 11:12', duration: '18m 42s', result: '成功', operator: '系统' },
  { id: 'RUN-0924', version: 'v8', trigger: '人工重跑', scope: '回退 2 题', executor: 'dsh', startedAt: '2026-12-18 14:05', duration: '12m 08s', result: '成功', operator: '审核员 A' },
  { id: 'RUN-0927', version: 'v8', trigger: '修复后验证', scope: '失败 29 题', executor: 'dsh', startedAt: '2026-12-18 15:02', duration: '46m 31s', result: '成功', operator: '审核员 A' },
]

export const scheduleRecords: ScheduleRecord[] = [
  { id: 'SCH-1219', triggeredAt: '2026-12-19 02:30', result: 'executed', version: 'v9', reason: '全量批跑已创建，09:42 进入判定', duration: '1h 38m' },
  { id: 'SCH-1218', triggeredAt: '2026-12-18 02:30', result: 'executed', version: 'v8', reason: '全量批跑完成，已生成根因聚类', duration: '1h 46m' },
  { id: 'SCH-1217', triggeredAt: '2026-12-17 02:30', result: 'executed', version: 'v7', reason: '全量批跑完成', duration: '1h 52m' },
  { id: 'SCH-1216', triggeredAt: '2026-12-16 02:30', result: 'skipped', version: '—', reason: '上一轮版本尚未冻结，按计划跳过', duration: '—' },
  { id: 'SCH-1215', triggeredAt: '2026-12-15 02:30', result: 'executed', version: 'v5', reason: '全量批跑完成', duration: '1h 43m' },
  { id: 'SCH-1214', triggeredAt: '2026-12-14 02:30', result: 'failed', version: '—', reason: '执行器启动检查失败：工作目录不可写', duration: '4m 12s' },
]

export const initialEnvironments: EnvironmentConfig[] = [
  { id: 'env-standard', name: '标准验证环境', apiBase: 'https://api.sandbox.example/v1', apiKey: 'configured', jumpHost: 'jump.sandbox.example', jumpUser: 'runner', jumpPassword: 'configured', dbHost: 'db.sandbox.example', dbName: 'regression_demo', dbUser: 'readonly', dbPassword: 'configured', graphHost: 'graph.sandbox.example', graphDatabase: 'demo_graph', graphPassword: 'configured', traceEndpoint: 'https://trace.sandbox.example/api', isDefault: true },
  { id: 'env-isolated', name: '隔离验证环境', apiBase: 'https://api.isolated.example/v1', apiKey: 'configured', jumpHost: 'jump.isolated.example', jumpUser: 'runner', jumpPassword: 'configured', dbHost: 'db.isolated.example', dbName: 'isolated_demo', dbUser: 'readonly', dbPassword: 'configured', graphHost: 'graph.isolated.example', graphDatabase: 'isolated_graph', graphPassword: 'configured', traceEndpoint: 'https://trace.isolated.example/api', isDefault: false },
  { id: 'env-empty', name: '新环境草稿', apiBase: '', apiKey: '', jumpHost: '', jumpUser: '', jumpPassword: '', dbHost: '', dbName: '', dbUser: '', dbPassword: '', graphHost: '', graphDatabase: '', graphPassword: '', traceEndpoint: '', isDefault: false },
]

export const initialSettings: ConsoleSettings = {
  workRoot: 'D:/sandbox/regression-workspace',
  questionFile: 'D:/sandbox/regression-workspace/input/question_bank.xlsx',
  assetRepo: 'D:/sandbox/agent-assets',
  executor: 'dsh',
  customCommand: '',
  judgeConcurrency: 4,
  runConcurrency: 6,
  budget: 120,
  timeout: 90,
  retry: 2,
}

export const historyBars = [
  { version: 'v3', date: '2026-12-13 11:05', accuracy: 48.7, delta: null },
  { version: 'v4', date: '2026-12-14 17:26', accuracy: 53.4, delta: 4.7 },
  { version: 'v5', date: '2026-12-15 02:30', accuracy: 54.1, delta: 0.7 },
  { version: 'v6', date: '2026-12-16 14:12', accuracy: 55.3, delta: 1.2 },
  { version: 'v7', date: '2026-12-17 02:30', accuracy: 57.9, delta: 2.6 },
  { version: 'v8', date: '2026-12-18 02:30', accuracy: 61.8, delta: 3.9 },
]

export const reportHtml = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
body{font:13px/1.65 -apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei",sans-serif;color:#30363d;margin:0;padding:28px;background:#fff}h1{font-size:20px;margin:0 0 6px}h2{font-size:14px;margin:26px 0 10px;padding-bottom:7px;border-bottom:1px solid #e5e9e7}.muted{color:#71807a}.summary{display:flex;gap:10px;margin:20px 0}.stat{border:1px solid #dfe5e2;border-radius:5px;padding:12px 16px;min-width:100px}.stat b{display:block;font-size:22px}.pass{color:#3578e5}.fail{color:#b5473c}table{border-collapse:collapse;width:100%}th,td{text-align:left;border-bottom:1px solid #e8ecea;padding:9px 8px}th{color:#65746e;font-weight:500;background:#f8faf9}.tag{font:11px monospace;padding:2px 6px;background:#eef3f1;border-radius:3px}code{font-family:Consolas,monospace;font-size:12px}ul{padding-left:20px}</style></head><body>
<h1>v8 回归报告</h1><div class="muted">基线 v7 · 标准验证环境 · 2026-12-18 16:20 冻结</div>
<div class="summary"><div class="stat"><span>准确率</span><b>61.8%</b></div><div class="stat"><span>PASS</span><b class="pass">47</b></div><div class="stat"><span>FAIL</span><b class="fail">29</b></div><div class="stat"><span>ENV / MISSING</span><b>3 / 0</b></div><div class="stat"><span>回退</span><b class="fail">2</b></div></div>
<h2>结论</h2><p>较基线提升 3.9 个百分点。时间窗口与金额精度问题有所改善，仍有 2 道上版正确、本版错误，集中在关联去重和单位换算。</p>
<h2>回退用例</h2><table><tr><th>题号</th><th>根因</th><th>处理建议</th></tr><tr><td><code>TC-012</code></td><td>多表关联后未按主键去重</td><td>修改 normalize_metric.js 后重跑</td></tr><tr><td><code>TC-037</code></td><td>数量单位混用</td><td>补充标准单位换算</td></tr></table>
<h2>根因分布</h2><ul><li>时间窗口口径漂移：14 题，已采纳泛化修复</li><li>多表关联粒度放大：9 题，已采纳泛化修复</li><li>计量单位换算遗漏：6 题，待审核</li></ul>
<h2>环境说明</h2><p>3 题因只读业务库超时记为 ENV，不进入准确率分母；系统侧重跑记录见运行台账。</p>
</body></html>`

export const fallbackReportMd = `# v7 回归报告\n\n- 基线：v6\n- 准确率：57.9%\n- PASS / FAIL：44 / 32\n- ENV / MISSING：3 / 0\n- 回退：4 题\n\n## 本轮结论\n\n金额精度规则已统一，时间字段映射仍有集中错误。HTML 报告未生成，当前展示 Markdown 回退内容。`
