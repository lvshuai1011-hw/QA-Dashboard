import { useMemo, useState } from 'react';
import { getJudgements, rootClusters } from '../data/mock';
import type { Judgement, Result, Version } from '../data/types';
import { findRegressions } from '../utils/workflow';
import { Icon } from '../components/Icons';
import { Badge, Button, Drawer, EmptyState, Field, Modal, ResultBadge, Segmented, StatusBadge, useToast } from '../components/ui';

interface Props { version: Version; onUpdate: (version: Version) => void }
type Tab = 'analysis' | 'judgement' | 'report' | 'runs';
interface AnalysisFocus { clusterId: string; testId?: string }

export function VersionDetailPage({ version, onUpdate }: Props) {
  const currentStep = version.status === '待运行' ? 0 : version.status === '批跑中' ? 1 : version.status === '判定中' ? 2 : version.status === '修复中' ? 3 : version.status === '已上传' ? 4 : 5;
  const [tab, setTab] = useState<Tab>(currentStep >= 3 ? 'analysis' : 'judgement');
  const [analysisFocus, setAnalysisFocus] = useState<AnalysisFocus>({ clusterId: 'RC-01', testId: 'TC-048' });
  const [freezeOpen, setFreezeOpen] = useState(false);
  const notify = useToast();
  const openAnalysis = (clusterId: string, testId?: string) => {
    setAnalysisFocus({ clusterId, testId });
    setTab('analysis');
  };
  return <>
    <a href="#/versions" className="back-link"><Icon name="back"/>返回版本列表</a>
    <section className="version-hero"><div className="version-hero-main"><div className="version-heading"><h1>{version.id}</h1><StatusBadge status={version.status}/><span className="meta-code">{version.asset_version}</span></div><p>{version.reason}</p><div className="version-facts"><span><small>基线版本</small><strong>{version.baseline}</strong></span><span><small>运行环境</small><strong>{version.environment}</strong></span><span><small>审核方式</small><strong>{version.review}</strong></span><span><small>创建时间</small><strong>{version.created_at}</strong></span></div></div><div className="version-hero-action"><Button variant="primary" disabled={version.status === '已上传' || version.status === '已关闭' || currentStep < 3} onClick={() => setFreezeOpen(true)}><Icon name="upload"/>登记上传并冻结</Button><span>{version.status === '已上传' ? '已登记为下一轮基线' : '上传后资产与判定结果将锁定'}</span></div></section>
    <ol className="workflow-steps" aria-label="版本工作流">{['创建版本','执行批跑','逐题判定','失败分析','登记冻结','关闭归档'].map((label, index) => <li key={label} className={index < currentStep ? 'done' : index === currentStep ? 'current' : ''}><div className="workflow-track" aria-hidden="true"><span className="workflow-node">{index < currentStep ? <Icon name="check" size={11}/> : index === currentStep ? <i/> : String(index + 1).padStart(2, '0')}</span></div><div className="workflow-copy"><strong>{label}</strong><small>{index < currentStep ? '已完成' : index === currentStep ? '进行中' : '未开始'}</small></div></li>)}</ol>
    <div className="detail-tabs"><Segmented label="版本详情标签" value={tab} onChange={(value) => setTab(value as Tab)} items={[{value:'analysis',label:'失败分析',count:rootClusters.length},{value:'judgement',label:'全部判定',count:79},{value:'report',label:'报告'},{value:'runs',label:'运行'}]}/></div>
    {tab === 'analysis' && (currentStep < 3 ? <EmptyState title="失败分析尚未生成" description="完成逐题判定后，失败用例会按统一问题聚类，并在这里关联根因、修改和验证。"/> : <FailureAnalysisTab version={version} initialFocus={analysisFocus} onContinue={() => { onUpdate({ ...version, review: '自动采纳' }); notify('审核意见已记录，流程继续执行', 'success'); }}/>)}
    {tab === 'judgement' && <JudgementTab version={version} onOpenAnalysis={openAnalysis}/>} 
    {tab === 'report' && <ReportTab version={version}/>} 
    {tab === 'runs' && <RunsTab version={version}/>} 
    {freezeOpen && <FreezeModal version={version} onClose={() => setFreezeOpen(false)} onFreeze={(updated) => { onUpdate(updated); setFreezeOpen(false); notify(`${version.id} 已登记上传并冻结`, 'success'); }}/>} 
  </>;
}

