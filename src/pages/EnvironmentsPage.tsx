import { useState } from 'react';
import type { AppSettings, EnvironmentConfig } from '../data/types';
import { Icon } from '../components/Icons';
import { Badge, Button, Field, Modal, PageHeader, useToast } from '../components/ui';

interface Props { items: EnvironmentConfig[]; setItems: (items: EnvironmentConfig[]) => void; settings: AppSettings }
const emptyEnv: EnvironmentConfig = { id:'',name:'',api_base:'',api_key:'',bastion_host:'',bastion_user:'',bastion_password:'',business_db:'',business_user:'',business_password:'',graph_db:'',graph_password:'',trace_service:'',is_default:false };
const secretFields = ['api_key','bastion_password','business_password','graph_password'] as const;

export function EnvironmentsPage({ items, setItems, settings }: Props) {
  const notify = useToast();
  const [selectedId, setSelectedId] = useState(items[0]?.id ?? '');
  const selected = items.find((item) => item.id === selectedId);
  const [draft, setDraft] = useState<EnvironmentConfig>(() => selected ? { ...selected, api_key:'',bastion_password:'',business_password:'',graph_password:'' } : emptyEnv);
  const [deleting, setDeleting] = useState(false);
  const [testing, setTesting] = useState(false);
  const [checks, setChecks] = useState<{ label:string;detail:string;status:string }[]>([]);
  const [error, setError] = useState('');
  const choose = (env: EnvironmentConfig) => { setSelectedId(env.id); setDraft({ ...env, api_key:'',bastion_password:'',business_password:'',graph_password:'' }); setChecks([]); setError(''); };
  const set = (key: keyof EnvironmentConfig, value: string | boolean) => setDraft({ ...draft, [key]: value });
  const save = () => {
    if (!draft.name.trim() || !draft.api_base.trim()) { setError('环境名称与 API 地址不能为空'); return; }
    if (!/^https:\/\//.test(draft.api_base)) { setError('API 地址需使用 https://，演示环境同样按安全配置校验'); return; }
    const original = items.find((item) => item.id === draft.id);
    const saved = { ...draft };
    secretFields.forEach((key) => { if (!saved[key]) saved[key] = original?.[key] ?? ''; });
    const exists = items.some((item) => item.id === draft.id);
    setItems(exists ? items.map((item) => item.id === draft.id ? saved : item) : [...items, saved]);
    setSelectedId(saved.id); setDraft({ ...saved, api_key:'',bastion_password:'',business_password:'',graph_password:'' });
    notify(`${saved.name} 已保存`, 'success'); setError('');
  };
  const add = (copy = false) => {
    const base = copy && selected ? selected : emptyEnv;
    const env = { ...base, id:`env-custom-${items.length + 1}`,name:copy ? `${base.name} - 副本` : '新建合成环境',is_default:false,api_key:'',bastion_password:'',business_password:'',graph_password:'' };
    setSelectedId(env.id); setDraft(env); setChecks([]); setError('');
  };
  const test = () => {
    setTesting(true); setChecks([]);
    const results = [{label:'API 与执行器',detail:'HTTPS 可达 · dsh 握手成功 · 128 ms',status:'通过'},{label:'跳板机与业务库',detail:'跳板认证通过 · 只读业务库可查询 · 246 ms',status:'通过'},{label:'图库与调用链',detail:'图库连接通过 · 调用链服务可访问 · 193 ms',status:'通过'}];
    results.forEach((result, index) => window.setTimeout(() => { setChecks((current) => [...current, result]); if (index === results.length - 1) { setTesting(false); notify('三项 mock 连接检查均通过', 'success'); } }, 500 * (index + 1)));
  };
  return <>
    <PageHeader eyebrow="ENVIRONMENT / 环境" title="运行环境" description="集中管理 API、跳板机、业务库与图库配置；密码只显示设置状态，不回显明文。" actions={<><Button onClick={() => add(true)}><Icon name="copy"/>复制当前</Button><Button variant="primary" onClick={() => add()}><Icon name="plus"/>新增环境</Button></>} />
    <section className="environment-context"><div><span>默认环境</span><strong>{items.find((item) => item.is_default)?.name ?? '未设置'}</strong></div><div><span>题库文件</span><strong className="mono">{settings.question_file}</strong></div><div><span>资产仓路径</span><strong className="mono">{settings.asset_repo}</strong></div></section>
    <div className="environment-layout"><aside className="environment-list"><div className="environment-list-head"><span>环境列表</span><Badge>{items.length}</Badge></div>{items.map((env) => <div key={env.id} className={`environment-item ${selectedId === env.id ? 'active' : ''}`}><button type="button" className="environment-select" onClick={() => choose(env)}><span className="environment-dot"/><span><strong>{env.name}</strong><small>{env.api_base.replace('https://','')}</small></span>{env.is_default && <Badge tone="success">默认</Badge>}</button><div className="environment-item-actions"><button type="button" disabled={env.is_default} onClick={() => { setItems(items.map((item) => ({ ...item, is_default:item.id === env.id }))); notify(`${env.name} 已设为默认`, 'success'); }}>{env.is_default ? '当前默认' : '设为默认'}</button></div></div>)}</aside>
      <section className="environment-form"><div className="section-head"><div><h2>{draft.name || '环境配置'}</h2><p>{items.some((item) => item.id === draft.id) ? '编辑配置，留空的密码字段保持原值。' : '新环境保存后出现在左侧列表。'}</p></div><Button variant="danger" disabled={!selected || draft.is_default} onClick={() => setDeleting(true)}><Icon name="trash"/>删除</Button></div><div className="env-form-grid"><Field label="环境名称"><input value={draft.name} onChange={(event) => set('name',event.target.value)}/></Field><Field label="API 地址"><input value={draft.api_base} onChange={(event) => set('api_base',event.target.value)} placeholder="https://api.synthetic.internal/v1"/></Field><Field label="API Key" hint={selected?.api_key ? '已设置，留空保持不变' : '留空表示不设置'}><input type="password" value={draft.api_key} onChange={(event) => set('api_key',event.target.value)} placeholder={selected?.api_key ? '已设置，留空保持不变' : '输入 API Key'}/></Field></div>
        <fieldset className="config-group"><legend>跳板机</legend><div className="env-form-grid"><Field label="主机名（合成域名）"><input value={draft.bastion_host} onChange={(event) => set('bastion_host',event.target.value)}/></Field><Field label="用户"><input value={draft.bastion_user} onChange={(event) => set('bastion_user',event.target.value)}/></Field><Field label="密码" hint={selected?.bastion_password ? '已设置，留空保持不变' : '留空表示不设置'}><input type="password" value={draft.bastion_password} onChange={(event) => set('bastion_password',event.target.value)} placeholder={selected?.bastion_password ? '已设置，留空保持不变' : '输入密码'}/></Field></div></fieldset>
        <fieldset className="config-group"><legend>业务库</legend><div className="env-form-grid"><Field label="连接地址"><input value={draft.business_db} onChange={(event) => set('business_db',event.target.value)}/></Field><Field label="只读用户"><input value={draft.business_user} onChange={(event) => set('business_user',event.target.value)}/></Field><Field label="密码" hint={selected?.business_password ? '已设置，留空保持不变' : '留空表示不设置'}><input type="password" value={draft.business_password} onChange={(event) => set('business_password',event.target.value)} placeholder={selected?.business_password ? '已设置，留空保持不变' : '输入密码'}/></Field></div></fieldset>
        <fieldset className="config-group"><legend>图库与调用链</legend><div className="env-form-grid two"><Field label="图库地址"><input value={draft.graph_db} onChange={(event) => set('graph_db',event.target.value)}/></Field><Field label="图库密码" hint={selected?.graph_password ? '已设置，留空保持不变' : '留空表示不设置'}><input type="password" value={draft.graph_password} onChange={(event) => set('graph_password',event.target.value)} placeholder={selected?.graph_password ? '已设置，留空保持不变' : '输入密码'}/></Field><Field label="调用链服务"><input value={draft.trace_service} onChange={(event) => set('trace_service',event.target.value)}/></Field></div></fieldset>
        {error && <div className="form-error-banner"><Icon name="warning"/>{error}</div>}<div className="environment-form-actions"><Button onClick={test} disabled={testing}><Icon name="link"/>{testing ? '正在检查…' : '测试连接'}</Button><Button variant="primary" onClick={save}><Icon name="check"/>保存环境</Button></div>
        {(testing || checks.length > 0) && <div className="connection-checks"><div className="content-label">连接检查 <span>前端 mock 预检，不发起真实网络请求</span></div>{testing && checks.length < 3 && <div className="check-loading"><span className="spinner"/>正在检查第 {checks.length + 1} 项…</div>}{checks.map((check, index) => <div className="connection-check" key={check.label}><span className="check-number">0{index + 1}</span><div><strong>{check.label}</strong><small>{check.detail}</small></div><Badge tone="success"><Icon name="check" size={13}/>{check.status}</Badge></div>)}</div>}
      </section></div>
    {deleting && selected && <Modal title={`删除 ${selected.name}？`} description="仅删除当前 mock 配置，不影响任何真实环境。" onClose={() => setDeleting(false)} width="small"><div className="modal-body"><p className="confirm-copy">删除后可通过“新增环境”重新创建。默认环境不可删除。</p></div><div className="modal-footer"><Button onClick={() => setDeleting(false)}>取消</Button><Button variant="danger" onClick={() => { const next = items.filter((item) => item.id !== selected.id); setItems(next); setDeleting(false); if (next[0]) choose(next[0]); notify('环境配置已删除', 'success'); }}>确认删除</Button></div></Modal>}
  </>;
}
