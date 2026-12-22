/** The site's pastel colours. All are light enough for ink text on top. */
const PASTEL = {
  yellow: '#f7df8e',
  green: '#c5dfb8',
  blue: '#bcd9ea',
  peach: '#f4c6b0',
  sand: '#d9d2bd',
  aqua: '#b9ded6',
}

/** Topics in a scheme take these in turn. */
export const TOPIC_TINTS = [PASTEL.yellow, PASTEL.green, PASTEL.blue, PASTEL.peach, PASTEL.sand, PASTEL.aqua]

/** The subject sets the colour and the key stage sets the shade: the older the students, the deeper it is. */
const COURSE_TINTS: Record<string, { ks3: string; ks4: string; ks5: string }> = {
  physics: { ks3: '#e6f0f7', ks4: '#cfe4f0', ks5: '#93c0dc' },
  chemistry: { ks3: '#fcebe1', ks4: '#f8d8c7', ks5: '#eda985' },
  biology: { ks3: '#e8f3e1', ks4: '#d0e6c4', ks5: '#9fcb8b' },
  science: { ks3: '#f9e9b2', ks4: '#f7df8e', ks5: '#e8c653' },
}

/** The colour for a course, from its qualification id, such as "gcse-physics". A sheet with no course is sand. */
export function courseTint(qualId: string | null | undefined): string {
  const id = qualId ?? ''
  const subject = Object.keys(COURSE_TINTS).find(s => id.includes(s))
  if (!subject) return PASTEL.sand
  const stage = /^(alevel|ib)-/.test(id) ? 'ks5' : id.startsWith('gcse-') ? 'ks4' : 'ks3'
  return COURSE_TINTS[subject][stage]
}
