import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import TrackerForm from '@/components/TrackerForm'
import TrackerChart from '@/components/TrackerChart'
import LogoutButton from '@/components/LogoutButton'
import ProjectsManager from '@/components/ProjectsManager'
import EntryList from '@/components/EntryList'

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-6">
      <div className="mx-auto max-w-xl space-y-4">
        <Suspense fallback={<p className="text-gray-600">Loading...</p>}>
          <DashboardContent />
        </Suspense>
      </div>
    </main>
  )
}

async function DashboardContent() {
  await connection()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  return (
    <>
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">
          Писака <span className="text-xs font-normal text-gray-400">v0.1.0</span>
        </h1>
        <LogoutButton />
      </header>
      <Suspense fallback={<p className="text-gray-600">Loading your data...</p>}>
        <TrackerData userId={user.id} />
      </Suspense>
    </>
  )
}

async function TrackerData({ userId }: { userId: string }) {
  // Safe here: connection() above means this runs only on a real visit
  const since = new Date()
  since.setDate(since.getDate() - 91)

  const supabase = await createClient()
  const [entries, projects] = await Promise.all([
    supabase
      .from('entries')
      .select('id, date, words, chars, project_id')
      .eq('user_id', userId)
      .gte('date', since.toISOString().slice(0, 10))
      .order('date', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase.from('projects').select('id, name, status').eq('user_id', userId).order('created_at'),
  ])

  const error = entries.error ?? projects.error
  if (error) {
    return <p className="text-red-600">Could not load data: {error.message}</p>
  }

  return (
    <>
      <TrackerForm userId={userId} projects={projects.data ?? []} />
      <TrackerChart entries={entries.data ?? []} />
      <ProjectsManager userId={userId} projects={projects.data ?? []} />
      <EntryList entries={entries.data ?? []} projects={projects.data ?? []} />
    </>
  )
}