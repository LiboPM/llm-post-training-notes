import { BASICS_QUESTIONS } from './questions/basics'
import { SFT_QUESTIONS } from './questions/sft'
import { RL_QUESTIONS } from './questions/rl'
import { INFRA_QUESTIONS } from './questions/infra'
import { INFERENCE_QUESTIONS } from './questions/inference'
import { AGENT_QUESTIONS } from './questions/agent'
import { PROJECT_QUESTIONS } from './questions/project'
import { SOURCES, SOURCE_MAP, DUPLICATE_OF } from './sources'
import { CODING_PROBLEMS } from './coding'
import { COMPANY_REPORTS } from './companies'
import type { CompanyTag, InterviewQuestion, TopicId } from './types'

export const TOPICS: { id: TopicId; label: string; blurb: string }[] = [
  { id: 'basics', label: '基础 / Transformer', blurb: 'Attention、RoPE、RMSNorm、GQA、MoE 与结构对比' },
  { id: 'sft', label: 'SFT 与数据', blurb: 'Loss Mask、数据构造与配比、LoRA/QLoRA、遗忘与幻觉' },
  { id: 'rl', label: 'RL 与对齐', blurb: 'PPO / DPO / GRPO / DAPO / GSPO、奖励设计与 reward hacking' },
  { id: 'infra', label: '分布式训练与硬件', blurb: 'ZeRO/FSDP、3D 并行、集合通信、混合精度与激活显存' },
  { id: 'inference', label: '推理与部署', blurb: 'KV Cache、PD 分离、采样、连续批处理、量化与工具解析' },
  { id: 'agent', label: '多模态 / Agent / 工具调用', blurb: 'Agent Loop、工具调用数据与奖励、记忆与 VLM 结构' },
  { id: 'project', label: '项目深挖与场景题', blurb: '评估、Bad Case 归因、指标归因、数据 Pipeline 与排障' },
]

export const QUESTIONS: InterviewQuestion[] = [
  ...BASICS_QUESTIONS,
  ...SFT_QUESTIONS,
  ...RL_QUESTIONS,
  ...INFRA_QUESTIONS,
  ...INFERENCE_QUESTIONS,
  ...AGENT_QUESTIONS,
  ...PROJECT_QUESTIONS,
]

export const COMPANIES: CompanyTag[] = ['字节', '阿里', '腾讯', '综合']

/** 去掉已知转载后的独立来源篇数。 */
export function distinctSourceCount(sourceIds: string[]): number {
  const set = new Set(sourceIds.map((id) => DUPLICATE_OF[id] ?? id))
  return set.size
}

/** 被 3 篇及以上独立公开来源提到的题目标记为“高频”。 */
export const HIGH_FREQUENCY_THRESHOLD = 3

export function isHighFrequency(q: InterviewQuestion): boolean {
  return distinctSourceCount(q.sources) >= HIGH_FREQUENCY_THRESHOLD
}

/** 题目涉及的公司标签；无来源时返回“综合”。 */
export function questionCompanies(q: InterviewQuestion): CompanyTag[] {
  const tags = new Set<CompanyTag>()
  for (const id of q.sources) {
    const src = SOURCE_MAP[id]
    if (src) tags.add(src.company)
  }
  if (tags.size === 0) tags.add('综合')
  return COMPANIES.filter((c) => tags.has(c))
}

export function getQuestionById(id: string): InterviewQuestion | undefined {
  return QUESTIONS.find((q) => q.id === id)
}

export function getTopicLabel(topic: TopicId): string {
  return TOPICS.find((t) => t.id === topic)?.label ?? topic
}

export { SOURCES, SOURCE_MAP, DUPLICATE_OF, CODING_PROBLEMS, COMPANY_REPORTS }
export * from './types'
