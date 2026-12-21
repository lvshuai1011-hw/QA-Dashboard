import { useState } from 'react';
import { scheduleRecords } from '../data/mock';
import { Icon } from '../components/Icons';
import { Badge, Button, PageHeader, ResultBadge, useToast } from '../components/ui';

export function SchedulePage() {
  const notify = useToast();
  const [enabled, setEnabled] = useState(true);
  const [time, setTime] = useState('02:00');
  const [records, setRecords] = useState(scheduleRecords);
  return <>
    <PageHeader eyebrow="SCHEDULE / 定时" title="每日全量回归" description="让全量批跑按计划发生，也把每一次跳过与失败留在记录里。" actions={<Button variant="primary" onClick={() => { const id = `S-${1043 + records.length}`; setRecords([{ id, time: '2026-12-21 10:30', scope: '全量 · 79 题', result: '执行', reason: '手动触发，已生成 v10', version: 'v10' }, ...records]); notify('手动触发已登记到执行队列', 'success'); }}><Icon name="play"/>立即执行一次</Button>} />
    <section className="schedule-hero"><div className="schedule-main"><div className="schedule-status"><button type="button" role="switch" aria-checked={enabled} aria-label="启用每日计划" className={`switch ${enabled ? 'on' : ''}`} onClick={() => setEnabled(!enabled)}><span/></button><div><h2>{enabled ? '计划已启用' : '计划已停用'}</h2><p>{enabled ? '每天按设定时间运行全量题库，上一批未关闭时自动跳过。' : '停用后不会自动创建新版本，历史记录保留。'}</p></div></div><div className="schedule-time"><label><span>每日触发时间</span><input type="time" value={time} onChange={(event) => setTime(event.target.value)}/></label><Button onClick={() => notify(`每日计划已保存为 ${time}`, 'success')}><Icon name="check"/>保存计划</Button></div></div><div className="schedule-next"><span>NEXT TRIGGER</span><strong>12 月 22 日</strong><b>{time}</b><p>Asia/Shanghai · 全量 79 题</p><div className="next-rule"><Icon name="warning"/>若上一批未关闭，将跳过并记录原因</div></div></section>
    <section className="last-run-strip"><div><span>上次计划结果</span><ResultBadge result="执行"/></div><div><small>触发时间</small><strong>2026-12-21 02:00</strong></div><div><small>关联版本</small><a href="#/versions/v9" className="version-link">v9<Icon name="arrow" size={14}/></a></div><div><small>执行说明</small><strong>已创建版本，等待运行</strong></div></section>
    <section className="section-block"><div className="section-head"><div><h2>触发记录</h2><p>执行、跳过和失败都保留明确原因。</p></div><Badge>{records.length} 条记录</Badge></div><div className="table-wrap"><table className="data-table"><thead><tr><th>记录编号</th><th>触发时间</th><th>批跑范围</th><th>结果</th><th>原因</th><th>关联版本</th></tr></thead><tbody>{records.map((record) => <tr key={record.id}><td className="mono strong">{record.id}</td><td>{record.time}</td><td>{record.scope}</td><td><ResultBadge result={record.result}/></td><td>{record.reason}</td><td>{record.version === '—' ? '—' : <a className="text-link" href={`#/versions/${record.version}`}>{record.version}<Icon name="arrow" size={14}/></a>}</td></tr>)}</tbody></table></div></section>
  </>;
}
