import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import TrackerForm from '@/components/TrackerForm'
import TrackerChart from '@/components/TrackerChart'
import LogoutButton from '@/components/LogoutButton'
import ProjectsManager from '@/components/ProjectsManager'
import EntryList, { type Session } from '@/components/EntryList'
import SponsorLine from '@/components/SponsorLine'
import StreakCalendar, { type DayStatus } from '@/components/StreakCalendar'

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

// Loads every row, 1000 at a time
async function loadAll<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>
) {
  const rows: T[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999)
    if (error) throw new Error(error.message)
    rows.push(...(data ?? []))
    if (!data || data.length < 1000) return rows
  }
}

async function DashboardContent() {
  await connection()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [profileResult, projectsResult, entries, statuses] = await Promise.all([
    supabase
      .from('profiles')
      .select('username, display_name, avatar_emoji, week_starts_on, flags_keep_streak')
      .eq('id', user.id)
      .maybeSingle(),
    supabase.from('projects').select('id, name, status').eq('user_id', user.id).order('created_at'),
    loadAll<Session>((from, to) =>
      supabase
        .from('entries')
        .select('id, date, words, chars, project_id')
        .eq('user_id', user.id)
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })
        .order('id')
        .range(from, to)
    ),
    loadAll<DayStatus>((from, to) =>
      supabase
        .from('day_status')
        .select('date, reflection, editing, planning')
        .eq('user_id', user.id)
        .order('date')
        .range(from, to)
    ),
  ])

  const profile = profileResult.data
  const projects = projectsResult.data ?? []
  const name = profile?.display_name || profile?.username

  // The chart and entry list still show the last 90 days
  const since = new Date()
  since.setDate(since.getDate() - 91)
  const sinceKey = since.toISOString().slice(0, 10)
  const recent = entries.filter((e) => e.date >= sinceKey)

  const calendar = {
    userId: user.id,
    entries,
    statuses,
    projects,
    weekStart: profile?.week_starts_on ?? 'monday',
    flagsKeepStreak: profile?.flags_keep_streak ?? true,
  }

  return (
    <>
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">
            Писака <span className="text-xs font-normal text-gray-400">v0.1.0</span>
          </h1>
          <SponsorLine />
        </div>
        <div className="flex items-center gap-2">
          <StreakCalendar {...calendar} compact />
          <LogoutButton />
        </div>
      </header>

      <Link href="/profile" className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xl">
          {profile?.avatar_emoji || '🙂'}
        </span>
        <span className="min-w-0 break-words text-gray-900">{name ? `Привет, ${name}` : 'Привет!'}</span>
        <span className="text-sm text-indigo-600">Профиль</span>
      </Link>

      <TrackerForm userId={user.id} projects={projects} />
      <TrackerChart entries={recent} streakSlot={<StreakCalendar {...calendar} />} />
      <ProjectsManager userId={user.id} projects={projects} />
      <EntryList entries={recent} projects={projects} />
    </>
  )
}