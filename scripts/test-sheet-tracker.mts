// When does the live camera count a sheet? npx tsx scripts/test-sheet-tracker.mts
import assert from 'node:assert/strict'
import { SheetTracker } from '../src/utils/omr/tracker.ts'
import type { FrameResult } from '../src/utils/omr/reader.ts'

const read = (letters: string, version = 1, check: number[] = []): FrameResult => ({
  kind: 'read',
  read: {
    code: { quizId: 'q', versionNumber: version, format: 2 },
    h: [], answers: [...letters].map((l, i) => ({ value: l === '-' ? '' : l, check: check.includes(i) || l === '-' })),
  },
})
const none: FrameResult = { kind: 'none' }
const covered: FrameResult = { kind: 'partial', code: { quizId: 'q', versionNumber: 1, format: 2 }, hint: 'corners' }

/** Feeds frames 100 ms apart and returns what was marked. */
function run(...steps: [FrameResult, number][]): string[] {
  const t = new SheetTracker(), out: string[] = []
  let now = 0
  for (const [frame, times] of steps) for (let i = 0; i < times; i++) {
    const e = t.push(frame, now += 100)
    if (e.type !== 'none') out.push(`${e.type}:${e.read.answers.map(a => a.value || '-').join('')}`)
  }
  return out
}

assert.deepEqual(run([read('ABCD'), 40]), ['mark:ABCD'], 'one sheet held still is marked once')
assert.deepEqual(run([read('ABCD'), 2]), [], 'a glimpse is not marked')
assert.deepEqual(run([read('ABCD'), 10], [none, 10], [read('BBCD'), 10]), ['mark:ABCD', 'mark:BBCD'], 'next sheet')
assert.deepEqual(run([read('ABCD'), 10], [read('DCBA'), 10]), ['mark:ABCD', 'mark:DCBA'], 'swapped with no gap')
assert.deepEqual(run([read('ABCD'), 10], [read('ABCC'), 5], [read('ABCD'), 10]), ['mark:ABCD'], 'one-answer flicker is ignored')
assert.deepEqual(run([read('ABCD'), 10], [read('ABCC'), 12]), ['mark:ABCD', 'mark:ABCC'], 'one-answer difference that stays is a new sheet')
assert.deepEqual(run([read('ABC-'), 10], [read('ABCD', 1, [3]), 30]), ['mark:ABC-'], 'a faint mark read both ways is one sheet')
assert.deepEqual(run([read('ABCD'), 10], [covered, 30], [read('ABCD'), 10]), ['mark:ABCD'], 'a hand over the sheet')
assert.deepEqual(run([read('ABCD'), 10], [none, 30], [read('ABCD'), 30]), ['mark:ABCD', 'repeat:ABCD'], 'same sheet back again asks once')
assert.deepEqual(run([read('ABCD'), 10], [none, 10], [read('ABCD', 2), 10]), ['mark:ABCD', 'mark:ABCD'], 'same letters, other version')
console.log('ok')
