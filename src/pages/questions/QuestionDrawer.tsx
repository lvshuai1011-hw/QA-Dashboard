import { useState } from 'react'
import { Badge, Button, Drawer, Field } from '../../components/UI'
import { useConsole } from '../../data/store'
import type { QuestionBankItem } from '../../types'

const emptyQuestion: QuestionBankItem = { testId: '', question: '', domain: '订单分析', difficulty: '中等', expected: '', gtStatus: 'correct', sourceSheet: '回归集-A', remark: '', updatedAt: '2026-12-19 16:30' }

export function QuestionDrawer({ question, onClose }: { question?: QuestionBankItem; onClose: () => void }) {
  const { questions, saveQuestion, notify } = useConsole()
  const [form, setForm] = useState<QuestionBankItem>(question ? { ...question } : emptyQuestion)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const update = <K extends keyof QuestionBankItem>(key: K, value: QuestionBankItem[K]) => setForm((current) => ({ ...current, [key]: value }))
  const submit = () => {
    const nextErrors: Record<string, string> = {}
    if (!/^TC-\d{3}$/.test(form.testId)) nextErrors.testId = '格式应为 TC-001'
    if (questions.some((item) => item.testId === form.testId && item.testId !== question?.testId)) nextErrors.testId = 'test_id 已存在，必须保持唯一'
    if (!form.question.trim()) nextErrors.question = '问题不能为空'
    if (!form.expected.trim()) nextErrors.expected = '标准答案不能为空'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    saveQuestion({ ...form, updatedAt: '2026-12-19 16:30' }, question?.testId)
    notify(question ? `${form.testId} 已保存` : `${form.testId} 已新增`)
    onClose()
  }
  return <Drawer title={question ? `编辑 ${question.testId}` : '新增题目'} subtitle="编辑题库的全部字段，保存前校验 test_id 唯一性。" onClose={onClose} width={620} footer={<><Button onClick={onClose}>取消</Button><Button variant="primary" onClick={submit}>保存题目</Button></>}>
    <div className="form-stack"><div className="form-grid two"><Field label="test_id" required error={errors.testId}><input className="input mono" value={form.testId} onChange={(event) => update('testId', event.target.value)} placeholder="TC-080" /></Field><Field label="业务域" required><select className="input" value={form.domain} onChange={(event) => update('domain', event.target.value)}>{['订单分析', '库存核算', '费用汇总', '交付跟踪', '采购统计', '经营指标'].map((item) => <option key={item}>{item}</option>)}</select></Field></div><Field label="问题" required error={errors.question}><textarea className="input" rows={5} value={form.question} onChange={(event) => update('question', event.target.value)} /></Field><Field label="标准答案 / GT" required error={errors.expected}><textarea className="input mono" rows={3} value={form.expected} onChange={(event) => update('expected', event.target.value)} /></Field><div className="form-grid two"><Field label="难度" required><select className="input" value={form.difficulty} onChange={(event) => update('difficulty', event.target.value as QuestionBankItem['difficulty'])}><option>简单</option><option>中等</option><option>困难</option></select></Field><Field label="GT 状态" required><select className="input" value={form.gtStatus} onChange={(event) => update('gtStatus', event.target.value as QuestionBankItem['gtStatus'])}><option value="correct">correct</option><option value="needs_review">needs_review</option><option value="incorrect">incorrect</option></select></Field><Field label="来源 sheet" required><select className="input" value={form.sourceSheet} onChange={(event) => update('sourceSheet', event.target.value)}><option>回归集-A</option><option>回归集-B</option><option>待复核题目</option></select></Field><Field label="更新时间"><input className="input" value={form.updatedAt} onChange={(event) => update('updatedAt', event.target.value)} /></Field></div><Field label="备注"><textarea className="input" rows={3} value={form.remark} onChange={(event) => update('remark', event.target.value)} /></Field>{form.gtStatus !== 'correct' && <div className="gt-edit-note"><Badge tone="warning">GT 异常</Badge><span>保存后，该题会在后续版本的判定概览中计入 GT 异常。</span></div>}</div>
  </Drawer>
}
