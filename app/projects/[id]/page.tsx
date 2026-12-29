import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import ProjectSettings from '@/components/ProjectSettings'
import TrackerChart from '@/components/TrackerChart'
import EntryList, { type Session } from '@/components/EntryList'

export default function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-6">
      <div className="mx-auto max-w-xl space-y-4">
        <Link href="/dashboard" className="text-sm text-indigo-600">← Back to dashboard</Link>
        <Suspense fallback={<p className="text-gray-600">Loading...</p>}>
          <ProjectContent params={params} />
        </Suspense>
      </div>
    </main>
  )
}

async function ProjectContent({ params }: { params: Promise<{ id: string }> }) {
  await connection()
  const { id } = await params

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: project } = await supabase
    .from('projects')
    .select('id, name, description, url, status, goal_words, goal_chars, initial_words, initial_chars')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle()
  if (!project) redirect('/dashboard')

  // Load all entries, 1000 at a time (Supabase's usual limit per request)
  const entries: Session[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from('entries')
      .select('id, date, words, chars, project_id')
      .eq('project_id', id)
      .order('date', { ascending: false })
      .order('id')
      .range(from, from + 999)

    if (error) return <p className="text-red-600">Could not load entries: {error.message}</p>
    entries.push(...data)
    if (data.length < 1000) break
  }

  const { data: allProjects } = await supabase
    .from('projects')
    .select('id, name')
    .eq('user_id', user.id)
    .order('created_at')

  // Tracked: only what was logged in the tracker
  const trackedWords = entries.reduce((sum, e) => sum + e.words, 0)
  const trackedChars = entries.reduce((sum, e) => sum + e.chars, 0)
  // Progress: tracked plus what was written before tracking
  const progressWords = trackedWords + project.initial_words
  const progressChars = trackedChars + project.initial_chars
  const authorSheets = (progressChars / 40000).toFixed(2)

  const goals = [
    { unit: 'слов', total: progressWords, goal: project.goal_words },
    { unit: 'символов', total: progressChars, goal: project.goal_chars },
  ]

  return (
    <>
      <h1 className="break-words text-2xl font-bold text-gray-900">{project.name}</h1>
      {project.description && (
        <p className="whitespace-pre-wrap break-words text-gray-700">{project.description}</p>
      )}
      {project.url && /^https?:\/\//i.test(project.url) && (
        <a href={project.url} target="_blank" rel="noopener noreferrer" className="block break-all text-indigo-600 underline">
          {project.url}
        </a>
      )}

      <section className="space-y-3 rounded-2xl bg-white p-4 text-gray-900 shadow">
        <p>В трекере: {trackedWords} слов / {trackedChars} символов</p>
        <p>До трекинга: {project.initial_words} слов / {project.initial_chars} символов</p>
        {goals.map(({ unit, total, goal }) => {
          if (!goal) return null
          const percent = Math.floor((total / goal) * 100)
          return (
            <div key={unit} className="space-y-1">
              <p>Всего для прогресса: {total} {unit}</p>
              <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                <div className="h-full bg-indigo-600" style={{ width: `${Math.min(percent, 100)}%` }} />
              </div>
              <p className="text-sm text-gray-600">{percent}% от цели {goal}</p>
            </div>
          )
        })}
        <p className="font-semibold">
          Авторских листов: {authorSheets}{' '}
          <span className="text-sm font-normal text-gray-600">(включая уже написанное до трекинга)</span>
        </p>
      </section>

      <ProjectSettings key={project.id} project={project} />
      <TrackerChart entries={entries} />
      <EntryList entries={entries} projects={allProjects ?? []} />
    </>
  )
}