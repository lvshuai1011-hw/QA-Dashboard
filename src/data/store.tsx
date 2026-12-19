import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { initialEnvironments, initialQuestions, initialRuns, initialSettings, initialVersions } from './mock'
import type { ConsoleSettings, EnvironmentConfig, QuestionBankItem, RunRecord, VersionSummary } from '../types'

export interface NewRunInput {
  scope: VersionSummary['scope']
  source: string
  baseline: string
  environment: string
  concurrency: number
  reason: string
  reviewMode: VersionSummary['reviewMode']
  customIds: string
}

interface ToastItem { id: number; message: string; tone: 'success' | 'error' | 'info' }

interface ConsoleContextValue {
  versions: VersionSummary[]
  questions: QuestionBankItem[]
  environments: EnvironmentConfig[]
  settings: ConsoleSettings
  runs: RunRecord[]
  toasts: ToastItem[]
  notify: (message: string, tone?: ToastItem['tone']) => void
  createVersion: (input: NewRunInput) => VersionSummary
  freezeVersion: (id: string) => void
  addRun: (run: RunRecord) => void
  saveQuestion: (question: QuestionBankItem, originalTestId?: string) => void
  deleteQuestion: (testId: string) => void
  restoreQuestions: () => void
  saveEnvironment: (environment: EnvironmentConfig) => void
  deleteEnvironment: (id: string) => void
  saveSettings: (settings: ConsoleSettings) => void
}

const ConsoleContext = createContext<ConsoleContextValue | null>(null)

export function ConsoleProvider({ children }: { children: ReactNode }) {
  const [versions, setVersions] = useState(initialVersions)
  const [questions, setQuestions] = useState(initialQuestions)
  const [environments, setEnvironments] = useState(initialEnvironments)
  const [settings, setSettings] = useState(initialSettings)
  const [runs, setRuns] = useState(initialRuns)
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const notify = useCallback((message: string, tone: ToastItem['tone'] = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((items) => [...items, { id, message, tone }])
    window.setTimeout(() => setToasts((items) => items.filter((item) => item.id !== id)), 3200)
  }, [])

  const createVersion = useCallback((input: NewRunInput) => {
    const nextNumber = Math.max(...versions.map((item) => Number(item.id.slice(1)))) + 1
    const version: VersionSummary = {
      id: `v${nextNumber}`,
      status: 'pending',
      baseline: input.baseline,
      environment: input.environment,
      assetVersion: 'a91c7e2',
      reason: input.reason,
      createdAt: '2026-12-19 16:30',
      counts: { PASS: 0, FAIL: 0, ENV: 0, MISSING: input.scope === 'full' ? questions.length : 0 },
      regressions: 0,
      reviewMode: input.reviewMode,
      scope: input.scope,
      progress: 0,
    }
    setVersions((items) => [version, ...items])
    return version
  }, [questions.length, versions])

  const value = useMemo<ConsoleContextValue>(() => ({
    versions, questions, environments, settings, runs, toasts, notify, createVersion,
    freezeVersion: (id) => setVersions((items) => items.map((item) => item.id === id ? { ...item, status: 'uploaded', frozenAt: '2026-12-19 16:30' } : item)),
    addRun: (run) => setRuns((items) => [run, ...items]),
    saveQuestion: (question, originalTestId) => setQuestions((items) => {
      const targetId = originalTestId ?? question.testId
      return items.some((item) => item.testId === targetId) ? items.map((item) => item.testId === targetId ? question : item) : [question, ...items]
    }),
    deleteQuestion: (testId) => setQuestions((items) => items.filter((item) => item.testId !== testId)),
    restoreQuestions: () => setQuestions(initialQuestions),
    saveEnvironment: (environment) => setEnvironments((items) => {
      const normalized = items.map((item) => environment.isDefault ? { ...item, isDefault: false } : item)
      return normalized.some((item) => item.id === environment.id) ? normalized.map((item) => item.id === environment.id ? environment : item) : [...normalized, environment]
    }),
    deleteEnvironment: (id) => setEnvironments((items) => items.filter((item) => item.id !== id)),
    saveSettings: (next) => setSettings(next),
  }), [versions, questions, environments, settings, runs, toasts, notify, createVersion])

  return <ConsoleContext.Provider value={value}>{children}</ConsoleContext.Provider>
}

export function useConsole() {
  const context = useContext(ConsoleContext)
  if (!context) throw new Error('useConsole must be used inside ConsoleProvider')
  return context
}
