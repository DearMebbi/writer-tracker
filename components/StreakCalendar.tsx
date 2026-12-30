'use client'

import { useOptimistic, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { addDays, toKey, useToday } from '@/lib/tracker'
import EntryList, { type Session } from '@/components/EntryList'
import type { Project } from '@/components/ProjectsManager'

export type DayStatus = { date: string; reflection: boolean; editing: boolean; planning: boolean }

const flags = [
  { key: 'reflection', icon: '🖋️', label: 'Рефлексия' },
  { key: 'editing', icon: '🖍️', label: 'Редактура' },
  { key: 'planning', icon: '📝', label: 'Планирование' },
] as const

const monthNames = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь']

type Props = {
  userId: string
  entries: Session[]
  statuses: DayStatus[]
  projects: Project[]
  weekStart: string
  flagsKeepStreak: boolean
  compact?: boolean
}

export default function StreakCalendar({ userId, entries, statuses, projects, weekStart, flagsKeepStreak, compact }: Props) {
  const today = useToday()
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState('')
  const [selected, setSelected] = useState('')

  const byDate = new Map(statuses.map((s) => [s.date, s]))
  const written = new Set(entries.filter((e) => e.words > 0 || e.chars > 0).map((e) => e.date))
  const isActive = (key: string) => {
    const s = byDate.get(key)
    return written.has(key) || (flagsKeepStreak && !!s && (s.reflection || s.editing || s.planning))
  }

  // Current streak: count backwards from today, or from yesterday
  let streak = 0
  if (today) {
    let day = isActive(today) ? today : addDays(today, -1)
    while (isActive(day)) {
      streak++
      day = addDays(day, -1)
    }
  }

  const month = picked || today.slice(0, 7)
  const [year, monthNumber] = month.split('-').map(Number)
  const length = month ? new Date(year, monthNumber, 0).getDate() : 0
  const days = Array.from({ length }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)
  const firstDay = month ? new Date(year, monthNumber - 1, 1).getDay() : 0
  const offset = weekStart === 'monday' ? (firstDay + 6) % 7 : firstDay
  const weekdays = weekStart === 'monday'
    ? ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
    : ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']

  let run = 0
  let best = 0
  for (const key of days) {
    run = isActive(key) ? run + 1 : 0
    best = Math.max(best, run)
  }
  const stats = [
    { icon: '🔥', count: best },
    ...flags.map(({ key, icon }) => ({ icon, count: days.filter((d) => byDate.get(d)?.[key]).length })),
  ].filter((s) => s.count > 0)

  const shift = (delta: number) => setPicked(toKey(new Date(year, monthNumber - 1 + delta, 1)).slice(0, 7))

  const button = (
    <button
      type="button"
      aria-label="Открыть календарь"
      onClick={() => { setSelected(''); setPicked(''); setOpen(true) }}
      className="rounded-lg bg-gray-100 px-3 py-2 text-xl"
    >
      📅
    </button>
  )

  return (
    <div>
      {compact ? button : (
        <div className="flex items-center justify-center gap-4 rounded-2xl bg-white p-4 shadow">
          <div className="text-center">
            <p className="text-3xl font-bold text-gray-900">🔥 {streak}</p>
            <p className="text-sm text-gray-600">day streak</p>
          </div>
          {button}
        </div>
      )}

      {open && month && (
        <div className="fixed inset-0 z-[60] overflow-y-auto bg-black/60 p-3">
          <div role="dialog" aria-modal="true" className="mx-auto max-w-md space-y-3 rounded-2xl bg-white p-3 text-gray-900 shadow-xl">
            <div className="flex justify-between">
              {selected ? (
                <button type="button" onClick={() => setSelected('')} className="text-indigo-600">← Календарь</button>
              ) : <span />}
              <button type="button" onClick={() => setOpen(false)} className="text-gray-600">✕ Закрыть</button>
            </div>

            {selected ? (
              <>
                <h2 className="font-semibold">{selected.split('-').reverse().join('.')}</h2>
                <DayFlags key={selected} userId={userId} date={selected} status={byDate.get(selected)} />
                <EntryList entries={entries.filter((e) => e.date === selected)} projects={projects} />
              </>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button type="button" aria-label="Предыдущий месяц" onClick={() => shift(-1)} className="px-2 py-1 text-xl">←</button>
                    <h2 className="font-semibold">{monthNames[monthNumber - 1]} {year}</h2>
                    <button type="button" aria-label="Следующий месяц" onClick={() => shift(1)} className="px-2 py-1 text-xl">→</button>
                  </div>
                  <div className="text-right text-sm">
                    {stats.length === 0 && <p className="text-gray-400">—</p>}
                    {stats.map((s) => <p key={s.icon}>{s.icon}={s.count}</p>)}
                  </div>
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {weekdays.map((w) => <div key={w} className="text-center text-xs text-gray-500">{w}</div>)}
                  {Array.from({ length: offset }, (_, i) => <div key={`empty-${i}`} />)}
                  {days.map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelected(key)}
                      className={`relative h-14 rounded-lg border ${key === today ? 'border-indigo-600' : 'border-gray-200'}`}
                    >
                      {written.has(key) && <span className="absolute left-0.5 top-0.5 text-xs">🔥</span>}
                      <span className="absolute right-1 top-0.5 text-xs">{Number(key.slice(8))}</span>
                      <span className="absolute inset-x-0 bottom-0.5 flex justify-center text-[10px]">
                        {flags.map((f) => byDate.get(key)?.[f.key] && <span key={f.key}>{f.icon}</span>)}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function DayFlags({ userId, date, status }: { userId: string; date: string; status?: DayStatus }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState('')
  const [shown, setShown] = useOptimistic({
    reflection: status?.reflection ?? false,
    editing: status?.editing ?? false,
    planning: status?.planning ?? false,
  })

  function toggle(key: keyof typeof shown) {
    const next = { ...shown, [key]: !shown[key] }
    startTransition(async () => {
      setShown(next)
      // Rows with everything unchecked are simply kept
      const { error } = await createClient()
        .from('day_status')
        .upsert({ user_id: userId, date, ...next }, { onConflict: 'user_id,date' })
      setError(error?.message ?? '')
      router.refresh()
    })
  }

  return (
    <div className="space-y-2">
      {flags.map(({ key, icon, label }) => (
        <label key={key} className="flex items-center gap-3">
          <input type="checkbox" checked={shown[key]} disabled={pending} onChange={() => toggle(key)} className="h-5 w-5" />
          {icon} {label}
        </label>
      ))}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  )
}