function JudgementTab({ version, onOpenAnalysis }: { version: Version; onOpenAnalysis: (clusterId: string, testId?: string) => void }) {
  const items = useMemo(() => ['v6','v7','v8'].includes(version.id) ? getJudgements(version.id) : getJudgements('v8').map((item) => ({ ...item, result: 'MISSING' as Result, reason: '等待批跑执行后生成判定。', model_value: '—', actual_value: '—' })), [version.id]);
  const baseline = useMemo(() => getJudgements(version.baseline), [version.baseline]);
  const regressionIds = useMemo(() => findRegressions(baseline, items), [baseline, items]);
  const [search, setSearch] = useState('');
  const [result, setResult] = useState('全部判定');
  const [layer, setLayer] = useState('全部归因层');
  const [regressionOnly, setRegressionOnly] = useState(false);
  const [selected, setSelected] = useState<Judgement | null>(null);
  const counts = version.counts;
  const gtIssues = items.filter((item) => item.gt_status !== 'correct').length;
  const filtered = items.filter((item) => (!search || `${item.test_id}${item.question}${item.reason}`.toLowerCase().includes(search.toLowerCase())) && (result === '全部判定' || item.result === result) && (layer === '全部归因层' || item.root_layer === layer) && (!regressionOnly || regressionIds.includes(item.test_id)));
  const circumference = 2 * Math.PI * 43;
  const passRatio = counts.PASS + counts.FAIL ? counts.PASS / (counts.PASS + counts.FAIL) : 0;
  return <>
    <section className="judgement-summary"><div className="accuracy-gauge"><svg viewBox="0 0 110 110" role="img" aria-label={`准确率 ${version.accuracy}%`}><circle cx="55" cy="55" r="43" className="gauge-track"/><circle cx="55" cy="55" r="43" className="gauge-value" strokeDasharray={`${circumference * passRatio} ${circumference}`}/></svg><div><strong>{version.accuracy.toFixed(1)}<small>%</small></strong><span>准确率</span></div></div><div className="result-stat result-pass"><span>PASS</span><strong>{counts.PASS}</strong><small>判定正确</small></div><div className="result-stat result-fail"><span>FAIL</span><strong>{counts.FAIL}</strong><small>判定错误</small></div><div className="result-stat"><span>ENV</span><strong>{counts.ENV}</strong><small>环境异常</small></div><div className="result-stat"><span>MISSING</span><strong>{counts.MISSING}</strong><small>缺失结果</small></div><div className="result-stat"><span>GT 异常</span><strong>{gtIssues}</strong><small>需复核或纠正</small></div></section>
    {regressionIds.length > 0 && <div className="regression-alert"><div className="alert-icon"><Icon name="warning"/></div><div><strong>发现 {regressionIds.length} 题回退</strong><p>{regressionIds.join('、')} 在基线 {version.baseline} 中为 PASS，本版变为 FAIL，建议优先处理。</p></div><Button onClick={() => { setRegressionOnly(!regressionOnly); setResult('全部判定'); }}>{regressionOnly ? '查看全部题目' : `只看回退 ${regressionIds.length} 题`}<Icon name="arrow"/></Button></div>}
    <section className="section-block judgement-table-section"><div className="filter-bar"><label className="search-box"><Icon name="search"/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="搜索题号、问题或判定理由" aria-label="搜索判定"/></label><select value={result} onChange={(event) => setResult(event.target.value)} aria-label="筛选判定"><option>全部判定</option><option>PASS</option><option>FAIL</option><option>ENV</option><option>MISSING</option></select><select value={layer} onChange={(event) => setLayer(event.target.value)} aria-label="筛选归因层"><option>全部归因层</option>{['prompt','skill','js','ontology','rdb-mapping','csv','knowledge','tool-failure','data','env','eval'].map((item) => <option key={item}>{item}</option>)}</select><span className="filter-count">{filtered.length} / 79 题</span></div>
      <div className="table-wrap"><table className="data-table judgement-table"><thead><tr><th>题号</th><th>问题</th><th>判定</th><th>为什么</th><th>统一问题 / 归因层</th><th><span className="sr-only">详情</span></th></tr></thead><tbody>{filtered.map((item) => { const cluster = rootClusters.find((entry) => entry.testIds.includes(item.test_id)); return <tr key={item.test_id} className={regressionIds.includes(item.test_id) ? 'regression-row' : ''}><td><button type="button" className="table-id-link" onClick={() => setSelected(item)}>{item.test_id}{regressionIds.includes(item.test_id) && <span className="regression-tag">回退</span>}</button></td><td className="question-cell" title={item.question}>{item.question}</td><td><ResultBadge result={item.result}/></td><td className="reason-cell" title={item.reason}>{item.reason}</td><td>{cluster ? <button type="button" className="cluster-link" onClick={() => onOpenAnalysis(cluster.id, item.test_id)}><strong>{cluster.title}</strong><small>{cluster.id} · {cluster.layer}</small></button> : <span className="layer-tag">{item.root_layer}</span>}</td><td><button type="button" className="row-action" onClick={() => setSelected(item)} aria-label={`查看 ${item.test_id} 完整判定`}><Icon name="chevron"/></button></td></tr>; })}</tbody></table>{filtered.length === 0 && <EmptyState title="没有匹配的判定" description="调整搜索词或筛选条件后再试。" action={<Button onClick={() => { setSearch(''); setResult('全部判定'); setLayer('全部归因层'); setRegressionOnly(false); }}>清空筛选</Button>}/>}</div><div className="table-footer"><span>正确与错误均保留判定理由</span><span>点击题号查看完整证据</span></div>
    </section>
    {selected && <JudgementDrawer item={selected} isRegression={regressionIds.includes(selected.test_id)} onClose={() => setSelected(null)} onOpenAnalysis={(clusterId) => { onOpenAnalysis(clusterId, selected.test_id); setSelected(null); }}/>} 
  </>;
}

