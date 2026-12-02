import { useState } from 'react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

const TOTAL_PAGES = 12

export function PagedAttentionAnim() {
  const [step, setStep] = useState(2)

  // Block size = 4 tokens per physical page
  // Req A: System/Tools Prefix (Block 0 -> P2, Block 1 -> P7), Unique (Block 2 -> P4)
  // Req B: Shares System/Tools Prefix (P2, P7), diverges at Block 2 -> P9!
  const getPageInfo = (pageId: number) => {
    if (pageId === 2 || pageId === 7) {
      if (step === 0) return { owner: 'Req A (System Prefix)', shared: false, color: 'bg-sky-500/20 border-sky-500 text-sky-800 dark:text-sky-200', ref: 1 }
      return { owner: 'A+B 共享前缀 (CoW)', shared: true, color: 'bg-emerald-500/20 border-emerald-500 text-emerald-800 dark:text-emerald-200', ref: 2 }
    }
    if (pageId === 4 && step >= 1) {
      return { owner: 'Req A 独享后缀', shared: false, color: 'bg-sky-500/20 border-sky-500 text-sky-800 dark:text-sky-200', ref: 1 }
    }
    if (pageId === 9 && step >= 2) {
      return { owner: 'Req B 分叉新页', shared: false, color: 'bg-violet-500/20 border-violet-500 text-violet-800 dark:text-violet-200', ref: 1 }
    }
    if (pageId === 11 && step >= 3) {
      return { owner: 'Req A 续写页', shared: false, color: 'bg-sky-500/20 border-sky-500 text-sky-800 dark:text-sky-200', ref: 1 }
    }
    return { owner: 'Free 空闲物理页', shared: false, color: 'bg-slate-100 border-dashed border-slate-300 text-slate-400 dark:bg-slate-900/40 dark:border-slate-800 dark:text-slate-600', ref: 0 }
  }

  return (
    <AnimationStage
      title="vLLM PagedAttention 物理分页与 Prefix Sharing (APC)"
      subtitle="像操作系统虚拟内存分页一样按需分配不连续的 KV Block，彻底消灭内部碎片并零拷贝共享 System/Tools 前缀"
      stepLabels={['1. 请求 A 到达分配前缀', '2. 请求 B 复用共享前缀', '3. B 生成不同回复分叉分配', '4. A 动态追加不连续页 P11']}
      step={step}
      onStepChange={setStep}
    >
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Logical Block Tables */}
        <div className="xl:col-span-5 space-y-3">
          <div className="rounded-xl border border-sky-300/70 bg-white/95 p-3.5 text-xs dark:border-sky-500/30 dark:bg-slate-950/75">
            <div className="font-bold text-sky-700 dark:text-sky-300">Request A 逻辑块映射表 (Block Table)</div>
            <div className="mt-2 space-y-1.5 font-mono text-[11px]">
              <div className="flex flex-wrap items-center justify-between gap-1.5 rounded bg-emerald-500/10 px-2.5 py-1.5">
                <span>Logic 0 · System</span>
                <span className="shrink-0 font-bold">→ P2</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1.5 rounded bg-emerald-500/10 px-2.5 py-1.5">
                <span>Logic 1 · Tools</span>
                <span className="shrink-0 font-bold">→ P7</span>
              </div>
              {step >= 1 && (
                <div className="flex flex-wrap items-center justify-between gap-1.5 rounded bg-sky-500/10 px-2.5 py-1.5">
                  <span>Logic 2 · 调低空调</span>
                  <span className="shrink-0 font-bold">→ P4</span>
                </div>
              )}
              {step >= 3 && (
                <div className="flex flex-wrap items-center justify-between gap-1.5 rounded bg-sky-500/10 px-2.5 py-1.5">
                  <span>Logic 3 · Decode 续写</span>
                  <span className="shrink-0 font-bold">→ P11</span>
                </div>
              )}
            </div>
          </div>

          <div
            className={cn(
              'rounded-xl border bg-white/95 p-3.5 text-xs transition-opacity dark:bg-slate-950/75',
              step >= 1
                ? 'border-violet-300/70 opacity-100 dark:border-violet-500/30'
                : 'border-slate-200 opacity-45 dark:border-slate-800',
            )}
          >
            <div className="font-bold text-violet-700 dark:text-violet-300">
              Request B 逻辑块映射表（同座舱前缀！）
            </div>
            <div className="mt-2 space-y-1.5 font-mono text-[11px]">
              <div className="flex flex-wrap items-center justify-between gap-1.5 rounded bg-emerald-500/10 px-2.5 py-1.5">
                <span>Logic 0 · 共享命中</span>
                <span className="shrink-0 font-bold">→ P2 (ref=2)</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1.5 rounded bg-emerald-500/10 px-2.5 py-1.5">
                <span>Logic 1 · 共享命中</span>
                <span className="shrink-0 font-bold">→ P7 (ref=2)</span>
              </div>
              {step >= 2 && (
                <div className="flex flex-wrap items-center justify-between gap-1.5 rounded bg-violet-500/10 px-2.5 py-1.5">
                  <span>Logic 2 · 导航回家</span>
                  <span className="shrink-0 font-bold">→ P9 (新页)</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Physical GPU/NPU HBM Pool */}
        <div className="xl:col-span-7 rounded-xl border border-slate-200 bg-white/95 p-4 dark:border-slate-800 dark:bg-slate-950/75">
          <div className="mb-3 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-900 dark:text-slate-100">
              HBM 物理 KV Block 池（每页固定存 4 Tokens，无需物理连续）
            </span>
            <span className="font-mono text-emerald-600 dark:text-emerald-400">
              碎片率 &lt; 1 页
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {Array.from({ length: TOTAL_PAGES }, (_, id) => {
              const info = getPageInfo(id)
              return (
                <div
                  key={id}
                  className={cn(
                    'rounded-xl border p-2.5 text-xs transition-all duration-300',
                    info.color,
                  )}
                >
                  <div className="flex items-center justify-between font-mono text-[11px] font-bold">
                    <span>Page #{id}</span>
                    {info.ref > 0 && (
                      <span className="rounded bg-black/10 px-1 text-[10px] dark:bg-white/10">
                        ref={info.ref}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[11px] leading-tight">{info.owner}</div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </AnimationStage>
  )
}
