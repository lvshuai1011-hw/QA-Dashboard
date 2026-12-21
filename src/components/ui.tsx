import { createContext, useContext, useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Icon } from './Icons';

export function Button({ variant = 'secondary', className = '', children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' }) {
  return <button type="button" className={`button button-${variant} ${className}`} {...props}>{children}</button>;
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'success' | 'danger' | 'warning' | 'info' | 'dark' }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function ResultBadge({ result }: { result: string }) {
  const tone = result === 'PASS' || result === '执行' ? 'success' : result === 'FAIL' || result === '失败' ? 'danger' : result === 'ENV' || result === '跳过' ? 'warning' : 'neutral';
  return <Badge tone={tone}>{result}</Badge>;
}

export function StatusBadge({ status }: { status: string }) {
  const tone = status === '已上传' ? 'success' : status === '已关闭' ? 'neutral' : status === '批跑中' || status === '判定中' ? 'info' : status === '修复中' ? 'warning' : 'dark';
  return <Badge tone={tone}><span className="status-dot" />{status}</Badge>;
}

function useOverlay(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'Tab' && ref.current) {
        const focusable = ref.current.querySelectorAll<HTMLElement>('button, input, select, textarea, [tabindex="0"]');
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('overlay-open');
    window.setTimeout(() => ref.current?.querySelector<HTMLElement>('input, select, textarea, button')?.focus(), 0);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('overlay-open');
      previous?.focus();
    };
  }, [onClose]);
  return ref;
}

export function Modal({ title, description, children, onClose, width = 'medium' }: { title: string; description?: string; children: ReactNode; onClose: () => void; width?: 'small' | 'medium' | 'large' }) {
  const ref = useOverlay(onClose);
  const id = useId();
  return <div className="overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className={`modal modal-${width}`} role="dialog" aria-modal="true" aria-labelledby={id} ref={ref}>
      <div className="modal-head"><div><h2 id={id}>{title}</h2>{description && <p>{description}</p>}</div><Button variant="ghost" className="icon-button" onClick={onClose} aria-label="关闭弹窗"><Icon name="close" /></Button></div>
      {children}
    </div>
  </div>;
}

export function Drawer({ title, subtitle, children, onClose, footer }: { title: string; subtitle?: string; children: ReactNode; onClose: () => void; footer?: ReactNode }) {
  const ref = useOverlay(onClose);
  const id = useId();
  return <div className="overlay drawer-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby={id} ref={ref}>
      <div className="drawer-head"><div><span className="eyebrow">DETAIL / 详情</span><h2 id={id}>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><Button variant="ghost" className="icon-button" onClick={onClose} aria-label="关闭抽屉"><Icon name="close" /></Button></div>
      <div className="drawer-body">{children}</div>
      {footer && <div className="drawer-footer">{footer}</div>}
    </aside>
  </div>;
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description: string; actions?: ReactNode }) {
  return <div className="page-header"><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1><p>{description}</p></div>{actions && <div className="page-actions">{actions}</div>}</div>;
}

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return <label className="field"><span className="field-label">{label}</span>{children}{hint && !error && <span className="field-hint">{hint}</span>}{error && <span className="field-error">{error}</span>}</label>;
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="empty-state"><Icon name="file" size={28}/><h3>{title}</h3><p>{description}</p>{action}</div>;
}

export function Segmented({ items, value, onChange, label }: { items: { value: string; label: string; count?: number }[]; value: string; onChange: (value: string) => void; label: string }) {
  return <div className="segmented" role="tablist" aria-label={label}>{items.map((item) => <button type="button" role="tab" aria-selected={value === item.value} className={value === item.value ? 'active' : ''} key={item.value} onClick={() => onChange(item.value)}>{item.label}{item.count !== undefined && <span>{item.count}</span>}</button>)}</div>;
}

interface Toast { id: number; message: string; tone: 'success' | 'info' | 'danger' }
export const ToastContext = createContext<(message: string, tone?: Toast['tone']) => void>(() => undefined);
export const useToast = () => useContext(ToastContext);
export function ToastHost({ toasts, dismiss }: { toasts: Toast[]; dismiss: (id: number) => void }) {
  return <div className="toast-host" aria-live="polite">{toasts.map((toast) => <div className={`toast toast-${toast.tone}`} key={toast.id}><Icon name={toast.tone === 'success' ? 'check' : toast.tone === 'danger' ? 'warning' : 'file'} /><span>{toast.message}</span><button type="button" onClick={() => dismiss(toast.id)} aria-label="关闭提示"><Icon name="close" size={16}/></button></div>)}</div>;
}

export function downloadText(filename: string, content: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
