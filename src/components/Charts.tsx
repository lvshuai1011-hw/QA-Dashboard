import { accuracyOf, historyBars } from '../data/mock'
import type { Verdict } from '../types'

const chartColors: Record<Verdict, string> = { PASS: '#3f7fdd', FAIL: '#c15a4f', ENV: '#c18b35', MISSING: '#9aa1a9' }

export function VerdictDonut({ counts }: { counts: Record<Verdict, number> }) {
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0)
  const radius = 52
  const circumference = 2 * Math.PI * radius
  let offset = 0
  const accuracy = accuracyOf(counts)
  return <div className="donut-wrap"><svg className="donut" viewBox="0 0 140 140" role="img" aria-label="判定构成环形图">
    <circle cx="70" cy="70" r={radius} fill="none" stroke="#edf0ee" strokeWidth="14" />
    {(Object.keys(counts) as Verdict[]).map((key) => {
      const length = total ? counts[key] / total * circumference : 0
      const circle = <circle key={key} cx="70" cy="70" r={radius} fill="none" stroke={chartColors[key]} strokeWidth="14" strokeDasharray={`${Math.max(0, length - 1.5)} ${circumference}`} strokeDashoffset={-offset} transform="rotate(-90 70 70)" />
      offset += length
      return circle
    })}
    <text x="70" y="66" textAnchor="middle" className="donut-value">{accuracy === null ? '—' : `${accuracy.toFixed(1)}%`}</text>
    <text x="70" y="84" textAnchor="middle" className="donut-label">准确率</text>
  </svg><div className="donut-legend">{(Object.keys(counts) as Verdict[]).map((key) => <div key={key}><span className="legend-dot" style={{ background: chartColors[key] }} /><span>{key}</span><strong>{counts[key]}</strong><small>{total ? (counts[key] / total * 100).toFixed(1) : '0.0'}%</small></div>)}</div></div>
}

export function HistoryChart() {
  const width = 660
  const height = 220
  const baseY = 168
  const max = 70
  return <div className="history-chart"><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="历史版本准确率柱状图">
    {[0, 20, 40, 60].map((tick) => {
      const y = baseY - tick / max * 128
      return <g key={tick}><line x1="42" x2="644" y1={y} y2={y} stroke="#e8ecea" /><text x="32" y={y + 4} textAnchor="end" className="axis-label">{tick}%</text></g>
    })}
    {historyBars.map((item, index) => {
      const barHeight = item.accuracy / max * 128
      const x = 67 + index * 96
      const y = baseY - barHeight
      return <g key={item.version}>
        <title>{`${item.version} · ${item.date} · 准确率 ${item.accuracy.toFixed(1)}%`}</title>
        <rect x={x} y={y} width="44" height={barHeight} rx="3" fill={item.version === 'v8' ? '#3578e5' : '#bad2f1'} />
        <text x={x + 22} y={y - 20} textAnchor="middle" className="bar-value">{item.accuracy.toFixed(1)}%</text>
        {item.delta !== null && <text x={x + 22} y={y - 6} textAnchor="middle" className={item.delta >= 0 ? 'bar-delta positive' : 'bar-delta negative'}>{item.delta >= 0 ? '+' : ''}{item.delta.toFixed(1)}pp</text>}
        <text x={x + 22} y="190" textAnchor="middle" className="axis-version">{item.version}</text>
        <text x={x + 22} y="207" textAnchor="middle" className="axis-date">{item.date.slice(5, 10)}</text>
      </g>
    })}
  </svg></div>
}
