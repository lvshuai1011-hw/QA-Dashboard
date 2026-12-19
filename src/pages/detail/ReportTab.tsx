import { Button, EmptyState } from '../../components/UI'
import { fallbackReportMd, reportHtml } from '../../data/mock'
import { useConsole } from '../../data/store'
import type { VersionSummary } from '../../types'

export function ReportTab({ version }: { version: VersionSummary }) {
  const { notify } = useConsole()
  const hasHtml = version.id === 'v8'
  const hasMarkdown = version.id === 'v7'
  const download = () => {
    const blob = new Blob([hasHtml ? reportHtml : fallbackReportMd], { type: hasHtml ? 'text/html' : 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${version.id}-report.${hasHtml ? 'html' : 'md'}`
    anchor.click()
    URL.revokeObjectURL(url)
    notify('报告已导出')
  }
  if (!hasHtml && !hasMarkdown) return <EmptyState title="报告尚未生成" description="完成逐题判定与根因审核后，可在这里查看 HTML 报告；HTML 缺失时展示 Markdown 回退。" />
  return <div className="tab-content"><section className="panel report-panel"><div className="report-toolbar"><div><strong>{version.id} 回归报告</strong><span>{hasHtml ? 'HTML 报告 · 内嵌只读' : 'HTML 未生成 · Markdown 回退'}</span></div><Button size="sm" icon="download" onClick={download}>导出报告</Button></div>{hasHtml ? <iframe className="report-frame" title={`${version.id} 回归报告`} srcDoc={reportHtml} sandbox="" /> : <pre className="markdown-report">{fallbackReportMd}</pre>}</section></div>
}
