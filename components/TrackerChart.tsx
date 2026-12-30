'use client'

import { useState } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { addDays, fromKey, useToday, type Entry } from '@/lib/tracker'

type Metric = 'words' | 'chars'

const buttonClass = (active: boolean) =>
  `rounded-lg px-3 py-2 text-sm font-medium ${
    active ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700'
  }`

const shortDate = (key: string) =>
  fromKey(key).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

export default function TrackerChart({ entries, streakSlot }: { entries: Entry[]; streakSlot?: React.ReactNode }) {
  const today = useToday()
  const [period, setPeriod] = useState(7)
  const [metric, setMetric] = useState<Metric>('words')

  if (!today) return <p className="text-gray-600">Loading chart...</p>

  // Add up all sessions for each date
  const totals = new Map<string, number>()
  for (const entry of entries) {
    totals.set(entry.date, (totals.get(entry.date) ?? 0) + entry[metric])
  }

  const data = Array.from({ length: period }, (_, i) => {
    const key = addDays(today, i - period + 1)
    return { label: shortDate(key), total: totals.get(key) ?? 0 }
  })

  // Streak: count backwards from today, or from yesterday
  let day = (totals.get(today) ?? 0) > 0 ? today : addDays(today, -1)
  let streak = 0
  while ((totals.get(day) ?? 0) > 0) {
    streak++
    day = addDays(day, -1)
  }

  const metricName = metric === 'words' ? 'Words' : 'Characters'

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white p-4 text-center shadow">
      {streakSlot ?? (
        <div className="rounded-2xl bg-white p-4 text-center shadow">
          <p className="text-3xl font-bold text-gray-900">🔥 {streak}</p>
          <p className="text-sm text-gray-600">day streak</p>
        </div>
      )}
      </div>

      <div className="space-y-3 rounded-2xl bg-white p-4 shadow">
        <div className="flex flex-wrap justify-between gap-2">
          <div className="flex gap-2">
            {[7, 14, 30].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setPeriod(n)}
                className={buttonClass(period === n)}
              >
                {n}d
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            {(['words', 'chars'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMetric(m)}
                className={buttonClass(metric === m)}
              >
                {m === 'words' ? 'Words' : 'Characters'}
              </button>
            ))}
          </div>
        </div>

        {entries.length === 0 ? (
          <p className="py-16 text-center text-gray-600">
            No entries yet — log your first day
          </p>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} minTickGap={16} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} width={48} />
              <Tooltip contentStyle={{ color: '#111827' }} />
              <Line
                type="monotone"
                dataKey="total"
                name={metricName}
                stroke="#4f46e5"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}