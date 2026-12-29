'use client'

import { useState, type SubmitEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { STATUS_LABELS } from '@/components/ProjectSettings'

export type Project = { id: string; name: string; status?: string }

export default function ProjectsManager({ userId, projects }: { userId: string; projects: Project[] }) {
  const router = useRouter()
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function addProject(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    const { error } = await createClient().from('projects').insert({ user_id: userId, name: name.trim() })
    setBusy(false)
    if (error) return setError(error.message)
    setError('')
    setName('')
    setAdding(false)
    router.refresh()
  }

  async function remove(project: Project) {
    if (!window.confirm(`Delete "${project.name}"? Its entries are kept as "No project".`)) return
    setBusy(true)
    const { error } = await createClient().from('projects').delete().eq('id', project.id)
    setBusy(false)
    if (error) return setError(error.message)
    setError('')
    router.refresh()
  }

  return (
    <section className="space-y-3 rounded-2xl bg-white p-4 text-gray-900 shadow">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Projects</h2>
        <button type="button" onClick={() => setAdding(!adding)} className="text-sm font-medium text-indigo-600">
          {adding ? 'Cancel' : 'New project'}
        </button>
      </div>

      {adding && (
        <form onSubmit={addProject} className="flex gap-2">
          <input autoFocus aria-label="Project name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Book title" className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2" />
          <button type="submit" disabled={busy} className="rounded-lg bg-indigo-600 px-4 py-2 text-white disabled:opacity-50">Add</button>
        </form>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <ul className="divide-y divide-gray-100">
        {projects.map((p) => (
          <li key={p.id} className="flex items-center gap-3 py-2">
            <div className="min-w-0 flex-1">
              <Link href={`/projects/${p.id}`} className="mr-2 break-words text-indigo-600 underline">{p.name}</Link>
              <span className="whitespace-nowrap rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-700">
                {STATUS_LABELS[p.status ?? 'in_progress']?.toLowerCase()}
              </span>
            </div>
            <button type="button" disabled={busy} onClick={() => remove(p)} className="text-sm text-red-600">Delete</button>
          </li>
        ))}
      </ul>
    </section>
  )
}