import { useState, type ReactNode } from 'react'
import { ArrowDown, ArrowRight } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import { softmax } from '@/data/chapters/ch1-examples'
import { cn } from '@/lib/utils'

const TOKENS = ['打开', '空调']
const TOY_IDS = [8, 9]
// 以下向量与 logits 只是示意数字，用来展示每一站的数据形态。
const TOY_EMB = [
  [0.21, -0.53, 0.08, 0.77],
  [-0.4, 0.12, 0.66, 0.05],
]
const TOY_ATTN = [
  [1, 0],
  [0.31, 0.69],
]
const TOY_H = [0.92, -0.18, 0.47, 0.3]
const CANDIDATES = [
  { token: '到', logit: 2.2 },
  { token: '，', logit: 1.4 },
  { token: '吧', logit: 0.9 },
  { token: '。', logit: 0.3 },
  { token: '汽油', logit: -2.0 },
]
const PROBS = softmax(CANDIDATES.map((c) => c.logit))

const STATIONS = [
  { label: '输入文本', short: '文本' },
  { label: 'Tokenizer 切词', short: '切词' },
  { label: '查字典得 ID', short: '编号' },
  { label: 'Embedding 查表', short: '向量' },
  { label: 'Block 内部：注意力', short: '注意力' },
  { label: 'Block 内部：FFN', short: 'FFN' },
  { label: '堆叠 N 层', short: '× N 层' },
  { label: 'LM Head → Logits', short: 'Logits' },
  { label: 'Softmax 选词', short: '选词' },
  { label: '拼回输入继续', short: '循环' },
]

function Chip({ children, tone = 'slate' }: { children: ReactNode; tone?: 'slate' | 'sky' | 'emerald' | 'indigo' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-lg border px-2.5 py-1 font-mono text-sm',
        tone === 'slate' && 'border-slate-300 bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
        tone === 'sky' && 'border-sky-300 bg-sky-500/10 text-sky-800 dark:border-sky-500/40 dark:text-sky-200',
        tone === 'emerald' && 'border-emerald-400 bg-emerald-500/15 font-semibold text-emerald-800 dark:text-emerald-200',
        tone === 'indigo' && 'border-indigo-300 bg-indigo-500/10 text-indigo-800 dark:border-indigo-500/40 dark:text-indigo-200',
      )}
    >
      {children}
    </span>
  )
}

function VecRow({ label, v }: { label: string; v: number[] }) {
  return (
    <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
      <span className="w-12 shrink-0 font-sans text-slate-600 dark:text-slate-400">{label}</span>
      <span className="text-slate-800 dark:text-slate-200">[{v.map((x) => x.toFixed(2)).join(', ')}, …]</span>
    </div>
  )
}

