import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icon, type IconName } from './Icons'

export function Button({ variant = 'secondary', size = 'md', loading, icon, children, className = '', disabled, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'sm' | 'md'; loading?: boolean; icon?: IconName }) {
  return <button className={`button button-${variant} button-${size} ${className}`} disabled={disabled || loading} {...props}>
    {loading ? <span className="spinner" /> : icon ? <Icon name={icon} size={size === 'sm' ? 14 : 15} /> : null}{children}
  </button>
}

export type BadgeTone = 'success' | 'danger' | 'warning' | 'neutral' | 'info'
export function Badge({ children, tone = 'neutral', dot = false }: { children: ReactNode; tone?: BadgeTone; dot?: boolean }) {
  return <span className={`badge badge-${tone}`}>{dot && <span className="badge-dot" />}{children}</span>
}

export function Field({ label, hint, error, required, children, className = '' }: { label: string; hint?: string; error?: string; required?: boolean; children: ReactNode; className?: string }) {
  return <label className={`field ${className}`}><span className="field-label">{label}{required && <span className="required"> *</span>}</span>{children}{error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}</label>
}

export function Modal({ title, description, children, footer, onClose, width = 560 }: { title: string; description?: string; children: ReactNode; footer?: ReactNode; onClose: () => void; width?: number }) {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', handler); document.body.style.overflow = previous }
  }, [onClose])
  return createPortal(<div className="overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section className="modal" style={{ width }} role="dialog" aria-modal="true" aria-label={title}>
      <header className="modal-header"><div><h2>{title}</h2>{description && <p>{description}</p>}</div><button className="icon-button" onClick={onClose} aria-label="关闭"><Icon name="close" /></button></header>
      <div className="modal-body">{children}</div>
      {footer && <footer className="modal-footer">{footer}</footer>}
    </section>
  </div>, document.body)
}

export function Drawer({ title, subtitle, children, footer, onClose, width = 600 }: { title: ReactNode; subtitle?: string; children: ReactNode; footer?: ReactNode; onClose: () => void; width?: number }) {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', handler); document.body.style.overflow = previous }
  }, [onClose])
  return createPortal(<div className="overlay drawer-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <aside className="drawer" style={{ width }} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : '题目判定详情'}>
      <header className="drawer-header"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="icon-button" onClick={onClose} aria-label="关闭"><Icon name="close" /></button></header>
      <div className="drawer-body">{children}</div>
      {footer && <footer className="drawer-footer">{footer}</footer>}
    </aside>
  </div>, document.body)
}

export function ConfirmDialog({ title, description, confirmText = '确认', danger = false, onConfirm, onClose }: { title: string; description: string; confirmText?: string; danger?: boolean; onConfirm: () => void; onClose: () => void }) {
  return <Modal title={title} description={description} onClose={onClose} width={440} footer={<><Button onClick={onClose}>取消</Button><Button variant={danger ? 'danger' : 'primary'} onClick={() => { onConfirm(); onClose() }}>{confirmText}</Button></>}>
    <div className="confirm-note"><Icon name={danger ? 'warning' : 'info'} size={18} /><span>此操作仅影响当前前端 mock 状态。</span></div>
  </Modal>
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="empty-state"><div className="empty-icon"><Icon name="file" size={22} /></div><h3>{title}</h3><p>{description}</p>{action}</div>
}

export function ErrorState({ title = '加载失败', description, onRetry }: { title?: string; description: string; onRetry?: () => void }) {
  return <div className="empty-state error-state"><div className="empty-icon"><Icon name="warning" size={22} /></div><h3>{title}</h3><p>{description}</p>{onRetry && <Button icon="refresh" onClick={onRetry}>重新加载</Button>}</div>
}

export function PageHeader({ title, description, actions, back }: { title: string; description?: string; actions?: ReactNode; back?: ReactNode }) {
  return <div className="page-header"><div className="page-title-wrap">{back}<div><h1>{title}</h1>{description && <p>{description}</p>}</div></div>{actions && <div className="page-actions">{actions}</div>}</div>
}

export function Tabs({ items, value, onChange }: { items: { id: string; label: string; count?: number }[]; value: string; onChange: (id: string) => void }) {
  return <div className="tabs" role="tablist">{items.map((item) => <button key={item.id} role="tab" aria-selected={value === item.id} className={value === item.id ? 'active' : ''} onClick={() => onChange(item.id)}>{item.label}{item.count !== undefined && <span>{item.count}</span>}</button>)}</div>
}

export function InlineNotice({ tone = 'info', title, children, action }: { tone?: 'info' | 'warning' | 'danger' | 'success'; title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className={`inline-notice notice-${tone}`}><Icon name={tone === 'danger' || tone === 'warning' ? 'warning' : tone === 'success' ? 'check' : 'info'} size={17} /><div><strong>{title}</strong>{children && <div className="notice-content">{children}</div>}</div>{action && <div className="notice-action">{action}</div>}</div>
}

export function DefinitionList({ items }: { items: { label: string; value: ReactNode; mono?: boolean }[] }) {
  return <dl className="definition-list">{items.map((item) => <div key={item.label}><dt>{item.label}</dt><dd className={item.mono ? 'mono' : ''}>{item.value}</dd></div>)}</dl>
}

export function SkeletonRows({ rows = 5 }: { rows?: number }) {
  return <div className="skeleton-list" aria-label="正在加载">{Array.from({ length: rows }, (_, i) => <div className="skeleton-row" key={i}><span /><span /><span /><span /></div>)}</div>
}
