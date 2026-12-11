
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { registerUser } from '../../services/authService'
import AuthLayout from '../../layouts/AuthLayout'
import AuthFormField from '../../components/common/AuthFormField'
import PasswordInput from '../../components/common/PasswordInput'

const initialForm = {
  username: '',
  email: '',
  f_name: '',
  m_name: '',
  l_name: '',
  school: '',
  dept: '',
  password: '',
  confirmPassword: '',
}

function Register() {
  const navigate = useNavigate()

  const [form, setForm] = useState(initialForm)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target

    setForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)

    try {
      const registrationData ={
        username: form.username,
        email: form.email,
        f_name: form.f_name,
        m_name: form.m_name,
        l_name: form.l_name,
        school: form.school,
        dept: form.dept,
        password: form.password
      }

      await registerUser({
        ...registrationData,
        username: registrationData.username.trim(),
        email: registrationData.email.trim().toLowerCase(),
        f_name: registrationData.f_name.trim(),
        m_name: registrationData.m_name.trim() || null,
        l_name: registrationData.l_name.trim(),
        school: registrationData.school.trim(),
        dept: registrationData.dept.trim(),
      })

      navigate('/login', {
        replace: true,
        state: {
          message: 'Account created successfully. You can now sign in.',
        },
      })
    } catch (err) {
      setError(
        err.message || 'Unable to create your account. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Register using your official university details."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <AuthFormField
          id="username"
          label="Username"
          value={form.username}
          onChange={handleChange}
          placeholder="Choose a username"
          autoComplete="username"
          maxLength={20}
        />

        <AuthFormField
          id="email"
          label="University email"
          type="email"
          value={form.email}
          onChange={handleChange}
          placeholder="you@students.mnu.ac.ke"
          autoComplete="email"
          maxLength={40}
        />

        <div className="grid grid-cols-2 gap-4">
          <AuthFormField
            id="f_name"
            label="First name"
            value={form.f_name}
            onChange={handleChange}
            placeholder="First name"
            autoComplete="given-name"
            maxLength={15}
          />

          <AuthFormField
            id="l_name"
            label="Last name"
            value={form.l_name}
            onChange={handleChange}
            placeholder="Last name"
            autoComplete="family-name"
            maxLength={15}
          />
        </div>

        <AuthFormField
          id="m_name"
          label="Middle name (optional)"
          value={form.m_name}
          onChange={handleChange}
          placeholder="Middle name"
          required={false}
          maxLength={15}
        />

        <div className="grid grid-cols-2 gap-4">
          <AuthFormField
            id="school"
            label="School code"
            value={form.school}
            onChange={handleChange}
            placeholder="School"
            maxLength={4}
          />

          <AuthFormField
            id="dept"
            label="Department code"
            value={form.dept}
            onChange={handleChange}
            placeholder="Department"
            maxLength={4}
          />
        </div>

        <PasswordInput
          id="password"
          label="Password"
          value={form.password}
          onChange={handleChange}
          minLength={8}
          maxLength={72}
        />

        <PasswordInput
          id="confirmPassword"
          label="Confirm password"
          value={form.confirmPassword}
          onChange={handleChange}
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
          disabled={submitting}
          className="w-full rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <div className="mt-6 border-t border-slate-100 pt-6 text-center">
        <p className="text-sm text-slate-600">
          Already registered?{' '}
          <Link
            to="/login"
            className="font-semibold text-blue-700 hover:text-blue-900"
          >
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}

export default Register
