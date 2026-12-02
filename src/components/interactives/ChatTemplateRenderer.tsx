import { useLayoutEffect, useMemo, useRef, useState, type TextareaHTMLAttributes } from 'react'
import { Template } from '@huggingface/jinja'
import { Plus, Sparkles, Terminal, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/input'
import {
  COCKPIT_TOOLS,
  QWEN25_CHAT_TEMPLATE,
  QWEN3_CHAT_TEMPLATE,
} from '@/data/qwenTemplates'
import { cn } from '@/lib/utils'

function AutoTextarea({
  value,
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + 2}px`
  }, [value])
  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      className={cn('resize-none overflow-hidden', className)}
      {...props}
    />
  )
}

interface EditableMessage {
  id: string
  role: 'system' | 'user' | 'assistant' | 'tool'
  content: string
  reasoning_content?: string
  toolName?: string
  toolArgs?: string
  hasImage?: boolean
}

type PresetId = 'qwen3-cockpit' | 'qwen3-rolling' | 'qwen25-tools' | 'qwen-vl'

const PRESETS: Record<
  PresetId,
  {
    label: string
    templateKind: 'qwen3' | 'qwen25'
    enableThinking: boolean
    addGenPrompt: boolean
    useTools: boolean
    messages: EditableMessage[]
  }
> = {
  'qwen3-cockpit': {
    label: 'Qwen3 座舱工具调用 + Thinking',
    templateKind: 'qwen3',
    enableThinking: true,
    addGenPrompt: true,
    useTools: true,
    messages: [
      { id: '1', role: 'system', content: '你是车端智能座舱助手，请准确判断用户意图并按需调用车载工具。' },
      { id: '2', role: 'user', content: '主驾有点热，把空调调到21度，风量开3档。' },
      {
        id: '3',
        role: 'assistant',
        content: '',
        reasoning_content: '用户希望调节主驾(driver)空调温度至21°C，风量设为3档，满足 set_climate_control 参数要求。',
        toolName: 'set_climate_control',
        toolArgs: '{"zone": "driver", "temperature_c": 21, "fan_level": 3}',
      },
      { id: '4', role: 'tool', content: '{"ok": true, "zone": "driver", "temperature_c": 21, "fan_level": 3}' },
    ],
  },
  'qwen3-rolling': {
    label: 'Qwen3 多轮历史思考裁剪',
    templateKind: 'qwen3',
    enableThinking: true,
    addGenPrompt: true,
    useTools: true,
    messages: [
      { id: '1', role: 'system', content: '你是车端智能座舱助手。' },
      { id: '2', role: 'user', content: '帮我调低空调' },
      {
        id: '3',
        role: 'assistant',
        content: '好的，已将主驾空调调至22度。',
        reasoning_content: '第一轮的思考过程：用户开启新一轮对话后，Qwen3 模板会自动剥离这一轮旧 <think> 节省上下文！',
      },
      { id: '4', role: 'user', content: '再导航去充电站' },
      {
        id: '5',
        role: 'assistant',
        content: '',
        reasoning_content: '当前处于最新一轮用户提问之后，这段思考过程会被 Rolling Checkpoint 保留！',
        toolName: 'navigate_to_poi',
        toolArgs: '{"destination": "附近超充站", "prefer_charging": true}',
      },
    ],
  },
  'qwen25-tools': {
    label: 'Qwen2.5 标准 Hermes 工具模板',
    templateKind: 'qwen25',
    enableThinking: false,
    addGenPrompt: true,
    useTools: true,
    messages: [
      { id: '1', role: 'system', content: 'You are Qwen, created by Alibaba Cloud. You are a helpful assistant.' },
      { id: '2', role: 'user', content: '帮我导航到上海虹桥机场' },
      {
        id: '3',
        role: 'assistant',
        content: '',
        toolName: 'navigate_to_poi',
        toolArgs: '{"destination": "上海虹桥机场", "prefer_charging": false}',
      },
      { id: '4', role: 'tool', content: '{"route_id": "r_902", "eta_minutes": 38}' },
    ],
  },
  'qwen-vl': {
    label: 'Qwen2.5-VL 车外摄像头多模态',
    templateKind: 'qwen25',
    enableThinking: false,
    addGenPrompt: true,
    useTools: true,
    messages: [
      { id: '1', role: 'system', content: '你是车载多模态视觉座舱助手，结合舱内外图像辅助驾驶与控车。' },
      {
        id: '2',
        role: 'user',
        content: '前方路边这个标志牌允许我现在右转掉头吗？',
        hasImage: true,
      },
    ],
  },
}

const SPECIAL_MAP: Record<string, { id: number; special: boolean; role: string }> = {
  '<|endoftext|>': { id: 151643, special: true, role: 'eos/pad' },
  '<|im_start|>': { id: 151644, special: true, role: 'turn-start' },
  '<|im_end|>': { id: 151645, special: true, role: 'turn-end' },
  '<|vision_start|>': { id: 151652, special: true, role: 'vision' },
  '<|vision_end|>': { id: 151653, special: true, role: 'vision' },
  '<|image_pad|>': { id: 151655, special: true, role: 'image-patch' },
  '<|video_pad|>': { id: 151656, special: true, role: 'video-patch' },
  '<tool_call>': { id: 151657, special: false, role: 'tool-open' },
  '</tool_call>': { id: 151658, special: false, role: 'tool-close' },
  '<tool_response>': { id: 151665, special: false, role: 'resp-open' },
  '</tool_response>': { id: 151666, special: false, role: 'resp-close' },
  '<think>': { id: 151667, special: false, role: 'think-open' },
  '</think>': { id: 151668, special: false, role: 'think-close' },
}

const SPECIAL_REGEX =
  /(<\|im_start\|>|<\|im_end\|>|<\|endoftext\|>|<\|vision_start\|>|<\|vision_end\|>|<\|image_pad\|>|<\|video_pad\|>|<tool_call>|<\/tool_call>|<tool_response>|<\/tool_response>|<think>|<\/think>)/g

interface TokenPiece {
  text: string
  isControl: boolean
  tokenId?: number
  specialFlag?: boolean
  supervised: boolean
}

function approximateTokenizeWithMask(rendered: string): TokenPiece[] {
  // Split into turns by <|im_start|>...<|im_end|> so we can accurately simulate SFT loss mask!
  const chunks = rendered.split(SPECIAL_REGEX).filter((s) => s.length > 0)
  const pieces: TokenPiece[] = []

  let currentTurnRole: 'unknown' | 'system' | 'user' | 'assistant' = 'unknown'
  let expectingRoleHeader = false
  let insideAssistantBody = false

  for (const chunk of chunks) {
    if (chunk in SPECIAL_MAP) {
      const meta = SPECIAL_MAP[chunk]
      if (chunk === '<|im_start|>') {
        expectingRoleHeader = true
        insideAssistantBody = false
        currentTurnRole = 'unknown'
      }
      const supervised =
        currentTurnRole === 'assistant' &&
        (chunk === '<|im_end|>' || insideAssistantBody)

      pieces.push({
        text: chunk,
        isControl: true,
        tokenId: meta.id,
        specialFlag: meta.special,
        supervised,
      })

      if (chunk === '<|im_end|>') {
        insideAssistantBody = false
        currentTurnRole = 'unknown'
      }
      continue
    }

    // Handle text chunk: check if it starts with role header right after <|im_start|>
    let text = chunk
    if (expectingRoleHeader) {
      const nlIdx = text.indexOf('\n')
      const header = nlIdx >= 0 ? text.slice(0, nlIdx + 1) : text
      const rest = nlIdx >= 0 ? text.slice(nlIdx + 1) : ''
      if (header.startsWith('assistant')) currentTurnRole = 'assistant'
      else if (header.startsWith('user')) currentTurnRole = 'user'
      else currentTurnRole = 'system'
      expectingRoleHeader = false

      pieces.push({
        text: header,
        isControl: false,
        supervised: false, // role header + \n is always masked (-100)
      })
      if (currentTurnRole === 'assistant') {
        insideAssistantBody = true
      }
      text = rest
    }

    if (!text) continue

    // Sub-split text into visual approximate BPE units (words/CJK chars/punct/newlines)
    const subParts = text.match(/[\u4e00-\u9fa5]{1,2}|[A-Za-z_][A-Za-z0-9_]*|\d+|\s+|./g) ?? [text]
    for (const sub of subParts) {
      pieces.push({
        text: sub,
        isControl: false,
        supervised: currentTurnRole === 'assistant' && insideAssistantBody,
      })
    }
  }
  return pieces
}

export function ChatTemplateRenderer() {
  const [preset, setPreset] = useState<PresetId>('qwen3-cockpit')
  const [templateKind, setTemplateKind] = useState<'qwen3' | 'qwen25'>('qwen3')
  const [enableThinking, setEnableThinking] = useState(true)
  const [addGenPrompt, setAddGenPrompt] = useState(true)
  const [useTools, setUseTools] = useState(true)
  const [messages, setMessages] = useState<EditableMessage[]>(PRESETS['qwen3-cockpit'].messages)
  const [viewTab, setViewTab] = useState<'rendered' | 'tokens' | 'mask'>('rendered')

  const loadPreset = (id: PresetId) => {
    const p = PRESETS[id]
    setPreset(id)
    setTemplateKind(p.templateKind)
    setEnableThinking(p.enableThinking)
    setAddGenPrompt(p.addGenPrompt)
    setUseTools(p.useTools)
    setMessages(p.messages.map((m) => ({ ...m })))
  }

  const { rendered, error } = useMemo(() => {
    try {
      const source = templateKind === 'qwen3' ? QWEN3_CHAT_TEMPLATE : QWEN25_CHAT_TEMPLATE
      const tmpl = new Template(source)
      const payloadMessages = messages.map((m) => {
        const prefixImg = m.hasImage ? '<|vision_start|><|image_pad|><|vision_end|>' : ''
        if (m.role === 'assistant') {
          const toolCalls =
            m.toolName && m.toolName.trim()
              ? [
                  {
                    type: 'function',
                    function: {
                      name: m.toolName.trim(),
                      arguments: (() => {
                        try {
                          return JSON.parse(m.toolArgs || '{}')
                        } catch {
                          return m.toolArgs || '{}'
                        }
                      })(),
                    },
                  },
                ]
              : undefined
          return {
            role: 'assistant',
            content: prefixImg + m.content,
            ...(m.reasoning_content ? { reasoning_content: m.reasoning_content } : {}),
            ...(toolCalls ? { tool_calls: toolCalls } : {}),
          }
        }
        return {
          role: m.role,
          content: prefixImg + m.content,
        }
      })

      if (payloadMessages.length === 0) {
        return { rendered: '', error: '请至少保留一条消息。' }
      }

      const out = tmpl.render({
        messages: payloadMessages,
        tools: useTools ? COCKPIT_TOOLS : [],
        add_generation_prompt: addGenPrompt,
        enable_thinking: enableThinking,
      })
      return { rendered: out, error: null }
    } catch (e) {
      return {
        rendered: '',
        error: e instanceof Error ? e.message : '模板渲染出错',
      }
    }
  }, [templateKind, messages, useTools, addGenPrompt, enableThinking])

  const tokenPieces = useMemo(() => approximateTokenizeWithMask(rendered), [rendered])

  const updateMsg = (id: string, patch: Partial<EditableMessage>) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)))
  }

  const addTurn = (role: EditableMessage['role']) => {
    setMessages((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        role,
        content:
          role === 'user'
            ? '再把后排座椅加热打开'
            : role === 'tool'
              ? '{"ok": true}'
              : '好的，已经为您处理。',
        reasoning_content: role === 'assistant' ? '' : undefined,
      },
    ])
  }

  return (
    <div className="my-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1220]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/90 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <Terminal className="h-4 w-4" />
          </span>
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Qwen Chat Template 实时渲染器与 Token 边界检查器
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              基于真实 `@huggingface/jinja` 引擎运行 Qwen2.5 / Qwen3 原生 Jinja 模板，实时查看渲染串与 SFT Loss 掩码
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(PRESETS) as PresetId[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => loadPreset(id)}
              className={cn(
                'rounded-full px-2.5 py-1 text-xs font-medium cursor-pointer transition',
                preset === id
                  ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
              )}
            >
              {PRESETS[id].label}
            </button>
          ))}
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center gap-4 border-b border-slate-200 bg-slate-50/40 px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900/40">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-600 dark:text-slate-300">模板版本:</span>
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-800">
            {(['qwen3', 'qwen25'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setTemplateKind(k)}
                className={cn(
                  'rounded-md px-2 py-0.5 font-mono cursor-pointer',
                  templateKind === k
                    ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-300',
                )}
              >
                {k === 'qwen3' ? 'Qwen3' : 'Qwen2.5'}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 cursor-pointer">
          <Switch checked={useTools} onCheckedChange={setUseTools} />
          <span className="text-slate-700 dark:text-slate-300">注入 Tools 定义</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer">
          <Switch checked={addGenPrompt} onCheckedChange={setAddGenPrompt} />
          <span className="text-slate-700 dark:text-slate-300">add_generation_prompt</span>
        </label>

        {templateKind === 'qwen3' && (
          <label className="flex items-center gap-2 cursor-pointer">
            <Switch checked={enableThinking} onCheckedChange={setEnableThinking} />
            <span className="text-slate-700 dark:text-slate-300">enable_thinking</span>
          </label>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12">
        {/* Left: Message Editor */}
        <div className="border-b border-slate-200 p-4 xl:col-span-5 xl:border-r xl:border-b-0 dark:border-slate-800 space-y-3 max-h-[780px] overflow-y-auto overflow-x-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
              对话消息序列 (`messages`)
            </span>
            <div className="flex flex-wrap gap-1">
              <Button size="sm" variant="outline" onClick={() => addTurn('user')}>
                <Plus className="h-3 w-3" /> User
              </Button>
              <Button size="sm" variant="outline" onClick={() => addTurn('assistant')}>
                <Plus className="h-3 w-3" /> Asst
              </Button>
              <Button size="sm" variant="outline" onClick={() => addTurn('tool')}>
                <Plus className="h-3 w-3" /> Tool
              </Button>
            </div>
          </div>

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={cn(
                'rounded-xl border border-l-4 border-slate-200 bg-white p-3 text-xs space-y-2 shadow-xs dark:border-slate-800 dark:bg-slate-900/60',
                msg.role === 'system' && 'border-l-slate-400',
                msg.role === 'user' && 'border-l-sky-500',
                msg.role === 'assistant' && 'border-l-emerald-500',
                msg.role === 'tool' && 'border-l-amber-500',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <select
                  value={msg.role}
                  onChange={(e) =>
                    updateMsg(msg.id, { role: e.target.value as EditableMessage['role'] })
                  }
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="system">system</option>
                  <option value="user">user</option>
                  <option value="assistant">assistant</option>
                  <option value="tool">tool</option>
                </select>
                <div className="flex items-center gap-2">
                  {msg.role === 'user' && (
                    <label className="flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(msg.hasImage)}
                        onChange={(e) => updateMsg(msg.id, { hasImage: e.target.checked })}
                      />
                      带视觉图像
                    </label>
                  )}
                  {messages.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setMessages((prev) => prev.filter((x) => x.id !== msg.id))}
                      className="text-slate-400 hover:text-rose-500 cursor-pointer"
                      aria-label="删除消息"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {msg.role === 'assistant' && templateKind === 'qwen3' && (
                <div>
                  <div className="mb-1 text-[11px] text-violet-600 dark:text-violet-400">
                    reasoning_content (`&lt;think&gt;` 内容):
                  </div>
                  <AutoTextarea
                    value={msg.reasoning_content ?? ''}
                    onChange={(e) => updateMsg(msg.id, { reasoning_content: e.target.value })}
                    placeholder="可选：填写思考过程..."
                    className="w-full rounded-lg border border-slate-200 bg-white p-2 font-mono text-[11px] leading-snug dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
              )}

              <div>
                <div className="mb-1 text-[11px] text-slate-500">content:</div>
                <AutoTextarea
                  value={msg.content}
                  onChange={(e) => updateMsg(msg.id, { content: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white p-2 font-mono text-[11px] leading-snug dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              {msg.role === 'assistant' && (
                <div className="space-y-1.5">
                  <div>
                    <div className="mb-0.5 text-[10px] text-slate-500">tool_call 函数名:</div>
                    <input
                      type="text"
                      value={msg.toolName ?? ''}
                      onChange={(e) => updateMsg(msg.id, { toolName: e.target.value })}
                      placeholder="tool_call 函数名 (可选)"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <div className="mb-0.5 text-[10px] text-slate-500">arguments JSON:</div>
                    <AutoTextarea
                      value={msg.toolArgs ?? ''}
                      onChange={(e) => updateMsg(msg.id, { toolArgs: e.target.value })}
                      placeholder='arguments JSON e.g. {"zone":"driver"}'
                      className="w-full rounded-lg border border-slate-200 bg-white p-2 font-mono text-[11px] leading-snug dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Right: Output & Token / Mask Views */}
        <div className="p-4 xl:col-span-7 flex flex-col gap-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs dark:border-slate-700 dark:bg-slate-900">
              {(
                [
                  ['rendered', '完整渲染文本 (标签高亮)'],
                  ['tokens', '近似 Token 边界 & 特殊ID'],
                  ['mask', 'SFT Loss Mask 分布'],
                ] as const
              ).map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setViewTab(tab)}
                  className={cn(
                    'rounded-md px-2.5 py-1 font-medium cursor-pointer transition',
                    viewTab === tab
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <span className="font-mono text-[11px] text-slate-500">
              估算切分单元: {tokenPieces.length} · 监督比例:{' '}
              {tokenPieces.length
                ? Math.round(
                    (tokenPieces.filter((t) => t.supervised).length / tokenPieces.length) * 100,
                  )
                : 0}
              %
            </span>
          </div>

          {error ? (
            <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/30 dark:text-rose-200">
              {error}
            </div>
          ) : viewTab === 'rendered' ? (
            <div className="max-h-[700px] overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 whitespace-pre-wrap break-all shadow-inner dark:border-slate-800 dark:bg-[#060911] dark:text-slate-200">
              {rendered.split(SPECIAL_REGEX).map((part, idx) => {
                if (part in SPECIAL_MAP) {
                  const meta = SPECIAL_MAP[part]
                  return (
                    <span
                      key={idx}
                      title={`Token ID: ${meta.id} | special=${String(meta.special)}`}
                      className={cn(
                        'mx-0.5 inline-block rounded px-1.5 py-0.5 font-bold',
                        meta.special
                          ? 'bg-sky-100 text-sky-800 border border-sky-300 dark:bg-sky-500/25 dark:text-sky-300 dark:border-sky-500/40'
                          : 'bg-violet-100 text-violet-800 border border-violet-300 dark:bg-violet-500/25 dark:text-violet-300 dark:border-violet-500/40',
                      )}
                    >
                      {part}
                    </span>
                  )
                }
                return <span key={idx}>{part}</span>
              })}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="max-h-[420px] overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/80">
                <div className="flex flex-wrap gap-1.5">
                  {tokenPieces.map((p, idx) => {
                    const displayTxt = p.text.replace(/\n/g, '↵\n')
                    return (
                      <span
                        key={idx}
                        className={cn(
                          'inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[11px] whitespace-pre',
                          viewTab === 'mask'
                            ? p.supervised
                              ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                              : 'border-slate-300/70 bg-slate-200/60 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500'
                            : p.isControl
                              ? p.specialFlag
                                ? 'border-sky-500/60 bg-sky-500/15 text-sky-700 font-bold dark:text-sky-300'
                                : 'border-violet-500/60 bg-violet-500/15 text-violet-700 font-bold dark:text-violet-300'
                              : 'border-slate-200 bg-white text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200',
                        )}
                      >
                        <span>{displayTxt}</span>
                        {p.tokenId !== undefined && (
                          <span className="rounded bg-black/10 px-1 text-[9px] dark:bg-white/10">
                            {p.tokenId}
                          </span>
                        )}
                      </span>
                    )
                  })}
                </div>
              </div>
              <div className="flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 p-2.5 text-[11px] text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/25 dark:text-amber-200">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  {viewTab === 'mask'
                    ? '绿色为 SFT 计入 Loss 区域（Assistant 输出、工具调用参数与 <|im_end|>），灰色为 label=-100 屏蔽区域（包含 System、Tools 定义、User 与 <tool_response>）。'
                    : '特殊控制符（如 <|im_start|>=151644、</think>=151668、<tool_call>=151657）严格对齐 Qwen 官方 vocab ID；普通中英文子词采用前端近似规则拆分，真实训练请以 tokenizer.encode() 为准。'}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
