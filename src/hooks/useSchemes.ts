import { useState, useEffect, useCallback } from 'react'
import { supabase, isConfigured } from '../lib/supabase'
import type { Scheme, SchemeTopic, SchemeTopicWorksheet, RecallCheckin, BrowsableQual } from '../types/scheme'

export function useSchemes(profileId: string | null) {
  const [schemes, setSchemes] = useState<Scheme[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!profileId || !isConfigured) return
    setLoading(true)
    const { data } = await supabase
      .from('schemes')
      .select('*')
      .eq('profile_id', profileId)
      .order('updated_at', { ascending: false })
    if (data) setSchemes((data as unknown[]).map(r => ({
      ...(r as Scheme),
      browsable_qualifications: (r as Record<string, unknown>).browsable_qualifications as BrowsableQual[] ?? [],
    })))
    setLoading(false)
  }, [profileId])

  useEffect(() => { load() }, [load])

  async function create(scheme: {
    name: string
    academic_year: string
    browsable_qualifications: BrowsableQual[]
    qualification_id: string
    exam_board: string
  }): Promise<Scheme | null> {
    if (!profileId || !isConfigured) return null
    const { data, error } = await supabase
      .from('schemes')
      .insert({ ...scheme, profile_id: profileId })
      .select()
      .single()
    if (error || !data) return null
    const s = { ...(data as Scheme), browsable_qualifications: scheme.browsable_qualifications }
    setSchemes(prev => [s, ...prev])
    return s
  }

  async function update(id: string, changes: Partial<Pick<Scheme, 'name' | 'academic_year'>>): Promise<boolean> {
    if (!isConfigured) return false
    const { error } = await supabase.from('schemes').update({ ...changes, updated_at: new Date().toISOString() }).eq('id', id)
    if (error) return false
    setSchemes(prev => prev.map(s => s.id === id ? { ...s, ...changes } : s))
    return true
  }

  async function remove(id: string) {
    if (!isConfigured) return
    const { error } = await supabase.from('schemes').delete().eq('id', id)
    if (error) return
    setSchemes(prev => prev.filter(s => s.id !== id))
  }

  return { schemes, loading, create, update, remove, reload: load }
}

export interface SchemeOverview {
  topics: Pick<SchemeTopic, 'id' | 'week_start' | 'week_end' | 'topic_ref' | 'topic_label'>[]
  worksheetCount: number
  checkinCount: number
}

/** What each scheme holds, for the list of schemes: enough to draw its year, not its worksheets. */
export function useSchemeOverviews(schemes: Scheme[]): Map<string, SchemeOverview> | null {
  const [overviews, setOverviews] = useState<Map<string, SchemeOverview> | null>(null)
  const ids = schemes.map(s => s.id).sort().join(',')

  useEffect(() => {
    if (!ids || !isConfigured) return
    let stale = false
    const list = ids.split(',')
    Promise.all([
      supabase.from('scheme_topics')
        .select('id, scheme_id, week_start, week_end, topic_ref, topic_label, scheme_topic_worksheets(id)')
        .in('scheme_id', list),
      supabase.from('recall_checkins').select('scheme_id').in('scheme_id', list),
    ]).then(([topicsRes, checkinsRes]) => {
      if (stale || !topicsRes.data) return
      const map = new Map<string, SchemeOverview>(list.map(id => [id, { topics: [], worksheetCount: 0, checkinCount: 0 }]))
      for (const { scheme_id, scheme_topic_worksheets, ...topic } of topicsRes.data) {
        const o = map.get(scheme_id as string)
        if (!o) continue
        o.topics.push(topic as SchemeOverview['topics'][number])
        o.worksheetCount += (scheme_topic_worksheets as unknown[] | null)?.length ?? 0
      }
      for (const c of checkinsRes.data ?? []) {
        const o = map.get(c.scheme_id as string)
        if (o) o.checkinCount++
      }
      setOverviews(map)
    })
    return () => { stale = true }
  }, [ids])

  return overviews
}

