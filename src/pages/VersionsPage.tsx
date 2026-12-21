import { useMemo, useState } from 'react';
import type { Version } from '../data/types';
import { Icon } from '../components/Icons';
import { Badge, Button, Field, Modal, PageHeader, StatusBadge, useToast } from '../components/ui';

interface Props { versions: Version[]; setVersions: (versions: Version[]) => void }

export function VersionsPage({ versions, setVersions }: Props) {
  const [createOpen, setCreateOpen] = useState(false);
  const [filter, setFilter] = useState('全部状态');
  const visible = filter === '全部状态' ? versions : versions.filter((version) => version.status === filter);
  const running = versions.filter((version) => version.status === '批跑中' || version.status === '判定中').length;
  return <>
    <PageHeader eyebrow="REGRESSION / 版本" title="每一轮修改，都有据可查" description="从批跑、判定到修复冻结，追踪智能体资产的每一次回归变化。" actions={<Button variant="primary" onClick={() => setCreateOpen(true)}><Icon name="plus"/>新建批跑</Button>} />
    <section className="overview-grid" aria-label="运行概览">
      <div className="overview-item"><div className="overview-label"><Icon name="schedule"/>下次定时</div><strong>明天 02:00</strong><p>每日全量 · 79 题</p><span className="meta-code">IN 15H 38M</span></div>
      <div className="overview-item"><div className="overview-label"><Icon name="play"/>执行器</div><strong>dsh</strong><p>并发 6 · 判定并发 4</p><span className="meta-code">READY</span></div>
      <div className="overview-item"><div className="overview-label"><Icon name="environment"/>环境同步</div><strong className="text-success">配置一致</strong><p>合成日常环境</p><span className="meta-code">SYNCED 10:18</span></div>
      <div className="overview-item"><div className="overview-label"><Icon name="versions"/>进行中任务</div><strong>{running}<small> 个</small></strong><p>1 个批跑 · 1 个判定</p><a href="#/versions/v5" className="text-link">查看运行台账<Icon name="arrow" size={14}/></a></div>
    </section>

    <section className="release-focus">
      <div className="release-copy"><div className="section-kicker"><span className="live-dot"/>CURRENT RELEASE</div><div className="release-title"><h2>v8</h2><StatusBadge status="修复中"/></div><p>修复多表联查与实体消歧回退</p><div className="release-meta"><span>基线 <strong>v7</strong></span><span>资产 <strong>agent@7ad41c9</strong></span><span>回退 <strong className="text-danger">2 题</strong></span></div><a href="#/versions/v8" className="button button-secondary">进入本轮工作流<Icon name="arrow"/></a></div>
      <div className="accuracy-block"><div><span>准确率</span><strong>61.8<small>%</small></strong><Badge tone="success">↑ 3.9 pp</Badge></div><svg viewBox="0 0 360 108" role="img" aria-label="v4 至 v8 准确率趋势"><path className="chart-grid" d="M10 20H350M10 55H350M10 90H350"/><polyline className="chart-line-muted" points="10,72 95,68 180,77 265,55 350,40"/><polyline className="chart-line" points="10,76 95,71 180,80 265,58 350,43"/>{[[10,76],[95,71],[180,80],[265,58],[350,43]].map(([x,y], i) => <circle key={i} cx={x} cy={y} r={i === 4 ? 5 : 3} className={i === 4 ? 'chart-point active' : 'chart-point'}/>)}<text x="10" y="105">v4</text><text x="95" y="105">v5</text><text x="180" y="105">v6</text><text x="265" y="105">v7</text><text x="342" y="105">v8</text></svg></div>
    </section>

    <section className="section-block">
      <div className="section-head"><div><h2>版本记录</h2><p>准确率为 PASS / (PASS + FAIL)，环境异常不计入分母。</p></div><label className="compact-select"><span className="sr-only">筛选版本状态</span><select value={filter} onChange={(event) => setFilter(event.target.value)}><option>全部状态</option>{['待运行','批跑中','判定中','修复中','已上传','已关闭'].map((status) => <option key={status}>{status}</option>)}</select><Icon name="down" size={14}/></label></div>
      <div className="table-wrap"><table className="data-table versions-table"><thead><tr><th>版本号</th><th>流程状态</th><th>基线</th><th className="align-right">准确率</th><th className="align-right">较基线</th><th className="align-right">回退数</th><th>本轮原因</th><th>创建时间</th><th><span className="sr-only">操作</span></th></tr></thead><tbody>{visible.map((version) => <tr key={version.id} className={version.id === 'v8' ? 'row-highlight' : ''}><td><a className="version-link" href={`#/versions/${version.id}`}>{version.id}<Icon name="arrow" size={14}/></a></td><td><StatusBadge status={version.status}/></td><td className="mono">{version.baseline}</td><td className="align-right metric-cell">{version.status === '待运行' || version.status === '批跑中' ? '—' : `${version.accuracy.toFixed(1)}%`}</td><td className={`align-right ${version.change > 0 ? 'text-success' : version.change < 0 ? 'text-danger' : ''}`}>{version.change > 0 ? '+' : ''}{version.change.toFixed(1)} pp</td><td className={`align-right ${version.regressions ? 'text-danger strong' : ''}`}>{version.regressions}</td><td className="reason-cell" title={version.reason}>{version.reason}</td><td className="muted nowrap">{version.created_at}</td><td><a className="row-action" href={`#/versions/${version.id}`} aria-label={`查看 ${version.id}`}><Icon name="chevron"/></a></td></tr>)}</tbody></table></div>
      <div className="table-footer"><span>共 {visible.length} 个版本</span><span>数据更新于 2026-12-21 10:20</span></div>
    </section>
    {createOpen && <NewBatchModal versions={versions} onClose={() => setCreateOpen(false)} onCreate={(version) => { setVersions([version, ...versions]); setCreateOpen(false); window.location.hash = `/versions/${version.id}`; }} />}
  </>;
}

