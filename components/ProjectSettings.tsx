'use client'

import { useState, type SubmitEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export const STATUS_LABELS: Record<string, string> = {
  in_progress: 'В процессе',
  finished: 'Закончен',
  frozen: 'Заморожен',
}

export type ProjectDetails = {
  id: string
  name: string
  description: string | null
  url: string | null
  status: string
  goal_words: number | null
  goal_chars: number | null
  initial_words: number
  initial_chars: number
}

const inputClass = 'mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base text-gray-900'
const labelClass = 'block text-sm font-medium text-gray-700'

const numberFields = [
  { key: 'goal_words', label: 'Цель: слова' },
  { key: 'goal_chars', label: 'Цель: символы' },
  { key: 'initial_words', label: 'Уже написано до трекинга: слова' },
  { key: 'initial_chars', label: 'Уже написано до трекинга: символы' },
] as const

export default function ProjectSettings({ project }: { project: ProjectDetails }) {
  const router = useRouter()
  const [form, setForm] = useState({
    name: project.name,
    description: project.description ?? '',
    url: project.url ?? '',
    status: project.status,
    goal_words: project.goal_words?.toString() ?? '',
    goal_chars: project.goal_chars?.toString() ?? '',
    initial_words: String(project.initial_words),
    initial_chars: String(project.initial_chars),
  })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState({ text: '', ok: true })

  const set = (field: keyof typeof form, value: string) =>
    setForm({ ...form, [field]: value })

  async function save(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const goalWords = form.goal_words === '' ? null : Number(form.goal_words)
    const goalChars = form.goal_chars === '' ? null : Number(form.goal_chars)
    // An empty field counts as 0
    const initialWords = Number(form.initial_words)
    const initialChars = Number(form.initial_chars)
    const numbersValid = [goalWords ?? 0, goalChars ?? 0, initialWords, initialChars].every(
      (n) => Number.isInteger(n) && n >= 0
    )

    if (!form.name.trim() || !numbersValid || !(form.status in STATUS_LABELS)) {
      setMessage({ text: 'Enter a name. Numbers must be whole, 0 or more.', ok: false })
      return
    }

    let url = form.url.trim()
    if (url && !/^https?:\/\//i.test(url)) url = `https://${url}`

    setSaving(true)
    const { error } = await createClient()
      .from('projects')
      .update({
        name: form.name.trim(),
        description: form.description.trim() || null,
        url: url || null,
        status: form.status,
        goal_words: goalWords,
        goal_chars: goalChars,
        initial_words: initialWords,
        initial_chars: initialChars,
      })
      .eq('id', project.id)
    setSaving(false)

    if (error) {
      setMessage({ text: error.message, ok: false })
      return
    }
    setForm({
      ...form,
      url,
      initial_words: String(initialWords),
      initial_chars: String(initialChars),
    })
    setMessage({ text: 'Saved!', ok: true })
    router.refresh()
  }

  return (
    <form onSubmit={save} className="space-y-3 rounded-2xl bg-white p-4 shadow">
      <label className={labelClass}>
        Name
        <input required value={form.name} onChange={(e) => set('name', e.target.value)} className={inputClass} />
      </label>
      <label className={labelClass}>
        Description
        <textarea rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} className={inputClass} />
      </label>
      <label className={labelClass}>
        Link
        <input value={form.url} onChange={(e) => set('url', e.target.value)} placeholder="https://" className={inputClass} />
      </label>
      <label className={labelClass}>
        Status
        <select value={form.status} onChange={(e) => set('status', e.target.value)} className={inputClass}>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 items-end gap-3">
        {numberFields.map(({ key, label }) => (
          <label key={key} className={labelClass}>
            {label}
            <input type="number" min="0" step="1" value={form[key]} onChange={(e) => set(key, e.target.value)} className={inputClass} />
          </label>
        ))}
      </div>
      {message.text && (
        <p role="status" className={`text-sm ${message.ok ? 'text-green-700' : 'text-red-600'}`}>{message.text}</p>
      )}
      <button type="submit" disabled={saving} className="w-full rounded-lg bg-indigo-600 py-3 font-semibold text-white disabled:opacity-50">
        {saving ? 'Saving...' : 'Save'}
      </button>
    </form>
  )
}