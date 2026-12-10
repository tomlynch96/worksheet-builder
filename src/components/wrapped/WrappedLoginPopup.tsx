import { useState } from 'react'
import { useWrappedStats } from '../../hooks/useWrappedStats'
import { WrappedStory } from './WrappedStory'

// Shows Wrapped once per browser session, the first time the teacher lands on Home.
const SEEN_KEY = 'wrapped_popup_seen'

export function WrappedLoginPopup({ profileId, name }: { profileId: string; name: string }) {
  const [open, setOpen] = useState(() => !sessionStorage.getItem(SEEN_KEY))
  const { stats } = useWrappedStats(open ? profileId : null)

  if (!open || !stats) return null

  function close() {
    sessionStorage.setItem(SEEN_KEY, '1')
    setOpen(false)
  }

  return <WrappedStory stats={stats} name={name} onClose={close} />
}
