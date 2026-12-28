'use client'

import { useState, type SubmitEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useToday } from '@/lib/tracker'
import type { Project } from '@/components/ProjectsManager'

const inputClass =
  'w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-3 text-base text-gray-900'
const labelClass = 'block text-sm font-medium text-gray-700'

export default function TrackerForm({
  userId,
  projects,
}: {
  userId: string
  projects: Project[]
}) {
  const router = useRouter()
  const today = useToday()
  const [pickedDate, setPickedDate] = useState('')
  const [projectId, setProjectId] = useState('')
  const [words, setWords] = useState('')
  const [chars, setChars] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState({ text: '', ok: true })
  const date = pickedDate || today
  // Falls back to "No project" if the chosen project was deleted
  const selected = projects.some((p) => p.id === projectId) ? projectId : ''

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const w = Number(words)
    const c = Number(chars)
    const valid = [w, c].every((n) => Number.isInteger(n) && n >= 0)

    if (!date || !valid || (w === 0 && c === 0)) {
      setMessage({ text: 'Pick a date and enter words or characters above 0.', ok: false })
      return
    }

    setSaving(true)
    setMessage({ text: '', ok: true })

    const { error } = await createClient()
      .from('entries')
      .insert({ user_id: userId, date, words: w, chars: c, project_id: selected || null })

    setSaving(false)

    if (error) {
      setMessage({ text: error.message, ok: false })
      return
    }

    setPickedDate(date)
    setWords('')
    setChars('')
    setMessage({ text: 'Saved!', ok: true })
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-2xl bg-white p-4 shadow">
      <label className={labelClass}>
        Date
        <input type="date" required value={date} onChange={(e) => setPickedDate(e.target.value)} className={inputClass} />
      </label>

      <label className={labelClass}>
        Project
        <select value={selected} onChange={(e) => setProjectId(e.target.value)} className={inputClass}>
          <option value="">No project</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className={labelClass}>
          Words
          <input type="number" inputMode="numeric" min="0" step="1" value={words} onChange={(e) => setWords(e.target.value)} className={inputClass} />
        </label>
        <label className={labelClass}>
          Characters
          <input type="number" inputMode="numeric" min="0" step="1" value={chars} onChange={(e) => setChars(e.target.value)} className={inputClass} />
        </label>
      </div>

      {message.text && (
        <p role="status" className={`text-sm ${message.ok ? 'text-green-700' : 'text-red-600'}`}>
          {message.text}
        </p>
      )}

      <button type="submit" disabled={saving} className="w-full rounded-lg bg-indigo-600 py-3 font-semibold text-white disabled:opacity-50">
        {saving ? 'Saving...' : 'Save'}
      </button>
    </form>
  )
}