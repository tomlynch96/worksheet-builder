// The spec rebuilds whose saved tags were moved by a database migration. The app_config key
// `spec_ref_notice` names the batch whose "your specs have been updated" notice is showing;
// this says which qualifications that batch covered and how to describe it.

export interface SpecRefBatch {
  /** Qualification ids (offerings) whose tags the batch moved. */
  quals: string[]
  /** "A Level", "GCSE science": used in "Your … specs have been updated". */
  label: string
  /** One or two sentences on what was rebuilt. */
  intro: string
}

export const SPEC_REF_BATCHES: Record<string, SpecRefBatch> = {
  '026_alevel_spec_refs': {
    quals: ['alevel-physics'],
    label: 'A Level',
    intro: 'We rebuilt the AQA, Edexcel, OCR and WJEC A Level Physics specifications from the official documents, so every ' +
      'learning point on the spec now has its own entry. Spec points have new reference numbers (for example, Edexcel 7.11 is now 128).',
  },
  '033_gcse_spec_refs': {
    quals: ['gcse-physics', 'gcse-biology', 'gcse-chemistry'],
    label: 'GCSE science',
    intro: 'We rebuilt the AQA, Edexcel, OCR and WJEC GCSE Biology, Chemistry and Physics specifications from the official ' +
      'documents, so spec points now use the exam board\'s own numbering and wording (for example, AQA P1.4 is now 4.1.1.2, ' +
      'OCR P2b is now P2.2i) and Higher tier and separate-science-only content is marked.',
  },
}

/** The batch the profile page links to ("Your … specs were updated"). Keep in step with the latest migration. */
export const LATEST_SPEC_REF_BATCH = '033_gcse_spec_refs'
