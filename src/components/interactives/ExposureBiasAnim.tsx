import { useState } from 'react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

const TF_STEPS = [
  { t: 1, prefix: '<tool_call>{"name":', gt: '"set_climate"', pred: '"set_climate"', match: true },
  { t: 2, prefix: '..., "arguments": {', gt: '"temperature_c": 22', pred: '"temp": "22度"', match: false },
  { t: 3, prefix: '... [训练强行喂入 GT "temperature_c": 22]', gt: ', "zone": "driver"}', pred: ', "zone": "driver"}', match: true },
  { t: 4, prefix: '... </tool_call>', gt: '<|im_end|>', pred: '<|im_end|>', match: true },
]

const AR_STEPS = [
  { t: 1, prefix: '<tool_call>{"name":', pred: '"set_climate"', status: 'ok' },
  { t: 2, prefix: '..., "arguments": {', pred: '"temp": "22度"', status: 'drift' },
  { t: 3, prefix: '... 模型看到自己刚吐出的非法键名 "temp"', pred: ', "mode": "cool_max"}', status: 'cascade' },
  { t: 4, prefix: '... 偏离训练分布越来越远', pred: '（漏写闭合标签或继续胡编参数）', status: 'fail' },
]

export function ExposureBiasAnim() {
  const [step, setStep] = useState(2)

  return (
    <AnimationStage
      title="暴露偏差 (Exposure Bias)：Teacher Forcing vs 自回归推理漂移"
      subtitle="训练时每一步都踩在标准答案的“扶手”上；推理时一旦某一步踩偏，后续只能踩在自己的错误输出上越走越偏"
      stepLabels={['t=1 初始对齐', 't=2 出现微小偏差', 't=3 误差级联放大', 't=4 轨迹分叉对比']}
      step={step}
      onStepChange={setStep}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Training: Teacher Forcing */}
        <div className="rounded-xl border border-emerald-300/60 bg-white/95 p-4 dark:border-emerald-500/30 dark:bg-slate-950/75">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
              训练阶段 · Teacher Forcing（有标准扶手）
            </span>
            <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] text-emerald-700 dark:text-emerald-300">
              SFT 稳态
            </span>
          </div>
          <div className="space-y-2">
            {TF_STEPS.slice(0, step + 1).map((item) => (
              <div
                key={item.t}
                className="rounded-lg border border-slate-200 bg-slate-50/90 p-2.5 font-mono text-xs dark:border-slate-800 dark:bg-slate-900/90"
              >
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Step {item.t} 输入：{item.prefix}
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="text-emerald-700 dark:text-emerald-300">GT: {item.gt}</span>
                  <span
                    className={cn(
                      'rounded px-1.5 py-0.5 text-[10px]',
                      item.match
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
                    )}
                  >
                    {item.match ? '拉回正轨' : '仅局部算 Loss'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Inference: Autoregressive Rollout */}
        <div className="rounded-xl border border-rose-300/60 bg-white/95 p-4 dark:border-rose-500/30 dark:bg-slate-950/75">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-bold text-rose-700 dark:text-rose-300">
              推理阶段 · Autoregressive（自食其果）
            </span>
            <span className="rounded bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] text-rose-700 dark:text-rose-300">
              误差 O(εT²)
            </span>
          </div>
          <div className="space-y-2">
            {AR_STEPS.slice(0, step + 1).map((item) => (
              <div
                key={item.t}
                className={cn(
                  'rounded-lg border p-2.5 font-mono text-xs transition-all',
                  item.status === 'ok' &&
                    'border-slate-200 bg-slate-50/90 dark:border-slate-800 dark:bg-slate-900/90',
                  item.status === 'drift' &&
                    'border-amber-400/60 bg-amber-500/10 dark:border-amber-500/40',
                  item.status === 'cascade' &&
                    'border-orange-400/70 bg-orange-500/10 dark:border-orange-500/40',
                  item.status === 'fail' &&
                    'border-rose-500/70 bg-rose-500/15 dark:border-rose-500/50',
                )}
              >
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Step {item.t} 输入：{item.prefix}
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    生成: {item.pred}
                  </span>
                  <span className="text-[10px] font-bold">
                    {item.status === 'ok'
                      ? '正常'
                      : item.status === 'drift'
                        ? '偏离分布'
                        : item.status === 'cascade'
                          ? '级联漂移'
                          : 'JSON 解析失败'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AnimationStage>
  )
}
