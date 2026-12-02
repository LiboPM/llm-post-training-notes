import { useState } from 'react'
import { ArrowRight, CheckCircle2, Cpu, Gauge, ShieldCheck, Sparkles, Zap } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

function calcChoiceConf(probs: number[]): number {
  const n = probs.length
  const pMax = Math.max(...probs)
  return Math.max(0, Math.min(1, (pMax - 1 / n) / (1 - 1 / n)))
}

function calcScoreConf(probs: number[]): number {
  const n = probs.length
  const half = (n - 1) / 2
  let madUnif = 0
  for (let i = 0; i < n; i++) madUnif += Math.abs(i - half)
  madUnif /= n
  const peak = probs.indexOf(Math.max(...probs))
  let madPred = 0
  for (let i = 0; i < n; i++) madPred += probs[i] * Math.abs(i - peak)
  return Math.max(0, Math.min(1, 1 - madPred / madUnif))
}

function calcScoreExpected(probs: number[]): number {
  return probs.reduce((acc, p, i) => acc + i * p, 0)
}

const CHOICE_PRESETS = [
  {
    id: 'clear',
    label: '清晰指令：“空调调到 23 度”',
    probs: [0.87, 0.08, 0.05],
    names: ['climate_set', 'media_play', 'nav_route'],
    companionNoul: 0.96,
  },
  {
    id: 'ambig',
    label: '模糊指令：“前面有点暗了”',
    probs: [0.43, 0.39, 0.18],
    names: ['headlight_on', 'hud_brightness', 'ambient_light'],
    companionNoul: 0.72,
  },
  {
    id: 'ood',
    label: '域外指令：“帮我写首七言绝句”',
    probs: [0.37, 0.34, 0.29],
    names: ['climate_set', 'media_play', 'nav_route'],
    companionNoul: 0.06,
  },
] as const

const SCORE_PRESETS = [
  {
    id: 'adjacent',
    label: '相邻犹豫：[0.00, 0.50, 0.50]',
    probs: [0.0, 0.5, 0.5],
    note: '模型只拿不准是“中风险(1)”还是“高风险(2)”，语义一致偏向中高风险。',
  },
  {
    id: 'bimodal',
    label: '首尾分裂：[0.50, 0.00, 0.50]',
    probs: [0.5, 0.0, 0.5],
    note: '一半概率认为“低风险(0)”，一半认为“高风险(2)”——严重两极分化，必须升级复核！',
  },
  {
    id: 'peaked',
    label: '高度集中：[0.05, 0.88, 0.07]',
    probs: [0.05, 0.88, 0.07],
    note: '分布高度聚拢在等级 1，期望分值与置信度同时可靠。',
  },
] as const

