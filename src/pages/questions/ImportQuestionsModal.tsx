import { useState } from 'react'
import { Icon } from '../../components/Icons'
import { Badge, Button, Field, InlineNotice, Modal } from '../../components/UI'
import { useConsole } from '../../data/store'

const previewRows = [
  { id: 'TC-012', question: '统计各仓库期末可用库存，排除冻结与待检数量。', type: '冲突', detail: '问题文本、GT 值有差异' },
  { id: 'TC-037', question: '按区域统计已发货但未签收的订单数量与占比。', type: '冲突', detail: 'GT 值有差异' },
  { id: 'TC-080', question: '汇总各月度测试订单的模拟结算数量。', type: '新增', detail: '新增题目' },
  { id: 'TC-081', question: '计算模拟物料月度单位换算后的库存总量。', type: '新增', detail: '新增题目' },
]

export function ImportQuestionsModal({ onClose }: { onClose: () => void }) {
  const { notify } = useConsole()
  const [step, setStep] = useState<'upload' | 'preview' | 'result'>('upload')
  const [fileName, setFileName] = useState('')
  const [sheet, setSheet] = useState('')
  const [mode, setMode] = useState<'merge' | 'replace'>('merge')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const next = async () => {
    if (!fileName) { setError('请先选择 xlsx 文件'); return }
    if (!sheet) { setError('必须选择一个 sheet，系统不会预选'); return }
    setError('')
    setLoading(true)
    await new Promise((resolve) => window.setTimeout(resolve, 650))
    setLoading(false)
    setStep('preview')
  }
  const apply = async () => {
    setLoading(true)
    await new Promise((resolve) => window.setTimeout(resolve, 700))
    setLoading(false)
    setStep('result')
  }
  const footer = step === 'upload' ? <><Button onClick={onClose}>取消</Button><Button variant="primary" loading={loading} onClick={next}>读取并预览</Button></> : step === 'preview' ? <><Button onClick={() => setStep('upload')}>上一步</Button><Button variant="primary" loading={loading} onClick={apply}>{mode === 'merge' ? '确认合并' : '确认全量替换'}</Button></> : <Button variant="primary" onClick={() => { notify('题库导入结果已记录'); onClose() }}>完成</Button>
  return <Modal title="导入题库" description={step === 'upload' ? '上传 xlsx 后选择 sheet，预览确认后再写入。' : step === 'preview' ? `${fileName} / ${sheet}` : '导入处理完成'} onClose={onClose} width={760} footer={footer}>
    <div className="step-indicator">{['上传与选 sheet', '预览与确认', '导入结果'].map((label, index) => <div key={label} className={(step === 'upload' ? 0 : step === 'preview' ? 1 : 2) >= index ? 'active' : ''}><span>{index + 1}</span>{label}</div>)}</div>
    {step === 'upload' && <div className="form-stack"><Field label="题库文件" required><label className={`file-drop ${fileName ? 'has-file' : ''}`}><input type="file" accept=".xlsx" onChange={(event) => { setFileName(event.target.files?.[0]?.name ?? ''); setSheet(''); setError('') }} /><Icon name="upload" size={22} />{fileName ? <><strong>{fileName}</strong><span>已选择文件，点击可重新选择</span></> : <><strong>选择本地 .xlsx 文件</strong><span>仅在浏览器中模拟解析，不会上传</span></>}</label></Field><Field label="工作表 sheet" required hint="为避免误导入，必须手动选择"><select className="input" value={sheet} disabled={!fileName} onChange={(event) => setSheet(event.target.value)}><option value="">请选择 sheet</option><option>回归集-A</option><option>回归集-B</option><option>待复核题目</option></select></Field>{fileName && !sheet && <InlineNotice tone="warning" title="尚未选择 sheet">选择工作表后才能读取列映射与数据差异。</InlineNotice>}{error && <div className="form-error"><Icon name="warning" size={15} />{error}</div>}</div>}
    {step === 'preview' && <div className="import-preview"><div className="import-stats"><div><span>识别行数</span><strong>83</strong></div><div><span>无变化</span><strong>78</strong></div><div><span>冲突</span><strong className="text-warning">3</strong></div><div><span>新增</span><strong className="text-success">2</strong></div></div><section><h3>列映射</h3><div className="mapping-grid">{[['题号', 'test_id'], ['问题描述', 'question'], ['标准答案', 'expected'], ['GT 状态', 'gt_status'], ['业务域', 'domain'], ['备注', 'remark']].map(([source, target]) => <div key={source}><span>{source}</span><Icon name="arrowRight" size={13} /><select className="input compact" defaultValue={target}><option>{target}</option><option>忽略此列</option></select></div>)}</div></section><section><h3>差异预览</h3><div className="table-wrap bordered"><table className="data-table"><thead><tr><th>题号</th><th>问题</th><th>类型</th><th>差异</th></tr></thead><tbody>{previewRows.map((row) => <tr key={row.id}><td className="mono">{row.id}</td><td><span className="truncate import-question">{row.question}</span></td><td><Badge tone={row.type === '新增' ? 'success' : 'warning'}>{row.type}</Badge></td><td>{row.detail}</td></tr>)}</tbody></table></div></section><Field label="写入方式" required><div className="radio-cards two"><label className={mode === 'merge' ? 'radio-card selected' : 'radio-card'}><input type="radio" checked={mode === 'merge'} onChange={() => setMode('merge')} /><span><strong>合并到现有题库</strong><small>更新冲突项，添加新题，保留其他题</small></span></label><label className={mode === 'replace' ? 'radio-card selected danger-selected' : 'radio-card'}><input type="radio" checked={mode === 'replace'} onChange={() => setMode('replace')} /><span><strong>全量替换</strong><small>清空当前 79 题，以 sheet 内容为准</small></span></label></div></Field>{mode === 'replace' && <InlineNotice tone="danger" title="全量替换会改变题库范围">现有版本中已登记的判定不会改变，后续批跑将使用替换后的题库。</InlineNotice>}</div>}
    {step === 'result' && <div className="import-result"><div className="result-check"><Icon name="check" size={26} /></div><h3>{mode === 'merge' ? '合并完成' : '全量替换完成'}</h3><p>所有行均通过 test_id 唯一校验，未发现重复题号。</p><div className="result-list"><div><span>更新冲突</span><strong>3 题</strong></div><div><span>新增题目</span><strong>2 题</strong></div><div><span>跳过无变化</span><strong>78 题</strong></div><div><span>当前题库</span><strong>{mode === 'merge' ? '81' : '83'} 题</strong></div></div><small>导入记录：IMP-20261219-016 · 2026-12-19 16:30</small></div>}
  </Modal>
}
