const base = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')

export async function api(path, method = 'GET', payload, signal) {
  const multipart = payload instanceof FormData
  const headers = { 'X-ICTAK-Request': 'portal' }
  if (payload && !multipart) headers['Content-Type'] = 'application/json'
  const timeout = AbortSignal.timeout(multipart ? 90000 : 20000)
  let response
  try {
    response = await fetch(base + path, {
      method,
      headers,
      credentials: 'include',
      cache: 'no-store',
      body: multipart ? payload : JSON.stringify(payload),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new Error('Cannot reach the portal. Check your connection and try again.')
  }
  const json = response.headers.get('content-type')?.includes('application/json')
  const result = json ? await response.json() : null
  if (response.status === 401 && !['/auth/login', '/auth/me'].includes(path)) {
    window.dispatchEvent(new Event('session-expired'))
  }
  if (!response.ok || (!json && response.status === 200)) {
    const message =
      response.status === 413
        ? 'File exceeds the server upload limit.'
        : 'Portal unavailable. Please try again.'
    throw Object.assign(new Error(result?.message || message), { status: response.status })
  }
  return result
}

export const download = (path) => base + path