export function useSchemeDetail(schemeId: string | null) {
  const [topics, setTopics] = useState<SchemeTopic[]>([])
  const [checkins, setCheckins] = useState<RecallCheckin[]>([])
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    if (!schemeId || !isConfigured) return
    setLoading(true)
    const [topicsRes, checkinsRes] = await Promise.all([
      supabase
        .from('scheme_topics')
        .select('*, scheme_topic_worksheets(*, worksheets(id, title, topic))')
        .eq('scheme_id', schemeId)
        .order('week_start')
        .order('position'),
      supabase
        .from('recall_checkins')
        .select('*')
        .eq('scheme_id', schemeId)
        .order('at_week'),
    ])

    if (topicsRes.data) {
      setTopics((topicsRes.data as unknown[]).map(t => {
        const raw = t as Record<string, unknown>
        const stws = (raw.scheme_topic_worksheets as Record<string, unknown>[] ?? [])
          .sort((a, b) => (a.position as number) - (b.position as number))
        return {
          id: raw.id as string,
          scheme_id: raw.scheme_id as string,
          week_start: (raw.week_start ?? raw.week_number) as number,
          week_end: (raw.week_end ?? raw.week_start ?? raw.week_number) as number,
          topic_ref: raw.topic_ref as string | null,
          topic_label: raw.topic_label as string | null,
          position: raw.position as number,
          worksheets: stws.map(sw => {
            const ws = sw.worksheets as Record<string, unknown> | null
            return {
              id: sw.id as string,
              scheme_topic_id: sw.scheme_topic_id as string,
              worksheet_id: sw.worksheet_id as string,
              position: sw.position as number,
              title: ws?.title as string | undefined,
              topic: ws?.topic as string | undefined,
            }
          }),
        } as SchemeTopic
      }))
    }
    if (checkinsRes.data) setCheckins(checkinsRes.data as RecallCheckin[])
    setLoading(false)
  }, [schemeId])

  useEffect(() => { load() }, [load])

  async function addTopic(weekStart: number, weekEnd: number, topicRef: string | null, topicLabel: string | null, position = 0): Promise<SchemeTopic | null> {
    if (!schemeId || !isConfigured) return null
    const { data, error } = await supabase
      .from('scheme_topics')
      .insert({ scheme_id: schemeId, week_start: weekStart, week_end: weekEnd, topic_ref: topicRef, topic_label: topicLabel, position })
      .select()
      .single()
    if (error || !data) return null
    const topic: SchemeTopic = { ...(data as SchemeTopic), week_start: weekStart, week_end: weekEnd, worksheets: [] }
    setTopics(prev => [...prev, topic].sort((a, b) => a.week_start - b.week_start || a.position - b.position))
    return topic
  }

  /** Shown straight away, and put back to what is saved if the save fails. */
  async function setTopicWeeks(topicId: string, weekStart: number, weekEnd: number): Promise<boolean> {
    if (!isConfigured) return false
    setTopics(prev => prev.map(t => t.id === topicId ? { ...t, week_start: weekStart, week_end: weekEnd } : t))
    const { error } = await supabase.from('scheme_topics').update({ week_start: weekStart, week_end: weekEnd }).eq('id', topicId)
    if (error) await load()
    return !error
  }

  async function removeTopic(topicId: string): Promise<boolean> {
    if (!isConfigured) return false
    const { error } = await supabase.from('scheme_topics').delete().eq('id', topicId)
    if (error) return false
    setTopics(prev => prev.filter(t => t.id !== topicId))
    return true
  }

  /** `offset` counts up when several are added at once, because `topics` only updates between renders. */
  async function addWorksheet(topicId: string, worksheetId: string, title?: string, topic?: string, offset = 0): Promise<SchemeTopicWorksheet | null> {
    if (!isConfigured) return null
    const existing = topics.find(t => t.id === topicId)
    const position = Math.max(-1, ...(existing?.worksheets ?? []).map(w => w.position)) + 1 + offset
    const { data, error } = await supabase
      .from('scheme_topic_worksheets')
      .insert({ scheme_topic_id: topicId, worksheet_id: worksheetId, position })
      .select()
      .single()
    if (error || !data) return null
    const stw: SchemeTopicWorksheet = { ...(data as SchemeTopicWorksheet), title, topic }
    setTopics(prev => prev.map(t =>
      t.id === topicId ? { ...t, worksheets: [...(t.worksheets ?? []), stw] } : t
    ))
    return stw
  }

  async function reorderWorksheets(topicId: string, orderedIds: string[]) {
    if (!isConfigured) return
    await Promise.all(orderedIds.map((id, position) =>
      supabase.from('scheme_topic_worksheets').update({ position }).eq('id', id)
    ))
    setTopics(prev => prev.map(t => {
      if (t.id !== topicId) return t
      const byId = new Map((t.worksheets ?? []).map(w => [w.id, w]))
      return { ...t, worksheets: orderedIds.map((id, i) => ({ ...byId.get(id)!, position: i })) }
    }))
  }

  async function removeWorksheet(topicId: string, stwId: string) {
    if (!isConfigured) return
    await supabase.from('scheme_topic_worksheets').delete().eq('id', stwId)
    setTopics(prev => prev.map(t =>
      t.id === topicId
        ? { ...t, worksheets: (t.worksheets ?? []).filter(w => w.id !== stwId) }
        : t
    ))
  }

  async function saveCheckin(checkin: Omit<RecallCheckin, 'id' | 'created_at'>): Promise<RecallCheckin | null> {
    if (!isConfigured) return null
    const { data, error } = await supabase
      .from('recall_checkins')
      .insert(checkin)
      .select()
      .single()
    if (error || !data) return null
    const c = data as RecallCheckin
    setCheckins(prev => [...prev.filter(x => !(x.scheme_id === c.scheme_id && x.at_week === c.at_week)), c])
    return c
  }

  return {
    topics, checkins, loading,
    addTopic, setTopicWeeks, removeTopic,
    addWorksheet, removeWorksheet, reorderWorksheets,
    saveCheckin,
    reload: load,
  }
}
