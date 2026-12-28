'use client'

import { useState, type SubmitEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export type Project = { id: string; name: string }

export default function ProjectsManager({
  userId,
  projects,
}: {
  userId: string
  projects: Project[]
}) {
  const router = useRouter()
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function run(action: PromiseLike<{ error: { message: string } | null }>) {
    setBusy(true)
    setError('')
    const { error } = await action
    setBusy(false)
    if (error) {
      setError(error.message)
      return false
    }
    router.refresh()
    return true
  }

  async function addProject(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!name.trim()) return
    const ok = await run(
      createClient()
        .from('projects')
        .insert({ user_id: userId, name: name.trim() })
    )
    if (ok) {
      setName('')
      setAdding(false)
    }
  }

  function rename(project: Project) {
    const next = window.prompt('New name', project.name)?.trim()
    if (!next || next === project.name) return
    run(createClient().from('projects').update({ name: next }).eq('id', project.id))
  }

  function remove(project: Project) {
    const sure = window.confirm(
      `Delete "${project.name}"? Its entries are kept as "No project".`
    )
    if (!sure) return
    run(createClient().from('projects').delete().eq('id', project.id))
  }

  return (
    <section className="space-y-3 rounded-2xl bg-white p-4 text-gray-900 shadow">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Projects</h2>
        <button
          type="button"
          onClick={() => setAdding(!adding)}
          className="text-sm font-medium text-indigo-600"
        >
          {adding ? 'Cancel' : 'New project'}
        </button>
      </div>

      {adding && (
        <form onSubmit={addProject} className="flex gap-2">
          <input
            autoFocus
            aria-label="Project name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Book title"
            className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-white disabled:opacity-50"
          >
            Add
          </button>
        </form>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <ul className="divide-y divide-gray-100">
        {projects.map((p) => (
          <li key={p.id} className="flex items-center gap-3 py-2">
            <span className="min-w-0 flex-1 break-words">{p.name}</span>
            <button type="button" disabled={busy} onClick={() => rename(p)} className="text-sm text-gray-600">
              Rename
            </button>
            <button type="button" disabled={busy} onClick={() => remove(p)} className="text-sm text-red-600">
              Delete
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}