'use client'

import { useState, type SubmitEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useToday } from '@/lib/tracker'

const inputClass =
  'w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-3 text-base text-gray-900'

export default function TrackerForm({ userId }: { userId: string }) {
  const router = useRouter()
  const today = useToday()
  const [pickedDate, setPickedDate] = useState('')
  const [words, setWords] = useState('')
  const [chars, setChars] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState({ text: '', ok: true })
  const date = pickedDate || today

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const w = Number(words)
    const c = Number(chars)
    const valid = [w, c].every((n) => Number.isInteger(n) && n >= 0)

    if (!date || !valid || (w === 0 && c === 0)) {
      setMessage({
        text: 'Pick a date and enter words or characters above 0.',
        ok: false,
      })
      return
    }

    setSaving(true)
    setMessage({ text: '', ok: true })

    const { error } = await createClient()
      .from('entries')
      .insert({ user_id: userId, date, words: w, chars: c })

    setSaving(false)

    if (error) {
      setMessage({ text: error.message, ok: false })
      return
    }

    setPickedDate(date)
    setWords('')
    setChars('')
    setMessage({ text: 'Saved!', ok: true })
    router.refresh()
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-2xl bg-white p-4 shadow"
    >
      <label className="block text-sm font-medium text-gray-700">
        Date
        <input
          type="date"
          required
          value={date}
          onChange={(e) => setPickedDate(e.target.value)}
          className={inputClass}
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-medium text-gray-700">
          Words
          <input
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            value={words}
            onChange={(e) => setWords(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-medium text-gray-700">
          Characters
          <input
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            value={chars}
            onChange={(e) => setChars(e.target.value)}
            className={inputClass}
          />
        </label>
      </div>

      {message.text && (
        <p
          role="status"
          className={`text-sm ${message.ok ? 'text-green-700' : 'text-red-600'}`}
        >
          {message.text}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="w-full rounded-lg bg-indigo-600 py-3 font-semibold text-white disabled:opacity-50"
      >
        {saving ? 'Saving...' : 'Save'}
      </button>
    </form>
  )
}