import { useState } from 'react';
import { defaultSettings } from '../data/mock';
import type { AppSettings } from '../data/types';
import { Icon } from '../components/Icons';
import { Badge, Button, Field, PageHeader, useToast } from '../components/ui';

interface Props { settings: AppSettings; setSettings: (settings: AppSettings) => void }
export function SettingsPage({ settings, setSettings }: Props) {
  const notify = useToast();
  const [draft, setDraft] = useState({ ...settings });
  const [errors, setErrors] = useState<Record<string,string>>({});
  const set = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => setDraft({ ...draft, [key]: value });
  const validate = () => {
    const next: Record<string,string> = {};
    if (!draft.work_root.startsWith('/')) next.work_root = '请输入以 / 开头的绝对路径';
    if (!draft.question_file.startsWith('/')) next.question_file = '请输入题库文件绝对路径';
    if (!draft.asset_repo.startsWith('/')) next.asset_repo = '请输入资产仓绝对路径';
    if (draft.concurrency < 1 || draft.concurrency > 16) next.concurrency = '并发数范围为 1–16';
    if (draft.judge_concurrency < 1 || draft.judge_concurrency > draft.concurrency) next.judge_concurrency = '判定并发需 ≥1 且不超过执行并发';
    if (draft.budget < 1 || draft.budget > 1000) next.budget = '单轮预算范围为 1–1000';
    if (draft.timeout < 30) next.timeout = '超时时间不得少于 30 秒';
    if (draft.executor === 'custom' && !draft.custom_executor.trim()) next.custom_executor = '自定义执行器必须填写命令';
    setErrors(next); return Object.keys(next).length === 0;
  };
  return <>
    <PageHeader eyebrow="SETTINGS / 设置" title="工作流设置" description="配置工作目录、执行器、并发与预算。保存前完成路径和数值边界校验。" actions={<Button variant="primary" onClick={() => { if (validate()) { setSettings(draft); notify('工作流设置已保存', 'success'); } }}><Icon name="check"/>保存设置</Button>} />
    <div className="settings-layout"><div className="settings-main"><section className="settings-section"><div className="settings-section-title"><span>01</span><div><h2>工作目录</h2><p>所有路径均为合成示例，真实接口接入后由服务端校验可访问性。</p></div></div><div className="settings-fields"><Field label="工作根目录" error={errors.work_root}><input className="mono" value={draft.work_root} onChange={(event) => set('work_root',event.target.value)}/></Field><Field label="题库文件" error={errors.question_file}><input className="mono" value={draft.question_file} onChange={(event) => set('question_file',event.target.value)}/></Field><Field label="资产仓路径" error={errors.asset_repo}><input className="mono" value={draft.asset_repo} onChange={(event) => set('asset_repo',event.target.value)}/></Field></div></section>
      <section className="settings-section"><div className="settings-section-title"><span>02</span><div><h2>执行器</h2><p>默认使用 dsh，也可切换为其他执行器或自定义命令。</p></div></div><div className="executor-grid">{(['dsh','claude','codeagent','custom'] as const).map((executor) => <button type="button" key={executor} className={draft.executor === executor ? 'selected' : ''} onClick={() => set('executor',executor)}><span className="radio-mark"/><strong>{executor === 'custom' ? '自定义' : executor}</strong>{executor === 'dsh' && <Badge tone="success">默认</Badge>}<small>{executor === 'dsh' ? '内部任务执行与日志采集' : executor === 'claude' ? 'Claude 执行入口' : executor === 'codeagent' ? 'CodeAgent 执行入口' : '填写本地执行命令'}</small></button>)}</div>{draft.executor === 'custom' && <Field label="自定义执行命令" error={errors.custom_executor}><input className="mono" value={draft.custom_executor} onChange={(event) => set('custom_executor',event.target.value)} placeholder="/usr/local/bin/agent-runner --config ./runner.yaml"/></Field>}</section>
      <section className="settings-section"><div className="settings-section-title"><span>03</span><div><h2>并发与预算</h2><p>限制单轮批跑资源使用，判定并发不能超过执行并发。</p></div></div><div className="settings-number-grid"><Field label="执行并发数" error={errors.concurrency}><div className="input-suffix"><input type="number" min="1" max="16" value={draft.concurrency} onChange={(event) => set('concurrency',Number(event.target.value))}/><span>任务</span></div></Field><Field label="判定并发" error={errors.judge_concurrency}><div className="input-suffix"><input type="number" min="1" max="16" value={draft.judge_concurrency} onChange={(event) => set('judge_concurrency',Number(event.target.value))}/><span>任务</span></div></Field><Field label="单轮预算" error={errors.budget}><div className="input-suffix"><input type="number" min="1" max="1000" value={draft.budget} onChange={(event) => set('budget',Number(event.target.value))}/><span>额度</span></div></Field><Field label="单题超时" error={errors.timeout}><div className="input-suffix"><input type="number" min="30" value={draft.timeout} onChange={(event) => set('timeout',Number(event.target.value))}/><span>秒</span></div></Field></div></section></div>
      <aside className="settings-aside"><div className="config-preview"><span className="eyebrow">EFFECTIVE CONFIG</span><h2>当前生效配置</h2><dl><div><dt>执行器</dt><dd>{settings.executor}</dd></div><div><dt>执行 / 判定并发</dt><dd>{settings.concurrency} / {settings.judge_concurrency}</dd></div><div><dt>单轮预算</dt><dd>{settings.budget}</dd></div><div><dt>单题超时</dt><dd>{settings.timeout}s</dd></div></dl><div className="config-path"><span>WORK ROOT</span><code>{settings.work_root}</code></div></div><div className="settings-note"><Icon name="warning"/><p>此处仅修改浏览器内的 mock 状态，不会写入真实配置文件，也不会触发任何执行器。</p></div><Button onClick={() => { setDraft({ ...defaultSettings }); setErrors({}); notify('已恢复默认草稿，点击保存后生效', 'info'); }}><Icon name="settings"/>恢复默认草稿</Button><Button onClick={() => { if (validate()) notify('配置校验通过，可以保存', 'success'); else notify('请先修正标红配置项', 'danger'); }}><Icon name="check"/>仅校验配置</Button></aside></div>
  </>;
}
