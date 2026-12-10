import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Layers } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

interface SlotToken {
  label: string
  id: number
  kind: 'text' | 'audio'
  audioIdx?: number
}

export function SophonPlaceholderSwapAnim() {
  const [step, setStep] = useState(3)
  const [audioFrames, setAudioFrames] = useState(4)
  const [tokenStyle, setTokenStyle] = useState<'sophon' | 'qwen4'>('qwen4')

  const audioTokenId = tokenStyle === 'sophon' ? 248077 : 248076
  const audioTokenName = tokenStyle === 'sophon' ? '<|audio|>' : '<|audio_pad|>'

  const slots: SlotToken[] = [
    { label: '用户', id: 20002, kind: 'text' },
    { label: '说：', id: 101899, kind: 'text' },
    ...Array.from({ length: audioFrames }, (_, i) => ({
      label: audioTokenName,
      id: audioTokenId,
      kind: 'audio' as const,
      audioIdx: i,
    })),
    { label: '语气', id: 104321, kind: 'text' },
    { label: '是？', id: 100158, kind: 'text' },
  ]

  return (
    <AnimationStage
      title="占位符替换与 inputs_embeds 注入（类比 Qwen-VL 塞图片）"
      subtitle="按步查看文本如何展开为 N 个占位 Token、查表后再被连接层输出替换，以及 Qwen4 第 2 层 n-gram 查表的注意点。"
      stepLabels={[
        '1. 含 <|audio|> 的原始提示词',
        '2. 展开为 N 个占位 Token ID',
        '3. 常规 embed_tokens 查表',
        '4. 用音频向量替换 N 个占位行',
        '5. Qwen4 第 2 层 n-gram 查表警示',
      ]}
      step={step}
      onStepChange={setStep}
    >
      <div className="space-y-4">
        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white/95 p-3 dark:border-slate-800 dark:bg-slate-950/75">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-200">占位 Token 口径：</span>
            <button
              type="button"
              onClick={() => setTokenStyle('sophon')}
              className={cn(
                'rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold cursor-pointer',
                tokenStyle === 'sophon'
                  ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                  : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300',
              )}
            >
              Sophon v2: &lt;|audio|&gt; (248077)
            </button>
            <button
              type="button"
              onClick={() => setTokenStyle('qwen4')}
              className={cn(
                'rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold cursor-pointer',
                tokenStyle === 'qwen4'
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300',
              )}
            >
              Qwen4 词表: &lt;|audio_pad|&gt; (248076)
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-600 dark:text-slate-300">演示音频帧数 N：</span>
            {[3, 4, 6].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setAudioFrames(n)}
                className={cn(
                  'rounded-md border px-2 py-0.5 font-mono text-xs font-bold cursor-pointer',
                  audioFrames === n
                    ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300',
                )}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        {/* Step 0: Raw prompt */}
        {step === 0 && (
          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 dark:border-sky-800 dark:bg-sky-950/30">
            <div className="text-xs font-bold text-sky-800 dark:text-sky-300">
              步骤 1：用户只写 1 个特殊标记，Processor 根据音频长度决定展开数量
            </div>
            <div className="mt-2 rounded-lg bg-white p-3 font-mono text-xs text-slate-800 dark:bg-slate-950 dark:text-slate-100 break-all">
              &quot;用户说：<span className="rounded bg-amber-200/80 px-1.5 py-0.5 font-bold text-amber-900 dark:bg-amber-500/30 dark:text-amber-200">{audioTokenName}</span> 语气是？&quot;
            </div>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
              这和 Qwen-VL 把 1 个图像标记展开成若干 <code className="font-mono">&lt;|image_pad|&gt;</code> 完全一样：10 秒音频理想口径对应 62/63 个音频 token（开启 <code className="font-mono">audio_full_length</code> 时为 65 个），这里为便于看清用 N = {audioFrames} 帧示意。
            </p>
          </div>
        )}

        {/* Steps 1..4: Token & Embedding Strip */}
        {step >= 1 && (
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200/90 bg-white/95 p-3.5 dark:border-slate-800 dark:bg-slate-950/75">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
                  <Layers className="h-3.5 w-3.5 text-sky-500" />
                  序列长度 L = {slots.length}（文本 4 + 音频 {audioFrames}）
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  {step === 1 && 'input_ids: [L]'}
                  {step === 2 && 'embed_tokens(input_ids): [L, 2048]'}
                  {step >= 3 && 'inputs_embeds: [L, 2048]'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
                {slots.map((slot, idx) => {
                  const isAudio = slot.kind === 'audio'
                  const swapped = isAudio && step >= 3
                  const ngramWarn = isAudio && step === 4
                  return (
                    <div
                      key={`${slot.label}-${idx}`}
                      className={cn(
                        'rounded-lg border p-2 text-center transition',
                        ngramWarn
                          ? 'border-rose-400 bg-rose-50 dark:border-rose-500/60 dark:bg-rose-950/40'
                          : swapped
                            ? 'border-emerald-400 bg-emerald-50 dark:border-emerald-500/60 dark:bg-emerald-950/40'
                            : isAudio
                              ? 'border-amber-300 bg-amber-50/80 dark:border-amber-500/40 dark:bg-amber-950/30'
                              : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900',
                      )}
                    >
                      <div className="font-mono text-[10px] text-slate-400">pos {idx}</div>
                      <div className="mt-0.5 truncate text-xs font-bold text-slate-800 dark:text-slate-100">
                        {slot.label}
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-slate-500">id {slot.id}</div>

                      {step >= 2 && (
                        <div
                          className={cn(
                            'mt-1.5 rounded px-1.5 py-1 font-mono text-[10px] font-semibold',
                            swapped
                              ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950'
                              : isAudio
                                ? 'bg-amber-200/80 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200'
                                : 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200',
                          )}
                        >
                          {swapped
                            ? `audio[${slot.audioIdx}]`
                            : isAudio
                              ? '空占位向量'
                              : 'text_emb'}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Step-specific explanation */}
            {step === 3 && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-xs text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/30 dark:text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div>
                  核心代码只有一行掩码赋值：<code className="font-mono font-bold">inputs_embeds[input_ids == {audioTokenId}] = audio_embeds</code>。之后把 <code className="font-mono">inputs_embeds</code> 直接送进 LLM 第 0 层，模型完全按同一套注意力机制同时看懂文本和语音。
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/80 p-3 text-xs text-rose-900 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <div>
                  <strong>Qwen4-35B-A3B 迁移专属检查点：</strong>Qwen4 在第 2 层（<code className="font-mono">ple_layer_ids: [2]</code>）内置了约 20B 参数的 bigram/trigram 查表层（依赖原始 <code className="font-mono">input_ids</code>）。因为音频槽位的 <code className="font-mono">input_ids</code> 全是同一个重复 ID（连续 {audioFrames} 个 {audioTokenId}），若不在第 2 层把音频占位位置 mask 掉，会给每一帧音频叠加相同的伪 n-gram 查表向量，可能引入噪声；迁移复现时需对照实验验证是否 mask。
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AnimationStage>
  )
}
