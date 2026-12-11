import { apiRequest } from './api'

/**
 * Register a new university user.
 *
 * Required fields:
 * username, email, f_name, l_name, school, dept, password
 * Optional field: m_name
 */
export function registerUser(userData) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: userData,
  })
}

/**
 * Authenticate using an email address or username.
 */
export function loginUser(credentials) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: credentials,
  })
}

/**
 * Request server-side logout.
 */
export function logoutUser() {
  return apiRequest('/auth/logout', {
    method: 'POST',
  })
}

/**
 * Retrieve the currently authenticated user's profile.
 */
export function getCurrentUser(token) {
  return apiRequest(
    '/auth/me',
    {
      method: 'GET',
    },
    token,
  )
}

/**
 * Request a password-reset email.
 */
export function requestPasswordReset(email) {
  return apiRequest('/auth/forgot-password', {
    method: 'POST',
    body: { email },
  })
}

/**
 * Submit a password reset using the supplied token.
 */
export function resetPassword(token, newPassword) {
  return apiRequest('/auth/reset-password', {
    method: 'POST',
    body: {
      token,
      newPassword,
    },
  })
}
