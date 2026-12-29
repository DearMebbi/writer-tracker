'use client'

import { useState, type SubmitEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export type Profile = {
  username: string | null
  display_name: string | null
  real_name: string | null
  tg: string | null
  vk: string | null
  yt: string | null
  boosty: string | null
  avatar_emoji: string | null
}

const fields: { key: keyof Profile; label: string; placeholder?: string }[] = [
  { key: 'display_name', label: 'Псевдоним (виден на трекере)' },
  { key: 'real_name', label: 'Реальное имя (для писем, не публикуется)' },
  { key: 'username', label: 'Username (уникальный)' },
  { key: 'avatar_emoji', label: 'Эмодзи-аватар', placeholder: '🙂' },
  { key: 'tg', label: 'Telegram', placeholder: 'https://t.me/...' },
  { key: 'vk', label: 'ВКонтакте', placeholder: 'https://vk.com/...' },
  { key: 'yt', label: 'YouTube', placeholder: 'https://youtube.com/...' },
  { key: 'boosty', label: 'Boosty', placeholder: 'https://boosty.to/...' },
]

export default function ProfileForm({ userId, profile }: { userId: string; profile: Profile }) {
  const router = useRouter()
  const [form, setForm] = useState(
    () => Object.fromEntries(fields.map(({ key }) => [key, profile[key] ?? ''])) as Record<keyof Profile, string>
  )
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState({ text: '', ok: true })

  const fail = (text: string) => setMessage({ text, ok: false })

  async function save(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    // Empty fields are stored as "no value"
    const values = Object.fromEntries(fields.map(({ key }) => [key, form[key].trim() || null]))

    if (!values.display_name) return fail('Введите псевдоним.')
    if (!values.username) return fail('Введите username.')
    const emojiCount = [...new Intl.Segmenter().segment(values.avatar_emoji ?? '')].length
    if (emojiCount > 1) return fail('Нужен только один эмодзи.')

    setSaving(true)
    setMessage({ text: '', ok: true })
    const { error } = await createClient()
      .from('profiles')
      .update(values)
      .eq('id', userId)
      .select('id')
      .single()
    setSaving(false)

    if (error) {
      return fail(error.code === '23505' ? 'Этот username уже занят.' : error.message)
    }
    setMessage({ text: 'Сохранено!', ok: true })
    router.refresh()
  }

  return (
    <form onSubmit={save} className="space-y-4 rounded-2xl bg-white p-4 shadow">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gray-100 text-4xl">
        {form.avatar_emoji.trim() || '🙂'}
      </div>
      {fields.map(({ key, label, placeholder }) => (
        <label key={key} className="block text-sm font-medium text-gray-700">
          {label}
          <input
            value={form[key]}
            placeholder={placeholder}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base text-gray-900"
          />
        </label>
      ))}
      {message.text && (
        <p role="status" className={`text-sm ${message.ok ? 'text-green-700' : 'text-red-600'}`}>{message.text}</p>
      )}
      <button type="submit" disabled={saving} className="w-full rounded-lg bg-indigo-600 py-3 font-semibold text-white disabled:opacity-50">
        {saving ? 'Сохраняю...' : 'Сохранить'}
      </button>
    </form>
  )
}