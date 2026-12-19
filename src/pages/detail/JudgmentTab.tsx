import { useEffect, useMemo, useState } from 'react'
import { VerdictDonut } from '../../components/Charts'
import { Icon } from '../../components/Icons'
import { Pagination } from '../../components/Pagination'
import { Badge, Button, DefinitionList, Drawer, EmptyState, InlineNotice } from '../../components/UI'
import { getVersionCases } from '../../data/mock'
import { useConsole } from '../../data/store'
import type { CaseItem, VersionSummary } from '../../types'

const verdictTone = { PASS: 'success', FAIL: 'danger', ENV: 'warning', MISSING: 'neutral' } as const

export function JudgmentTab({ version }: { version: VersionSummary }) {
  const { notify } = useConsole()
  const cases = useMemo(() => getVersionCases(version.id), [version.id])
  const [search, setSearch] = useState('')
  const [verdict, setVerdict] = useState('ALL')
  const [layer, setLayer] = useState('ALL')
  const [regressionOnly, setRegressionOnly] = useState(false)
  const [gtOnly, setGtOnly] = useState(false)
  const [selected, setSelected] = useState<CaseItem | null>(null)
  const [page, setPage] = useState(1)
  const pageSize = 12
  const filtered = useMemo(() => cases.filter((item) => {
    const keyword = search.trim().toLowerCase()
    return (!keyword || item.id.toLowerCase().includes(keyword) || item.question.toLowerCase().includes(keyword))
      && (verdict === 'ALL' || item.verdict === verdict)
      && (layer === 'ALL' || item.rootLayer === layer)
      && (!regressionOnly || item.regression)
      && (!gtOnly || item.gtStatus !== 'correct')
  }), [cases, search, verdict, layer, regressionOnly, gtOnly])
  useEffect(() => { setPage(1) }, [search, verdict, layer, regressionOnly, gtOnly])
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize)
  const regressions = cases.filter((item) => item.regression)
  const gtAbnormal = cases.filter((item) => item.gtStatus !== 'correct').length

  if (!cases.length) return <EmptyState title="尚无逐题判定" description="批跑完成并进入判定阶段后，这里会展示每道题的结果、理由和证据。" />

  return <div className="tab-content">
    <section className="judgement-summary panel">
      <div className="donut-section"><VerdictDonut counts={version.counts} /></div>
      <div className="verdict-stats">
        <button onClick={() => { setVerdict('PASS'); setGtOnly(false) }}><span><i className="status-square pass" />PASS</span><strong>{version.counts.PASS}</strong><small>结果正确且理由完整</small></button>
        <button onClick={() => { setVerdict('FAIL'); setGtOnly(false) }}><span><i className="status-square fail" />FAIL</span><strong>{version.counts.FAIL}</strong><small>进入根因聚类</small></button>
        <button onClick={() => { setVerdict('ENV'); setGtOnly(false) }}><span><i className="status-square env" />ENV</span><strong>{version.counts.ENV}</strong><small>不计入准确率</small></button>
        <button onClick={() => { setVerdict('MISSING'); setGtOnly(false) }}><span><i className="status-square missing" />MISSING</span><strong>{version.counts.MISSING}</strong><small>缺少最终产物</small></button>
        <button className={gtOnly ? 'selected' : ''} onClick={() => { setGtOnly((value) => !value); setVerdict('ALL') }}><span><i className="status-square gt" />GT 异常</span><strong>{gtAbnormal}</strong><small>需复核或纠正</small></button>
      </div>
    </section>

    {regressions.length > 0 && <InlineNotice tone="danger" title={`发现 ${regressions.length} 道回退题`} action={<Button size="sm" variant="ghost" onClick={() => { setRegressionOnly(true); setVerdict('ALL') }}>只看回退</Button>}>基线 {version.baseline} 中 PASS、本版 FAIL：{regressions.map((item) => item.id).join('、')}。优先检查本轮资产修改。</InlineNotice>}

    <section className="panel table-panel">
      <div className="table-toolbar"><div className="toolbar-left"><div className="search-box"><Icon name="search" size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="搜索题号或问题" aria-label="搜索判定" />{search && <button onClick={() => setSearch('')} aria-label="清空搜索"><Icon name="close" size={13} /></button>}</div><select className="input compact" value={verdict} onChange={(event) => setVerdict(event.target.value)} aria-label="判定筛选"><option value="ALL">全部判定</option><option>PASS</option><option>FAIL</option><option>ENV</option><option>MISSING</option></select><select className="input compact" value={layer} onChange={(event) => setLayer(event.target.value)} aria-label="归因层筛选"><option value="ALL">全部归因层</option>{['prompt', 'skill', 'js', 'ontology', 'rdb-mapping', 'csv', 'knowledge', 'tool-failure', 'data', 'env', 'eval'].map((item) => <option key={item}>{item}</option>)}</select>{(regressionOnly || gtOnly) && <button className="filter-chip" onClick={() => { setRegressionOnly(false); setGtOnly(false) }}>{regressionOnly ? '仅回退' : '仅 GT 异常'}<Icon name="close" size={12} /></button>}</div><span className="muted small">{filtered.length} 道题</span></div>
      {pageItems.length ? <><div className="table-wrap"><table className="data-table judgement-table"><thead><tr><th>题号</th><th>问题</th><th>判定</th><th>为什么</th><th>归因层</th><th className="align-right">耗时</th><th aria-label="详情" /></tr></thead><tbody>{pageItems.map((item) => <tr key={item.id} onClick={() => setSelected(item)} tabIndex={0} onKeyDown={(event) => { if (event.key === 'Enter') setSelected(item) }}><td><div className="id-with-flag"><span className="mono medium">{item.id}</span>{item.regression && <Badge tone="danger">回退</Badge>}</div></td><td><span className="truncate question-cell" title={item.question}>{item.question}</span></td><td><Badge tone={verdictTone[item.verdict]}>{item.verdict}</Badge></td><td><span className="truncate reason-wide" title={item.reason}>{item.reason}</span></td><td>{item.rootLayer === '—' ? <span className="muted">—</span> : <span className="mono layer-label">{item.rootLayer}</span>}</td><td className="align-right mono muted">{item.duration}</td><td><Icon name="chevronRight" size={14} className="muted" /></td></tr>)}</tbody></table></div><Pagination total={filtered.length} page={page} pageSize={pageSize} onChange={setPage} /></> : <EmptyState title="没有匹配的判定" description="调整搜索词或筛选条件后再试。" action={<Button size="sm" onClick={() => { setSearch(''); setVerdict('ALL'); setLayer('ALL'); setRegressionOnly(false); setGtOnly(false) }}>清空筛选</Button>} />}
    </section>

    {selected && <Drawer title={<span className="drawer-title-line">{selected.id}<Badge tone={verdictTone[selected.verdict]}>{selected.verdict}</Badge>{selected.regression && <Badge tone="danger">回退</Badge>}</span>} subtitle={selected.question} onClose={() => setSelected(null)} width={640} footer={<><Button onClick={() => setSelected(null)}>关闭</Button><Button variant="primary" icon="refresh" onClick={() => notify(`${selected.id} 已加入重跑队列`, 'info')}>重跑此题</Button></>}>
      <div className="drawer-section"><h3>完整判定理由</h3><p className="reason-full">{selected.reason}</p></div>
      <div className="drawer-section"><h3>结果对照</h3><div className="value-compare"><div><span>模型值</span><strong className="mono">{selected.modelValue}</strong></div><div><span>实算值 / GT</span><strong className="mono">{selected.actualValue}</strong></div></div></div>
      <div className="drawer-section"><DefinitionList items={[{ label: '归因层', value: selected.rootLayer, mono: true }, { label: 'GT 状态', value: <Badge tone={selected.gtStatus === 'correct' ? 'success' : 'warning'}>{selected.gtStatus}</Badge> }, { label: '执行耗时', value: selected.duration, mono: true }]} /></div>
      {selected.gtCorrection && <div className="drawer-section"><h3>GT 纠正</h3><InlineNotice tone="warning" title={selected.gtStatus === 'incorrect' ? 'GT 需要纠正' : 'GT 待复核'}>{selected.gtCorrection}</InlineNotice></div>}
      <div className="drawer-section"><h3>证据文件</h3><div className="evidence-list">{selected.evidence.map((file) => <button key={file} onClick={() => notify(`已打开 mock 证据：${file}`, 'info')}><Icon name="file" size={16} /><span className="mono">{file}</span><Icon name="external" size={14} /></button>)}</div></div>
    </Drawer>}
  </div>
}
