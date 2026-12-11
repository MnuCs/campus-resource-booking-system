const API_BASE_URL = import.meta.env.VITE_API_BASE_URL

if (!API_BASE_URL) {
  throw new Error('VITE_API_BASE_URL is not configured.')
}

export async function apiRequest(endpoint, options = {}, token = null) {
  const {
    body,
    headers = {},
    ...fetchOptions
  } = options

  const isFormData = body instanceof FormData

  const requestHeaders = {
    Accept: 'application/json',
    ...headers,
  }

  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`
  }

  if (body !== undefined && !isFormData) {
    requestHeaders['Content-Type'] = 'application/json'
  }

  const normalizedEndpoint = endpoint.startsWith('/')
    ? endpoint
    : `/${endpoint}`

  const response = await fetch(
    `${API_BASE_URL.replace(/\/+$/, '')}${normalizedEndpoint}`,
    {
      ...fetchOptions,
      headers: requestHeaders,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? body
            : JSON.stringify(body),
    },
  )

  const contentType = response.headers.get('content-type') || ''

  let data = null

  if (response.status !== 204) {
    if (contentType.includes('application/json')) {
      data = await response.json()
    } else {
      const text = await response.text()
      data = text ? { message: text } : null
    }
  }

  if (!response.ok) {
    const error = new Error(
      data?.message || `Request failed with status ${response.status}`,
    )

    error.status = response.status
    error.data = data

    throw error
  }

  return data
}
