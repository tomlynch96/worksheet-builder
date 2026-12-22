import type { SchemeTopic } from '../types/scheme'
import { TOTAL_WEEKS } from './schoolYear'

type Span = Pick<SchemeTopic, 'id' | 'week_start' | 'week_end'>

/** Highlighter tints for topics. Not purple: that is kept for things you can click. */
const TINTS = ['#f7df8e', '#c5dfb8', '#bcd9ea', '#f4c6b0', '#d9d2bd', '#b9ded6']

export function sortTopics<T extends Span>(topics: T[]): T[] {
  return [...topics].sort((a, b) => a.week_start - b.week_start || a.week_end - b.week_end || a.id.localeCompare(b.id))
}

/** Colours follow the order of the year, so neighbours always differ. */
export function topicTints(topics: Span[]): Map<string, string> {
  return new Map(sortTopics(topics).map((t, i) => [t.id, TINTS[i % TINTS.length]]))
}

/** Which row of the strip each topic sits on, so topics taught at the same time don't cover each other. */
export function topicLanes(topics: Span[]): Map<string, number> {
  const lanes = new Map<string, number>()
  const laneEnds: number[] = []
  for (const t of sortTopics(topics)) {
    let lane = laneEnds.findIndex(end => end < t.week_start)
    if (lane === -1) lane = laneEnds.length
    laneEnds[lane] = t.week_end
    lanes.set(t.id, lane)
  }
  return lanes
}

/** Runs of weeks with no topic in them. */
export function emptyWeeks(topics: Span[]): { start: number; end: number }[] {
  const gaps: { start: number; end: number }[] = []
  let next = 1
  for (const t of sortTopics(topics)) {
    if (t.week_start > next) gaps.push({ start: next, end: t.week_start - 1 })
    next = Math.max(next, t.week_end + 1)
  }
  if (next <= TOTAL_WEEKS) gaps.push({ start: next, end: TOTAL_WEEKS })
  return gaps
}

/** Labels are saved with the ref in front ("T2 Motion and forces"), or without it when Claude adds the topic. */
export function topicName(topic: Pick<SchemeTopic, 'topic_ref' | 'topic_label'>): string {
  const { topic_ref: ref, topic_label: label } = topic
  if (!label) return ref ?? 'Untitled topic'
  return ref && label.startsWith(`${ref} `) ? label.slice(ref.length + 1) : label
}

export function weekRange(start: number, end: number): string {
  return start === end ? `Week ${start}` : `Weeks ${start} to ${end}`
}

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
