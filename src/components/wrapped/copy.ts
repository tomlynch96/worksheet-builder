export const SECRET_COPY = {
  vault: { title: 'You keep your secrets', tag: 'The Vault' },
  selective: { title: 'You share, selectively', tag: 'The Curator' },
  open_book: { title: 'You’re an open book', tag: 'The Giver' },
} as const

export const AI_COPY = {
  none: { title: 'You don’t need AI at all', tag: 'Fully Handmade' },
  trusting: { title: 'You trust AI. A lot.', tag: 'The Believer' },
  verify: { title: 'Trust, but verify', tag: 'The Sceptic' },
  red_pen: { title: 'AI drafts. You decide.', tag: 'The Red Pen' },
} as const
