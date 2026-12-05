export const ANTHROPIC_TAGS = [
  'Agent 架构',
  '上下文工程与记忆',
  '工具设计与 MCP',
  '评测',
  '安全与遏制',
  '基础设施与推理系统',
  '长程任务与脚手架',
  '产品与工程实践',
] as const

export type AnthropicTag = (typeof ANTHROPIC_TAGS)[number]

export interface AnthropicPost {
  /** 原文 URL 末段（canonical `/research/<slug>`），同时作为页内锚点 id */
  slug: string
  /** 发布日期 YYYY-MM-DD；数组必须按日期新到旧排列 */
  date: string
  /** 技术点标题（中文） */
  pointTitle: string
  /** 原文英文标题 */
  originalTitle: string
  /** 原文链接，必须是 canonical 的 https://www.anthropic.com/research/<slug> */
  url: string
  /** 一句话核心 */
  oneLiner: string
  /** 3–6 条技术要点（只放原文给出的数字） */
  bullets: string[]
  /** 编者解读：我们自己的解读，不是 Anthropic 原文内容 */
  relevance: string
  /** 一级分类，可多选 */
  tags: AnthropicTag[]
  /** 研究笔记里的自由标签，仅用于搜索 */
  keywords: string[]
  /** 原文页首的更新说明等 */
  updateNote?: string
  /** 原文标注的作者 */
  author?: string
}

export const ANTHROPIC_DATA_AS_OF = '2026-12-05'
export const ANTHROPIC_SOURCE_INDEX = 'https://www.anthropic.com/engineering'
