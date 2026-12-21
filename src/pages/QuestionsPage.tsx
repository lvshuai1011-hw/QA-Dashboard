import { useMemo, useRef, useState } from 'react';
import type { WorkBook } from 'xlsx';
import type { GtStatus, Question, RootLayer } from '../data/types';
import { diffQuestionBank, findDuplicateIds, mergeQuestions } from '../utils/workflow';
import { Icon } from '../components/Icons';
import { Badge, Button, Drawer, Field, Modal, PageHeader, useToast, downloadText } from '../components/ui';

const blankQuestion: Question = { test_id: '', question: '', expected: '', gt_status: 'correct', root_layer: 'prompt', domain: '数值核对', updated_at: '2026-12-21' };
const rootLayers: RootLayer[] = ['prompt','skill','js','ontology','rdb-mapping','csv','knowledge','tool-failure','data','env','eval'];
const fieldLabels: Record<keyof Question, string> = { test_id: '题号 test_id', question: '问题', expected: '期望结果 / GT', gt_status: 'GT 状态', root_layer: '默认归因层', domain: '业务域', updated_at: '更新日期' };

interface Props { items: Question[]; setItems: (items: Question[]) => void }
export function QuestionsPage({ items, setItems }: Props) {
  const notify = useToast();
  const restoreRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState('');
  const [gt, setGt] = useState('全部 GT');
  const [layer, setLayer] = useState('全部归因层');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Question | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [deleting, setDeleting] = useState<Question | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const filtered = items.filter((item) => (!search || `${item.test_id}${item.question}${item.domain}`.toLowerCase().includes(search.toLowerCase())) && (gt === '全部 GT' || item.gt_status === gt) && (layer === '全部归因层' || item.root_layer === layer));
  const pages = Math.max(1, Math.ceil(filtered.length / 12));
  const visible = filtered.slice((Math.min(page, pages) - 1) * 12, Math.min(page, pages) * 12);
  const updateFilter = (callback: () => void) => { callback(); setPage(1); };
  const saveQuestion = (question: Question) => {
    setItems(isNew ? [...items, question] : items.map((item) => item.test_id === editing?.test_id ? question : item));
    notify(isNew ? `${question.test_id} 已新增` : `${question.test_id} 已保存`, 'success');
    setEditing(null);
  };
  const restore = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as Question[];
      if (!Array.isArray(parsed) || !parsed.length || parsed.some((item) => !item.test_id || !item.question)) throw new Error('invalid');
      const duplicates = findDuplicateIds(parsed.map((item) => item.test_id));
      if (duplicates.length) { notify(`备份含重复题号：${duplicates.join('、')}`, 'danger'); return; }
      setItems(parsed); notify(`已从备份恢复 ${parsed.length} 道题`, 'success');
    } catch { notify('备份文件格式不正确，未修改题库', 'danger'); }
  };
  return <>
    <PageHeader eyebrow="QUESTION BANK / 题库" title="题库主表" description="维护合成回归题、GT 与默认归因层；导入前先预览差异，避免误覆盖。" actions={<><Button onClick={() => setImportOpen(true)}><Icon name="upload"/>导入题库</Button><Button variant="primary" onClick={() => { setIsNew(true); setEditing({ ...blankQuestion, test_id: `TC-${String(items.length + 1).padStart(3, '0')}` }); }}><Icon name="plus"/>新增题目</Button></>} />
    <section className="question-summary"><div><span>题目总数</span><strong>{items.length}</strong><small>TC-001 … TC-{String(items.length).padStart(3,'0')}</small></div><div><span>GT 正常</span><strong>{items.filter((item) => item.gt_status === 'correct').length}</strong><small>可直接参与判定</small></div><div><span>待复核</span><strong>{items.filter((item) => item.gt_status === 'needs_review').length}</strong><small>需确认 GT 口径</small></div><div><span>GT 纠正</span><strong>{items.filter((item) => item.gt_status === 'incorrect').length}</strong><small>已标记原值异常</small></div><div className="backup-actions"><span>本地备份</span><div><Button onClick={() => downloadText('vsa-合成题库备份-2026-12-21.json', JSON.stringify(items, null, 2))}><Icon name="download"/>备份</Button><Button onClick={() => restoreRef.current?.click()}><Icon name="upload"/>恢复</Button><input ref={restoreRef} className="sr-only" type="file" accept=".json" onChange={(event) => { const file = event.target.files?.[0]; if (file) restore(file); event.target.value = ''; }}/></div><small>JSON 格式 · 恢复前校验唯一题号</small></div></section>
    <section className="section-block"><div className="filter-bar"><label className="search-box"><Icon name="search"/><input value={search} onChange={(event) => updateFilter(() => setSearch(event.target.value))} placeholder="搜索题号、问题或业务域" aria-label="搜索题库"/></label><select value={gt} onChange={(event) => updateFilter(() => setGt(event.target.value))} aria-label="筛选 GT 状态"><option>全部 GT</option><option value="correct">correct</option><option value="needs_review">needs_review</option><option value="incorrect">incorrect</option></select><select value={layer} onChange={(event) => updateFilter(() => setLayer(event.target.value))} aria-label="筛选归因层"><option>全部归因层</option>{rootLayers.map((item) => <option key={item}>{item}</option>)}</select><span className="filter-count">{filtered.length} 道题</span></div>
      <div className="table-wrap"><table className="data-table question-bank-table"><thead><tr><th>题号</th><th>问题</th><th>期望结果 / GT</th><th>GT 状态</th><th>业务域</th><th>默认归因层</th><th>更新日期</th><th>操作</th></tr></thead><tbody>{visible.map((item) => <tr key={item.test_id}><td><button type="button" className="table-id-link" onClick={() => { setIsNew(false); setEditing(item); }}>{item.test_id}</button></td><td className="question-cell" title={item.question}>{item.question}</td><td className="expected-cell">{item.expected}</td><td><Badge tone={item.gt_status === 'correct' ? 'success' : item.gt_status === 'needs_review' ? 'warning' : 'danger'}>{item.gt_status}</Badge></td><td>{item.domain}</td><td><span className="layer-tag">{item.root_layer}</span></td><td className="muted">{item.updated_at}</td><td><div className="row-buttons"><button type="button" className="row-action" aria-label={`编辑 ${item.test_id}`} onClick={() => { setIsNew(false); setEditing(item); }}><Icon name="edit" size={16}/></button><button type="button" className="row-action danger" aria-label={`删除 ${item.test_id}`} onClick={() => setDeleting(item)}><Icon name="trash" size={16}/></button></div></td></tr>)}</tbody></table></div>
      <div className="pagination"><span>第 {Math.min(page,pages)} / {pages} 页 · 每页 12 条</span><div><Button disabled={page <= 1} onClick={() => setPage(page - 1)}><Icon name="back"/>上一页</Button><Button disabled={page >= pages} onClick={() => setPage(page + 1)}>下一页<Icon name="arrow"/></Button></div></div>
    </section>
    {editing && <QuestionDrawer question={editing} isNew={isNew} existing={items} onClose={() => setEditing(null)} onSave={saveQuestion}/>} 
    {deleting && <Modal title={`删除 ${deleting.test_id}？`} description="删除只会影响当前前端 mock 数据，历史版本中的判定快照不变。" onClose={() => setDeleting(null)} width="small"><div className="modal-body"><p className="confirm-copy">{deleting.question}</p></div><div className="modal-footer"><Button onClick={() => setDeleting(null)}>取消</Button><Button variant="danger" onClick={() => { setItems(items.filter((item) => item.test_id !== deleting.test_id)); notify(`${deleting.test_id} 已删除`, 'success'); setDeleting(null); }}><Icon name="trash"/>确认删除</Button></div></Modal>}
    {importOpen && <ImportWizard current={items} onClose={() => setImportOpen(false)} onCommit={(incoming, mode) => { const next = mergeQuestions(items, incoming, mode); setItems(next); return next.length; }}/>} 
  </>;
}

