import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Icon } from '../components/Icons'
import { Badge, Button, EmptyState, Field, Modal, Tabs, type BadgeTone } from '../components/UI'
import { flowStatusMeta } from '../data/mock'
import { useConsole } from '../data/store'
import { JudgmentTab } from './detail/JudgmentTab'
import { ReportTab } from './detail/ReportTab'
import { RootCauseTab } from './detail/RootCauseTab'
import { RunTab } from './detail/RunTab'

const timelineSteps = ['创建批跑', '执行批跑', '逐题判定', '根因修复', '人工审核', '登记冻结']
const statusStep = { pending: 0, running: 1, judging: 2, fixing: 3, uploaded: 6, closed: 6 }

function FreezeModal({ version, onClose }: { version: string; onClose: () => void }) {
  const { freezeVersion, notify } = useConsole()
  const [packagePath, setPackagePath] = useState(`D:/sandbox/uploads/${version}-agent-assets.zip`)
  const [sha, setSha] = useState('c4f19b72a6e34c808fb634f16a448de39f6a0ae27451b8dd827ef532a97c03d2')
  const [uploadedAt, setUploadedAt] = useState('2026-12-19T16:30')
  const [note, setNote] = useState('人工检查包内容与根因改动一致。')
  const [reason, setReason] = useState('冻结为本轮回归基线候选')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const submit = async () => {
    if (!packagePath.trim() && !sha.trim()) { setError('上传包路径与 sha256 至少填写一项'); return }
    if (sha && !/^[a-fA-F0-9]{64}$/.test(sha)) { setError('sha256 应为 64 位十六进制字符串'); return }
    if (!reason.trim()) { setError('请填写提交原因'); return }
    setSaving(true)
    await new Promise((resolve) => window.setTimeout(resolve, 600))
    freezeVersion(version)
    notify(`${version} 已登记上传并冻结`)
    onClose()
  }
  return <Modal title={`登记上传并冻结 · ${version}`} description="登记人工上传结果。冻结后，该版本资产与判定将作为后续对比依据。" onClose={onClose} width={600} footer={<><Button onClick={onClose}>取消</Button><Button variant="primary" icon="upload" loading={saving} onClick={submit}>确认登记并冻结</Button></>}>
    <div className="form-stack"><Field label="上传包路径" hint="与 sha256 至少填写一项"><input className="input mono" value={packagePath} onChange={(event) => setPackagePath(event.target.value)} placeholder="D:/sandbox/uploads/package.zip" /></Field><Field label="sha256"><input className="input mono" value={sha} onChange={(event) => setSha(event.target.value)} placeholder="64 位十六进制摘要" /></Field><Field label="上传时间" required><input className="input" type="datetime-local" value={uploadedAt} onChange={(event) => setUploadedAt(event.target.value)} /></Field><Field label="备注"><textarea className="input" rows={2} value={note} onChange={(event) => setNote(event.target.value)} /></Field><Field label="提交原因" required><textarea className="input" rows={2} value={reason} onChange={(event) => setReason(event.target.value)} /></Field>{error && <div className="form-error"><Icon name="warning" size={15} />{error}</div>}</div>
  </Modal>
}

export function VersionDetailPage() {
  const { versionId = '' } = useParams()
  const { versions } = useConsole()
  const version = versions.find((item) => item.id === versionId)
  const [tab, setTab] = useState('judgement')
  const [freezeOpen, setFreezeOpen] = useState(false)
  useEffect(() => { setTab(version?.status === 'fixing' ? 'roots' : 'judgement') }, [version?.id, version?.status])
  if (!version) return <EmptyState title="版本不存在" description="该版本可能已被移除，返回版本列表查看现有记录。" action={<Link className="button button-primary button-md" to="/versions">返回版本列表</Link>} />
  const meta = flowStatusMeta[version.status]
  const currentStep = statusStep[version.status]
  const canFreeze = version.status === 'fixing'

  return <>
    <div className="detail-back"><Link to="/versions"><Icon name="arrowLeft" size={15} />返回版本列表</Link></div>
    <div className="version-detail-header"><div><div className="detail-title"><h1 className="mono">{version.id}</h1><Badge tone={meta.tone as BadgeTone} dot>{meta.label}</Badge>{version.id === 'v8' && <span className="baseline-label">当前基线</span>}</div><p>{version.reason}</p></div><Button variant="primary" icon="upload" disabled={!canFreeze} title={canFreeze ? '登记人工上传结果' : version.frozenAt ? `已于 ${version.frozenAt} 冻结` : '完成根因审核后可登记'} onClick={() => setFreezeOpen(true)}>{version.frozenAt ? '已登记冻结' : '登记上传并冻结'}</Button></div>
    <section className="detail-meta panel"><div><span>对比基线</span><strong className="mono">{version.baseline}</strong></div><div><span>运行环境</span><strong>{version.environment}</strong></div><div><span>资产版本</span><strong className="mono">{version.assetVersion}</strong></div><div><span>创建时间</span><strong>{version.createdAt}</strong></div><div><span>登记冻结</span><strong>{version.frozenAt ?? '未冻结'}</strong></div></section>
    <section className="timeline-panel panel"><div className="timeline">{timelineSteps.map((step, index) => {
      const complete = currentStep > index
      const active = currentStep === index
      return <div className={`timeline-step ${complete ? 'complete' : ''} ${active ? 'active' : ''}`} key={step}><div className="timeline-marker">{complete ? <Icon name="check" size={12} /> : <span>{index + 1}</span>}</div><div><strong>{step}</strong><span>{complete ? index === 5 && version.frozenAt ? version.frozenAt.slice(5) : '已完成' : active ? version.status === 'pending' ? '等待执行器' : '进行中' : '未开始'}</span></div>{index < timelineSteps.length - 1 && <i className="timeline-line" />}</div>
    })}</div></section>
    <Tabs value={tab} onChange={setTab} items={[{ id: 'judgement', label: '判定', count: version.counts.PASS + version.counts.FAIL + version.counts.ENV + version.counts.MISSING }, { id: 'roots', label: '根因与修改', count: 3 }, { id: 'report', label: '报告' }, { id: 'runs', label: '运行', count: version.id === 'v8' ? 4 : undefined }]} />
    {tab === 'judgement' && <JudgmentTab version={version} />}
    {tab === 'roots' && <RootCauseTab version={version} />}
    {tab === 'report' && <ReportTab version={version} />}
    {tab === 'runs' && <RunTab version={version} />}
    {freezeOpen && <FreezeModal version={version.id} onClose={() => setFreezeOpen(false)} />}
  </>
}
