'use client'

import { useState, type SubmitEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Project } from '@/components/ProjectsManager'

export type Session = {
  id: string
  date: string
  words: number
  chars: number
  project_id: string | null
}

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function formatDate(key: string) {
  const [y, m, d] = key.split('-').map(Number)
  return `${d} ${months[m - 1]} ${y}`
}

const inputClass = 'w-full min-w-0 rounded-lg border border-gray-300 px-2 py-2'

export default function EntryList({
  entries,
  projects,
}: {
  entries: Session[]
  projects: Project[]
}) {
  const router = useRouter()
  const [draft, setDraft] = useState<{ id: string; date: string; words: string; chars: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function save(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!draft) return
    const words = Number(draft.words)
    const chars = Number(draft.chars)
    const valid = [words, chars].every((n) => Number.isInteger(n) && n >= 0)

    if (!draft.date || !valid || (words === 0 && chars === 0)) {
      setError('Pick a date and enter words or characters above 0.')
      return
    }

    setBusy(true)
    const { error } = await createClient()
      .from('entries')
      .update({ words, chars, date: draft.date })
      .eq('id', draft.id)
    setBusy(false)

    if (error) return setError(error.message)
    setError('')
    setDraft(null)
    router.refresh()
  }

  async function remove(id: string) {
    if (!window.confirm('Delete this entry?')) return
    setBusy(true)
    const { error } = await createClient().from('entries').delete().eq('id', id)
    setBusy(false)

    if (error) return setError(error.message)
    setError('')
    router.refresh()
  }

  const dates = [...new Set(entries.map((e) => e.date))].sort().reverse()

  return (
    <section className="space-y-4 rounded-2xl bg-white p-4 text-gray-900 shadow">
      <h2 className="font-semibold">Entries (last 90 days)</h2>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {dates.length === 0 && (
        <p className="text-gray-600">No entries yet — log your first day</p>
      )}

      {dates.map((date) => (
        <div key={date}>
          <h3 className="text-sm font-semibold text-gray-500">{formatDate(date)}</h3>
          <ul className="divide-y divide-gray-100">
            {entries
              .filter((e) => e.date === date)
              .map((entry) => (
                <li key={entry.id} className="py-2">
                  {draft?.id === entry.id ? (
                    <form onSubmit={save} className="space-y-2">
                      <input
                        type="date"
                        aria-label="Date"
                        value={draft.date}
                        onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                        className={inputClass}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        {(['words', 'chars'] as const).map((field) => (
                          <label key={field} className="text-sm">
                            {field === 'words' ? 'Words' : 'Characters'}
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={draft[field]}
                              onChange={(e) => setDraft({ ...draft, [field]: e.target.value })}
                              className={inputClass}
                            />
                          </label>
                        ))}
                      </div>
                      <div className="flex gap-4">
                        <button type="submit" disabled={busy} className="font-medium text-indigo-600">
                          Save
                        </button>
                        <button type="button" onClick={() => { setDraft(null); setError('') }} className="text-gray-600">
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="break-words">
                          {projects.find((p) => p.id === entry.project_id)?.name ?? 'No project'}
                        </p>
                        <p className="text-sm text-gray-600">
                          {entry.words} words · {entry.chars} characters
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            id: entry.id,
                            date: entry.date,
                            words: String(entry.words),
                            chars: String(entry.chars),
                          })
                        }
                        className="text-sm text-indigo-600"
                      >
                        Edit
                      </button>
                      <button type="button" disabled={busy} onClick={() => remove(entry.id)} className="text-sm text-red-600">
                        Delete
                      </button>
                    </div>
                  )}
                </li>
              ))}
          </ul>
        </div>
      ))}
    </section>
  )
}