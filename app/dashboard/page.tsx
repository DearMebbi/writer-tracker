import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import TrackerForm from '@/components/TrackerForm'
import TrackerChart from '@/components/TrackerChart'
import LogoutButton from '@/components/LogoutButton'

// Nothing here reads cookies or data, so it can be prerendered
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

// Everything that depends on the visitor stays inside <Suspense>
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
        <h1 className="text-xl font-bold text-gray-900">Writer Tracker</h1>
        <LogoutButton />
      </header>
      <TrackerForm userId={user.id} />
      <Suspense fallback={<p className="text-gray-600">Loading chart...</p>}>
        <ChartSection userId={user.id} />
      </Suspense>
    </>
  )
}

async function ChartSection({ userId }: { userId: string }) {
  // Safe here: connection() above means this runs only on a real visit
  const since = new Date()
  since.setDate(since.getDate() - 91) // 90 days plus a time zone margin

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('entries')
    .select('date, words, chars')
    .eq('user_id', userId)
    .gte('date', since.toISOString().slice(0, 10))
    .order('date', { ascending: false })

  if (error) {
    return <p className="text-red-600">Could not load entries: {error.message}</p>
  }

  return <TrackerChart entries={data ?? []} />
}