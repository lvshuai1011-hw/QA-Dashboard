import { useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Icon, type IconName } from './Icons'
import { useConsole } from '../data/store'

const navItems: { path: string; label: string; icon: IconName }[] = [
  { path: '/versions', label: '版本', icon: 'versions' },
  { path: '/schedule', label: '定时', icon: 'clock' },
  { path: '/assets', label: '资产', icon: 'assets' },
  { path: '/questions', label: '题库', icon: 'questions' },
  { path: '/environments', label: '环境', icon: 'environment' },
  { path: '/settings', label: '设置', icon: 'settings' },
]

const pageNames: Record<string, string> = {
  '/versions': '版本', '/schedule': '定时', '/assets': '资产', '/questions': '题库', '/environments': '环境', '/settings': '设置',
}

export function ConsoleLayout() {
  const location = useLocation()
  const { toasts } = useConsole()
  const isDetail = /^\/versions\/.+/.test(location.pathname)
  const pageName = isDetail ? '版本详情' : pageNames[location.pathname] ?? '回归工作台'
  useEffect(() => { window.scrollTo(0, 0) }, [location.pathname])

  return <div className="app-shell">
    <aside className="sidebar">
      <NavLink to="/versions" className="brand"><span className="brand-mark"><span /><span /><span /></span><span><strong>回归工作台</strong><small>AGENT REGRESSION</small></span></NavLink>
      <nav className="side-nav" aria-label="主导航">{navItems.map((item) => <NavLink key={item.path} to={item.path} className={({ isActive }) => isActive ? 'active' : ''}><Icon name={item.icon} size={17} /><span>{item.label}</span></NavLink>)}</nav>
      <div className="sidebar-foot"><div className="workspace-label">当前工作区</div><div className="workspace-name"><span className="status-dot" />本地回归工作区</div><div className="workspace-meta">MOCK · v0.1.0</div></div>
    </aside>
    <div className="main-shell">
      <header className="topbar"><div className="breadcrumb"><span>回归工作台</span><Icon name="chevronRight" size={12} /><strong>{pageName}</strong></div><div className="topbar-right"><span className="sync-indicator"><span className="status-dot" />环境已同步</span><span className="topbar-divider" /><span className="operator">审核员 A</span><span className="avatar">A</span></div></header>
      <main className="content"><Outlet /></main>
    </div>
    <div className="toast-stack" aria-live="polite">{toasts.map((toast) => <div key={toast.id} className={`toast toast-${toast.tone}`}><Icon name={toast.tone === 'success' ? 'check' : toast.tone === 'error' ? 'warning' : 'info'} size={16} /><span>{toast.message}</span></div>)}</div>
  </div>
}
