import { useState } from 'react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

interface MaskToken {
  text: string
  role: 'system' | 'user' | 'assistant' | 'tool' | 'sample2'
  supervised: boolean
  reason: string
}

const SINGLE_TURN_TOKENS: MaskToken[] = [
  { text: '<|im_start|>system\\n', role: 'system', supervised: false, reason: 'System 提示由调用方传入，Masked (-100)' },
  { text: '你是车载智能助手...<|im_end|>\\n', role: 'system', supervised: false, reason: 'System 内容不计入 Loss' },
  { text: '<|im_start|>user\\n', role: 'user', supervised: false, reason: 'User 起始标记 Masked (-100)' },
  { text: '副驾有点冷，调到25度', role: 'user', supervised: false, reason: '用户输入不能作为预测目标' },
  { text: '<|im_end|>\\n', role: 'user', supervised: false, reason: 'User 结束标记不计入 Loss' },
  { text: '<|im_start|>assistant\\n', role: 'assistant', supervised: false, reason: 'Generation Prompt 作为条件输入，通常 Masked (-100)' },
  { text: '<tool_call>\\n', role: 'assistant', supervised: true, reason: '模型必须学会在合适时机输出 <tool_call>！计入 Loss' },
  { text: '{"name":"set_climate",', role: 'assistant', supervised: true, reason: '函数名与 JSON 结构需严格监督' },
  { text: '"arguments":{"zone":"passenger","temp":25}}', role: 'assistant', supervised: true, reason: '参数值决定车控正确性，必须算梯度' },
  { text: '\\n</tool_call>', role: 'assistant', supervised: true, reason: '闭合标签决定推理时能否解析出调用' },
  { text: '<|im_end|>', role: 'assistant', supervised: true, reason: '关键！<|im_end|> 必须计入 Loss，否则模型不会停！' },
]

const MULTI_TURN_TOKENS: MaskToken[] = [
  { text: '<|im_start|>user\\n打开导航去机场<|im_end|>\\n', role: 'user', supervised: false, reason: '第1轮用户输入：Masked (-100)' },
  { text: '<|im_start|>assistant\\n', role: 'assistant', supervised: false, reason: '助手前缀不计算 Loss' },
  { text: '<think>需要搜索目的地</think>\\n', role: 'assistant', supervised: true, reason: '推理链监督（第1轮 assistant）' },
  { text: '<tool_call>{"name":"nav"}</tool_call><|im_end|>\\n', role: 'assistant', supervised: true, reason: '第1轮工具调用 + 停止符：计入 Loss' },
  { text: '<|im_start|>user\\n<tool_response>{"eta":"32min"}</tool_response><|im_end|>\\n', role: 'tool', supervised: false, reason: '重要！工具返回属于环境观测，绝对不能计算 Loss！' },
  { text: '<|im_start|>assistant\\n', role: 'assistant', supervised: false, reason: '第2轮前缀：Masked' },
  { text: '已为您规划前往机场的路线，预计32分钟。', role: 'assistant', supervised: true, reason: '第2轮最终回复：计入 Loss' },
  { text: '<|im_end|>', role: 'assistant', supervised: true, reason: '第2轮停止符：计入 Loss' },
]

