import { useState } from 'react'
import { Layers } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

type ArchKey = 'moshi' | 'syncllm' | 'omniflatten' | 'minicpm' | 'minmo'

const STEP_LABELS = ['t0', 't1', 't2', 't3', 't4', 't5']

const ARCH_META: Record<
  ArchKey,
  {
    label: string
    summary: string
    cost: string
  }
> = {
  moshi: {
    label: 'Moshi 并行多流',
    summary: '时间粒度 80ms（12.5Hz），理论延迟 160ms（含 1 步声学延迟）；序列长度 = 时间步数。',
    cost: '代价：需要额外 Depth Transformer 在步内预测 8 个码本，以及双通道对齐训练数据。',
  },
  syncllm: {
    label: 'SyncLLM 分块交错',
    summary: '块长 160 到 240ms；去重后每 token 语义密度约翻倍；[S0] / [S1] 像节拍器。',
    cost: '代价：把两路拼成一条更长的序列，推理时先预测用户块的估计值，真实音频到达后再替换。',
  },
  omniflatten: {
    label: 'OmniFlatten 拍平',
    summary: '每块固定顺序：用户语音 ×10 → 助手文本 ×2 → 助手语音 ×10，直接复用标准 decoder-only LLM。',
    cost: '代价：拍成一维后序列更长，FLM-Audio 论文指出 TDM 注意力为 O(n²)，会拖慢响应。',
  },
  minicpm: {
    label: 'MiniCPM-o 4.5 窗口',
    summary: '每 1.0 秒一个窗口：[视觉 tokens][音频 tokens][输出或 [listen]]；论文消融显示 0.2s / 0.1s 更差。',
    cost: '代价：窗口粒度较粗（1 秒），但天然支持音视频融合与主动行为，不依赖外部 VAD。',
  },
  minmo: {
    label: 'MinMo 预测头',
    summary: 'L1 路线：不改序列布局，在 LLM 隐状态上接一层 Transformer + 线性 softmax 二分类头。',
    cost: '代价：训练便宜（只训预测头），理论延迟约 600ms / 实测约 800ms，不能在重叠语音中同时建模。',
  },
}

const MOSHI_TEXT = ['PAD', '好的', 'PAD', 'EPAD', '马上', 'PAD']
const MOSHI_SEM = ['s0', 's1', 's2', 's3', 's4', 's5']
const MOSHI_ACO = ['∅', 'a0', 'a1', 'a2', 'a3', 'a4']

const SYNC_BLOCKS = [
  { tag: '[S0]', body: '我₀ (a b c ×4→去重3)', desc: 't0：生成“我”的第 0 块 HuBERT 单元' },
  { tag: '[S1]', body: '用户₀ 估计', desc: 't1：先预测用户第 0 块的估计值，避免等待' },
  { tag: '[S0]', body: '我₁ (d e f)', desc: 't2：用估计作上下文生成“我”的第 1 块' },
  { tag: '[S1]', body: '用户₁ 真实替换', desc: 't3：真实用户音频到达，替换之前的估计块' },
  { tag: '[S0]', body: '我₂ (g h)', desc: 't4：基于真实用户上下文继续生成下一块' },
  { tag: '[S1]', body: '用户₂ 估计 → 替换', desc: 't5：按同一节拍继续交替推进' },
]

const OMNI_BLOCKS = [
  { usr: '用户语音×10', txt: '文本×2', bot: 'silent_speech', note: '用户正在提问，助手保持静默填充' },
  { usr: '用户语音×10', txt: '好的', bot: '助手语音×10', note: '助手开始生成文本与对应语音块' },
  { usr: '静音帧×10', txt: '马上', bot: '助手语音×10', note: '继续按 10:2:10 拍平推进' },
  { usr: '静音帧×10', txt: 'silent_text', bot: '助手语音×10', note: '文本写完后用 silent_text_token 补齐，语音继续播' },
  { usr: '用户插话×10', txt: 'silent_text', bot: 'silent_speech', note: '收到用户插话，助手切回静默填充' },
  { usr: '用户插话×10', txt: '明白', bot: '助手语音×10', note: '响应新的用户意图' },
]

