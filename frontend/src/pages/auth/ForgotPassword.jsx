
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { requestPasswordReset } from '../../services/authService'
import AuthLayout from '../../layouts/AuthLayout'
import AuthFormField from '../../components/common/AuthFormField'

function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setSubmitting(true)

    try {
      const response = await requestPasswordReset(email.trim().toLowerCase())

      setMessage(
        response?.message ||
        'If an account exists for that email, password reset instructions will be sent.',
      )
    } catch (err) {
      setError(
        err.message || 'Unable to process your request. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your university email to request password reset instructions."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <AuthFormField
          id="email"
          label="University email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@students.mnu.ac.ke"
          autoComplete="email"
        />

        {message && (
          <p
            role="status"
            className="rounded-lg bg-green-50 p-3 text-sm text-green-700"
          >
            {message}
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Sending request...' : 'Request reset link'}
        </button>
      </form>

      <div className="mt-6 text-center">
        <Link
          to="/login"
          className="text-sm font-semibold text-blue-700 hover:text-blue-900"
        >
          Back to sign in
        </Link>
      </div>
    </AuthLayout>
  )
}

export default ForgotPassword
