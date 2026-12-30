import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import ProfileForm from '@/components/ProfileForm'

export default function ProfilePage() {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-6">
      <div className="mx-auto max-w-xl space-y-4">
        <Link href="/dashboard" className="text-sm text-indigo-600">← Назад к трекеру</Link>
        <h1 className="text-2xl font-bold text-gray-900">Профиль</h1>
        <Suspense fallback={<p className="text-gray-600">Загрузка...</p>}>
          <ProfileContent />
        </Suspense>
      </div>
    </main>
  )
}

async function ProfileContent() {
  await connection()
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('username, display_name, real_name, tg, vk, yt, boosty, avatar_emoji, week_starts_on, flags_keep_streak')
    .eq('id', user.id)
    .single()

  if (error) return <p className="text-red-600">Не удалось загрузить профиль: {error.message}</p>

  return <ProfileForm userId={user.id} profile={profile} />
}