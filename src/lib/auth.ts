const SESSION_KEY = 'dietplus.admin.session'
const TOKEN_KEY = 'dietplus.admin.token'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function isAuthenticated(): boolean {
  const token = getToken()
  if (token) {
    // A stale token must not open the admin shell — honor the JWT expiry.
    try {
      const payload = JSON.parse(atob(token.split('.')[1])) as { exp?: number }
      if (typeof payload.exp === 'number' && payload.exp * 1000 > Date.now()) {
        return true
      }
    } catch {
      // Malformed token — fall through and clear it below.
    }
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(SESSION_KEY)
    return false
  }
  return localStorage.getItem(SESSION_KEY) === 'active'
}

export async function loginAsAdmin(username: string, password: string): Promise<boolean> {
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    })
    if (response.ok) {
      const data = (await response.json()) as { token: string }
      localStorage.setItem(TOKEN_KEY, data.token)
      localStorage.removeItem(SESSION_KEY)
      return true
    }
    return false
  } catch {
    // Server unreachable — fall back to the seeded local account.
    const creds = { username: 'zizi', password: 'dietplus-admin' }
    if (
      username.toLowerCase().trim() === creds.username &&
      password === creds.password
    ) {
      localStorage.setItem(SESSION_KEY, 'active')
      return true
    }
    return false
  }
}

export function logoutAdmin(): void {
  localStorage.removeItem(SESSION_KEY)
  localStorage.removeItem(TOKEN_KEY)
}