function JudgementDrawer({ item, isRegression, onClose, onOpenAnalysis }: { item: Judgement; isRegression: boolean; onClose: () => void; onOpenAnalysis: (clusterId: string) => void }) {
  const cluster = rootClusters.find((entry) => entry.testIds.includes(item.test_id));
  return <Drawer title={item.test_id} subtitle={item.question} onClose={onClose} footer={<><span className="drawer-footer-note">证据均为合成数据，仅供界面演示</span><div className="row-buttons">{cluster && <Button onClick={() => onOpenAnalysis(cluster.id)}>定位统一问题<Icon name="arrow"/></Button>}<Button onClick={onClose}>关闭</Button></div></>}>
    <div className="drawer-status-row"><ResultBadge result={item.result}/>{isRegression && <Badge tone="danger">较基线回退</Badge>}<span className="layer-tag">{item.root_layer}</span></div>
    <section className="drawer-section"><h3>完整判定理由</h3><p className="reason-full">{item.reason}</p></section>
    <section className="drawer-section"><h3>模型值 vs 实算值</h3><div className="compare-values"><div><span>模型输出</span><strong className={item.result === 'FAIL' ? 'text-danger' : ''}>{item.model_value}</strong></div><div><span>实算结果</span><strong>{item.actual_value}</strong></div></div></section>
    <section className="drawer-section"><h3>GT 状态与纠正</h3><div className="kv-list"><div><span>GT 状态</span><Badge tone={item.gt_status === 'correct' ? 'success' : 'warning'}>{item.gt_status}</Badge></div><div><span>纠正说明</span><strong>{item.gt_correction}</strong></div></div></section>
    <section className="drawer-section"><h3>证据文件</h3><div className="evidence-list">{item.evidence.map((file) => <div key={file}><Icon name="file"/><span>{file}</span><Badge>只读</Badge></div>)}</div></section>
  </Drawer>;
}

