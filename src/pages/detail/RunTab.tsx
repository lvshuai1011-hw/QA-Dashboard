import { useState } from 'react'
import { Badge, Button, ConfirmDialog, EmptyState } from '../../components/UI'
import { useConsole } from '../../data/store'
import type { VersionSummary } from '../../types'

export function RunTab({ version }: { version: VersionSummary }) {
  const { runs, addRun, notify } = useConsole()
  const [confirming, setConfirming] = useState(false)
  const versionRuns = runs.filter((run) => run.version === version.id)
  const rerun = () => {
    addRun({ id: `RUN-${String(930 + runs.length).padStart(4, '0')}`, version: version.id, trigger: '系统侧重跑', scope: `ENV ${version.counts.ENV} 题`, executor: 'dsh', startedAt: '2026-12-19 16:30', duration: '—', result: '进行中', operator: '审核员 A' })
    notify('系统侧重跑已启动')
  }
  return <div className="tab-content">
    <div className="run-metrics"><div className="panel"><span>运行次数</span><strong>{versionRuns.length}</strong><small>含系统侧重跑</small></div><div className="panel"><span>累计执行</span><strong>{versionRuns.length ? '2h 33m' : '—'}</strong><small>本轮所有台账</small></div><div className="panel"><span>系统侧问题</span><strong>{version.counts.ENV + version.counts.MISSING}</strong><small>ENV + MISSING</small></div><div className="panel run-action-card"><div><span>失败产物重跑</span><small>仅 ENV 与 MISSING，不覆盖原判定</small></div><Button icon="refresh" disabled={!version.counts.ENV && !version.counts.MISSING} onClick={() => setConfirming(true)}>系统侧重跑</Button></div></div>
    <section className="panel table-panel"><div className="panel-header"><div><h2>运行台账</h2><p>每次执行保留独立记录</p></div><Badge>{versionRuns.length} 条</Badge></div>{versionRuns.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>运行 ID</th><th>触发方式</th><th>范围</th><th>执行器</th><th>开始时间</th><th>耗时</th><th>结果</th><th>操作人</th></tr></thead><tbody>{versionRuns.map((run) => <tr key={run.id}><td className="mono medium">{run.id}</td><td>{run.trigger}</td><td>{run.scope}</td><td className="mono">{run.executor}</td><td className="muted">{run.startedAt}</td><td className="mono">{run.duration}</td><td><Badge tone={run.result === '成功' ? 'success' : run.result === '失败' ? 'danger' : run.result === '进行中' ? 'info' : 'neutral'} dot>{run.result}</Badge></td><td>{run.operator}</td></tr>)}</tbody></table></div> : <EmptyState title="暂无运行记录" description="执行器启动后，这里会记录每次全量、失败与系统侧重跑。" />}</section>
    {confirming && <ConfirmDialog title="启动系统侧重跑？" description={`将重跑 ${version.id} 中 ${version.counts.ENV} 道 ENV 和 ${version.counts.MISSING} 道 MISSING 题，并新增一条运行台账。`} confirmText="开始重跑" onClose={() => setConfirming(false)} onConfirm={rerun} />}
  </div>
}
