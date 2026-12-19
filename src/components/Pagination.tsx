import { Button } from './UI'

export function Pagination({ total, page, pageSize, onChange }: { total: number; page: number; pageSize: number; onChange: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const start = total ? (page - 1) * pageSize + 1 : 0
  const end = Math.min(total, page * pageSize)
  return <div className="pagination"><span>显示 {start}–{end}，共 {total} 条</span><div><Button size="sm" variant="ghost" disabled={page <= 1} onClick={() => onChange(page - 1)}>上一页</Button><span className="page-number">{page} / {pages}</span><Button size="sm" variant="ghost" disabled={page >= pages} onClick={() => onChange(page + 1)}>下一页</Button></div></div>
}