const MINICPM_WINDOWS = [
  { vis: '视觉帧', aud: '用户在说', out: '[listen]', note: 't0（0–1s）：用户未说完，输出 [listen] 继续听' },
  { vis: '视觉帧', aud: '用户继续', out: '[listen]', note: 't1（1–2s）：继续接收音视频，本窗口不发声' },
  { vis: '视觉帧', aud: '静音', out: '好的（语音 TAIL 对齐）', note: 't2（2–3s）：输出文本“好的”，语音按 TAIL 时间对齐' },
  { vis: '视觉帧', aud: '静音', out: '[listen]', note: 't3（3–4s）：回复结束，切回 [listen]' },
  { vis: '视觉帧', aud: '用户再开口', out: '[listen]', note: 't4（4–5s）：检测到用户说话，继续倾听' },
  { vis: '视觉帧', aud: '静音', out: '已执行', note: 't5（5–6s）：输出新一轮回复' },
]

const MINMO_FRAMES = [
  { state: '用户在说', pred: '等待', mode: '静音态', ok: true },
  { state: '用户停顿（犹豫）', pred: '等待', mode: '静音态', ok: true },
  { state: '用户说完', pred: '回应', mode: '静音态 → 开口', ok: true },
  { state: '助手在说', pred: '继续', mode: '说话态', ok: true },
  { state: '用户插入“嗯”', pred: '继续（附和）', mode: '说话态', ok: true },
  { state: '用户插入“等一下”', pred: '停（打断）', mode: '说话态 → 停止', ok: false },
]