function QuestionDrawer({ question, isNew, existing, onClose, onSave }: { question: Question; isNew: boolean; existing: Question[]; onClose: () => void; onSave: (question: Question) => void }) {
  const [draft, setDraft] = useState({ ...question });
  const [error, setError] = useState('');
  const set = (key: keyof Question, value: string) => setDraft({ ...draft, [key]: value });
  const submit = () => {
    if (!/^TC-\d{3}$/.test(draft.test_id)) { setError('题号格式应为 TC-001'); return; }
    if (!draft.question.trim() || !draft.expected.trim()) { setError('问题与期望结果不能为空'); return; }
    if (existing.some((item) => item.test_id === draft.test_id && (isNew || item.test_id !== question.test_id))) { setError('test_id 已存在，请使用唯一题号'); return; }
    onSave(draft);
  };
  return <Drawer title={isNew ? '新增题目' : `编辑 ${question.test_id}`} subtitle="所有主表字段均可编辑，保存前执行唯一性与必填校验。" onClose={onClose} footer={<><Button onClick={onClose}>取消</Button><Button variant="primary" onClick={submit}><Icon name="check"/>保存题目</Button></>}><div className="drawer-form">{(['test_id','question','expected','domain'] as (keyof Question)[]).map((key) => <Field key={key} label={fieldLabels[key]}>{key === 'question' ? <textarea rows={4} value={draft[key]} onChange={(event) => set(key, event.target.value)}/> : <input value={draft[key]} onChange={(event) => set(key, event.target.value)}/>}</Field>)}<Field label={fieldLabels.gt_status}><select value={draft.gt_status} onChange={(event) => set('gt_status', event.target.value as GtStatus)}><option value="correct">correct</option><option value="needs_review">needs_review</option><option value="incorrect">incorrect</option></select></Field><Field label={fieldLabels.root_layer}><select value={draft.root_layer} onChange={(event) => set('root_layer', event.target.value as RootLayer)}>{rootLayers.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label={fieldLabels.updated_at}><input type="date" value={draft.updated_at} onChange={(event) => set('updated_at', event.target.value)}/></Field>{error && <div className="form-error-banner"><Icon name="warning"/>{error}</div>}</div></Drawer>;
}

type ImportStep = 'upload' | 'sheet' | 'preview' | 'result';
type Mapping = Record<keyof Question, string>;
const targetKeys = Object.keys(fieldLabels) as (keyof Question)[];
function ImportWizard({ current, onClose, onCommit }: { current: Question[]; onClose: () => void; onCommit: (items: Question[], mode: 'merge' | 'replace') => number }) {
  const [step, setStep] = useState<ImportStep>('upload');
  const [workbook, setWorkbook] = useState<WorkBook | null>(null);
  const [fileName, setFileName] = useState('');
  const [sheet, setSheet] = useState('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [mapping, setMapping] = useState<Mapping>({ test_id:'',question:'',expected:'',gt_status:'',root_layer:'',domain:'',updated_at:'' });
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [error, setError] = useState('');
  const [resultCount, setResultCount] = useState(0);
  const incoming = useMemo(() => rows.map((row) => ({ test_id: String(row[mapping.test_id] ?? '').trim(), question: String(row[mapping.question] ?? ''), expected: String(row[mapping.expected] ?? ''), gt_status: (['correct','needs_review','incorrect'].includes(String(row[mapping.gt_status])) ? String(row[mapping.gt_status]) : 'correct') as GtStatus, root_layer: (rootLayers.includes(String(row[mapping.root_layer]) as RootLayer) ? String(row[mapping.root_layer]) : 'prompt') as RootLayer, domain: String(row[mapping.domain] ?? '未分类'), updated_at: String(row[mapping.updated_at] ?? '2026-12-21') })), [rows, mapping]);
  const duplicates = findDuplicateIds(incoming.map((item) => item.test_id));
  const blankIds = incoming.filter((item) => !item.test_id).length;
  const diff = useMemo(() => diffQuestionBank(current, incoming.filter((item) => item.test_id)), [current, incoming]);
  const readFile = async (file: File) => {
    setError('');
    try { const XLSX = await import('xlsx'); const book = XLSX.read(await file.arrayBuffer()); setWorkbook(book); setFileName(file.name); setSheet(''); setStep('sheet'); }
    catch { setError('无法读取此文件，请选择有效的 .xlsx 工作簿'); }
  };
  const readSheet = async () => {
    if (!workbook || !sheet) return;
    const XLSX = await import('xlsx');
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[sheet], { header: 1, defval: '' });
    const first = (matrix[0] ?? []).map(String);
    const records = matrix.slice(1).filter((row) => row.some((cell) => String(cell).trim())).map((row) => Object.fromEntries(first.map((header, index) => [header, row[index] ?? ''])));
    const aliases: Record<keyof Question, string[]> = { test_id:['test_id','题号','id'], question:['question','问题','题目'], expected:['expected','期望结果','GT','gt'], gt_status:['gt_status','GT状态'], root_layer:['root_layer','归因层'], domain:['domain','业务域'], updated_at:['updated_at','更新日期'] };
    const nextMapping = { ...mapping };
    targetKeys.forEach((key) => { nextMapping[key] = first.find((header) => aliases[key].includes(header)) ?? ''; });
    setHeaders(first); setRows(records); setMapping(nextMapping); setStep('preview');
  };
  const valid = incoming.length > 0 && !duplicates.length && !blankIds && mapping.test_id && mapping.question && mapping.expected;
  return <Modal title="导入题库" description="上传工作簿后必须手动选择 sheet；确认差异后再合并或替换。" onClose={onClose} width="large"><div className="import-stepper">{[['upload','上传文件'],['sheet','选择 Sheet'],['preview','预览与合并'],['result','完成']].map(([value,label], index) => <div key={value} className={step === value ? 'active' : (['upload','sheet','preview','result'].indexOf(step) > index ? 'done' : '')}><span>{index + 1}</span><strong>{label}</strong></div>)}</div><div className="modal-body import-body">
    {step === 'upload' && <label className="upload-dropzone"><Icon name="upload" size={30}/><strong>选择 .xlsx 题库文件</strong><p>文件仅在浏览器内解析，不会上传到服务器。</p><span className="button button-secondary">选择文件</span><input type="file" accept=".xlsx" onChange={(event) => { const file = event.target.files?.[0]; if (file) readFile(file); }}/></label>}
    {step === 'sheet' && <div className="sheet-select"><div className="selected-file"><Icon name="file"/><div><strong>{fileName}</strong><span>检测到 {workbook?.SheetNames.length} 个 sheet</span></div><Badge tone="success">已读取</Badge></div><Field label="选择要导入的 sheet" hint="不会预选，避免误读隐藏或辅助工作表"><select value={sheet} onChange={(event) => setSheet(event.target.value)}><option value="">请选择 sheet</option>{workbook?.SheetNames.map((name) => <option key={name}>{name}</option>)}</select></Field><div className="sheet-names">{workbook?.SheetNames.map((name, index) => <div key={name}><span>0{index + 1}</span>{name}{name === workbook?.SheetNames[0] && <Badge>首个工作表</Badge>}</div>)}</div></div>}
    {step === 'preview' && <div className="import-preview"><div className="mapping-grid">{targetKeys.map((key) => <Field key={key} label={fieldLabels[key]}><select value={mapping[key]} onChange={(event) => setMapping({ ...mapping, [key]: event.target.value })}><option value="">不映射</option>{headers.map((header) => <option key={header}>{header}</option>)}</select></Field>)}</div>{(duplicates.length > 0 || blankIds > 0) && <div className="form-error-banner"><Icon name="warning"/>{duplicates.length ? `重复题号：${duplicates.join('、')}。` : ''}{blankIds ? ` ${blankIds} 行缺少 test_id。` : ''}</div>}<div className="diff-summary"><div><span>新增</span><strong>{diff.newItems.length}</strong></div><div><span>冲突 / 有差异</span><strong>{diff.conflicts.length}</strong></div><div><span>未变化</span><strong>{diff.unchanged}</strong></div><div><span>读取行数</span><strong>{incoming.length}</strong></div></div><div className="import-diff-list"><div className="content-label">差异预览（最多显示 6 条）</div>{[...diff.newItems.map((item) => ({ id:item.test_id,type:'新增',detail:item.question })), ...diff.conflicts.map((item) => ({ id:item.test_id,type:'冲突',detail:`变化字段：${item.changedFields.map((field) => fieldLabels[field]).join('、')}` }))].slice(0,6).map((item) => <div key={`${item.type}-${item.id}`}><Badge tone={item.type === '新增' ? 'success' : 'warning'}>{item.type}</Badge><strong>{item.id}</strong><span>{item.detail}</span></div>)}{!diff.newItems.length && !diff.conflicts.length && <p className="muted">没有新增或字段差异。</p>}</div><div className="merge-choice"><label className={mode === 'merge' ? 'selected' : ''}><input type="radio" name="merge-mode" checked={mode === 'merge'} onChange={() => setMode('merge')}/><span><strong>合并到当前题库</strong><small>同题号采用导入值，保留未涉及的现有题</small></span></label><label className={mode === 'replace' ? 'selected' : ''}><input type="radio" name="merge-mode" checked={mode === 'replace'} onChange={() => setMode('replace')}/><span><strong>全量替换</strong><small>清空当前 {current.length} 题，仅保留导入的 {incoming.length} 题</small></span></label></div></div>}
    {step === 'result' && <div className="import-result"><span className="result-check"><Icon name="check" size={32}/></span><h3>题库导入完成</h3><p>已按“{mode === 'merge' ? '合并' : '全量替换'}”方式更新，当前共 {resultCount} 道题。</p><div><span>新增 {diff.newItems.length}</span><span>冲突处理 {diff.conflicts.length}</span><span>test_id 唯一校验通过</span></div></div>}
    {error && <div className="form-error-banner"><Icon name="warning"/>{error}</div>}
  </div><div className="modal-footer">{step !== 'result' && <Button onClick={onClose}>取消</Button>}{step === 'sheet' && <><Button onClick={() => setStep('upload')}>重新选择文件</Button><Button variant="primary" disabled={!sheet} onClick={readSheet}>读取并预览<Icon name="arrow"/></Button></>}{step === 'preview' && <><Button onClick={() => setStep('sheet')}>返回选 Sheet</Button><Button variant="primary" disabled={!valid} onClick={() => { setResultCount(onCommit(incoming, mode)); setStep('result'); }}><Icon name="check"/>确认{mode === 'merge' ? '合并' : '全量替换'}</Button></>}{step === 'result' && <Button variant="primary" onClick={onClose}>完成</Button>}</div></Modal>;
}
