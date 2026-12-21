import { useCallback, useEffect, useState } from 'react';
import { Shell } from './components/Shell';
import { ToastContext, ToastHost } from './components/ui';
import { defaultSettings, initialEnvironments, initialVersions, questions } from './data/mock';
import { VersionsPage } from './pages/VersionsPage';
import { VersionDetailPage } from './pages/VersionDetailPage';
import { SchedulePage } from './pages/SchedulePage';
import { AssetsPage } from './pages/AssetsPage';
import { QuestionsPage } from './pages/QuestionsPage';
import { EnvironmentsPage } from './pages/EnvironmentsPage';
import { SettingsPage } from './pages/SettingsPage';

function currentRoute() {
  return window.location.hash.replace(/^#\/?/, '') || 'versions';
}

export default function App() {
  const [route, setRoute] = useState(currentRoute);
  const [versions, setVersions] = useState(initialVersions);
  const [questionItems, setQuestionItems] = useState(questions);
  const [environments, setEnvironments] = useState(initialEnvironments);
  const [settings, setSettings] = useState(defaultSettings);
  const [toasts, setToasts] = useState<{ id:number;message:string;tone:'success'|'info'|'danger' }[]>([]);
  useEffect(() => {
    if (!window.location.hash) window.history.replaceState(null, '', '#/versions');
    const update = () => { setRoute(currentRoute()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  const notify = useCallback((message: string, tone: 'success'|'info'|'danger' = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((items) => [...items, { id, message, tone }]);
    window.setTimeout(() => setToasts((items) => items.filter((item) => item.id !== id)), 4200);
  }, []);
  const segments = route.split('/');
  let page;
  if (route === 'versions') page = <VersionsPage versions={versions} setVersions={setVersions}/>;
  else if (segments[0] === 'versions' && segments[1]) {
    const version = versions.find((item) => item.id === segments[1]);
    page = version ? <VersionDetailPage key={version.id} version={version} onUpdate={(updated) => setVersions(versions.map((item) => item.id === updated.id ? updated : item))}/> : <div className="not-found"><span>404 / VERSION</span><h1>没有找到这个版本</h1><p>它可能只在另一次本地演示会话中创建。</p><a className="button button-primary" href="#/versions">返回版本列表</a></div>;
  }
  else if (route === 'schedule') page = <SchedulePage/>;
  else if (route === 'assets') page = <AssetsPage/>;
  else if (route === 'questions') page = <QuestionsPage items={questionItems} setItems={setQuestionItems}/>;
  else if (route === 'environments') page = <EnvironmentsPage items={environments} setItems={setEnvironments} settings={settings}/>;
  else if (route === 'settings') page = <SettingsPage settings={settings} setSettings={setSettings}/>;
  else page = <div className="not-found"><span>404 / PAGE</span><h1>页面不存在</h1><p>从主导航返回一个可用模块。</p><a className="button button-primary" href="#/versions">返回版本首页</a></div>;
  return <ToastContext.Provider value={notify}><Shell route={route}>{page}</Shell><ToastHost toasts={toasts} dismiss={(id) => setToasts(toasts.filter((item) => item.id !== id))}/></ToastContext.Provider>;
}
