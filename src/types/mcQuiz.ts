export interface MCQuestion {
  id: string
  text: string
  options: string[]
  // Index of the right option; 0 when absent. Kept as an index so that correcting the key
  // never moves the options, which would stop printed papers matching it.
  correct?: number
}

export interface MCQuizVersion {
  versionNumber: number
  code: string           // e.g. "A3F2-V1"
  questionOrder: number[]   // indices into canonical questions
  optionOrders: number[][]  // per question: indices into canonical options
  answerKey: string[]    // correct letter for each question in this version's order
}

export interface MCQuiz {
  id: string
  profile_id: string
  worksheet_id: string | null
  title: string
  question_count: number
  version_count: number
  questions: MCQuestion[]
  shuffle_version: number   // which shuffle its versions were printed with
  source_type: 'worksheet' | 'document'
  source_file_path?: string | null
  source_file_name?: string | null
  source_file_type?: string | null
  created_at: string
  updated_at: string
}

export interface QuizScan {
  id: string
  quiz_id: string
  profile_id: string
  version_number: number
  score: number
  question_count: number
  question_results: Record<string, boolean>  // canonical question id → correct
  // Letters in the order printed on the sheet: '' blank, 'AC' two filled. Null on scans from before Dec 2026.
  answers: string[] | null
  scanned_at: string
}