export function JevPrimitivesAnim() {
  const [step, setStep] = useState(0)
  const [choicePresetId, setChoicePresetId] = useState<(typeof CHOICE_PRESETS)[number]['id']>('clear')
  const [scorePresetId, setScorePresetId] = useState<(typeof SCORE_PRESETS)[number]['id']>('bimodal')
  const [noulP, setNoulP] = useState(0.78)

  const choicePreset = CHOICE_PRESETS.find((p) => p.id === choicePresetId) ?? CHOICE_PRESETS[0]
  const scorePreset = SCORE_PRESETS.find((p) => p.id === scorePresetId) ?? SCORE_PRESETS[0]

  const choiceConf = calcChoiceConf([...choicePreset.probs])
  const scoreNaiveChoiceConf = calcChoiceConf([...scorePreset.probs])
  const scoreRealConf = calcScoreConf([...scorePreset.probs])
  const scoreExpected = calcScoreExpected([...scorePreset.probs])

  return (
    <AnimationStage
      title="System One vs System Two 与三大原语（Choice / Score / Noul）"
      subtitle="不生成自由文本、不做 JSON 正则/修复，单次请求并行输出固定类型概率与 TypeSafe 置信度"
      stepLabels={[
        '1. System 1 vs 2 范式对照',
        '2. Choice + 伴随 Noul',
        '3. Score 距离加权置信度',
        '4. Noul 与多问并行独立性',
      ]}
      step={step}
      onStepChange={setStep}
    >
      {step === 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-amber-300/80 bg-white/95 p-4 dark:border-amber-500/30 dark:bg-slate-950/75">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                <Cpu className="h-4 w-4" />
                System Two：传统生成式 LLM-as-Judge
              </span>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                逐 Token 自回归
              </span>
            </div>
            <div className="mt-3 space-y-2 text-xs text-slate-700 dark:text-slate-300">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[11px] dark:border-slate-800 dark:bg-slate-900">
                Prompt(State + Rubric) → Step 1..T 解码 → {"\"{\\\"intent\\\":\\\"climate\\\",...}\""}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                <span>需要 <code className="font-mono">json.loads()</code>、Schema 校验与失败重试（即便约束解码仍无法校准概率）</span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                <span>把多题塞进同一生成提示词易引发题目间隐式串扰与上下文退化</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-400/80 bg-emerald-50/50 p-4 dark:border-emerald-500/40 dark:bg-emerald-950/25">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                <Zap className="h-4 w-4" />
                System One：Jev / Laya 类型化判断模型
              </span>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                output_tokens = 0
              </span>
            </div>
            <div className="mt-3 space-y-2 text-xs text-slate-700 dark:text-slate-200">
              <div className="rounded-lg border border-emerald-200 bg-white px-3 py-2 font-mono text-[11px] dark:border-emerald-500/30 dark:bg-slate-900">
                {"{ state, questions: {q1: Noul, q2: Choice, q3: Score} } → 并行前向 → 校准概率字典"}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-emerald-900 dark:text-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>输出严格受限于传入选项集合（0% 类型/枚举越界错误），无需任何字符串解析</span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-emerald-900 dark:text-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>同一请求内各问题相互独立，业务代码按概率与置信度显式组合决策</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {CHOICE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setChoicePresetId(p.id)}
                className={cn(
                  'rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer',
                  choicePresetId === p.id
                    ? 'border-sky-500 bg-sky-500/15 text-sky-800 dark:text-sky-300'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300',
                )}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="md:col-span-2 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/75">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Choice 候选概率分布（Softmax 强制归一化 ∑ pᵢ = 1）
              </div>
              <div className="mt-3 space-y-2.5">
                {choicePreset.names.map((name, i) => {
                  const val = choicePreset.probs[i]
                  const isMax = val === Math.max(...choicePreset.probs)
                  return (
                    <div key={name} className="space-y-1">
                      <div className="flex justify-between font-mono text-xs">
                        <span className={cn(isMax ? 'font-bold text-sky-700 dark:text-sky-300' : 'text-slate-600 dark:text-slate-400')}>
                          {name} {isMax && '← choice'}
                        </span>
                        <span className="font-semibold">{(val * 100).toFixed(1)}%</span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={cn('h-full rounded-full transition-all duration-300', isMax ? 'bg-sky-500' : 'bg-slate-400 dark:bg-slate-600')}
                          style={{ width: `${val * 100}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[11px] text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                confidence = (p_max - 1/3) / (1 - 1/3) = <span className="font-bold text-sky-700 dark:text-sky-300">{choiceConf.toFixed(3)}</span>
              </div>
            </div>

            <div
              className={cn(
                'rounded-2xl border p-4 transition',
                choicePreset.companionNoul >= 0.7
                  ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-500/40 dark:bg-emerald-950/25'
                  : 'border-rose-300 bg-rose-50/70 dark:border-rose-500/40 dark:bg-rose-950/25',
              )}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>伴随 Noul（防闭世界陷阱）</span>
              </div>
              <p className="mt-2 text-xs text-slate-700 dark:text-slate-300">
                提问：“以上三个车控选项里，是否至少有一项符合用户真实意图？”
              </p>
              <div className="mt-3 font-mono text-2xl font-extrabold text-slate-900 dark:text-white">
                noul = {choicePreset.companionNoul.toFixed(2)}
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
                {choicePreset.companionNoul >= 0.7
                  ? '伴随 Noul 放行：确认指令落入候选项域内，可继续按 Choice 概率门控。'
                  : '伴随 Noul 拦截：Choice 仍被迫选出 p=0.37 最高项，但伴随 Noul 已检出“都不适用”，避免误触发车控！'}
              </p>
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {SCORE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setScorePresetId(p.id)}
                className={cn(
                  'rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer',
                  scorePresetId === p.id
                    ? 'border-indigo-500 bg-indigo-500/15 text-indigo-800 dark:text-indigo-300'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300',
                )}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/75">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                有序等级分布（0: 低风险 · 1: 中风险 · 2: 高风险）
              </div>
              <div className="mt-4 flex items-end justify-around gap-4 h-32 rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/60">
                {scorePreset.probs.map((p, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-1.5 flex-1 h-full justify-end">
                    <span className="font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      {(p * 100).toFixed(0)}%
                    </span>
                    <div className="w-full max-w-[56px] rounded-t-lg bg-indigo-500/85 transition-all duration-300" style={{ height: `${Math.max(6, p * 85)}%` }} />
                    <span className="font-mono text-[11px] text-slate-500">Lv.{idx}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">{scorePreset.note}</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-950/75">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                <Gauge className="h-4 w-4 text-indigo-500" />
                为什么 Score 不能直接复用 Choice 置信度公式？
              </div>
              <div className="grid grid-cols-2 gap-2.5 font-mono text-xs">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                  <div className="text-[10px] text-slate-500">期望得分 score = Σ i·p_i</div>
                  <div className="mt-1 text-lg font-extrabold text-indigo-700 dark:text-indigo-300">
                    {scoreExpected.toFixed(2)} / 2.00
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                  <div className="text-[10px] text-slate-500">若误用 Choice 公式</div>
                  <div className="mt-1 text-lg font-extrabold text-slate-600 dark:text-slate-400">
                    {scoreNaiveChoiceConf.toFixed(3)}
                  </div>
                </div>
              </div>
              <div
                className={cn(
                  'rounded-xl border p-3 font-mono text-xs',
                  scoreRealConf === 0
                    ? 'border-rose-400 bg-rose-50 text-rose-900 dark:border-rose-500/40 dark:bg-rose-950/30 dark:text-rose-200'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/30 dark:text-emerald-200',
                )}
              >
                <div className="text-[10px] opacity-80">TypeSafe Score 距离加权公式（以峰值位置 m 惩罚远端分散）</div>
                <div className="mt-1 text-lg font-extrabold">score_confidence = {scoreRealConf.toFixed(3)}</div>
              </div>
              <div className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                对比 <code className="font-mono">[0, 0.5, 0.5]</code> 与 <code className="font-mono">[0.5, 0, 0.5]</code>：两者最大概率都是 <code className="font-mono">0.50</code>、期望值接近，Choice 公式同样算出 <code className="font-mono">0.25</code>；而 Score 公式惩罚了“0 与 2 两端撕裂”，直接归零发出人工复核警报！
              </div>
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4 dark:border-slate-800 dark:bg-slate-950/75">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <Sparkles className="h-4 w-4 text-sky-500" />
              Noul 是/否命题概率滑块与默认三段阈值区间
            </span>
            <span className="font-mono text-xs font-bold text-sky-700 dark:text-sky-300">
              noul = P(true) = {noulP.toFixed(2)} ｜ 等价确定度 |2p-1| = {Math.abs(2 * noulP - 1).toFixed(2)}
            </span>
          </div>

          <input
            type="range"
            min={0.01}
            max={0.99}
            step={0.01}
            value={noulP}
            onChange={(e) => setNoulP(Number(e.target.value))}
            aria-label="调整 Noul 概率值"
            className="w-full accent-sky-600 cursor-pointer"
          />

          <div className="grid grid-cols-3 gap-2 text-center text-xs font-semibold">
            <div
              className={cn(
                'rounded-xl border p-3 transition',
                noulP < 0.3
                  ? 'border-rose-500 bg-rose-50 text-rose-800 dark:border-rose-500/50 dark:bg-rose-950/35 dark:text-rose-200'
                  : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900',
              )}
            >
              <div>&lt; 0.30 · 明确否定 (No)</div>
              <div className="mt-1 text-[11px] font-normal">跳过后续昂贵步骤或拒绝触发</div>
            </div>
            <div
              className={cn(
                'rounded-xl border p-3 transition',
                noulP >= 0.3 && noulP <= 0.7
                  ? 'border-amber-500 bg-amber-50 text-amber-900 dark:border-amber-500/50 dark:bg-amber-950/35 dark:text-amber-200'
                  : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900',
              )}
            >
              <div>0.30 ~ 0.70 · 不确定带</div>
              <div className="mt-1 text-[11px] font-normal">语音二次确认 / 转 System 2 或人工</div>
            </div>
            <div
              className={cn(
                'rounded-xl border p-3 transition',
                noulP > 0.7
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-500/50 dark:bg-emerald-950/35 dark:text-emerald-200'
                  : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900',
              )}
            >
              <div>&gt; 0.70 · 明确肯定 (Yes)</div>
              <div className="mt-1 text-[11px] font-normal">高风险动作可继续抬高至 0.90+</div>
            </div>
          </div>

          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-xs leading-relaxed text-sky-950 dark:border-sky-500/30 dark:bg-sky-950/25 dark:text-sky-100">
            记住三条原生契约纪律：① Question ID 只供你的业务代码索引，模型看不见 ID，因此完整问题必须写在 <code className="font-mono">instructions</code> 里；② 同一请求内多个问题并行且互不作为上下文（增删问题不会改写其余答案）；③ 用 <code className="font-mono">Box</code> 做图像定位时同理配一个问“目标是否存在”的伴随 <code className="font-mono">Noul</code>。
          </div>
        </div>
      )}
    </AnimationStage>
  )
}
