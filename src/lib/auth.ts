const TOKEN_KEY = 'dietplus.admin.token'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function isAuthenticated(): boolean {
  const token = getToken()
  if (token) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1])) as { exp?: number }
      if (typeof payload.exp === 'number' && payload.exp * 1000 > Date.now()) {
        return true
      }
    } catch {
      // Malformed token
    }
    localStorage.removeItem(TOKEN_KEY)
    return false
  }
  return false
}

export async function loginAsAdmin(code: string): Promise<boolean> {
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    })
    if (response.ok) {
      const data = (await response.json()) as { token: string }
      localStorage.setItem(TOKEN_KEY, data.token)
      return true
    }
    return false
  } catch {
    return false
  }
}

export function logoutAdmin(): void {
  localStorage.removeItem(TOKEN_KEY)
}

export interface RegenerateResult {
  uri: string
  secret: string
  qrDataUrl: string
}

export async function regenerate2FA(code: string): Promise<RegenerateResult | null> {
  try {
    const token = getToken()
    if (!token) return null
    const response = await fetch('/api/auth/2fa/regenerate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ code }),
    })
    if (response.ok) {
      return (await response.json()) as RegenerateResult
    }
    return null
  } catch {
    return null
  }
}

export async function confirmRegenerate2FA(code: string): Promise<boolean> {
  try {
    const token = getToken()
    if (!token) return false
    const response = await fetch('/api/auth/2fa/regenerate/confirm', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ code }),
    })
    return response.ok
  } catch {
    return false
  }
}

export async function disable2FA(code: string): Promise<boolean> {
  try {
    const token = getToken()
    if (!token) return false
    const response = await fetch('/api/auth/2fa/disable', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ code }),
    })
    return response.ok
  } catch {
    return false
  }
}
