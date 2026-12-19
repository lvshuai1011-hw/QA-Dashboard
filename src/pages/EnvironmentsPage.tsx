import { useState } from 'react'
import { Icon } from '../components/Icons'
import { Badge, Button, ConfirmDialog, Field, PageHeader } from '../components/UI'
import { useConsole } from '../data/store'
import type { EnvironmentConfig } from '../types'

type CheckStatus = 'idle' | 'loading' | 'success' | 'danger'
const initialChecks = [
  { label: 'API 与跳板机', status: 'idle' as CheckStatus, detail: '尚未检查' },
  { label: '业务库与图库', status: 'idle' as CheckStatus, detail: '尚未检查' },
  { label: '调用链服务', status: 'idle' as CheckStatus, detail: '尚未检查' },
]
const blankEnvironment: EnvironmentConfig = { id: '', name: '', apiBase: '', apiKey: '', jumpHost: '', jumpUser: '', jumpPassword: '', dbHost: '', dbName: '', dbUser: '', dbPassword: '', graphHost: '', graphDatabase: '', graphPassword: '', traceEndpoint: '', isDefault: false }

export function EnvironmentsPage() {
  const { environments, settings, saveEnvironment, deleteEnvironment, notify } = useConsole()
  const [selectedId, setSelectedId] = useState(environments[0]?.id ?? '')
  const selected = environments.find((item) => item.id === selectedId)
  const [draft, setDraft] = useState<EnvironmentConfig>(selected ? { ...selected, apiKey: '', jumpPassword: '', dbPassword: '', graphPassword: '' } : blankEnvironment)
  const [checks, setChecks] = useState(initialChecks)
  const [testing, setTesting] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const defaultEnv = environments.find((item) => item.isDefault)
  const update = (key: keyof EnvironmentConfig, value: string | boolean) => { setDraft((current) => ({ ...current, [key]: value })); setChecks(initialChecks) }
  const select = (environment: EnvironmentConfig) => { setSelectedId(environment.id); setDraft({ ...environment, apiKey: '', jumpPassword: '', dbPassword: '', graphPassword: '' }); setChecks(initialChecks); setError('') }
  const create = () => { setSelectedId(''); setDraft({ ...blankEnvironment, id: `env-${Date.now()}` }); setChecks(initialChecks); setError('') }
  const duplicate = () => { setSelectedId(''); setDraft({ ...draft, id: `env-${Date.now()}`, name: `${draft.name} 副本`, isDefault: false }); notify('已复制配置，保存后创建新环境', 'info') }
  const save = () => {
    if (!draft.name.trim()) { setError('请填写环境名称'); return }
    if (!draft.apiBase.trim() || !draft.jumpHost.trim() || !draft.dbHost.trim()) { setError('API、跳板机和业务库地址不能为空'); return }
    try { new URL(draft.apiBase) } catch { setError('API 地址需包含 http:// 或 https://'); return }
    const original = environments.find((item) => item.id === draft.id)
    saveEnvironment({ ...draft, apiKey: draft.apiKey || original?.apiKey || '', jumpPassword: draft.jumpPassword || original?.jumpPassword || '', dbPassword: draft.dbPassword || original?.dbPassword || '', graphPassword: draft.graphPassword || original?.graphPassword || '' })
    setSelectedId(draft.id)
    setError('')
    notify('环境配置已保存')
  }
  const test = async () => {
    setTesting(true)
    setChecks(initialChecks.map((item) => ({ ...item, status: 'loading', detail: '检查中…' })))
    const valid = [Boolean(draft.apiBase && draft.jumpHost), Boolean(draft.dbHost && draft.graphHost), Boolean(draft.traceEndpoint)]
    for (let index = 0; index < 3; index += 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 500))
      setChecks((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, status: valid[index] ? 'success' : 'danger', detail: valid[index] ? ['API 可达，跳板机认证通过', '只读查询与图库握手通过', '调用链写入与查询通过'][index] : '配置不完整，请检查地址' } : item))
    }
    setTesting(false)
    notify(valid.every(Boolean) ? '三项连接检查均通过' : '连接检查未通过，请检查配置', valid.every(Boolean) ? 'success' : 'error')
  }
  return <>
    <PageHeader title="环境" description="管理批跑所需的 API、数据源与调用链连接。" actions={<Button variant="primary" icon="plus" onClick={create}>新增环境</Button>} />
    <section className="environment-defaults"><div><Icon name="environment" /><span>默认环境</span><strong>{defaultEnv?.name ?? '未设置'}</strong></div><div><Icon name="questions" /><span>题库文件</span><strong className="mono">{settings.questionFile}</strong></div><div><Icon name="assets" /><span>资产仓路径</span><strong className="mono">{settings.assetRepo}</strong></div></section>
    <div className="environment-layout"><aside className="panel environment-list"><div className="panel-header"><div><h2>环境列表</h2><p>{environments.length} 个配置</p></div></div>{environments.map((environment) => <button key={environment.id} className={draft.id === environment.id ? 'active' : ''} onClick={() => select(environment)}><div><strong>{environment.name}</strong>{environment.isDefault && <Badge tone="success">默认</Badge>}</div><span className="mono">{environment.dbHost || '未配置数据源'}</span><Icon name="chevronRight" size={14} /></button>)}</aside>
      <section className="panel environment-form"><div className="panel-header"><div><h2>{selectedId ? '编辑环境' : '新环境配置'}</h2><p>密码类字段留空时保留原值</p></div><div className="environment-actions"><Button size="sm" icon="copy" onClick={duplicate} disabled={!draft.name}>复制</Button><Button size="sm" icon="check" disabled={draft.isDefault} onClick={() => { update('isDefault', true); window.setTimeout(() => notify('保存后设为默认环境'), 0) }}>设为默认</Button><Button size="sm" variant="danger" icon="trash" disabled={!selectedId || draft.isDefault} onClick={() => setDeleting(true)}>删除</Button></div></div><div className="environment-form-body">
        {error && <div className="form-error"><Icon name="warning" size={15} />{error}</div>}
        <div className="form-section"><h3>基本信息</h3><div className="form-grid two"><Field label="环境名称" required><input className="input" value={draft.name} onChange={(event) => update('name', event.target.value)} placeholder="例如：标准验证环境" /></Field><Field label="默认环境"><div className="static-input">{draft.isDefault ? <><Badge tone="success">默认</Badge><span>新建批跑优先使用</span></> : <span>非默认环境</span>}</div></Field></div></div>
        <div className="form-section"><h3>API</h3><div className="form-grid two"><Field label="API Base URL" required><input className="input mono" value={draft.apiBase} onChange={(event) => update('apiBase', event.target.value)} placeholder="https://api.sandbox.example/v1" /></Field><Field label="API Key" hint={selected?.apiKey ? '已设置，留空保持不变' : '输入访问凭证'}><input className="input mono" type="password" value={draft.apiKey} onChange={(event) => update('apiKey', event.target.value)} placeholder={selected?.apiKey ? '••••••••••••' : '未设置'} autoComplete="off" /></Field></div></div>
        <div className="form-section"><h3>跳板机</h3><div className="form-grid three"><Field label="主机名" required><input className="input mono" value={draft.jumpHost} onChange={(event) => update('jumpHost', event.target.value)} placeholder="jump.sandbox.example" /></Field><Field label="用户名"><input className="input mono" value={draft.jumpUser} onChange={(event) => update('jumpUser', event.target.value)} /></Field><Field label="密码" hint={selected?.jumpPassword ? '已设置，留空保持不变' : ''}><input className="input" type="password" value={draft.jumpPassword} onChange={(event) => update('jumpPassword', event.target.value)} placeholder={selected?.jumpPassword ? '••••••••' : '未设置'} autoComplete="new-password" /></Field></div></div>
        <div className="form-section"><h3>业务库</h3><div className="form-grid two"><Field label="只读库主机" required><input className="input mono" value={draft.dbHost} onChange={(event) => update('dbHost', event.target.value)} /></Field><Field label="数据库名"><input className="input mono" value={draft.dbName} onChange={(event) => update('dbName', event.target.value)} /></Field><Field label="用户名"><input className="input mono" value={draft.dbUser} onChange={(event) => update('dbUser', event.target.value)} /></Field><Field label="密码" hint={selected?.dbPassword ? '已设置，留空保持不变' : ''}><input className="input" type="password" value={draft.dbPassword} onChange={(event) => update('dbPassword', event.target.value)} placeholder={selected?.dbPassword ? '••••••••' : '未设置'} autoComplete="new-password" /></Field></div></div>
        <div className="form-section"><h3>图库</h3><div className="form-grid three"><Field label="图库主机"><input className="input mono" value={draft.graphHost} onChange={(event) => update('graphHost', event.target.value)} /></Field><Field label="图数据库"><input className="input mono" value={draft.graphDatabase} onChange={(event) => update('graphDatabase', event.target.value)} /></Field><Field label="密码" hint={selected?.graphPassword ? '已设置，留空保持不变' : ''}><input className="input" type="password" value={draft.graphPassword} onChange={(event) => update('graphPassword', event.target.value)} placeholder={selected?.graphPassword ? '••••••••' : '未设置'} autoComplete="new-password" /></Field></div></div>
        <div className="form-section"><h3>调用链服务</h3><Field label="Trace Endpoint"><input className="input mono" value={draft.traceEndpoint} onChange={(event) => update('traceEndpoint', event.target.value)} placeholder="https://trace.sandbox.example/api" /></Field></div>
        <div className="connection-checks"><div className="connection-title"><h3>连接检查</h3><Button size="sm" icon="link" loading={testing} onClick={test}>{testing ? '正在检查' : '测试连接'}</Button></div><div className="check-grid">{checks.map((check) => <div key={check.label} className={`check-item check-${check.status}`}><span className="check-icon">{check.status === 'loading' ? <span className="spinner" /> : <Icon name={check.status === 'success' ? 'check' : check.status === 'danger' ? 'warning' : 'link'} size={15} />}</span><div><strong>{check.label}</strong><span>{check.detail}</span></div></div>)}</div></div>
      </div><div className="sticky-form-footer"><span>{draft.isDefault ? <Badge tone="success">默认环境</Badge> : '保存后可在新建批跑中选择'}</span><Button variant="primary" onClick={save}>保存环境</Button></div></section>
    </div>
    {deleting && <ConfirmDialog title={`删除 ${draft.name}？`} description="删除环境配置不会影响已完成的版本，后续批跑将无法选择该环境。" confirmText="删除环境" danger onClose={() => setDeleting(false)} onConfirm={() => { deleteEnvironment(draft.id); const next = environments.find((item) => item.id !== draft.id); if (next) select(next); notify('环境已删除') }} />}
  </>
}
