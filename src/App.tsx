import { Navigate, Route, Routes } from 'react-router-dom'
import { ConsoleLayout } from './components/Layout'
import { VersionsPage } from './pages/VersionsPage'
import { VersionDetailPage } from './pages/VersionDetailPage'
import { SchedulePage } from './pages/SchedulePage'
import { AssetsPage } from './pages/AssetsPage'
import { QuestionsPage } from './pages/QuestionsPage'
import { EnvironmentsPage } from './pages/EnvironmentsPage'
import { SettingsPage } from './pages/SettingsPage'

export default function App() {
  return <Routes>
    <Route element={<ConsoleLayout />}>
      <Route index element={<Navigate to="/versions" replace />} />
      <Route path="versions" element={<VersionsPage />} />
      <Route path="versions/:versionId" element={<VersionDetailPage />} />
      <Route path="schedule" element={<SchedulePage />} />
      <Route path="assets" element={<AssetsPage />} />
      <Route path="questions" element={<QuestionsPage />} />
      <Route path="environments" element={<EnvironmentsPage />} />
      <Route path="settings" element={<SettingsPage />} />
      <Route path="*" element={<Navigate to="/versions" replace />} />
    </Route>
  </Routes>
}
