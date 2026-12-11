
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { useAuth } from '../../context/useAuth'
import AuthLayout from '../../layouts/AuthLayout'
import AuthFormField from '../../components/common/AuthFormField'
import PasswordInput from '../../components/common/PasswordInput'

function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const successMessage = location.state?.message
  const redirectTo = location.state?.from?.pathname || '/dashboard'
  const { login } = useAuth()

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()

    setError('')
    setSubmitting(true)

    try {
      await login({
        email: identifier.trim(),
        password,
      })

      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(
        err.message || 'Unable to sign in. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to access university resources and manage your bookings."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <AuthFormField
          id="identifier"
          label="University email or username"
          value={identifier}
          onChange={(event) => setIdentifier(event.target.value)}
          placeholder="Enter your email or username"
          autoComplete="username"
        />

        <PasswordInput
          id="password"
          label="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          minLength={8}
          maxLength={72}
        />

        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-sm font-medium text-blue-700 hover:text-blue-900"
          >
            Forgot password?
          </Link>
        </div>

        {successMessage && (
<p
    role="status"
    className="rounded-lg bg-green-50 p-3 text-sm text-green-700"
  >
    {successMessage}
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
          {submitting ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <div className="mt-6 border-t border-slate-100 pt-6 text-center">
        <p className="text-sm text-slate-600">
          Don't have an account?{' '}
          <Link
            to="/register"
            className="font-semibold text-blue-700 hover:text-blue-900"
          >
            Create account
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}

export default Login
