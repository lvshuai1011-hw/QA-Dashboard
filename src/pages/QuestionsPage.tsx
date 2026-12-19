import { useEffect, useMemo, useState } from 'react'
import { Icon } from '../components/Icons'
import { Pagination } from '../components/Pagination'
import { Badge, Button, ConfirmDialog, EmptyState, PageHeader } from '../components/UI'
import { useConsole } from '../data/store'
import type { QuestionBankItem } from '../types'
import { ImportQuestionsModal } from './questions/ImportQuestionsModal'
import { QuestionDrawer } from './questions/QuestionDrawer'

export function QuestionsPage() {
  const { questions, deleteQuestion, restoreQuestions, notify } = useConsole()
  const [search, setSearch] = useState('')
  const [domain, setDomain] = useState('ALL')
  const [gtStatus, setGtStatus] = useState('ALL')
  const [difficulty, setDifficulty] = useState('ALL')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<QuestionBankItem | null | undefined>(undefined)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [deleting, setDeleting] = useState<QuestionBankItem | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [restoreOpen, setRestoreOpen] = useState(false)
  const pageSize = 12
  const filtered = useMemo(() => questions.filter((item) => {
    const keyword = search.trim().toLowerCase()
    return (!keyword || item.testId.toLowerCase().includes(keyword) || item.question.toLowerCase().includes(keyword))
      && (domain === 'ALL' || item.domain === domain)
      && (gtStatus === 'ALL' || item.gtStatus === gtStatus)
      && (difficulty === 'ALL' || item.difficulty === difficulty)
  }), [questions, search, domain, gtStatus, difficulty])
  useEffect(() => { setPage(1) }, [search, domain, gtStatus, difficulty])
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize)
  const openEdit = (item?: QuestionBankItem) => { setEditing(item ?? null); setDrawerOpen(true) }
  const backup = () => {
    const blob = new Blob([JSON.stringify(questions, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'question-bank-backup-20261219.json'
    anchor.click()
    URL.revokeObjectURL(url)
    notify('题库备份已导出')
  }
  return <>
    <PageHeader title="题库" description="维护回归题、标准答案与 GT 状态，题号在题库内唯一。" actions={<><Button icon="download" onClick={backup}>备份</Button><Button icon="refresh" onClick={() => setRestoreOpen(true)}>恢复</Button><Button icon="upload" onClick={() => setImportOpen(true)}>导入题库</Button><Button variant="primary" icon="plus" onClick={() => openEdit()}>新增题目</Button></>} />
    <section className="question-meta-grid"><div className="panel"><span>题库主表</span><strong className="mono">question_bank.xlsx</strong><small>回归集-A / 回归集-B</small></div><div className="panel"><span>题目总数</span><strong>{questions.length}</strong><small>TC-001…TC-079</small></div><div className="panel"><span>GT 待处理</span><strong className="text-warning">{questions.filter((item) => item.gtStatus !== 'correct').length}</strong><small>needs_review / incorrect</small></div><div className="panel"><span>最近备份</span><strong>2026-12-19 02:00</strong><small>79 题 · 校验通过</small></div></section>
    <section className="panel table-panel"><div className="table-toolbar"><div className="toolbar-left"><div className="search-box question-search"><Icon name="search" size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="搜索题号或问题" />{search && <button onClick={() => setSearch('')}><Icon name="close" size={13} /></button>}</div><select className="input compact" value={domain} onChange={(event) => setDomain(event.target.value)}><option value="ALL">全部业务域</option>{['订单分析', '库存核算', '费用汇总', '交付跟踪', '采购统计', '经营指标'].map((item) => <option key={item}>{item}</option>)}</select><select className="input compact" value={difficulty} onChange={(event) => setDifficulty(event.target.value)}><option value="ALL">全部难度</option><option>简单</option><option>中等</option><option>困难</option></select><select className="input compact" value={gtStatus} onChange={(event) => setGtStatus(event.target.value)}><option value="ALL">全部 GT 状态</option><option value="correct">correct</option><option value="needs_review">needs_review</option><option value="incorrect">incorrect</option></select></div><span className="muted small">{filtered.length} 条</span></div>
      {pageItems.length ? <><div className="table-wrap"><table className="data-table question-table"><thead><tr><th>test_id</th><th>问题</th><th>业务域</th><th>难度</th><th>标准答案 / GT</th><th>GT 状态</th><th>来源 sheet</th><th>更新时间</th><th aria-label="操作" /></tr></thead><tbody>{pageItems.map((item) => <tr key={item.testId} onClick={() => openEdit(item)} tabIndex={0} onKeyDown={(event) => { if (event.key === 'Enter') openEdit(item) }}><td className="mono medium">{item.testId}</td><td><span className="truncate bank-question" title={item.question}>{item.question}</span></td><td>{item.domain}</td><td>{item.difficulty}</td><td><span className="truncate mono bank-answer" title={item.expected}>{item.expected}</span></td><td><Badge tone={item.gtStatus === 'correct' ? 'success' : item.gtStatus === 'incorrect' ? 'danger' : 'warning'}>{item.gtStatus}</Badge></td><td>{item.sourceSheet}</td><td className="muted nowrap">{item.updatedAt}</td><td><div className="row-actions"><button aria-label={`编辑 ${item.testId}`} onClick={(event) => { event.stopPropagation(); openEdit(item) }}><Icon name="edit" size={14} /></button><button className="danger-icon" aria-label={`删除 ${item.testId}`} onClick={(event) => { event.stopPropagation(); setDeleting(item) }}><Icon name="trash" size={14} /></button></div></td></tr>)}</tbody></table></div><Pagination total={filtered.length} page={page} pageSize={pageSize} onChange={setPage} /></> : <EmptyState title="没有匹配的题目" description="调整搜索词或筛选条件后再试。" action={<Button size="sm" onClick={() => { setSearch(''); setDomain('ALL'); setGtStatus('ALL'); setDifficulty('ALL') }}>清空筛选</Button>} />}
    </section>
    {drawerOpen && <QuestionDrawer question={editing ?? undefined} onClose={() => setDrawerOpen(false)} />}
    {deleting && <ConfirmDialog title={`删除 ${deleting.testId}？`} description="删除后，后续批跑不再包含这道题；已有版本的判定记录保持不变。" confirmText="删除题目" danger onClose={() => setDeleting(null)} onConfirm={() => { deleteQuestion(deleting.testId); notify(`${deleting.testId} 已删除`) }} />}
    {importOpen && <ImportQuestionsModal onClose={() => setImportOpen(false)} />}
    {restoreOpen && <ConfirmDialog title="恢复最近备份？" description="将当前题库恢复为 2026-12-19 02:00 的 79 题备份，当前未备份的修改会被覆盖。" confirmText="恢复备份" danger onClose={() => setRestoreOpen(false)} onConfirm={() => { restoreQuestions(); notify('已恢复最近题库备份') }} />}
  </>
}
