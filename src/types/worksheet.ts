import type { FigureDiagram } from './diagram.js'

export type ExamBoard = 'AQA' | 'OCR' | 'Edexcel' | 'WJEC' | 'Pearson' | 'IB'
export type Tier = 'foundation' | 'higher' | 'both'

export interface HeaderBlock {
  id: string
  type: 'header'
  title: string
  topic: string
  examBoard: ExamBoard
  tier: Tier
  showName: boolean
  showDate: boolean
  showClass: boolean
  showTotalMarks?: boolean
  showLines?: boolean        // answer lines; unset → shown (sheets made before lines went off by default)
  qualification?: string
  specPoint?: string
  exam?: ExamCover          // set → the header renders as a full exam front page
}

// Exam front page. Marks per question and the total are computed from the blocks.
export interface ExamCover {
  paperName?: string        // e.g. "Paper 1 (Higher Tier)"
  durationMinutes?: number
  instructions: string[]
  information: string[]
  targetMarks?: number      // the total the teacher asked for when building
}

export interface InstructionsBlock {
  id: string
  type: 'instructions'
  items: string[]
}

export interface QuestionPart {
  id: string
  label: string
  stem: string
  marks: number
  lines: number
  attachedDataId?: string
  attachedDataIds?: string[]    // attach multiple data blocks (e.g. table + graph)
  attachedFigureId?: string
  markScheme?: string
  numericalAnswer?: string
}

export interface QuestionBlock {
  id: string
  type: 'question'
  stem: string
  marks: number
  lines: number
  parts: QuestionPart[]
  attachedDataId?: string
  attachedDataIds?: string[]    // attach multiple data blocks (e.g. table + graph)
  attachedFigureId?: string
  markScheme?: string
  numericalAnswer?: string
}

export interface WorkedExampleBlock {
  id: string
  type: 'worked_example'
  title: string
  steps: string[]
  attachedFigureId?: string
}

export interface FigureBlock {
  id: string
  type: 'figure'
  caption: string
  size: 'small' | 'medium' | 'large'
  imageData?: string   // base64 for uploaded images
  imageUrl?: string    // remote URL (e.g. Oak CDN)
  diagram?: FigureDiagram  // parametric SVG; imageData holds its PNG render for PDF export
  diagramRequest?: string  // AI-written description of a diagram still to be drawn
}

export interface SpacerBlock {
  id: string
  type: 'spacer'
  size: 'small' | 'medium' | 'large'
}

export interface InformationBlock {
  id: string
  type: 'information'
  heading: string
  content: string
  attachedFigureId?: string
}

export interface MatchItem {
  id: string
  left: string
  right: string
}

export interface MatchThemUpBlock {
  id: string
  type: 'match_them_up'
  heading: string
  items: MatchItem[]
  attachedFigureId?: string
}

// Text with [word] syntax marking blanks — e.g. "The [frequency] of a wave..."
export interface ClozeBlock {
  id: string
  type: 'cloze'
  heading: string
  text: string
  showWordBank: boolean
  attachedFigureId?: string
}

export interface OrderStepsBlock {
  id: string
  type: 'order_steps'
  heading: string
  steps: string[]
  attachedFigureId?: string
}

// One label on a labelled diagram, positioned in the SVG's viewBox units.
// (x, y) is where the label box sits: its centre for anchor "middle" (default),
// its left edge for "start" and its right edge for "end", vertically centred.
export interface DiagramLabel {
  id: string
  text: string
  x: number
  y: number
  anchor?: 'start' | 'middle' | 'end'
}

// An SVG drawn without its labels, plus the labels laid over it. Pupils see an
// empty box at each label position (and, optionally, a shuffled label bank);
// the mark scheme shows the labels in place.
export interface LabelledDiagramBlock {
  id: string
  type: 'labelled_diagram'
  heading: string
  svg: string                   // sanitised SVG with leader lines, no label text
  labels: DiagramLabel[]
  showLabelBank: boolean
  size: 'small' | 'medium' | 'large'
  caption?: string
}

export interface MultipleChoiceBlock {
  id: string
  type: 'multiple_choice'
  stem: string
  marks: number
  options: string[]
  correctIndex: number          // kept for backward compat; use correctIndices when set
  correctIndices?: number[]     // multi-answer support
  markScheme?: string
  attachedFigureId?: string
}

export interface DataColumn {
  label: string
  unit: string
}

export interface GraphOptions {
  xCol: number
  yCol: number
  showXLabel: boolean
  showYLabel: boolean
  showXScale: boolean
  showYScale: boolean
  omitRows: number[]
  fitType: FitType
  showFitLine: boolean
  linkedDataId: string | null
}

export type FitType = 'none' | 'linear' | 'curve'
export type DataDisplay = 'table' | 'graph' | 'bar'

export interface DataBlock {
  id: string
  type: 'data'
  heading: string
  columns: DataColumn[]
  rows: string[][]
  display: DataDisplay
  graph: GraphOptions
  hiddenCells?: string[]   // "r,c" keys for cells blank on worksheet
}

export interface NumericalAnswersBlock {
  id: string
  type: 'numerical_answers'
  heading: string
}

export type Block =
  | HeaderBlock
  | InstructionsBlock
  | QuestionBlock
  | WorkedExampleBlock
  | FigureBlock
  | SpacerBlock
  | InformationBlock
  | MatchThemUpBlock
  | ClozeBlock
  | LabelledDiagramBlock
  | OrderStepsBlock
  | MultipleChoiceBlock
  | DataBlock
  | NumericalAnswersBlock

export type BlockType = Block['type']

export interface OakContext {
  lessonTitle: string
  learningPoints: string[]
  keywords: Array<{ keyword: string; description: string }>
  misconceptions: Array<{ misconception: string; response: string }>
  images?: string[]
}

export interface Worksheet {
  id: string
  blocks: Block[]
  showLines?: boolean        // unsaved override of the header's showLines; read via answerLinesShown()
  oakContext?: OakContext
}
