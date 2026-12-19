import { useState } from 'react'
import { Icon } from '../components/Icons'
import { Badge, Button, Field, InlineNotice, PageHeader } from '../components/UI'
import { useConsole } from '../data/store'
import type { ConsoleSettings } from '../types'

const executors = [
  { id: 'dsh', name: 'dsh', note: '默认执行器，使用现有工作区命令' },
  { id: 'claude', name: 'claude', note: '使用本机 Claude CLI 执行' },
  { id: 'codeagent', name: 'codeagent', note: '使用本机 CodeAgent CLI 执行' },
  { id: 'custom', name: '自定义', note: '指定可执行命令与参数模板' },
] as const

export function SettingsPage() {
  const { settings, saveSettings, notify } = useConsole()
  const [draft, setDraft] = useState(settings)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const update = <K extends keyof ConsoleSettings>(key: K, value: ConsoleSettings[K]) => setDraft((current) => ({ ...current, [key]: value }))
  const save = async () => {
    const nextErrors: Record<string, string> = {}
    if (!draft.workRoot.trim()) nextErrors.workRoot = '工作根目录不能为空'
    if (!draft.questionFile.endsWith('.xlsx')) nextErrors.questionFile = '题库主表应为 .xlsx 文件'
    if (!draft.assetRepo.trim()) nextErrors.assetRepo = '资产仓路径不能为空'
    if (draft.executor === 'custom' && !draft.customCommand.trim()) nextErrors.customCommand = '自定义执行器需要填写命令'
    if (draft.judgeConcurrency < 1 || draft.judgeConcurrency > 16) nextErrors.judgeConcurrency = '判定并发允许 1–16'
    if (draft.runConcurrency < 1 || draft.runConcurrency > 32) nextErrors.runConcurrency = '执行并发允许 1–32'
    if (draft.budget < 1 || draft.budget > 10000) nextErrors.budget = '单轮预算允许 1–10000'
    if (draft.timeout < 10 || draft.timeout > 600) nextErrors.timeout = '超时时间允许 10–600 秒'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) { notify('设置校验失败，请检查标红字段', 'error'); return }
    setSaving(true)
    await new Promise((resolve) => window.setTimeout(resolve, 600))
    saveSettings(draft)
    setSaving(false)
    notify('设置已保存并校验通过')
  }
  return <>
    <PageHeader title="设置" description="配置工作目录、执行器与本轮批跑资源限制。" actions={<Button variant="primary" icon="check" loading={saving} onClick={save}>保存设置</Button>} />
    <div className="settings-layout"><div>
      <section className="panel settings-section"><div className="panel-header"><div><h2>工作目录</h2><p>所有路径均为本地合成示例</p></div></div><div className="settings-body form-stack"><Field label="工作根目录" required error={errors.workRoot} hint="运行产物、报告与台账写入此目录"><input className="input mono" value={draft.workRoot} onChange={(event) => update('workRoot', event.target.value)} /></Field><Field label="题库主表" required error={errors.questionFile}><input className="input mono" value={draft.questionFile} onChange={(event) => update('questionFile', event.target.value)} /></Field><Field label="资产仓路径" required error={errors.assetRepo}><input className="input mono" value={draft.assetRepo} onChange={(event) => update('assetRepo', event.target.value)} /></Field></div></section>
      <section className="panel settings-section"><div className="panel-header"><div><h2>执行器</h2><p>新建批跑默认使用此处配置</p></div><Badge>默认 dsh</Badge></div><div className="settings-body"><div className="executor-list">{executors.map((executor) => <label key={executor.id} className={draft.executor === executor.id ? 'executor-option selected' : 'executor-option'}><input type="radio" name="executor" checked={draft.executor === executor.id} onChange={() => update('executor', executor.id)} /><span className="executor-radio" /><span><strong className="mono">{executor.name}</strong><small>{executor.note}</small></span>{executor.id === 'dsh' && <Badge>推荐</Badge>}</label>)}</div>{draft.executor === 'custom' && <Field label="自定义命令" required error={errors.customCommand} hint="支持 {version}、{scope}、{output} 占位符"><input className="input mono" value={draft.customCommand} onChange={(event) => update('customCommand', event.target.value)} placeholder="agent-run --version {version} --output {output}" /></Field>}</div></section>
      <section className="panel settings-section"><div className="panel-header"><div><h2>并发与预算</h2><p>超出限制时任务进入等待或停止</p></div></div><div className="settings-body"><div className="form-grid three"><Field label="判定并发" required error={errors.judgeConcurrency} hint="1–16"><input className="input" type="number" value={draft.judgeConcurrency} onChange={(event) => update('judgeConcurrency', Number(event.target.value))} /></Field><Field label="执行并发" required error={errors.runConcurrency} hint="1–32"><input className="input" type="number" value={draft.runConcurrency} onChange={(event) => update('runConcurrency', Number(event.target.value))} /></Field><Field label="单轮预算" required error={errors.budget} hint="预算单位：额度点"><input className="input" type="number" value={draft.budget} onChange={(event) => update('budget', Number(event.target.value))} /></Field><Field label="单题超时（秒）" required error={errors.timeout} hint="10–600 秒"><input className="input" type="number" value={draft.timeout} onChange={(event) => update('timeout', Number(event.target.value))} /></Field><Field label="系统错误重试" required hint="0–5 次"><select className="input" value={draft.retry} onChange={(event) => update('retry', Number(event.target.value))}>{[0, 1, 2, 3, 4, 5].map((value) => <option key={value}>{value}</option>)}</select></Field></div></div></section>
    </div><aside><section className="panel settings-summary"><div className="panel-header"><div><h2>当前生效配置</h2><p>保存前不会改变</p></div></div><div className="settings-summary-body"><div><span>执行器</span><strong className="mono">{settings.executor}</strong></div><div><span>执行 / 判定</span><strong>{settings.runConcurrency} / {settings.judgeConcurrency} 并发</strong></div><div><span>单轮预算</span><strong>{settings.budget} 额度点</strong></div><div><span>超时 / 重试</span><strong>{settings.timeout}s / {settings.retry} 次</strong></div></div></section><InlineNotice tone="info" title="配置校验">保存时检查路径格式、执行器命令、并发范围与预算上限。环境连通性请在“环境”页面单独测试。</InlineNotice><div className="settings-help"><Icon name="info" size={16} /><p>修改执行器和并发仅影响之后创建的批跑，进行中的任务沿用启动时配置。</p></div></aside></div>
  </>
}
