import { useMemo, useState } from 'react'
import { Icon } from '../../components/Icons'
import { Badge, Button, ConfirmDialog, InlineNotice } from '../../components/UI'
import { changeFiles, rootClusters } from '../../data/mock'
import { useConsole } from '../../data/store'
import type { VersionSummary } from '../../types'

export function RootCauseTab({ version }: { version: VersionSummary }) {
  const { notify } = useConsole()
  const reviewRequired = version.status === 'fixing' && version.reviewMode === 'manual'
  const [clusters, setClusters] = useState(rootClusters)
  const [selected, setSelected] = useState<Set<string>>(() => new Set(rootClusters.map((item) => item.id)))
  const [remark, setRemark] = useState('')
  const [activeFile, setActiveFile] = useState(changeFiles[0].path)
  const [confirming, setConfirming] = useState(false)
  const [continued, setContinued] = useState(false)
  const file = useMemo(() => changeFiles.find((item) => item.path === activeFile) ?? changeFiles[0], [activeFile])

  const toggleSelected = (id: string) => setSelected((current) => {
    const next = new Set(current)
    if (next.has(id)) next.delete(id); else next.add(id)
    return next
  })

  return <div className="tab-content">
    {reviewRequired && !continued && <InlineNotice tone="warning" title="根因修改等待人工审核">勾选要采纳的根因类别并填写备注。确认后继续生成修复结果与上传候选。</InlineNotice>}
    {continued && <InlineNotice tone="success" title="审核已确认">已按 {selected.size} 个根因类别继续修复，审核备注已写入本轮记录。</InlineNotice>}
    <section className="panel"><div className="panel-header"><div><h2>根因聚类</h2><p>从逐题错误归纳可泛化的资产修改</p></div><Badge>3 个类别 · 29 题</Badge></div><div className="cluster-list">{clusters.map((cluster) => <article className="cluster-card" key={cluster.id}>
      <div className="cluster-select">{reviewRequired && !continued ? <input type="checkbox" checked={selected.has(cluster.id)} onChange={() => toggleSelected(cluster.id)} aria-label={`采纳 ${cluster.title}`} /> : <span className={`adoption-mark ${cluster.adopted ? 'adopted' : ''}`}><Icon name={cluster.adopted ? 'check' : 'close'} size={14} /></span>}</div>
      <div className="cluster-main"><div className="cluster-title"><h3>{cluster.title}</h3><Badge tone="neutral"><span className="mono">{cluster.layer}</span></Badge><span className="confidence">置信度 {cluster.confidence}%</span></div><p>{cluster.symptom}</p><div className="general-fix"><span>泛化修复</span><p>{cluster.fix}</p></div><div className="case-id-list">{cluster.caseIds.slice(0, 8).map((id) => <span className="mono" key={id}>{id}</span>)}{cluster.caseIds.length > 8 && <span>+{cluster.caseIds.length - 8}</span>}</div></div>
      <div className="cluster-side"><strong>{cluster.caseIds.length} 题</strong><Button size="sm" variant="ghost" disabled={continued} onClick={() => { setClusters((items) => items.map((item) => item.id === cluster.id ? { ...item, adopted: !item.adopted } : item)); notify(cluster.adopted ? '已取消采纳该类别' : '已采纳该类别') }}>{cluster.adopted ? '取消采纳' : '采纳'}</Button></div>
    </article>)}</div></section>

    <section className="panel"><div className="panel-header"><div><h2>改动清单</h2><p>2 个文件 · 只读 diff</p></div><div className="diff-summary"><span>+44</span><span>−11</span></div></div><div className="diff-layout"><div className="file-list">{changeFiles.map((item) => <button key={item.path} className={activeFile === item.path ? 'active' : ''} onClick={() => setActiveFile(item.path)}><div><Icon name="file" size={15} /><span className="mono">{item.path}</span></div><p>{item.summary}</p><footer><Badge>{item.category}</Badge><span className="added">+{item.added}</span><span className="removed">−{item.removed}</span></footer></button>)}</div><div className="diff-view"><div className="diff-header"><span className="mono">{file.path}</span><Badge>只读</Badge></div><pre>{file.diff.split('\n').map((line, index) => <span key={index} className={line.startsWith('+') ? 'diff-add' : line.startsWith('-') ? 'diff-remove' : line.startsWith('@@') ? 'diff-hunk' : ''}>{line}{'\n'}</span>)}</pre></div></div></section>

    {reviewRequired && !continued && <section className="panel review-panel"><div className="panel-header"><div><h2>审核后继续</h2><p>已选择 {selected.size} / {clusters.length} 个根因类别</p></div></div><div className="review-form"><textarea className="input" rows={3} value={remark} onChange={(event) => setRemark(event.target.value)} placeholder="填写审核备注，例如：同意时间窗口与去重修复，单位换算下轮单独验证。" /><div><span className="field-hint">备注会与所选类别一起记录到版本台账。</span><Button variant="primary" icon="check" disabled={!selected.size || !remark.trim()} onClick={() => setConfirming(true)}>确认继续</Button></div></div></section>}
    {confirming && <ConfirmDialog title="确认采纳并继续？" description={`将采纳 ${selected.size} 个根因类别，按备注继续修复 ${version.id}。`} confirmText="确认继续" onClose={() => setConfirming(false)} onConfirm={() => { setContinued(true); notify('审核已提交，修复流程继续') }} />}
  </div>
}
