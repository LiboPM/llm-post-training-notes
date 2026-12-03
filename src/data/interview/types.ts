import type { DifficultyLevel, InteractiveId } from '@/data/chapters/types'

export type CompanyTag = '字节' | '阿里' | '腾讯' | '综合'

export type TopicId = 'basics' | 'sft' | 'rl' | 'infra' | 'inference' | 'agent' | 'project'

export type CodingId =
  | 'attention-gqa'
  | 'rope'
  | 'rmsnorm'
  | 'ce-loss-mask'
  | 'top-p'
  | 'kv-cache-decode'
  | 'grpo-loss'
  | 'lora-linear'

/** 形如 `chapter-slug#section-id`，由 TypeScript 在编译期校验，避免跳转到不存在的章节。 */
export type SectionRef =
  | 'foundations#ch1-llm-ntp'
  | 'foundations#ch1-bpe-embedding'
  | 'foundations#ch1-transformer-attention'
  | 'foundations#ch1-deep-dive'
  | 'sft-flow#ch2-data-template'
  | 'sft-flow#ch2-mask-packing'
  | 'sft-flow#ch2-hparams-lora'
  | 'sft-flow#ch2-eval-pitfalls'
  | 'sft-principles#ch3-mle-kl'
  | 'sft-principles#ch3-teacher-forcing-exposure'
  | 'sft-principles#ch3-forgetting'
  | 'rl-flow#ch4-fable-roles'
  | 'rl-flow#ch4-reward-design'
  | 'rl-flow#ch4-infra-verl'
  | 'rl-principles#ch5-mdp-pg'
  | 'rl-principles#ch5-baseline-gae'
  | 'rl-principles#ch5-is-clipping'
  | 'rl-principles#ch5-kl-hacking'
  | 'rl-algorithms#ch6-overview-fable'
  | 'rl-algorithms#ch6-ppo-dpo-family'
  | 'rl-algorithms#ch6-group-online-family'
  | 'rl-algorithms#ch6-paradigms-cockpit'
  | 'hardware-codesign#ch7-hbm-sram-fable'
  | 'hardware-codesign#ch7-memory-calculator'
  | 'hardware-codesign#ch7-parallel-zero-collectives'
  | 'qwen-folder#ch8-folder-overview'
  | 'qwen-folder#ch8-jinja-line-by-line'
  | 'qwen-folder#ch8-multimodal-vl'
  | 'inference#ch9-prefill-decode-kv'
  | 'inference#ch9-sampling-stop'
  | 'inference#ch9-batching-paged-spec-quant'
  | 'inference#ch9-tool-parsing'
  | 'jev-system-one#ch10-system-one-fable'
  | 'jev-system-one#ch10-primitives-calibration'
  | 'jev-system-one#ch10-patterns-routing'
  | 'jev-system-one#ch10-principles-comparison'
  | 'jev-system-one#ch10-training-rlcd-laya'
  | 'jev-system-one#ch10-eval-sources'
  | 'verl-llamafactory#ch11-fable-overview'
  | 'verl-llamafactory#ch11-lf-callchain-data'
  | 'verl-llamafactory#ch11-lf-experiments-pitfalls'
  | 'verl-llamafactory#ch11-verl-architecture'
  | 'verl-llamafactory#ch11-verl-step-loop'
  | 'verl-llamafactory#ch11-hybrid-engine'
  | 'verl-llamafactory#ch11-grpo-config-metrics'
  | 'verl-llamafactory#ch11-verification-boundaries'

export type SourceKind =
  | '亲历帖' // 作者自述的个人面经原帖（牛客 / CSDN / 网易号等）
  | '聚合站整理' // 面经聚合站对原帖的转述 / 结构化整理，含站点自带的参考答案
  | '汇总统计' // 对多篇面经的汇总、统计
  | 'GitHub 题库' // 公开 GitHub 面试题仓库
  | '岗位描述' // 招聘 JD，只能说明技能方向，不是真题

export interface InterviewSource {
  id: string
  company: CompanyTag
  platform: string
  title: string
  url: string
  /** 页面上可见的日期原文；牛客列表常只显示“05-02”而无年份，此处如实保留 */
  dateNote: string
  kind: SourceKind
  /** 本站收录该来源时的补充说明（例如“与 xxx 疑为同一内容的转载”） */
  note?: string
}

export interface InterviewQuestion {
  id: string
  topic: TopicId
  title: string
  difficulty: DifficultyLevel
  /** 引用 SOURCES 中的 id；为空数组表示“综合整理”，没有对应的单篇面经 */
  sources: string[]
  /** 口述版：30~60 秒能讲完的回答 */
  spoken: string
  /** 深入版：按段落展开，支持 `$公式$`、`代码`、**加粗** */
  deep: string[]
  followups: string[]
  pitfalls: string[]
  related: SectionRef[]
  interactive?: InteractiveId
  codeRef?: CodingId
  /** 对本题答案存在不确定、依版本而异或尚无定论之处的诚实说明 */
  uncertain?: string
}

export interface CodingProblem {
  id: CodingId
  title: string
  tagline: string
  frequency: string
  /** 来自 src/data/interview/code/*.py 的源码（与 scripts/verify_interview_code.py 校验的是同一份文件） */
  code: string
  prompt: string
  keyPoints: { label: string; detail: string }[]
  complexity: string
  followups: string[]
  pitfalls: string[]
  related: SectionRef[]
  sources: string[]
  interactive?: InteractiveId
}

export interface CompanyReport {
  slug: 'bytedance' | 'alibaba' | 'tencent'
  name: string
  tag: CompanyTag
  teams: string[]
  rounds: { title: string; items: string[]; sources: string[] }[]
  focus: { label: string; detail: string }[]
  codingTasks: string[]
  tips: string[]
  caveats: string[]
  sources: string[]
}
