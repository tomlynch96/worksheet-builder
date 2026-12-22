import { seededShuffle, seededShuffleUniform } from './shuffle'
import type { MCQuestion, MCQuizVersion } from '../types/mcQuiz'

const LETTERS = ['A', 'B', 'C', 'D']

// The shuffle new quizzes use. Each quiz stores the one it was made with, because
// papers already printed only match the answer key from their original shuffle.
export const CURRENT_SHUFFLE = 2

/** Where the right answer sits in `options`: 0 unless the teacher has corrected the key since. */
export function correctIndex(q: MCQuestion): number {
  return q.correct ?? 0
}

// Short code for the bubble sheet — first 4 hex chars of quiz ID uppercased
function quizShortCode(quizId: string): string {
  return quizId.replace(/-/g, '').slice(0, 4).toUpperCase()
}

export function computeVersions(
  questions: MCQuestion[],
  versionCount: number,
  quizId: string,
  shuffleVersion: number,
): MCQuizVersion[] {
  const shuffle = shuffleVersion >= 2 ? seededShuffleUniform : seededShuffle
  const shortCode = quizShortCode(quizId)
  const versions: MCQuizVersion[] = []

  for (let v = 1; v <= versionCount; v++) {
    // Shuffle question order
    const qIndices = questions.map((_, i) => i)
    const questionOrder = shuffle(qIndices, `${quizId}-q-v${v}`)

    // Shuffle option order per question (always 4 options)
    const optionOrders: number[][] = questions.map((_, qi) => {
      const oIndices = [0, 1, 2, 3]
      return shuffle(oIndices, `${quizId}-opt-q${qi}-v${v}`)
    })

    // Build answer key: for each question in this version's order,
    // find where the correct answer ended up
    const answerKey = questionOrder.map(qi => LETTERS[optionOrders[qi].indexOf(correctIndex(questions[qi]))])

    versions.push({
      versionNumber: v,
      code: `${shortCode}-V${v}`,
      questionOrder,
      optionOrders,
      answerKey,
    })
  }

  return versions
}
