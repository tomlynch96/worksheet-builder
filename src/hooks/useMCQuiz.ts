import { useState, useEffect, useCallback } from 'react'
import { supabase, isConfigured } from '../lib/supabase'
import { CURRENT_SHUFFLE } from '../utils/mcQuizVersions'
import type { MCQuiz, MCQuestion, QuizScan } from '../types/mcQuiz'

export interface MarkingCount { sheets: number; teachers: number }

/** How many pupils' follow-up sheets have been marked for each worksheet. Counts only, no scores. */
export async function fetchMarkingCounts(worksheetIds: string[]): Promise<Record<string, MarkingCount>> {
  if (!isConfigured || !worksheetIds.length) return {}
  const { data, error } = await supabase.rpc('worksheet_marking_counts', { p_worksheet_ids: worksheetIds })
  if (error) { console.error('[fetchMarkingCounts]', error.message); return {} }
  const rows = data as { worksheet_id: string; sheets_marked: number; teachers: number }[]
  return Object.fromEntries(rows.map(r => [r.worksheet_id, { sheets: r.sheets_marked, teachers: r.teachers }]))
}

export function useMCQuiz(profileId: string | null) {
  const [quizzes, setQuizzes] = useState<MCQuiz[]>([])
  const [loading, setLoading] = useState(false)

  const fetchAll = useCallback(async () => {
    if (!profileId || !isConfigured) return
    setLoading(true)
    const { data } = await supabase
      .from('mc_quizzes')
      .select('*')
      .eq('profile_id', profileId)
      .order('created_at', { ascending: false })
    if (data) setQuizzes(data as MCQuiz[])
    setLoading(false)
  }, [profileId])

  useEffect(() => { fetchAll() }, [fetchAll])

  async function fetchById(id: string): Promise<MCQuiz | null> {
    if (!isConfigured) return null
    const { data } = await supabase.from('mc_quizzes').select('*').eq('id', id).maybeSingle()
    if (data) return data as MCQuiz
    // Not ours: a colleague's quiz can still be opened by its exact id
    const { data: shared } = await supabase.rpc('get_quiz_for_marking', { p_quiz_id: id })
    return shared as MCQuiz | null
  }

  async function save(
    worksheetId: string,
    title: string,
    questions: MCQuestion[],
    versionCount: number,
  ): Promise<MCQuiz | null> {
    if (!profileId || !isConfigured) return null
    const row = {
      profile_id: profileId,
      worksheet_id: worksheetId,
      title,
      question_count: questions.length,
      version_count: versionCount,
      questions,
      shuffle_version: CURRENT_SHUFFLE,
    }
    const { data, error } = await supabase.from('mc_quizzes').insert(row).select().maybeSingle()
    if (error) throw new Error(`Could not save the quiz: ${error.message}`)
    if (data) {
      const quiz = data as MCQuiz
      setQuizzes(prev => [quiz, ...prev])
      return quiz
    }
    return null
  }

  async function saveFollowUp(
    title: string,
    questions: MCQuestion[],
    versionCount: number,
    sourceFile: { path: string; name: string; type: string },
  ): Promise<MCQuiz | null> {
    if (!profileId || !isConfigured) return null
    const row = {
      profile_id: profileId,
      worksheet_id: null,
      title,
      question_count: questions.length,
      version_count: versionCount,
      questions,
      shuffle_version: CURRENT_SHUFFLE,
      source_type: 'document' as const,
      source_file_path: sourceFile.path,
      source_file_name: sourceFile.name,
      source_file_type: sourceFile.type,
    }
    const { data, error } = await supabase.from('mc_quizzes').insert(row).select().maybeSingle()
    if (error) throw new Error(`Could not save the quiz: ${error.message}`)
    if (data) {
      const quiz = data as MCQuiz
      setQuizzes(prev => [quiz, ...prev])
      return quiz
    }
    return null
  }

  const fetchFollowUps = useCallback(async (includeWorksheetQuizzes = false): Promise<MCQuiz[]> => {
    if (!profileId || !isConfigured) return []
    let query = supabase
      .from('mc_quizzes')
      .select('*')
      .eq('profile_id', profileId)
    if (!includeWorksheetQuizzes) query = query.eq('source_type', 'document')
    const { data } = await query.order('created_at', { ascending: false })
    return (data ?? []) as MCQuiz[]
  }, [profileId])

  /** Changes the wording or answer key of a saved quiz. The number of questions can't change. */
  async function updateQuiz(id: string, patch: { title: string; questions: MCQuestion[] }): Promise<void> {
    const { data, error } = await supabase
      .from('mc_quizzes')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('id')
    if (error) throw new Error(`Could not save the quiz: ${error.message}`)
    if (!data?.length) throw new Error('Only the teacher who made this quiz can change it.')
  }

  async function remove(quiz: MCQuiz): Promise<void> {
    const { data, error } = await supabase.from('mc_quizzes').delete().eq('id', quiz.id).select('id')
    if (error) throw new Error(`Could not delete the quiz: ${error.message}`)
    if (!data?.length) throw new Error('Only the teacher who made this quiz can delete it.')
    setQuizzes(prev => prev.filter(q => q.id !== quiz.id))
    if (quiz.source_file_path) {
      const { error: fileError } = await supabase.storage.from('follow-up-sources').remove([quiz.source_file_path])
      if (fileError) console.error('[remove quiz] uploaded file was not deleted:', fileError.message)
    }
  }

  function getByWorksheetId(worksheetId: string): MCQuiz | undefined {
    return quizzes.find(q => q.worksheet_id === worksheetId)
  }

  /** This teacher's own scans of a quiz. Each teacher sees only the sheets they marked. */
  async function fetchScans(quizId: string): Promise<QuizScan[]> {
    if (!isConfigured) return []
    const { data, error } = await supabase
      .from('quiz_scans')
      .select('*')
      .eq('quiz_id', quizId)
      .order('scanned_at', { ascending: false })
    if (error) throw new Error(`Could not load results: ${error.message}`)
    return (data ?? []) as QuizScan[]
  }

  async function saveScan(scan: Omit<QuizScan, 'id' | 'scanned_at'>): Promise<QuizScan> {
    const { data, error } = await supabase.from('quiz_scans').insert(scan).select().single()
    if (error) throw new Error(`Could not save the mark: ${error.message}`)
    return data as QuizScan
  }

  async function updateScan(
    id: string,
    patch: Pick<QuizScan, 'answers' | 'score' | 'question_count' | 'question_results'>,
  ): Promise<void> {
    const { data, error } = await supabase.from('quiz_scans').update(patch).eq('id', id).select('id')
    if (error || !data?.length) throw new Error(`Could not save the change: ${error?.message ?? 'mark not found'}`)
  }

  async function removeScan(id: string): Promise<void> {
    const { data, error } = await supabase.from('quiz_scans').delete().eq('id', id).select('id')
    if (error || !data?.length) throw new Error(`Could not delete the mark: ${error?.message ?? 'mark not found'}`)
  }

  return {
    quizzes, loading, fetchById, save, saveFollowUp, fetchFollowUps, updateQuiz, remove,
    getByWorksheetId, fetchScans, saveScan, updateScan, removeScan,
  }
}
