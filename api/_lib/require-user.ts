import type { VercelRequest, VercelResponse } from '@vercel/node'

/**
 * True when the request carries a valid site login. Otherwise sends the error response
 * itself and returns false, so routes that spend the Anthropic key can stop there.
 */
export async function requireUser(req: VercelRequest, res: VercelResponse): Promise<boolean> {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY
  if (!url || !key) {
    res.status(503).json({ error: 'Login checking is not configured: set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel.' })
    return false
  }
  const token = /^Bearer (.+)$/.exec(String(req.headers.authorization ?? ''))?.[1]
  if (token) {
    try {
      const user = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, Authorization: `Bearer ${token}` } })
      if (user.ok) return true
      if (user.status >= 500) {
        res.status(503).json({ error: 'Could not check your login just now. Please try again.' })
        return false
      }
    } catch {
      res.status(503).json({ error: 'Could not check your login just now. Please try again.' })
      return false
    }
  }
  res.status(401).json({ error: 'Please log in and try again.' })
  return false
}