function FailureAnalysisTab({ version, initialFocus, onContinue }: { version: Version; initialFocus: AnalysisFocus; onContinue: () => void }) {
  const [clusters, setClusters] = useState(rootClusters);
  const initialCluster = rootClusters.find((item) => item.id === initialFocus.clusterId) ?? rootClusters[0];
  const [selectedId, setSelectedId] = useState(initialCluster.id);
  const [selectedCaseId, setSelectedCaseId] = useState(initialFocus.testId ?? initialCluster.testIds[0]);
  const [file, setFile] = useState(initialCluster.files[0]);
  const [checked, setChecked] = useState<string[]>(rootClusters.map((item) => item.id));
  const [note, setNote] = useState('优先验证两题回退，其余修改按统一问题整组复跑。');
  const [reviewed, setReviewed] = useState(version.review === '自动采纳');
  const [reviewCompleted, setReviewCompleted] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [queued, setQueued] = useState<string[]>([]);
  const notify = useToast();
  const items = useMemo(() => getJudgements(['v6', 'v7', 'v8'].includes(version.id) ? version.id : 'v8'), [version.id]);
  const baseline = useMemo(() => getJudgements(version.baseline), [version.baseline]);
  const regressionIds = useMemo(() => findRegressions(baseline, items), [baseline, items]);
  const selectedCluster = clusters.find((item) => item.id === selectedId) ?? clusters[0];
  const clusterCases = selectedCluster.testIds.map((id) => items.find((item) => item.test_id === id)).filter((item): item is Judgement => Boolean(item));
  const selectedCase = clusterCases.find((item) => item.test_id === selectedCaseId) ?? clusterCases[0];
  const failureCount = clusters.reduce((sum, item) => sum + item.testIds.length, 0);
  const adoptedCount = clusters.filter((item) => item.adopted).length;
  const pending = version.review === '停在待审核' && !reviewed && version.status === '修复中';

  const selectCluster = (id: string) => {
    const next = clusters.find((item) => item.id === id);
    if (!next) return;
    setSelectedId(id);
    setSelectedCaseId(next.testIds[0]);
    setFile(next.files[0]);
  };
  const toggleAdopted = () => {
    const nextAdopted = !selectedCluster.adopted;
    setClusters((current) => current.map((item) => item.id === selectedCluster.id ? { ...item, adopted: nextAdopted } : item));
    notify(nextAdopted ? `已采纳「${selectedCluster.title}」的泛化修改` : `已撤回「${selectedCluster.title}」的采纳状态`, 'success');
  };
  const queueClusterRun = () => {
    setQueued((current) => [...current, selectedCluster.id]);
    notify(`${selectedCluster.id} 的 ${selectedCluster.testIds.length} 题已加入整组复跑队列`, 'success');
  };

  return <>
    {pending && <section className="analysis-review-bar"><div><Badge tone="warning">待审核</Badge><div><strong>本轮 {clusters.length} 类修改需要统一确认</strong><p>审核的是“一类失败对应的一组修改”，确认后再进入整组验证。</p></div></div><Button variant="primary" onClick={() => setReviewOpen(true)}><Icon name="check"/>审核本轮修改</Button></section>}
    {reviewCompleted && <div className="success-banner"><Icon name="check"/><span>根因审核已完成，{checked.length} 个统一问题进入整组验证流程。</span></div>}
    <section className="analysis-intro"><div><span className="eyebrow">FAILURE TRIAGE</span><h2>{failureCount} 个失败用例，归为 {clusters.length} 个统一问题</h2><p>先确认同类失败的共同机制，再审核同一组泛化修改；避免逐题打补丁，也不用来回对照两页。</p></div><div className="analysis-totals"><span><strong>{failureCount}</strong>已聚类失败</span><span><strong>{adoptedCount} / {clusters.length}</strong>修改已采纳</span><span><strong>{regressionIds.length}</strong>回退优先验证</span></div></section>
    <div className="failure-workbench">
      <aside className="cluster-navigator"><div className="cluster-nav-head"><div><span className="content-label">统一问题</span><strong>{clusters.length} 类</strong></div><Badge>{failureCount} 题</Badge></div><div className="cluster-nav-list">{clusters.map((cluster) => <button type="button" key={cluster.id} className={selectedCluster.id === cluster.id ? 'active' : ''} onClick={() => selectCluster(cluster.id)} aria-pressed={selectedCluster.id === cluster.id}><span className="cluster-nav-meta"><code>{cluster.id}</code><span className="layer-tag">{cluster.layer}</span></span><strong>{cluster.title}</strong><small>{cluster.phenomenon}</small><span className="cluster-nav-foot"><span>{cluster.testIds.length} 题 · {cluster.files.length} 个文件</span><Badge tone={cluster.adopted ? 'success' : 'warning'}>{cluster.adopted ? '已采纳' : '待采纳'}</Badge></span></button>)}</div><div className="cluster-nav-note"><strong>这一类为什么只改一次？</strong><p>相同失败现象共享同一资产根因。修改会作用于整组用例，再通过整组复跑验证是否泛化。</p></div></aside>
      <section className="cluster-detail">
        <header className="cluster-detail-head"><div><div className="cluster-detail-kicker"><code>{selectedCluster.id}</code><span className="layer-tag">{selectedCluster.layer}</span>{selectedCluster.testIds.some((id) => regressionIds.includes(id)) && <Badge tone="danger">包含回退</Badge>}</div><h2>{selectedCluster.title}</h2><p>{selectedCluster.phenomenon}</p></div><Badge tone={selectedCluster.adopted ? 'success' : 'warning'}>{selectedCluster.adopted ? '修改已采纳' : '修改待采纳'}</Badge></header>
        <section className="root-cause-block"><div className="root-cause-copy"><span className="content-label">统一根因</span><p>{selectedCluster.rootCause}</p></div><div className="root-cause-evidence"><span className="content-label">共性证据</span><ul>{selectedCluster.evidence.map((evidence) => <li key={evidence}><Icon name="check" size={13}/><span>{evidence}</span></li>)}</ul></div></section>
        <div className="case-fix-grid">
          <section className="cluster-cases"><div className="workspace-section-head"><div><span className="content-label">01 · 失败证据</span><h3>组内用例与代表题</h3></div><Badge tone="danger">{clusterCases.length} FAIL</Badge></div><div className="case-id-list" aria-label="选择组内失败用例">{clusterCases.map((item) => <button type="button" key={item.test_id} className={selectedCase?.test_id === item.test_id ? 'active' : ''} onClick={() => setSelectedCaseId(item.test_id)} aria-pressed={selectedCase?.test_id === item.test_id}>{item.test_id}{regressionIds.includes(item.test_id) && <span title="较基线回退">回退</span>}</button>)}</div>{selectedCase && <article className="case-evidence-detail"><div className="case-question"><span className="mono strong">{selectedCase.test_id}</span><ResultBadge result={selectedCase.result}/><p>{selectedCase.question}</p></div><div className="compare-values"><div><span>模型输出</span><strong className="text-danger">{selectedCase.model_value}</strong></div><div><span>实算 / GT</span><strong>{selectedCase.actual_value}</strong></div></div><div className="case-reason"><span className="content-label">本题判定理由</span><p>{selectedCase.reason}</p></div><div className="evidence-list">{selectedCase.evidence.map((evidence) => <div key={evidence}><Icon name="file"/><span>{evidence}</span><Badge>只读</Badge></div>)}</div></article>}</section>
          <section className="cluster-fix"><div className="workspace-section-head"><div><span className="content-label">02 · 对应修改</span><h3>同一问题的泛化修复</h3></div><Badge>{selectedCluster.files.length} 个文件</Badge></div><p className="fix-summary">{selectedCluster.fix}</p><div className="fix-file-tabs" role="tablist" aria-label="修改文件">{selectedCluster.files.map((path) => <button type="button" role="tab" aria-selected={file === path} key={path} className={file === path ? 'active' : ''} onClick={() => setFile(path)}><Icon name="file"/><span>{path.split('/').pop()}</span><small>{path.endsWith('.md') ? '+18 −6' : path.endsWith('.js') ? '+12 −4' : path.includes('ontology') ? '+7 −1' : '+5 −2'}</small></button>)}</div><div className="diff-meta"><span className="mono">{file}</span><span>只读 diff</span></div><ClusterDiff file={file}/><div className="validation-plan"><span className="content-label">03 · 采纳后的整组验证</span><p>{selectedCluster.validation}</p></div></section>
        </div>
        <footer className="cluster-actions"><div><Icon name="link"/><span>本次修改对应 {selectedCluster.testIds.length} 道同类失败，不是只修当前代表题。</span></div><div><Button disabled={queued.includes(selectedCluster.id)} onClick={queueClusterRun}><Icon name="play"/>{queued.includes(selectedCluster.id) ? '已加入复跑队列' : `整组复跑 ${selectedCluster.testIds.length} 题`}</Button><Button variant={selectedCluster.adopted ? 'secondary' : 'primary'} onClick={toggleAdopted}>{selectedCluster.adopted ? <><Icon name="check"/>撤回采纳</> : <><Icon name="check"/>采纳此类修改</>}</Button></div></footer>
      </section>
    </div>
    {reviewOpen && <Modal title="审核本轮统一修改" description="勾选允许进入整组验证的问题类别；每个类别都包含失败证据、根因和对应 diff。" onClose={() => setReviewOpen(false)} width="medium"><div className="modal-body"><div className="review-checks">{clusters.map((cluster) => <label key={cluster.id}><input type="checkbox" checked={checked.includes(cluster.id)} onChange={() => setChecked((ids) => ids.includes(cluster.id) ? ids.filter((id) => id !== cluster.id) : [...ids, cluster.id])}/><span>{cluster.title}</span><small>{cluster.testIds.length} 题</small></label>)}</div><Field label="审核备注"><textarea rows={3} value={note} onChange={(event) => setNote(event.target.value)}/></Field>{!checked.length && <div className="form-error-banner"><Icon name="warning"/>至少选择一个统一问题</div>}</div><div className="modal-footer"><Button onClick={() => setReviewOpen(false)}>取消</Button><Button variant="primary" disabled={!checked.length || !note.trim()} onClick={() => { setReviewed(true); setReviewCompleted(true); setReviewOpen(false); onContinue(); }}><Icon name="check"/>确认 {checked.length} 类并继续</Button></div></Modal>}
  </>;
}

