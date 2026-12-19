export type Verdict = 'PASS' | 'FAIL' | 'ENV' | 'MISSING'
export type FlowStatus = 'pending' | 'running' | 'judging' | 'fixing' | 'uploaded' | 'closed'
export type RootLayer = 'prompt' | 'skill' | 'js' | 'ontology' | 'rdb-mapping' | 'csv' | 'knowledge' | 'tool-failure' | 'data' | 'env' | 'eval'
export type GtStatus = 'correct' | 'needs_review' | 'incorrect'

export interface VersionSummary {
  id: string
  status: FlowStatus
  baseline: string
  environment: string
  assetVersion: string
  reason: string
  createdAt: string
  counts: Record<Verdict, number>
  regressions: number
  reviewMode: 'auto' | 'manual'
  scope: 'full' | 'failed' | 'custom'
  frozenAt?: string
  progress?: number
}

export interface CaseItem {
  id: string
  question: string
  verdict: Verdict
  reason: string
  rootLayer: RootLayer | '—'
  modelValue: string
  actualValue: string
  gtStatus: GtStatus
  gtCorrection?: string
  evidence: string[]
  regression: boolean
  duration: string
}

export interface RootCluster {
  id: string
  title: string
  symptom: string
  layer: RootLayer
  caseIds: string[]
  fix: string
  adopted: boolean
  confidence: number
}

export interface ChangeFile {
  path: string
  category: 'SKILL' | 'JS' | '本体' | 'rdb-mapping' | 'CSV' | '提示词'
  summary: string
  added: number
  removed: number
  diff: string
}

export interface RunRecord {
  id: string
  version: string
  trigger: string
  scope: string
  executor: string
  startedAt: string
  duration: string
  result: '成功' | '失败' | '进行中' | '已跳过'
  operator: string
}

export interface ScheduleRecord {
  id: string
  triggeredAt: string
  result: 'executed' | 'skipped' | 'failed'
  version: string
  reason: string
  duration: string
}

export interface QuestionBankItem {
  testId: string
  question: string
  domain: string
  difficulty: '简单' | '中等' | '困难'
  expected: string
  gtStatus: GtStatus
  sourceSheet: string
  remark: string
  updatedAt: string
}

export interface EnvironmentConfig {
  id: string
  name: string
  apiBase: string
  apiKey: string
  jumpHost: string
  jumpUser: string
  jumpPassword: string
  dbHost: string
  dbName: string
  dbUser: string
  dbPassword: string
  graphHost: string
  graphDatabase: string
  graphPassword: string
  traceEndpoint: string
  isDefault: boolean
}

export interface ConsoleSettings {
  workRoot: string
  questionFile: string
  assetRepo: string
  executor: 'dsh' | 'claude' | 'codeagent' | 'custom'
  customCommand: string
  judgeConcurrency: number
  runConcurrency: number
  budget: number
  timeout: number
  retry: number
}
