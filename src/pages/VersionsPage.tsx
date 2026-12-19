import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { HistoryChart } from '../components/Charts'
import { Icon } from '../components/Icons'
import { Badge, Button, Field, InlineNotice, Modal, PageHeader, SkeletonRows, type BadgeTone } from '../components/UI'
import { accuracyOf, flowStatusMeta } from '../data/mock'
import { useConsole, type NewRunInput } from '../data/store'

function NewRunModal({ onClose }: { onClose: () => void }) {
  const { versions, environments, questions, createVersion, notify } = useConsole()
  const navigate = useNavigate()
  const [form, setForm] = useState<NewRunInput>({ scope: 'full', source: 'v8', baseline: 'v8', environment: '标准验证环境', concurrency: 6, reason: '', reviewMode: 'manual', customIds: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const source = versions.find((item) => item.id === form.source) ?? versions[0]
  const update = <K extends keyof NewRunInput>(key: K, value: NewRunInput[K]) => setForm((current) => ({ ...current, [key]: value }))

  const submit = async () => {
    if (!form.reason.trim()) { setError('请填写本轮原因'); return }
    if (form.scope === 'custom' && !/^TC-\d{3}(\s*[,，\n]\s*TC-\d{3})*$/.test(form.customIds.trim())) { setError('自定义题号格式示例：TC-001, TC-012'); return }
    setError('')
    setSubmitting(true)
    await new Promise((resolve) => window.setTimeout(resolve, 650))
    const version = createVersion(form)
    notify(`${version.id} 已创建，等待执行器启动`)
    onClose()
    navigate(`/versions/${version.id}`)
  }

  return <Modal title="新建批跑" description="创建一轮版本，按所选范围执行并逐题判定。" onClose={onClose} width={640} footer={<><Button onClick={onClose}>取消</Button><Button variant="primary" icon="play" loading={submitting} onClick={submit}>{submitting ? '正在创建' : '创建批跑'}</Button></>}>
    <form className="form-stack" onSubmit={(event) => { event.preventDefault(); void submit() }}>
      <Field label="批跑范围" required><div className="radio-cards three">
        {([{ id: 'full', label: '全量', note: `${questions.length} 道题` }, { id: 'failed', label: '失败用例', note: 'FAIL + 回退' }, { id: 'custom', label: '自定义题号', note: '指定题目集合' }] as const).map((item) => <label key={item.id} className={form.scope === item.id ? 'radio-card selected' : 'radio-card'}><input type="radio" name="scope" checked={form.scope === item.id} onChange={() => update('scope', item.id)} /><span><strong>{item.label}</strong><small>{item.note}</small></span></label>)}
      </div></Field>
      {form.scope === 'failed' && <InlineNotice tone="info" title={`将执行 ${source.counts.FAIL + source.regressions} 题`}>来源版本 {source.id}：FAIL {source.counts.FAIL} 题 + 回退 {source.regressions} 题，重复题号自动合并。</InlineNotice>}
      {form.scope === 'custom' && <Field label="自定义题号" required hint="使用逗号或换行分隔，例如 TC-001, TC-012, TC-037"><textarea className="input mono" rows={3} value={form.customIds} onChange={(event) => update('customIds', event.target.value)} placeholder="TC-001, TC-012, TC-037" /></Field>}
      <div className="form-grid two">
        <Field label="来源版本" required hint={form.scope === 'failed' ? '用于确定失败与回退集合' : '用于复制本轮执行上下文'}><select className="input" value={form.source} onChange={(event) => update('source', event.target.value)}>{versions.filter((item) => item.id !== 'v3').map((item) => <option key={item.id}>{item.id}</option>)}</select></Field>
        <Field label="对比基线" required><select className="input" value={form.baseline} onChange={(event) => update('baseline', event.target.value)}>{versions.filter((item) => ['uploaded', 'closed'].includes(item.status)).map((item) => <option key={item.id}>{item.id}</option>)}</select></Field>
        <Field label="运行环境" required><select className="input" value={form.environment} onChange={(event) => update('environment', event.target.value)}>{environments.filter((item) => item.apiBase).map((item) => <option key={item.id}>{item.name}</option>)}</select></Field>
        <Field label="执行并发" required hint="允许 1–16，判定并发在设置中配置"><input className="input" type="number" min={1} max={16} value={form.concurrency} onChange={(event) => update('concurrency', Number(event.target.value))} /></Field>
      </div>
      <Field label="本轮原因" required><input className="input" value={form.reason} onChange={(event) => update('reason', event.target.value)} placeholder="例如：验证时间窗口与关联去重修复" maxLength={80} /></Field>
      <Field label="审核方式" required><div className="radio-cards two"><label className={form.reviewMode === 'auto' ? 'radio-card selected' : 'radio-card'}><input type="radio" name="review" checked={form.reviewMode === 'auto'} onChange={() => update('reviewMode', 'auto')} /><span><strong>自动采纳</strong><small>根因修复后直接生成上传候选</small></span></label><label className={form.reviewMode === 'manual' ? 'radio-card selected' : 'radio-card'}><input type="radio" name="review" checked={form.reviewMode === 'manual'} onChange={() => update('reviewMode', 'manual')} /><span><strong>停在待审核</strong><small>人工确认类别与备注后继续</small></span></label></div></Field>
      {error && <div className="form-error"><Icon name="warning" size={15} />{error}</div>}
      <button type="submit" hidden />
    </form>
  </Modal>
}

export function VersionsPage() {
  const { versions, settings } = useConsole()
  const navigate = useNavigate()
  const [newRunOpen, setNewRunOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const refresh = () => { setLoading(true); window.setTimeout(() => setLoading(false), 600) }
  const running = versions.find((item) => ['running', 'judging'].includes(item.status))

  return <>
    <PageHeader title="版本" description="每轮批跑对应一个版本，修复冻结后成为后续基线。" actions={<><Button icon="refresh" onClick={refresh} disabled={loading}>刷新</Button><Button variant="primary" icon="plus" onClick={() => setNewRunOpen(true)}>新建批跑</Button></>} />
    <section className="overview-grid">
      <div className="overview-card"><div className="overview-label"><Icon name="calendar" />下次定时</div><strong>12 月 20 日 02:30</strong><span>每日全量 · 还有 10 小时</span></div>
      <div className="overview-card"><div className="overview-label"><Icon name="terminal" />执行器</div><strong className="mono">{settings.executor}</strong><span>执行 {settings.runConcurrency} 并发 · 判定 {settings.judgeConcurrency} 并发</span></div>
      <div className="overview-card"><div className="overview-label"><Icon name="link" />环境同步</div><strong className="text-success">已同步</strong><span>标准验证环境 · 18 分钟前</span></div>
      <div className="overview-card"><div className="overview-label"><Icon name="play" />进行中任务</div>{running ? <><strong><Link to={`/versions/${running.id}`}>{running.id} · {flowStatusMeta[running.status].label}</Link></strong><span>已处理 {running.progress ?? 0} / 79 题</span><div className="mini-progress"><span style={{ width: `${(running.progress ?? 0) / 79 * 100}%` }} /></div></> : <><strong>无进行中任务</strong><span>可手动创建一轮批跑</span></>}</div>
    </section>

    <section className="panel version-panel">
      <div className="panel-header"><div><h2>版本记录</h2><p>准确率不统计 ENV 与 MISSING</p></div><Badge tone="neutral">共 {versions.length} 轮</Badge></div>
      {loading ? <SkeletonRows rows={7} /> : <div className="table-wrap"><table className="data-table version-table"><thead><tr><th>版本号</th><th>流程状态</th><th>基线</th><th className="align-right">准确率</th><th className="align-right">较基线</th><th className="align-right">回退数</th><th>本轮原因</th><th>创建时间</th><th aria-label="操作" /></tr></thead><tbody>{versions.map((version) => {
        const accuracy = accuracyOf(version.counts)
        const baseline = versions.find((item) => item.id === version.baseline)
        const baselineAccuracy = baseline ? accuracyOf(baseline.counts) : null
        const delta = accuracy !== null && baselineAccuracy !== null ? accuracy - baselineAccuracy : null
        const meta = flowStatusMeta[version.status]
        return <tr key={version.id} onClick={() => navigate(`/versions/${version.id}`)} tabIndex={0} onKeyDown={(event) => { if (event.key === 'Enter') navigate(`/versions/${version.id}`) }}>
          <td><Link className="version-link mono" to={`/versions/${version.id}`}>{version.id}</Link>{version.id === 'v8' && <span className="baseline-label">当前基线</span>}</td>
          <td><Badge tone={meta.tone as BadgeTone} dot>{meta.label}</Badge></td>
          <td className="mono">{version.baseline}</td>
          <td className="align-right"><strong className="accuracy-value">{accuracy === null ? '—' : `${accuracy.toFixed(1)}%`}</strong>{accuracy !== null && <span className="count-note">{version.counts.PASS}/{version.counts.PASS + version.counts.FAIL}</span>}</td>
          <td className={`align-right ${delta !== null ? delta >= 0 ? 'text-success' : 'text-danger' : ''}`}>{delta === null ? '—' : `${delta >= 0 ? '+' : ''}${delta.toFixed(1)}pp`}</td>
          <td className="align-right">{version.regressions ? <span className="regression-count">{version.regressions}</span> : <span className="muted">0</span>}</td>
          <td><span className="truncate reason-cell" title={version.reason}>{version.reason}</span></td>
          <td className="nowrap muted">{version.createdAt}</td>
          <td><Icon name="chevronRight" size={15} className="muted" /></td>
        </tr>
      })}</tbody></table></div>}
    </section>

    <div className="version-bottom-grid">
      <section className="panel"><div className="panel-header"><div><h2>历史版本准确率</h2><p>柱顶为相较上一版本的变化</p></div><span className="panel-meta">PASS / (PASS + FAIL)</span></div><HistoryChart /></section>
      <section className="panel"><div className="panel-header"><div><h2>基线规则</h2><p>当前流程约束</p></div></div><div className="rule-list"><div><span>当前基线</span><strong className="mono">v8 · a91c7e2</strong></div><div><span>冻结时间</span><strong>2026-12-18 16:20</strong></div><div><span>回退定义</span><strong>基线 PASS 且本版 FAIL</strong></div><div><span>定时跳过</span><strong>存在未冻结修复版本</strong></div></div><Link to="/schedule" className="text-link panel-footer-link">查看定时计划<Icon name="arrowRight" size={14} /></Link></section>
    </div>
    {newRunOpen && <NewRunModal onClose={() => setNewRunOpen(false)} />}
  </>
}