function ClusterDiff({ file }: { file: string }) {
  const content = file.endsWith('.md') ? <><span className="diff-muted">@@ 聚合前检查 @@</span>{'\n'}<span className="diff-remove">- 汇总目标记录后返回结果</span>{'\n'}<span className="diff-add">+ 先识别问题中的结算口径</span>{'\n'}<span className="diff-add">+ 未结算记录默认不参与汇总</span>{'\n'}<span className="diff-add">+ 输出过滤条件与命中数量</span>{'\n'}<span className="diff-muted">  保留原始证据链</span></> : file.endsWith('.js') ? <><span className="diff-muted">@@ normalizeWindow @@</span>{'\n'}<span className="diff-remove">- end = inclusive(nextDay)</span>{'\n'}<span className="diff-add">+ end = exclusive(nextDay)</span>{'\n'}<span className="diff-add">+ return [start, end)</span>{'\n'}<span className="diff-muted">  timezone = Asia/Shanghai</span></> : file.includes('ontology') ? <><span className="diff-muted">@@ synthetic_entity @@</span>{'\n'}<span className="diff-remove">- rank: name_similarity</span>{'\n'}<span className="diff-add">+ constraint: status = 'active'</span>{'\n'}<span className="diff-add">+ explain: candidate_exclusion</span>{'\n'}<span className="diff-muted">  match: exact_name</span></> : file.includes('date_window') ? <><span className="diff-muted">@@ 日期窗口 @@</span>{'\n'}<span className="diff-remove">- interval: closed</span>{'\n'}<span className="diff-add">+ interval: left_closed_right_open</span>{'\n'}<span className="diff-add">+ emit: normalized_window</span>{'\n'}<span className="diff-muted">  timezone: Asia/Shanghai</span></> : <><span className="diff-muted">@@ synthetic_orders @@</span>{'\n'}<span className="diff-remove">- filter: none</span>{'\n'}<span className="diff-add">+ filter: status = 'settled'</span>{'\n'}<span className="diff-add">+ timezone: Asia/Shanghai</span>{'\n'}<span className="diff-muted">  aggregate: sum(amount)</span></>;
  return <pre className="diff-view cluster-diff" aria-label={`${file} 只读差异`}><code>{content}</code></pre>;
}

