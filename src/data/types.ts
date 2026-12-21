export type Result = 'PASS' | 'FAIL' | 'ENV' | 'MISSING';
export type RootLayer = 'prompt' | 'skill' | 'js' | 'ontology' | 'rdb-mapping' | 'csv' | 'knowledge' | 'tool-failure' | 'data' | 'env' | 'eval';
export type GtStatus = 'correct' | 'needs_review' | 'incorrect';
export type VersionStatus = '待运行' | '批跑中' | '判定中' | '修复中' | '已上传' | '已关闭';

export interface Judgement {
  test_id: string;
  question: string;
  result: Result;
  reason: string;
  root_layer: RootLayer;
  gt_status: GtStatus;
  model_value: string;
  actual_value: string;
  gt_correction: string;
  evidence: string[];
}

export interface Version {
  id: string;
  status: VersionStatus;
  baseline: string;
  accuracy: number;
  change: number;
  regressions: number;
  reason: string;
  created_at: string;
  environment: string;
  asset_version: string;
  counts: Record<Result, number>;
  review: '自动采纳' | '停在待审核';
}

export interface Question {
  test_id: string;
  question: string;
  expected: string;
  gt_status: GtStatus;
  root_layer: RootLayer;
  domain: string;
  updated_at: string;
}

export interface QuestionConflict {
  test_id: string;
  current: Question;
  incoming: Question;
  changedFields: (keyof Question)[];
}

export interface RootCluster {
  id: string;
  title: string;
  phenomenon: string;
  rootCause: string;
  evidence: string[];
  validation: string;
  layer: RootLayer;
  testIds: string[];
  fix: string;
  adopted: boolean;
  files: string[];
}

export interface EnvironmentConfig {
  id: string;
  name: string;
  api_base: string;
  api_key: string;
  bastion_host: string;
  bastion_user: string;
  bastion_password: string;
  business_db: string;
  business_user: string;
  business_password: string;
  graph_db: string;
  graph_password: string;
  trace_service: string;
  is_default: boolean;
}

export interface AppSettings {
  work_root: string;
  question_file: string;
  asset_repo: string;
  executor: 'dsh' | 'claude' | 'codeagent' | 'custom';
  custom_executor: string;
  judge_concurrency: number;
  concurrency: number;
  budget: number;
  timeout: number;
}

export interface ScheduleRecord {
  id: string;
  time: string;
  scope: string;
  result: '执行' | '跳过' | '失败';
  reason: string;
  version: string;
}
