import { useCallback, useEffect, useState } from 'react'
import { supabase, isConfigured } from '../lib/supabase'

/** Whether this teacher is on a product's waitlist, and a way to join. */
export function useWaitlist(product: string, profileId: string | null) {
  const [joined, setJoined] = useState(false)
  const [checked, setChecked] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!profileId || !isConfigured) return
    let cancelled = false
    supabase.from('waitlist').select('id').eq('product', product).eq('profile_id', profileId).maybeSingle()
      .then(({ data }) => { if (!cancelled) { setJoined(Boolean(data)); setChecked(true) } })
    return () => { cancelled = true }
  }, [product, profileId])

  const join = useCallback(async () => {
    if (!profileId) return
    setSaving(true); setError(null)
    const { data: { session } } = await supabase.auth.getSession()
    const { error: err } = await supabase.from('waitlist')
      .insert({ product, profile_id: profileId, email: session?.user.email ?? null })
    setSaving(false)
    // 23505: already on the list (joined in another tab)
    if (err && err.code !== '23505') { setError('Could not join the waitlist. Please try again.'); return }
    setJoined(true)
  }, [product, profileId])

  const loading = Boolean(profileId && isConfigured) && !checked
  return { joined, loading, saving, error, join }
}