export function TransformerPipelineAnim() {
  const [step, setStep] = useState(0)

  const body = (() => {
    switch (step) {
      case 0:
        return (
          <div className="space-y-2">
            <Chip>打开空调</Chip>
            <p>用户对车机说了一句话。模型看不懂文字，要先把它变成数字。</p>
          </div>
        )
      case 1:
        return (
          <div className="space-y-2">
            <div className="flex gap-1.5">
              {TOKENS.map((t) => (
                <Chip key={t} tone="indigo">
                  {t}
                </Chip>
              ))}
            </div>
            <p>BPE 按训练时学到的合并规则切分：“打开”和“空调”都是高频组合，各自是 1 个 Token（1.2 第 3 级台阶）。</p>
          </div>
        )
      case 2:
        return (
          <div className="space-y-2">
            <div className="flex gap-1.5">
              {TOKENS.map((t, i) => (
                <Chip key={t} tone="indigo">
                  {t} → {TOY_IDS[i]}
                </Chip>
              ))}
            </div>
            <p>查字典得到编号。这里用的是 1.2 玩具词表里的编号；在真实的 Qwen 词表里编号会是别的整数，词表共约 15 万个 Token。</p>
          </div>
        )
      case 3:
        return (
          <div className="space-y-2">
            {TOKENS.map((t, i) => (
              <VecRow key={t} label={`${t}`} v={TOY_EMB[i]} />
            ))}
            <p>每个编号去 Embedding 表取出一行，得到形状 [2, d_model] 的矩阵（Qwen3-8B 的 d_model = 4096，这里只显示前 4 个数，数字为示意）。</p>
          </div>
        )
      case 4:
        return (
          <div className="space-y-2">
            <div className="inline-grid grid-cols-3 gap-1 text-center font-mono text-xs">
              <div />
              {TOKENS.map((t) => (
                <div key={t} className="font-sans text-slate-500">
                  {t}
                </div>
              ))}
              {TOY_ATTN.map((r, i) => (
                <div key={i} className="contents">
                  <div className="pr-2 text-right font-sans text-slate-500">{TOKENS[i]}</div>
                  {r.map((w, j) => (
                    <div
                      key={j}
                      className={cn('rounded px-3 py-1.5', j > i ? 'bg-slate-100 text-slate-400 dark:bg-slate-900' : 'text-slate-900 dark:text-white')}
                      style={j <= i ? { backgroundColor: `rgba(99,102,241,${0.1 + w * 0.6})` } : undefined}
                    >
                      {j > i ? '-∞' : w.toFixed(2)}
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <p>
              RMSNorm 调好音量后进入多头因果注意力：Q、K 先按位置做 RoPE 旋转，“空调”回头看“打开”，把“这是一个开启动作的对象”融进自己的向量；结果<b>加回原稿</b>（残差）。权重为示意数字。
            </p>
          </div>
        )
      case 5:
        return (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <Chip>4096 维</Chip>
              <ArrowRight className="h-4 w-4 text-slate-400" />
              <Chip tone="sky">约 3 倍宽（SwiGLU 门控）</Chip>
              <ArrowRight className="h-4 w-4 text-slate-400" />
              <Chip>4096 维</Chip>
            </div>
            <p>再次 RMSNorm 后，每个位置<b>各自</b>经过 FFN：先放大、门控加工、再压回原维度，结果同样加回原稿。到这里一个 Block 结束，输出形状和输入完全一样。</p>
          </div>
        )
      case 6:
        return (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1 text-xs">
              {['Block 1', 'Block 2', '…', 'Block 36'].map((b) => (
                <Chip key={b} tone={b === '…' ? 'slate' : 'indigo'}>
                  {b}
                </Chip>
              ))}
            </div>
            <p>同样结构的 Block 一层接一层（Qwen3-8B 共 36 层，每层参数各不相同）。越往上，每个位置的向量融合的上下文越多、越抽象。</p>
          </div>
        )
      case 7:
        return (
          <div className="space-y-2">
            <VecRow label="h(空调)" v={TOY_H} />
            <div className="space-y-1">
              {CANDIDATES.map((c) => (
                <div key={c.token} className="flex items-center gap-2 font-mono text-xs">
                  <span className="w-10 shrink-0 font-sans text-slate-700 dark:text-slate-300">{c.token}</span>
                  <span className="text-slate-800 dark:text-slate-200">{c.logit.toFixed(1)}</span>
                </div>
              ))}
            </div>
            <p>取<b>最后一个位置</b>（“空调”）的向量，做最终 RMSNorm，再乘 LM Head，给词表里每个 Token 打一个分数（Logits）。这里只列 5 个候选，数字为示意。</p>
          </div>
        )
      case 8:
        return (
          <div className="space-y-2">
            {CANDIDATES.map((c, i) => (
              <div key={c.token} className="flex items-center gap-2 text-xs">
                <span className="w-10 shrink-0 text-slate-700 dark:text-slate-300">{c.token}</span>
                <div className="h-2.5 flex-1 rounded-full bg-slate-100 dark:bg-slate-800">
                  <div className={cn('h-2.5 rounded-full', i === 0 ? 'bg-emerald-500' : 'bg-indigo-400')} style={{ width: `${PROBS[i] * 100}%` }} />
                </div>
                <span className="w-12 text-right font-mono text-slate-700 dark:text-slate-300">{(PROBS[i] * 100).toFixed(1)}%</span>
              </div>
            ))}
            <p>Softmax 把分数变成加起来等于 1 的概率。贪心解码直接选最大的“到”；采样则按概率抽签（第 9 章讲温度与 Top-p）。</p>
          </div>
        )
      default:
        return (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {[...TOKENS, '到'].map((t, i) => (
                <Chip key={t} tone={i === 2 ? 'emerald' : 'indigo'}>
                  {t}
                </Chip>
              ))}
              <Chip>？</Chip>
            </div>
            <p>把选出的“到”拼回输入末尾，整个流程再跑一遍预测下一个词（可能是“24”“度”……），直到生成结束符。这就是 1.1 讲的<b>自回归</b>生成。实际推理会用 KV Cache 避免重复计算前面的词（第 9 章）。</p>
          </div>
        )
    }
  })()

  return (
    <AnimationStage
      title="一句话穿过整个 Transformer"
      subtitle="打开空调 → 下一个 Token（Qwen3-8B 规格，向量与分数为示意）"
      stepLabels={STATIONS.map((s) => s.short)}
      step={step}
      onStepChange={setStep}
      intervalMs={2800}
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200/80 bg-white/90 p-3 lg:col-span-4 dark:border-slate-800 dark:bg-slate-950/70">
          <ol className="space-y-0.5">
            {STATIONS.map((s, i) => (
              <li key={s.label}>
                <button
                  type="button"
                  onClick={() => setStep(i)}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition cursor-pointer',
                    i === step
                      ? 'bg-sky-600 font-semibold text-white dark:bg-sky-500 dark:text-slate-950'
                      : i < step
                        ? 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                        : 'text-slate-400 hover:bg-slate-100 dark:text-slate-500 dark:hover:bg-slate-800',
                    (i === 4 || i === 5) && 'ml-3',
                  )}
                >
                  <span className="font-mono text-[10px] opacity-80">{i + 1}</span>
                  {s.label}
                </button>
                {i < STATIONS.length - 1 && (
                  <ArrowDown className="mx-auto my-0.5 hidden h-3 w-3 text-slate-300 lg:block dark:text-slate-700" />
                )}
              </li>
            ))}
          </ol>
        </div>
        <div className="space-y-3 rounded-xl border border-slate-200/80 bg-white/90 p-4 text-sm leading-relaxed text-slate-700 lg:col-span-8 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-300">
          <div className="text-xs font-semibold text-sky-700 dark:text-sky-300">
            第 {step + 1} 站 · {STATIONS[step].label}
          </div>
          {body}
        </div>
      </div>
    </AnimationStage>
  )
}
