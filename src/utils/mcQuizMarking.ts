import { computeVersions } from './mcQuizVersions'
import type { MCQuiz, MCQuizVersion, QuizScan } from '../types/mcQuiz'

export function quizVersions(quiz: MCQuiz): MCQuizVersion[] {
  // shuffle_version is missing until migration 036 has run
  return computeVersions(quiz.questions, quiz.version_count, quiz.id, quiz.shuffle_version ?? 1)
}

/** Marks one sheet. `answers` are in the order printed on that version of the sheet. */
export function markSheet(quiz: MCQuiz, version: MCQuizVersion, answers: string[]) {
  const question_results: Record<string, boolean> = {}
  let score = 0
  version.questionOrder.forEach((qi, i) => {
    const right = answers[i] === version.answerKey[i]
    question_results[quiz.questions[qi].id] = right
    if (right) score++
  })
  return { score, question_count: version.questionOrder.length, question_results, answers }
}

/** The scans whose mark changes when the quiz's answer key changes. */
export function remark(quiz: MCQuiz, scans: QuizScan[]): QuizScan[] {
  const versions = quizVersions(quiz)
  return scans.flatMap(scan => {
    const version = versions.find(v => v.versionNumber === scan.version_number)
    if (!version || !scan.answers) return []
    const marked = markSheet(quiz, version, scan.answers)
    const changed = Object.keys(marked.question_results).some(id => marked.question_results[id] !== scan.question_results[id])
    return changed ? [{ ...scan, ...marked }] : []
  })
}

export function describeAnswer(answer: string): string {
  return answer === '' ? 'blank' : answer.split('').join(' + ')
}
