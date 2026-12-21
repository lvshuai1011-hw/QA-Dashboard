import { useState, type ReactNode } from 'react';
import { Icon } from './Icons';
import { Badge, Button } from './ui';

const nav = [
  { path: 'versions', label: '版本', icon: 'versions' },
  { path: 'schedule', label: '定时', icon: 'schedule' },
  { path: 'assets', label: '资产', icon: 'assets' },
  { path: 'questions', label: '题库', icon: 'questions' },
  { path: 'environments', label: '环境', icon: 'environment' },
  { path: 'settings', label: '设置', icon: 'settings' },
] as const;

export function Shell({ route, children }: { route: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const current = nav.find((item) => route.startsWith(item.path)) ?? nav[0];
  return <div className="app-shell">
    {open && <button type="button" className="mobile-scrim" aria-label="关闭导航" onClick={() => setOpen(false)} />}
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
      <a className="brand" href="#/versions" onClick={() => setOpen(false)}><span className="brand-mark"><span>V</span></span><span><strong>VSA</strong><small>回归控制台</small></span></a>
      <div className="workspace-label">WORKSPACE</div>
      <div className="workspace"><span className="workspace-avatar">RA</span><span><strong>回归工作台</strong><small>本地合成空间</small></span><Icon name="down" size={14}/></div>
      <nav className="main-nav" aria-label="主导航">{nav.map((item) => <a key={item.path} href={`#/${item.path}`} className={current.path === item.path ? 'active' : ''} onClick={() => setOpen(false)}><Icon name={item.icon}/><span>{item.label}</span>{item.path === 'versions' && <span className="nav-count">6</span>}</a>)}</nav>
      <div className="sidebar-foot"><div className="sync-line"><span className="pulse-dot"/><span>环境已同步</span><Badge tone="dark">MOCK</Badge></div><p>上次检查 10:18<br/>所有数据均为合成示例</p></div>
    </aside>
    <div className="main-shell">
      <header className="topbar"><div className="topbar-left"><Button variant="ghost" className="icon-button mobile-menu" onClick={() => setOpen(true)} aria-label="打开导航"><Icon name="menu"/></Button><span className="breadcrumb-root">VSA</span><Icon name="chevron" size={13}/><strong>{current.label}</strong></div><div className="topbar-right"><span className="local-indicator"><span className="pulse-dot"/>前端演示</span><span className="topbar-separator"/><div className="operator"><span className="operator-avatar">OP</span><span><strong>回归操作员</strong><small>本地会话</small></span></div></div></header>
      <main className="main-content">{children}</main>
    </div>
  </div>;
}
