export type DifficultyLevel = '入门' | '进阶' | '深入'

export type InteractiveId =
  | 'attention-flow'
  | 'loss-masking'
  | 'exposure-bias'
  | 'rl-loop'
  | 'ppo-clipping'
  | 'grpo-normalization'
  | 'algorithm-matrix'
  | 'zero-sharding'
  | 'ring-all-reduce'
  | 'memory-calculator'
  | 'qwen-folder-explorer'
  | 'chat-template-renderer'
  | 'kv-cache'
  | 'paged-attention'
  | 'speculative-decoding'
  | 'jev-primitives-vs-llm'
  | 'jev-calibration-reliability'
  | 'jev-gating-routing'
  | 'jev-rlcd-training'
  | 'sft-rl-pipeline-bridge'
  | 'lf-data-pipeline'
  | 'verl-step-timeline'
  | 'hybrid-engine-resharding'

export interface AlgorithmSpec {
  id: string
  name: string
  year: string
  category: 'on-policy' | 'off-policy' | 'group-rl' | 'paradigm'
  criticFree: boolean
  refModelNeeded: boolean
  onlineRollout: boolean
  normalizationLevel: string
  tagline: string
  intuition: string
  formula: string
  formulaNote?: string
  pseudocode: string
  pros: string[]
  cons: string[]
  whenToUse: string
  uncertaintyNote?: string
}

export type ContentBlock =
  | {
      type: 'fable'
      title: string
      subtitle?: string
      story: string[]
      takeaway: string
    }
  | {
      type: 'prose'
      paragraphs: string[]
    }
  | {
      type: 'math'
      title?: string
      formula: string
      explanation?: string
    }
  | {
      type: 'bullets'
      title?: string
      items: { label: string; detail: string }[]
    }
  | {
      type: 'code'
      title: string
      language: string
      code: string
      caption?: string
    }
  | {
      type: 'callout'
      tone: 'cockpit' | 'ascend' | 'warning' | 'tip' | 'uncertain'
      title: string
      body: string[]
    }
  | {
      type: 'table'
      title?: string
      headers: string[]
      rows: string[][]
      note?: string
    }
  | {
      type: 'interactive'
      id: InteractiveId
      title: string
      description: string
    }
  | {
      type: 'algorithm'
      algo: AlgorithmSpec
    }

export interface ChapterSection {
  id: string
  title: string
  level: DifficultyLevel
  summary: string
  blocks: ContentBlock[]
}

export interface Chapter {
  id: string
  number: number
  slug: string
  title: string
  shortTitle: string
  englishTitle: string
  subtitle: string
  estimatedMinutes: number
  tags: string[]
  keyTakeaways: string[]
  sections: ChapterSection[]
}
