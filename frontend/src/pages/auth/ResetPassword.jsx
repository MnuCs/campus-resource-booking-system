
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { resetPassword } from '../../services/authService'
import AuthLayout from '../../layouts/AuthLayout'
import PasswordInput from '../../components/common/PasswordInput'

function ResetPassword() {
  const { token } = useParams()
  const navigate = useNavigate()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)

    try {
      await resetPassword(token, password)

      navigate('/login', {
        replace: true,
        state: {
          message: 'Your password has been reset. Please sign in.',
        },
      })
    } catch (err) {
      setError(
        err.message || 'Unable to reset your password. The link may have expired.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose a new password for your university account."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <PasswordInput
          id="password"
          label="New password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          minLength={8}
          maxLength={72}
        />

        <PasswordInput
          id="confirmPassword"
          label="Confirm new password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          minLength={8}
          maxLength={72}
        />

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
          disabled={submitting || !token}
          className="w-full rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Resetting password...' : 'Reset password'}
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

export default ResetPassword
