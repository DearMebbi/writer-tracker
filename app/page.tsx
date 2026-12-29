import { Suspense } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import SponsorLine from '@/components/SponsorLine'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// Replace these two addresses with your real links
const TELEGRAM_URL = 'https://t.me/ya_pisaka'
const VK_URL = 'https://vk.com/ya_pisaka'

const features = [
  'Слова и символы за каждый день',
  'Графики за 7, 14 и 30 дней',
  'Авторские стрики',
  'Несколько проектов (книг)',
  'Редактирование и удаление записей',
]

const buttonClass =
  'inline-block rounded-lg bg-indigo-600 px-8 py-3 font-semibold text-white hover:bg-indigo-700'

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center gap-8 px-4 py-10 md:flex-row md:justify-between">
        <Image
          src="/mascot-large.png"
          alt="Маскот Писаки"
          width={320}
          height={320}
          preload
          className="h-auto w-56 max-w-full md:order-2 md:w-80"
        />

        <div className="max-w-md text-center md:text-left">
          <h1 className="text-4xl font-bold sm:text-5xl">✒️ Писака</h1>
          <SponsorLine />
          <p className="mt-3 text-lg text-gray-600">
            Трекер для писателей
          </p>
          <ul className="mt-6 inline-block space-y-2 text-left">
            {features.map((feature) => (
              <li key={feature} className="flex gap-2">
                <span className="text-indigo-600">✓</span>
                {feature}
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <Suspense fallback={<Link href="/login" className={buttonClass}>Войти</Link>}>
              <StartButton />
            </Suspense>
          </div>
        </div>
      </main>

      <footer className="flex flex-wrap items-center justify-center gap-4 border-t border-gray-200 px-4 py-6 text-sm text-gray-600">
        <Image
          src="/mascot-small.png"
          alt="Маскот Писаки"
          width={80}
          height={80}
          className="h-auto w-16"
        />
        <a href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer" className="underline">
          Telegram
        </a>
        <a href={VK_URL} target="_blank" rel="noopener noreferrer" className="underline">
          ВКонтакте
        </a>
        <span className="text-gray-400">v0.1.0</span>
      </footer>
    </div>
  )
}

async function StartButton() {
  await connection()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return (
    <Link href={user ? '/dashboard' : '/login'} className={buttonClass}>
      {user ? 'Открыть трекер' : 'Войти'}
    </Link>
  )
}