function NewBatchModal({ versions, onClose, onCreate }: { versions: Version[]; onClose: () => void; onCreate: (version: Version) => void }) {
  const notify = useToast();
  const [scope, setScope] = useState('all');
  const [source, setSource] = useState('v8');
  const [baseline, setBaseline] = useState('v7');
  const [customIds, setCustomIds] = useState('');
  const [error, setError] = useState('');
  const sourceVersion = useMemo(() => versions.find((item) => item.id === source) ?? versions[0], [source, versions]);
  const failedTotal = sourceVersion.counts.FAIL + sourceVersion.regressions;
  const submit = () => {
    const ids = customIds.split(/[\s,，;；]+/).filter(Boolean);
    if (scope === 'custom' && (!ids.length || ids.some((id) => !/^TC-\d{3}$/.test(id)))) { setError('请输入有效题号，例如 TC-001、TC-018'); return; }
    const nextNumber = Math.max(...versions.map((item) => Number(item.id.slice(1)))) + 1;
    const id = `v${nextNumber}`;
    const total = scope === 'all' ? 79 : scope === 'failed' ? failedTotal : ids.length;
    onCreate({ id, status: '待运行', baseline, accuracy: 0, change: 0, regressions: 0, reason: (document.getElementById('batch-reason') as HTMLTextAreaElement).value || '手动回归验证', created_at: '2026-12-21 10:26', environment: '合成日常环境', asset_version: 'agent@9f2c7a1', counts: { PASS: 0, FAIL: 0, ENV: 0, MISSING: total }, review: (document.getElementById('batch-review') as HTMLSelectElement).value as '自动采纳' | '停在待审核' });
    notify(`${id} 已创建，等待执行器领取`, 'success');
  };
  return <Modal title="新建批跑" description="选择本轮范围与对比基线，创建后可在版本详情跟踪。" onClose={onClose} width="large">
    <div className="modal-body"><div className="form-section"><span className="form-section-title">批跑范围</span><div className="choice-grid">{[{value:'all',title:'全量',desc:'完整题库 · 79 题'},{value:'failed',title:'失败用例',desc:`FAIL ${sourceVersion.counts.FAIL} + 回退 ${sourceVersion.regressions} = ${failedTotal} 题`},{value:'custom',title:'自定义题号',desc:'按题号精确选择'}].map((item) => <button type="button" key={item.value} className={`choice-card ${scope === item.value ? 'selected' : ''}`} onClick={() => { setScope(item.value); setError(''); }}><span className="radio-mark"/><strong>{item.title}</strong><small>{item.desc}</small></button>)}</div>{scope === 'custom' && <Field label="题号" hint="使用逗号、空格或换行分隔" error={error}><textarea value={customIds} onChange={(event) => setCustomIds(event.target.value)} placeholder="TC-001, TC-018, TC-027" rows={3}/></Field>}</div>
      <div className="form-grid"><Field label="来源版本"><select value={source} onChange={(event) => setSource(event.target.value)}>{versions.slice(0, 4).map((item) => <option key={item.id}>{item.id}</option>)}</select></Field><Field label="对比基线"><select value={baseline} onChange={(event) => setBaseline(event.target.value)}>{versions.filter((item) => ['v6','v7','v8'].includes(item.id)).map((item) => <option key={item.id}>{item.id}</option>)}</select></Field><Field label="运行环境"><select><option>合成日常环境</option><option>合成归档环境</option></select></Field><Field label="并发数"><input type="number" min="1" max="16" defaultValue="6"/></Field></div>
      <div className="form-grid"><Field label="本轮原因"><textarea id="batch-reason" rows={3} defaultValue="验证根因修复后的泛化效果"/></Field><Field label="审核方式" hint="待审核会在根因修改后暂停流程"><select id="batch-review"><option>停在待审核</option><option>自动采纳</option></select></Field></div>
      <div className="form-note"><Icon name="file"/><span>将使用当前工作区资产 <strong>agent@9f2c7a1</strong>。这只是前端演示，提交后生成一条本地 mock 版本。</span></div>
    </div><div className="modal-footer"><Button onClick={onClose}>取消</Button><Button variant="primary" onClick={submit}><Icon name="play"/>创建批跑</Button></div>
  </Modal>;
}
