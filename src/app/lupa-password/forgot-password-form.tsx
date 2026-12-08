'use client'

import { useActionState, useState } from 'react'
import { TurnstileWidget } from '@/components/turnstile-widget'
import { forgotPasswordAction, type AuthActionState } from '@/app/auth/actions'

const initialState: AuthActionState = {}

export function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState(forgotPasswordAction, initialState)
  const [turnstileToken, setTurnstileToken] = useState('')
  const [attempt, setAttempt] = useState(0)

  // Token Turnstile hanya dipakai sekali; widget dimuat ulang setiap upaya kirim
  function handleFormAction(formData: FormData) {
    formAction(formData)
    setAttempt((n) => n + 1)
  }

  return (
    <form action={handleFormAction} className="mt-6 space-y-4">
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-gray-700">
          Email Terdaftar
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="nama@contoh.com"
          className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 shadow-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
        />
      </div>

      <TurnstileWidget key={attempt} onTokenChange={setTurnstileToken} />
      <input type="hidden" name="turnstile_token" value={turnstileToken} />

      {state.error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
        >
          {state.error}
        </div>
      )}

      {state.success && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800"
        >
          {state.success}
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? 'Mengirim...' : 'Kirim Tautan Atur Ulang'}
      </button>
    </form>
  )
}