function ReportTab({ version }: { version: Version }) {
  if (!['v7', 'v8'].includes(version.id)) return <EmptyState title="本版没有可用报告" description="报告任务未生成 HTML 或 Markdown 文件，可回到运行台账检查生成记录。"/>;
  if (version.id === 'v7') return <section className="section-block"><div className="section-head"><div><h2>Markdown 报告</h2><p>HTML 报告缺失，已自动回退到 Markdown。</p></div><Badge tone="warning">MD 回退</Badge></div><pre className="markdown-report">{`# v7 智能体回归报告\n\n- 准确率：57.9%（44 / 76）\n- FAIL：32 题\n- ENV：3 题\n- 回退：4 题\n\n## 本轮结论\n多表联查的过滤口径仍有遗漏，建议先修复映射层，再观察跨场景泛化效果。\n\n## 后续动作\n1. 复核 GT 异常题目\n2. 对回退题做系统侧重跑\n3. 审核根因修改后登记冻结`}</pre></section>;
  const srcDoc = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>body{font:14px/1.7 -apple-system,BlinkMacSystemFont,'Segoe UI','Microsoft YaHei',sans-serif;margin:0;padding:36px;color:#272723;background:#f8f8f8}main{max-width:860px;margin:auto;background:#fff;padding:40px;border:1px solid #ddd}h1{font-size:28px;margin:0 0 8px}h2{margin-top:32px;font-size:18px;border-bottom:1px solid #ddd;padding-bottom:8px}.meta{color:#6d6d66}.metrics{display:flex;gap:32px;margin:28px 0}.metrics strong{display:block;font-size:30px}.good{color:#176b46}.bad{color:#a23232}table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:10px;border-bottom:1px solid #e8e8e3}th{color:#6d6d66;font-weight:500}.note{padding:16px;background:#fff5cf;border-left:3px solid #FCCF00}</style></head><body><main><h1>v8 智能体回归报告</h1><div class="meta">基线 v7 · 79 道合成题 · 生成于 2026-12-21 08:42</div><div class="metrics"><div><span>准确率</span><strong>61.8%</strong></div><div><span>较基线</span><strong class="good">+3.9 pp</strong></div><div><span>回退</span><strong class="bad">2 题</strong></div></div><div class="note">整体准确率提升，但 TC-048、TC-049 出现回退，冻结前必须完成根因审核。</div><h2>判定分布</h2><table><tr><th>PASS</th><th>FAIL</th><th>ENV</th><th>MISSING</th><th>GT 异常</th></tr><tr><td>47</td><td>29</td><td>3</td><td>0</td><td>2</td></tr></table><h2>结论与建议</h2><p>结算状态过滤和日期窗口修复带来 5 题净恢复；同名实体选择仍不稳定。建议先验证回退题，再登记上传并冻结。</p></main></body></html>`;
  return <section className="report-shell"><div className="report-toolbar"><div><Icon name="file"/><span>reports/v8/report.html</span><Badge tone="success">HTML</Badge></div><Button onClick={() => { const blob = new Blob([srcDoc], { type: 'text/html' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'v8-合成回归报告.html'; a.click(); URL.revokeObjectURL(url); }}><Icon name="download"/>下载报告</Button></div><iframe title="v8 合成回归报告" sandbox="" srcDoc={srcDoc}/></section>;
}

function RunsTab({ version }: { version: Version }) {
  const notify = useToast();
  const [runs, setRuns] = useState([{ id: 'R-0082', time: '2026-12-21 09:48', type: '失败用例重跑', range: '2 题', operator: '回归操作员', result: '完成' }, { id: 'R-0079', time: '2026-12-20 22:15', type: '全量批跑', range: '79 题', operator: '定时计划', result: '完成' }, { id: 'R-0078', time: '2026-12-20 21:02', type: '环境预检', range: '3 项', operator: '定时计划', result: '通过' }]);
  if (version.status === '待运行') return <EmptyState title="还没有运行记录" description="执行器领取任务后，批跑与系统侧重跑台账会显示在这里。"/>;
  return <><section className="run-stats"><div><span>累计运行</span><strong>{runs.length + 5}<small> 次</small></strong></div><div><span>系统侧重跑</span><strong>{runs.length - 1}<small> 次</small></strong></div><div><span>执行器耗时</span><strong>38<small> 分钟</small></strong></div><Button variant="primary" onClick={() => { const id = `R-${String(83 + runs.length).padStart(4, '0')}`; setRuns([{ id, time: '2026-12-21 10:28', type: '系统侧重跑', range: 'ENV 3 题', operator: '回归操作员', result: '运行中' }, ...runs]); notify(`${id} 已加入重跑队列`, 'success'); }}><Icon name="play"/>系统侧重跑 ENV</Button></section><section className="section-block"><div className="section-head"><div><h2>运行台账</h2><p>记录定时、手动与系统侧重跑，便于还原每一次状态变化。</p></div></div><div className="table-wrap"><table className="data-table"><thead><tr><th>运行编号</th><th>触发时间</th><th>类型</th><th>范围</th><th>操作者</th><th>结果</th></tr></thead><tbody>{runs.map((run) => <tr key={run.id}><td className="mono strong">{run.id}</td><td>{run.time}</td><td>{run.type}</td><td>{run.range}</td><td>{run.operator}</td><td><Badge tone={run.result === '运行中' ? 'info' : 'success'}>{run.result}</Badge></td></tr>)}</tbody></table></div></section></>;
}

function FreezeModal({ version, onClose, onFreeze }: { version: Version; onClose: () => void; onFreeze: (version: Version) => void }) {
  const [reference, setReference] = useState('/workspace/vsa_synthetic/uploads/v8-agent.tar.zst');
  const [reason, setReason] = useState(version.reason);
  const [note, setNote] = useState('根因审核完成，回退题已复核。');
  const [error, setError] = useState('');
  return <Modal title={`登记 ${version.id} 上传并冻结`} description="登记后，本版资产、判定与报告将设为只读，并可作为下一轮基线。" onClose={onClose}><div className="modal-body"><Field label="上传包路径或 sha256" hint="演示环境仅记录字符串，不会实际上传文件"><input value={reference} onChange={(event) => setReference(event.target.value)} placeholder="/path/to/package 或 64 位 sha256"/></Field><Field label="上传时间"><input type="datetime-local" defaultValue="2026-12-21T10:28"/></Field><Field label="提交原因"><textarea rows={2} value={reason} onChange={(event) => setReason(event.target.value)}/></Field><Field label="备注"><textarea rows={3} value={note} onChange={(event) => setNote(event.target.value)}/></Field>{error && <div className="form-error-banner"><Icon name="warning"/>{error}</div>}<div className="freeze-checklist"><div><Icon name="check"/>判定结果已生成</div><div><Icon name="check"/>根因修改已审核</div><div><Icon name="check"/>2 题回退已登记</div></div></div><div className="modal-footer"><Button onClick={onClose}>取消</Button><Button variant="primary" onClick={() => { if (!reference.trim() || !reason.trim()) { setError('上传包路径或 sha256、提交原因均不能为空'); return; } onFreeze({ ...version, status: '已上传' }); }}><Icon name="upload"/>确认登记并冻结</Button></div></Modal>;
}
