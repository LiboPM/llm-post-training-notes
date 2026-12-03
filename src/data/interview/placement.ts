import type { CodingId, SectionRef } from './types'

/**
 * 面经在手册章节中的“内嵌位置”。
 *
 * - 与 `InterviewQuestion.related`（“相关阅读”，可以很宽）不同，这里只放“这道题最直接考的知识点”所在小节，
 *   一般 1 处，确有两处同样贴切时才放 2 处，避免同一道题在阅读流里反复出现。
 * - 键必须与 `questions/*.ts` 中的题目 id 一一对应，由 `scripts/verify_interview_placement.mjs` 校验：
 *   每道题都有位置、每个位置都存在、没有多余的键。
 * - 顺序即小节内的展示顺序（先基础后追问深度）。
 */
export const QUESTION_PLACEMENTS: Record<string, SectionRef[]> = {
  // 第 1 章 基础筑基
  'q-decoder-only': ['foundations#ch1-llm-ntp'],
  'q-sqrt-dk': ['foundations#ch1-transformer-attention'],
  'q-attn-complexity': ['foundations#ch1-transformer-attention'],
  'q-gqa-mqa': ['foundations#ch1-transformer-attention', 'inference#ch9-prefill-decode-kv'],
  'q-rope': ['foundations#ch1-deep-dive'],
  'q-rmsnorm': ['foundations#ch1-deep-dive'],
  'q-long-context': ['foundations#ch1-deep-dive'],
  'q-pretrain-sft-rlhf': ['foundations#ch1-llm-ntp'],
  'q-moe': ['qwen-folder#ch8-folder-overview'],
  'q-qwen-vs-llama': ['qwen-folder#ch8-folder-overview'],

  // 第 2 章 SFT 全流程
  'q-sft-data': ['sft-flow#ch2-data-template'],
  'q-cot-data': ['sft-flow#ch2-data-template'],
  'q-function-call-data': ['sft-flow#ch2-data-template'],
  'q-scene-datapipeline': ['sft-flow#ch2-data-template'],
  'q-sft-loss': ['sft-flow#ch2-mask-packing', 'sft-principles#ch3-mle-kl'],
  'q-lora': ['sft-flow#ch2-hparams-lora'],
  'q-qlora': ['sft-flow#ch2-hparams-lora'],
  'q-loss-spike': ['sft-flow#ch2-hparams-lora'],
  'q-eval-after-finetune': ['sft-flow#ch2-eval-pitfalls'],
  'q-badcase-attribution': ['sft-flow#ch2-eval-pitfalls'],
  'q-metric-attribution': ['sft-flow#ch2-eval-pitfalls'],
  'q-project-contribution': ['sft-flow#ch2-eval-pitfalls'],
  'q-hallucination': ['sft-flow#ch2-eval-pitfalls'],

  // 第 3 章 SFT 原理
  'q-distill': ['sft-principles#ch3-mle-kl'],
  'q-sft-vs-rl': ['sft-principles#ch3-teacher-forcing-exposure'],
  'q-small-rl-beats-sft': ['sft-principles#ch3-teacher-forcing-exposure'],
  'q-forgetting': ['sft-principles#ch3-forgetting'],

  // 第 4 章 RL 全流程
  'q-ppo-roles': ['rl-flow#ch4-fable-roles'],
  'q-sft-to-rl': ['rl-flow#ch4-fable-roles'],
  'q-reward-design': ['rl-flow#ch4-reward-design'],
  'q-agent-rl-reward': ['rl-flow#ch4-reward-design'],
  'q-scene-rl-to-business': ['rl-flow#ch4-reward-design'],
  'q-scene-zero-score': ['rl-flow#ch4-reward-design'],
  'q-train-infer-mismatch': ['rl-flow#ch4-infra-verl', 'rl-algorithms#ch6-group-online-family'],
  'q-rl-monitor': ['rl-flow#ch4-infra-verl'],

  // 第 5 章 RL 原理
  'q-onpolicy': ['rl-principles#ch5-mdp-pg'],
  'q-gae': ['rl-principles#ch5-baseline-gae'],
  'q-ppo-clip': ['rl-principles#ch5-is-clipping'],
  'q-kl': ['rl-principles#ch5-kl-hacking', 'sft-principles#ch3-mle-kl'],
  'q-reward-hacking': ['rl-principles#ch5-kl-hacking'],

  // 第 6 章 算法全景
  'q-open-questions': ['rl-algorithms#ch6-overview-fable'],
  'q-dpo': ['rl-algorithms#ch6-ppo-dpo-family'],
  'q-why-rl-not-sft-pref': ['rl-algorithms#ch6-ppo-dpo-family'],
  'q-ppo-vs-grpo': ['rl-algorithms#ch6-ppo-dpo-family', 'rl-algorithms#ch6-group-online-family'],
  'q-grpo-loss': ['rl-algorithms#ch6-group-online-family'],
  'q-grpo-zero-signal': ['rl-algorithms#ch6-group-online-family'],
  'q-dapo-gspo': ['rl-algorithms#ch6-group-online-family'],
  'q-r1-recipe': ['rl-algorithms#ch6-group-online-family'],
  'q-algo-select': ['rl-algorithms#ch6-paradigms-cockpit'],
  'q-agent-paradigm': ['rl-algorithms#ch6-paradigms-cockpit'],

  // 第 7 章 软硬结合
  'infra-flash-attention': ['hardware-codesign#ch7-hbm-sram-fable', 'foundations#ch1-transformer-attention'],
  'infra-mixed-precision': ['hardware-codesign#ch7-memory-calculator'],
  'infra-grad-checkpointing': ['hardware-codesign#ch7-memory-calculator'],
  'infra-activation-oom': ['hardware-codesign#ch7-memory-calculator'],
  'q-oom': ['hardware-codesign#ch7-memory-calculator'],
  'infra-zero-stages': ['hardware-codesign#ch7-parallel-zero-collectives'],
  'infra-dp-tp-pp': ['hardware-codesign#ch7-parallel-zero-collectives'],
  'infra-allreduce': ['hardware-codesign#ch7-parallel-zero-collectives'],
  'infra-fsdp-vs-zero3': ['hardware-codesign#ch7-parallel-zero-collectives'],

  // 第 8 章 Qwen 文件夹
  'q-vlm-arch': ['qwen-folder#ch8-multimodal-vl'],

  // 第 9 章 推理
  'q-kv-cache': ['inference#ch9-prefill-decode-kv'],
  'q-prefill-decode': ['inference#ch9-prefill-decode-kv'],
  'q-agent-memory': ['inference#ch9-prefill-decode-kv'],
  'q-sampling-params': ['inference#ch9-sampling-stop'],
  'q-continuous-batching': ['inference#ch9-batching-paged-spec-quant'],
  'q-speculative': ['inference#ch9-batching-paged-spec-quant'],
  'q-quantization': ['inference#ch9-batching-paged-spec-quant'],
  'q-vllm-sglang': ['inference#ch9-batching-paged-spec-quant'],
  'q-tool-parsing': ['inference#ch9-tool-parsing'],
  'q-agent-loop': ['inference#ch9-tool-parsing'],

  // 第 10 章 Jev / System One 判断模型
  'q-system-one-vs-llm-judge': ['jev-system-one#ch10-system-one-fable', 'jev-system-one#ch10-principles-comparison'],
  'q-choice-score-noul-confidence': ['jev-system-one#ch10-primitives-calibration'],
  'q-calibration-ece-brier': ['jev-system-one#ch10-primitives-calibration'],
  'q-constrained-decoding-vs-calibration': ['inference#ch9-tool-parsing', 'jev-system-one#ch10-principles-comparison'],
  'q-bayes-gating-tool-security': ['jev-system-one#ch10-patterns-routing'],
  'q-rlcd-three-meanings': ['jev-system-one#ch10-training-rlcd-laya'],
  'q-proper-scoring-vs-bt-rm': ['rl-flow#ch4-reward-design', 'jev-system-one#ch10-principles-comparison'],
  'q-judge-eval-survivorship': ['jev-system-one#ch10-eval-sources'],

  // 第 11 章 verl 与 LLaMA-Factory 全流程
  'q-lf-multiturn-loss-mask': ['verl-llamafactory#ch11-lf-callchain-data'],
  'q-lf-packing-vs-neat': ['verl-llamafactory#ch11-lf-callchain-data'],
  'q-lf-openai-export-pitfalls': ['verl-llamafactory#ch11-lf-experiments-pitfalls'],
  'q-verl-old-logprob-recompute': ['verl-llamafactory#ch11-verl-step-loop'],
  'q-verl-grpo-zero-grad': ['verl-llamafactory#ch11-grpo-config-metrics'],
  'q-verl-v1-vs-legacy-fit': ['verl-llamafactory#ch11-verl-step-loop'],
  'q-verl-hybrid-sleep-twophase': ['verl-llamafactory#ch11-hybrid-engine'],
  'q-verl-balance-batch': ['verl-llamafactory#ch11-verl-step-loop'],
}

/** 手撕题同样内嵌到最贴近的小节；一题可出现在两处（例如 GQA 既属注意力也属 KV Cache）。 */
export const CODING_PLACEMENTS: Record<CodingId, SectionRef[]> = {
  'attention-gqa': ['foundations#ch1-transformer-attention'],
  rope: ['foundations#ch1-deep-dive'],
  rmsnorm: ['foundations#ch1-deep-dive'],
  'ce-loss-mask': ['sft-flow#ch2-mask-packing'],
  'top-p': ['inference#ch9-sampling-stop'],
  'kv-cache-decode': ['inference#ch9-prefill-decode-kv'],
  'grpo-loss': ['rl-algorithms#ch6-group-online-family'],
  'lora-linear': ['sft-flow#ch2-hparams-lora'],
}