export function DuplexTokenLayoutViz() {
  const [arch, setArch] = useState<ArchKey>('moshi')
  const [step, setStep] = useState(0)

  return (
    <AnimationStage
      title="序列布局可视化"
      subtitle="数据来自各论文，以论文为准；切换 5 种架构，步进观察每次前向要预测什么"
      stepLabels={STEP_LABELS}
      step={step}
      onStepChange={setStep}
      intervalMs={2400}
    >
      <div className="min-w-0 space-y-4">
        {/* Architecture tabs */}
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="选择序列布局架构">
          {(Object.keys(ARCH_META) as ArchKey[]).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={arch === key}
              onClick={() => {
                setArch(key)
                setStep(0)
              }}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
                arch === key
                  ? 'border-sky-500 bg-sky-600 text-white shadow-xs dark:bg-sky-500 dark:text-slate-950'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800',
              )}
            >
              <Layers className="h-3.5 w-3.5" />
              {ARCH_META[key].label}
            </button>
          ))}
        </div>

        {/* Moshi */}
        {arch === 'moshi' && (
          <div className="space-y-3">
            <div className="overflow-x-auto pb-1">
              <div className="min-w-[540px] rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950/80">
                <div className="grid grid-cols-[155px_repeat(6,1fr)] gap-1.5 text-center text-[11px]">
                  <div className="text-left font-semibold text-slate-500">每步 80ms</div>
                  {STEP_LABELS.map((lbl, i) => (
                    <div
                      key={lbl}
                      className={cn(
                        'rounded-md py-1 font-mono font-bold',
                        i === step
                          ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-900 dark:text-slate-400',
                      )}
                    >
                      {lbl}
                    </div>
                  ))}

                  <div className="flex items-center text-left text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    用户音频（输入 ×8）
                  </div>
                  {STEP_LABELS.map((_, i) => (
                    <div
                      key={`u-${i}`}
                      className={cn(
                        'rounded-md border px-1 py-1.5 font-mono',
                        i === step
                          ? 'border-slate-500 bg-slate-200/90 font-semibold text-slate-900 dark:border-slate-400 dark:bg-slate-800 dark:text-white'
                          : 'border-slate-200 bg-slate-100/70 text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400',
                      )}
                    >
                      用户帧
                    </div>
                  ))}

                  <div className="flex items-center text-left text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                    文本（内心独白）
                  </div>
                  {MOSHI_TEXT.map((tok, i) => (
                    <div
                      key={`t-${i}`}
                      className={cn(
                        'rounded-md border px-1 py-1.5 font-mono',
                        i === step
                          ? 'border-indigo-500 bg-indigo-500/20 font-bold text-indigo-900 ring-2 ring-indigo-400/50 dark:text-indigo-100'
                          : 'border-indigo-200/70 bg-indigo-50/50 text-indigo-700 dark:border-indigo-500/20 dark:bg-indigo-950/30 dark:text-indigo-300',
                      )}
                    >
                      {tok}
                    </div>
                  ))}

                  <div className="flex items-center text-left text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    Moshi 语义 token
                  </div>
                  {MOSHI_SEM.map((tok, i) => (
                    <div
                      key={`s-${i}`}
                      className={cn(
                        'rounded-md border px-1 py-1.5 font-mono',
                        i === step
                          ? 'border-emerald-500 bg-emerald-500/20 font-bold text-emerald-900 ring-2 ring-emerald-400/50 dark:text-emerald-100'
                          : 'border-emerald-200/70 bg-emerald-50/50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-950/30 dark:text-emerald-300',
                      )}
                    >
                      {tok}
                    </div>
                  ))}

                  <div className="flex items-center text-left text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                    Moshi 声学 ×7（延迟1步）
                  </div>
                  {MOSHI_ACO.map((tok, i) => (
                    <div
                      key={`a-${i}`}
                      className={cn(
                        'rounded-md border px-1 py-1.5 font-mono',
                        i === step
                          ? 'border-amber-500 bg-amber-500/20 font-bold text-amber-900 ring-2 ring-amber-400/50 dark:text-amber-100'
                          : 'border-amber-200/70 bg-amber-50/50 text-amber-700 dark:border-amber-500/20 dark:bg-amber-950/30 dark:text-amber-300',
                      )}
                    >
                      {tok}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white/90 p-3 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
              <p>
                <span className="font-semibold text-slate-900 dark:text-white">当前步 {STEP_LABELS[step]}：</span>
                Temporal Transformer 先吃进用户音频与自己上一步的输出，预测文本 token（{MOSHI_TEXT[step]}）与语义 token（
                {MOSHI_SEM[step]}）；Depth Transformer 再按码本顺序补出声学 token（{MOSHI_ACO[step]}）。用户行永远是输入，Moshi
                行永远是输出，两排在同一时刻同时存在，所以重叠说话是天然的。
              </p>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                角标：PAD 表示这个词开头已写完、等它说完；EPAD 表示填充结束、下一个词马上开始。
              </p>
            </div>
          </div>
        )}

        {/* SyncLLM */}
        {arch === 'syncllm' && (
          <div className="space-y-3">
            <div className="overflow-x-auto pb-1">
              <div className="flex min-w-[600px] gap-2">
                {SYNC_BLOCKS.map((blk, i) => (
                  <div
                    key={i}
                    className={cn(
                      'flex-1 rounded-xl border p-2.5 transition',
                      i === step
                        ? 'border-sky-500 bg-sky-500/15 ring-2 ring-sky-400/40'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/70',
                    )}
                  >
                    <div className="font-mono text-[11px] font-bold text-sky-700 dark:text-sky-300">{blk.tag}</div>
                    <div className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100">{blk.body}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white/90 p-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
              <span className="font-semibold text-slate-900 dark:text-white">{SYNC_BLOCKS[step].desc}。</span>
              块长 160 到 240ms；HuBERT 单元去重后每 token 语义密度约翻倍；[S0] / [S1] 周期性同步 token 充当节拍器。
            </div>
          </div>
        )}

        {/* OmniFlatten */}
        {arch === 'omniflatten' && (
          <div className="space-y-3">
            <div className="overflow-x-auto pb-1">
              <div className="flex min-w-[620px] gap-2">
                {OMNI_BLOCKS.map((blk, i) => (
                  <div
                    key={i}
                    className={cn(
                      'flex-1 space-y-1 rounded-xl border p-2 text-[11px] transition',
                      i === step
                        ? 'border-sky-500 bg-sky-500/10 ring-2 ring-sky-400/40'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/70',
                    )}
                  >
                    <div className="font-mono text-[10px] font-bold text-slate-400">块 {STEP_LABELS[i]}</div>
                    <div className="rounded bg-slate-100 px-1.5 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      {blk.usr}
                    </div>
                    <div className="rounded bg-indigo-500/15 px-1.5 py-1 text-indigo-800 dark:text-indigo-200">
                      {blk.txt}
                    </div>
                    <div className="rounded bg-emerald-500/15 px-1.5 py-1 text-emerald-800 dark:text-emerald-200">
                      {blk.bot}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white/90 p-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
              <span className="font-semibold text-slate-900 dark:text-white">块 {STEP_LABELS[step]}：</span>
              {OMNI_BLOCKS[step].note}。每块固定按 [输入语音×10][输出文本×2][输出语音×10] 拍成一维序列。
            </div>
          </div>
        )}

        {/* MiniCPM-o 4.5 */}
        {arch === 'minicpm' && (
          <div className="space-y-3">
            <div className="overflow-x-auto pb-1">
              <div className="flex min-w-[620px] gap-2">
                {MINICPM_WINDOWS.map((win, i) => (
                  <div
                    key={i}
                    className={cn(
                      'flex-1 space-y-1 rounded-xl border p-2 text-[11px] transition',
                      i === step
                        ? 'border-sky-500 bg-sky-500/10 ring-2 ring-sky-400/40'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/70',
                    )}
                  >
                    <div className="font-mono text-[10px] font-bold text-slate-400">1s 窗口 {STEP_LABELS[i]}</div>
                    <div className="rounded bg-violet-500/15 px-1.5 py-1 text-violet-800 dark:text-violet-200">
                      {win.vis}
                    </div>
                    <div className="rounded bg-sky-500/15 px-1.5 py-1 text-sky-800 dark:text-sky-200">{win.aud}</div>
                    <div
                      className={cn(
                        'rounded px-1.5 py-1 font-mono font-semibold',
                        win.out === '[listen]'
                          ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                          : 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-200',
                      )}
                    >
                      {win.out}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white/90 p-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
              <span className="font-semibold text-slate-900 dark:text-white">{MINICPM_WINDOWS[step].note}。</span>
              没有输出时只放 [listen]，所以天然支持主动行为，不必依赖外部 VAD。
            </div>
          </div>
        )}

        {/* MinMo */}
        {arch === 'minmo' && (
          <div className="space-y-3">
            <div className="overflow-x-auto pb-1">
              <div className="flex min-w-[600px] gap-2">
                {MINMO_FRAMES.map((fr, i) => (
                  <div
                    key={i}
                    className={cn(
                      'flex-1 space-y-1.5 rounded-xl border p-2.5 text-[11px] transition',
                      i === step
                        ? 'border-sky-500 bg-sky-500/10 ring-2 ring-sky-400/40'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/70',
                    )}
                  >
                    <div className="font-mono text-[10px] text-slate-400">{STEP_LABELS[i]} · {fr.mode}</div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">{fr.state}</div>
                    <div
                      className={cn(
                        'rounded-md px-2 py-1 text-center font-bold',
                        fr.ok
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
                      )}
                    >
                      预测头：{fr.pred}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white/90 p-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
              不改序列布局，只在 LLM 隐状态上接一层 Transformer + 线性 softmax 的二分类头；静音时判“回应 / 等待”，说话时判“打断 / 附和”。
            </div>
          </div>
        )}

        {/* Architecture summary footer */}
        <div className="rounded-xl border border-sky-200/70 bg-sky-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 dark:border-sky-500/25 dark:bg-sky-950/25 dark:text-slate-300">
          <div>
            <span className="font-semibold text-sky-800 dark:text-sky-300">摘要：</span>
            {ARCH_META[arch].summary}
          </div>
          <div className="mt-0.5 text-slate-600 dark:text-slate-400">{ARCH_META[arch].cost}</div>
        </div>
      </div>
    </AnimationStage>
  )
}