export function LossMaskingAnim() {
  const [mode, setMode] = useState<'single' | 'multi' | 'packing'>('single')
  const [step, setStep] = useState(2)

  const tokens = mode === 'single' ? SINGLE_TURN_TOKENS : MULTI_TURN_TOKENS
  const stepLabels =
    mode === 'packing'
      ? ['Padding 低效填充', 'Sequence Packing 拼接', 'position_ids 重置', 'cu_seqlens 块对角隔离']
      : ['原始拼接序列', '识别角色边界', '设置 labels = -100 掩码', '仅 Assistant Token 回传梯度']

  const activeCutoff =
    step === 0 ? -1 : step === 1 ? 4 : tokens.length - 1

  return (
    <AnimationStage
      title="SFT Loss Masking 与 Sequence Packing 原理动图"
      subtitle="绿色 Token 参与 Cross-Entropy 反向传播，灰/琥珀色 Token 的 label 被置为 -100（PyTorch 默认 ignore_index）"
      stepLabels={stepLabels}
      step={step}
      onStepChange={setStep}
      controlsExtra={
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-slate-800">
          {(
            [
              ['single', '单轮 Tool Call'],
              ['multi', '多轮 + Tool Response'],
              ['packing', 'Packing 防串台'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setMode(id)
                setStep(2)
              }}
              className={cn(
                'rounded-md px-2.5 py-1 font-medium cursor-pointer transition',
                mode === id
                  ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      }
    >
      {mode !== 'packing' ? (
        <div className="space-y-4">
          {/* Token Stream */}
          <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200/80 bg-white/95 p-4 dark:border-slate-800 dark:bg-slate-950/75">
            {tokens.map((tok, i) => {
              const revealed = i <= activeCutoff
              const isActive = tok.supervised
              return (
                <div
                  key={i}
                  title={tok.reason}
                  className={cn(
                    'group relative flex flex-col rounded-xl border px-2.5 py-1.5 font-mono text-xs transition-all duration-300',
                    step === 0
                      ? 'border-slate-300 bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200'
                      : !revealed
                        ? 'border-slate-300/80 bg-slate-100/60 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500'
                        : isActive
                          ? 'border-emerald-500/70 bg-emerald-500/15 text-emerald-800 shadow-sm dark:text-emerald-200'
                          : 'border-amber-400/50 bg-amber-500/10 text-amber-800/90 opacity-80 dark:text-amber-300/85',
                  )}
                >
                  <span className="whitespace-pre-wrap break-all">{tok.text}</span>
                  <div className="mt-1 flex items-center justify-between gap-2 border-t border-current/15 pt-1 text-[10px]">
                    <span className="uppercase opacity-75">{tok.role}</span>
                    <span className="font-bold">
                      {step < 2
                        ? '待标注'
                        : isActive
                          ? step === 3
                            ? '∇Loss ✓'
                            : 'label=id'
                          : 'label=-100'}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Summary Bar */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-500/25 dark:bg-amber-950/20">
              <div className="font-semibold text-amber-800 dark:text-amber-300">Masked (-100) 区域</div>
              <div className="mt-1 text-slate-600 dark:text-slate-300">
                System / User / `&lt;tool_response&gt;` 与 `&lt;|im_start|&gt;assistant\n` 前缀。防止模型死记提问或伪造工具返回值。
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-500/25 dark:bg-emerald-950/20">
              <div className="font-semibold text-emerald-800 dark:text-emerald-300">Loss 激活区域</div>
              <div className="mt-1 text-slate-600 dark:text-slate-300">
                仅 Assistant 实际输出内容与结尾 `&lt;|im_end|&gt;`。漏掉 `&lt;|im_end|&gt;` 是 SFT 后模型无限胡言乱语的头号原因！
              </div>
            </div>
            <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 dark:border-sky-500/25 dark:bg-sky-950/20">
              <div className="font-semibold text-sky-800 dark:text-sky-300">梯度掩码公式</div>
              <div className="mt-1 font-mono text-[11px] text-slate-700 dark:text-slate-200">
                loss = CE(logits[:-1], labels[1:], ignore_index=-100)
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {step === 0 ? (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/70">
              <div className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                传统 Padding：大量 &lt;|endoftext|&gt; 占位空转，有效算力利用率往往不到 35%
              </div>
              {['样本 A (120 tok)', '样本 B (85 tok)'].map((lbl, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <span className="w-28 shrink-0 font-mono text-xs text-slate-500">{lbl}</span>
                  <div className="flex flex-1 overflow-hidden rounded-lg border border-slate-300 dark:border-slate-700">
                    <div
                      className="bg-sky-500/25 px-2 py-2 text-center font-mono text-xs font-semibold text-sky-800 dark:text-sky-200"
                      style={{ width: idx === 0 ? '38%' : '26%' }}
                    >
                      有效 Tokens
                    </div>
                    <div className="flex-1 bg-slate-200/70 px-2 py-2 text-center font-mono text-xs text-slate-500 dark:bg-slate-800/80">
                      [PAD] [PAD] [PAD] ... 算力浪费
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/70">
              <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                Sequence Packing：多条短样本紧凑拼入同一条上下文窗口（如 max_len=4096）
              </div>
              <div className="grid grid-cols-12 gap-1 font-mono text-[11px]">
                {[
                  { txt: '样本A: User', cls: 'bg-amber-500/20 text-amber-700 dark:text-amber-300', pos: 0 },
                  { txt: '样本A: Asst', cls: 'bg-emerald-500/25 text-emerald-800 dark:text-emerald-200', pos: 1 },
                  { txt: '<|im_end|>', cls: 'bg-emerald-500/35 text-emerald-900 dark:text-emerald-100', pos: 2 },
                  { txt: '样本B: User', cls: 'bg-indigo-500/20 text-indigo-700 dark:text-indigo-300', pos: step >= 2 ? 0 : 3 },
                  { txt: '样本B: Asst', cls: 'bg-sky-500/25 text-sky-800 dark:text-sky-200', pos: step >= 2 ? 1 : 4 },
                  { txt: '<|im_end|>', cls: 'bg-sky-500/35 text-sky-900 dark:text-sky-100', pos: step >= 2 ? 2 : 5 },
                ].map((c, idx) => (
                  <div key={idx} className={cn('col-span-4 sm:col-span-2 rounded-lg p-2 text-center border border-slate-200/60 dark:border-slate-700', c.cls)}>
                    <div className="truncate font-semibold">{c.txt}</div>
                    {step >= 2 && (
                      <div className="mt-1 text-[10px] opacity-85">pos_id={c.pos}</div>
                    )}
                  </div>
                ))}
              </div>
              {step >= 3 && (
                <div className="rounded-lg border border-violet-300/60 bg-violet-500/10 p-3 text-xs text-violet-900 dark:border-violet-500/30 dark:text-violet-200">
                  <strong>cu_seqlens = [0, 3, 6]</strong> 传给 FlashAttention varlen 接口：样本 B 的 Query 在 Attention 中绝对看不见样本 A 的 Key/Value，避免跨样本污染与 RoPE 位置错乱！
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </AnimationStage>
  )
}
