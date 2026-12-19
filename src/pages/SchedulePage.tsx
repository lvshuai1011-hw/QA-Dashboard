import { useState } from 'react'
import { Icon } from '../components/Icons'
import { Badge, Button, ConfirmDialog, Field, InlineNotice, PageHeader } from '../components/UI'
import { scheduleRecords } from '../data/mock'
import { useConsole } from '../data/store'
import type { ScheduleRecord } from '../types'

const resultMeta = { executed: { label: '执行', tone: 'success' }, skipped: { label: '跳过', tone: 'warning' }, failed: { label: '失败', tone: 'danger' } } as const

export function SchedulePage() {
  const { notify } = useConsole()
  const [enabled, setEnabled] = useState(true)
  const [time, setTime] = useState('02:30')
  const [records, setRecords] = useState(scheduleRecords)
  const [confirming, setConfirming] = useState(false)
  const triggerNow = () => {
    const record: ScheduleRecord = { id: 'SCH-MANUAL', triggeredAt: '2026-12-19 16:30', result: 'executed', version: 'v10', reason: '人工触发全量批跑，任务已创建', duration: '进行中' }
    setRecords((items) => [record, ...items])
    notify('定时计划已人工触发，v10 已创建')
  }
  return <>
    <PageHeader title="定时" description="每日检查上一轮状态，满足条件时创建全量批跑。" actions={<Button icon="play" onClick={() => setConfirming(true)}>立即触发</Button>} />
    <section className="panel schedule-plan"><div className="schedule-main"><div className="schedule-icon"><Icon name="clock" size={21} /></div><div><div className="schedule-name"><h2>每日全量回归</h2><Badge tone={enabled ? 'success' : 'neutral'} dot>{enabled ? '已启用' : '已停用'}</Badge></div><p>默认环境 · 全量 79 题 · 完成后停在待审核</p></div></div><label className="switch"><input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} /><span /></label></section>
    <div className="schedule-grid"><section className="panel"><div className="panel-header"><div><h2>计划配置</h2><p>使用工作区本地时区（UTC+8）</p></div></div><div className="schedule-form"><Field label="触发时间" required><input className="input schedule-time" type="time" value={time} onChange={(event) => setTime(event.target.value)} /></Field><div className="schedule-next"><span>下次触发</span><strong>{enabled ? `2026-12-20 ${time}` : '计划已停用'}</strong><small>{enabled ? '若存在未冻结修复版本，本次将跳过并记录原因。' : '启用后恢复每日触发。'}</small></div><div className="form-actions"><Button variant="primary" onClick={() => notify('定时计划已保存')}>保存计划</Button></div></div></section><section className="panel"><div className="panel-header"><div><h2>上次结果</h2><p>2026-12-19 02:30</p></div><Badge tone="success">执行</Badge></div><div className="last-run"><div><span>创建版本</span><strong className="mono">v9</strong></div><div><span>批跑耗时</span><strong>1h 38m</strong></div><div><span>当前阶段</span><strong>判定中 · 63 / 79</strong></div><p>全量批跑已创建，资产与环境前置检查通过。</p></div></section></div>
    <InlineNotice tone="info" title="跳过规则">计划触发时，若上一轮仍处于修复或待审核状态，不创建新版本；记录“跳过”及原因，下一天重新检查。</InlineNotice>
    <section className="panel table-panel"><div className="panel-header"><div><h2>触发记录</h2><p>保留执行、跳过与失败原因</p></div><Badge>{records.length} 条</Badge></div><div className="table-wrap"><table className="data-table"><thead><tr><th>记录 ID</th><th>触发时间</th><th>结果</th><th>版本</th><th>说明</th><th>耗时</th></tr></thead><tbody>{records.map((record) => { const meta = resultMeta[record.result]; return <tr key={record.id}><td className="mono medium">{record.id}</td><td>{record.triggeredAt}</td><td><Badge tone={meta.tone} dot>{meta.label}</Badge></td><td className="mono">{record.version}</td><td>{record.reason}</td><td className="mono muted">{record.duration}</td></tr> })}</tbody></table></div></section>
    {confirming && <ConfirmDialog title="立即触发每日计划？" description="将按每日计划的配置创建一轮全量批跑，并写入触发记录。" confirmText="立即触发" onClose={() => setConfirming(false)} onConfirm={triggerNow} />}
  </>
}
