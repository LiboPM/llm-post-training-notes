import type { Chapter } from './types'

export const ch8QwenFolder: Chapter = {
  id: 'ch8',
  number: 8,
  slug: 'qwen-folder',
  title: 'Qwen 模型文件夹逐文件全解与 Chat Template 沙盒',
  shortTitle: 'Qwen 文件与模板',
  englishTitle: 'Qwen Model Folder & Chat Template Deep Dive',
  subtitle: '拿真实 Qwen2.5 / Qwen3 / Qwen2.5-VL 目录解剖每个 JSON 与权重分片，逐行读懂 Jinja 模板，并动手交互测试。',
  estimatedMinutes: 35,
  tags: ['config.json', 'tokenizer_config.json', 'Jinja chat_template', 'Qwen3 <think>', 'Qwen-VL', 'safetensors'],
  keyTakeaways: [
    'config.json 决定网络结构：尤其留意 GQA (num_key_value_heads)、head_dim、rope_theta、tie_word_embeddings 与 vocab_size 128 对齐。',
    'generation_config.json 中 Qwen3 思考模式默认 temperature=0.6, top_p=0.95, top_k=20，eos_token_id 包含 [151645, 151643]。',
    'tokenizer_config.json 的 special=true vs false 区分决定了 <tool_call> 与 <think> 能否在 skip_special_tokens=True 后被解析器保留。',
    'Qwen3 chat_template 内置了 Rolling Checkpoint 自动裁剪旧轮 <think> 以及 enable_thinking=False 注入空思考块机制。',
  ],
  sections: [
    {
      id: 'ch8-folder-overview',
      title: '8.1 逐文件透视：下载下来的 Qwen 文件夹里究竟装了什么',
      level: '入门',
      summary: '交互式点击浏览 config.json、generation_config.json、tokenizer 全家桶、safetensors 分片与 VL 视觉配置。',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '无论是从 Hugging Face / ModelScope 拉取模型，还是自己做完 SFT / GRPO 保存出 checkpoint 准备部署到 vLLM / ModelArts，模型目录下十几个文件各自承担明确职责。点击下方交互式文件夹浏览器逐个 inspect：',
          ],
        },
        {
          type: 'interactive',
          id: 'qwen-folder-explorer',
          title: 'Qwen3-8B / Qwen2.5-VL 模型目录逐文件交互浏览器',
          description: '点击左侧任一配置文件或分片索引，查看真实结构与核心字段工程含义。',
        },
        {
          type: 'table',
          title: 'Qwen3 / Qwen2.5 核心特殊 Token ID 速查表',
          headers: ['Token 字符串', 'Token ID', '`special` 属性', '作用与易错点'],
          rows: [
            ['`<|endoftext|>`', '151643', 'true', 'Base 模型 EOS 与 Padding 填充 Token；切勿单独作为 Instruct 对话轮次结束符！'],
            ['`<|im_start|>`', '151644', 'true', 'ChatML 轮次起始符，紧跟 `system`/`user`/`assistant` 与 `\\n`'],
            ['`<|im_end|>`', '151645', 'true', '对话轮次结束符（Chat EOS），SFT 必须计入 Loss，推理停词必含它'],
            ['`<|vision_start|>` / `<|vision_end|>`', '151652 / 151653', 'true', 'Qwen-VL 视觉片段起止定界符'],
            ['`<|image_pad|>` / `<|video_pad|>`', '151655 / 151656', 'true', '图像/视频特征占位符；前向时会被 ViT+PatchMerger 输出向量原地替换'],
            ['`<tool_call>` / `</tool_call>`', '151657 / 151658', 'false', '注意是 `special=false`！因此 `decode(skip_special_tokens=True)` 不会抹掉它，供 Hermes 解析器捕获'],
            ['`<tool_response>` / `</tool_response>`', '151665 / 151666', 'false', '包装工具执行结果，模板会把它放进 `user` 角色轮次里喂回给模型'],
            ['`<think>` / `</think>`', '151667 / 151668', 'false', 'Qwen3 推理思考包裹符；模型卡常见按 `151668` 倒序定位分割思考内容与最终回答'],
          ],
        },
      ],
    },
    {
      id: 'ch8-jinja-line-by-line',
      title: '8.2 逐行精读 Qwen3 chat_template Jinja 源码（含工具调用与思考开关）',
      level: '进阶',
      summary: '为什么 enable_thinking=False 反而会在结尾加上 <think>\\n\\n</think>\\n\\n？多轮工具调用时历史 <think> 怎么被裁剪？',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '在 `tokenizer_config.json` 中，最常引发“训推不一致玄学 Bug”的就是几十行 **Jinja2 `chat_template`**。我们把 Qwen3 官方模板拆成 4 个逻辑模块逐段读懂：',
          ],
        },
        {
          type: 'bullets',
          title: 'Qwen3 chat_template 四大逻辑段解析',
          items: [
            {
              label: '模块 1：System 与 `<tools>` 协议注入',
              detail:
                '如果传入 `tools` 非空，模板会在 `system` 消息末尾自动追加 `# Tools` 段落，把每个 tool dict 用 `| tojson` 序列化并包裹在 `<tools>...</tools>` 文本里（注意 `<tools>` 不是单 Token，是普通 BPE 文本！），并指示模型用 `<tool_call>{"name": ..., "arguments": ...}</tool_call>` XML 标签调用。',
            },
            {
              label: '模块 2：Rolling Checkpoint 逆序扫描（Qwen3 精华）',
              detail:
                '用 `for message in messages[::-1]` 从后往前找**最后一条真正的用户提问**（跳过 `user` 角色包裹的 `<tool_response>`），记下 `ns.last_query_index`。**在此索引之前的旧轮次 Assistant 消息，会剥离 `<think>...</think>` 只留最终答复/工具调用；而在此索引之后（即当前多步工具调用循环中）的所有 `<think>` 完整保留**——既不丢多步计划连贯性，又避免上下文塞满陈旧推理浪费 Token！',
            },
            {
              label: '模块 3：`tool_calls` 与 `tool` 角色折叠规则',
              detail:
                'Qwen3 改进了 `tool_call.arguments` 的类型判断（若已是字符串直接输出，若是 dict 才 `| tojson`，防止旧版双重转义成 `"{\\"a\\":1}"`）。同时连续多条 `role=="tool"` 结果会被合并进同一个 `<|im_start|>user ... <|im_end|>` 轮次内，每条结果各占一个 `<tool_response>...</tool_response>`。',
            },
            {
              label: '模块 4：`enable_thinking` 的“反向直觉”预填开关',
              detail:
                '当 `add_generation_prompt=True` 时，模板统一输出 `<|im_start|>assistant\\n`。若 `enable_thinking` 为 True（默认），什么都不追加，让模型自己从 `<think>` 起手自由思考；若显式设 **`enable_thinking=False`**，模板反而会在后面主动拼上一对空的 **`<think>\\n\\n</think>\\n\\n`**——告诉模型“思考环节已经结束了，立刻吐正文/工具调用”！',
            },
          ],
        },
        {
          type: 'interactive',
          id: 'chat-template-renderer',
          title: '交互式 Qwen Chat Template 实时渲染器与 Token 边界检查器',
          description: '自由增删改系统提示、工具定义、思考内容、工具返回与图像占位符，即时查看 Jinja 渲染输出与 Loss Mask 边界！',
        },
      ],
    },
    {
      id: 'ch8-multimodal-vl',
      title: '8.3 深入多模态：Qwen2.5-VL 视觉预处理、M-RoPE 与 `safetensors`',
      level: '深入',
      summary: '车载多模态感知的一张照片如何变成 <|image_pad|> 序列，以及为什么 safetensors 是唯一生产标准。',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '当你训练 **Qwen2.5-VL / Qwen3-VL** 处理车内外多路摄像头画面时，仅仅看文本 Tokenizer 是不够的，核心关键全部藏在 `preprocessor_config.json` 与 `config.json` 的 `vision_config` 里：',
            '1）**动态原生分辨率与 28×28 缩放对齐**：Qwen2.5-VL 不再强行把所有照片压扁成 `224×224` 或 `448×448`，而是根据 `patch_size=14` 与 `merge_size=2` 把图片宽高对齐到 **`28` 的整数倍**，再按 `min_pixels` 与 `max_pixels` 限制总像素面积。每 $28 \\times 28$ 像素区域经过 ViT + 2×2 PatchMerger 后精确对应 **1 个 `<|image_pad|>` Token**。',
            '2）**M-RoPE（多模态旋转位置编码）**：文本 Token 在 T/H/W 三个位置分量上同步递增；进入 `<|vision_start|>` 后的 `<|image_pad|>` 序列则分别在 H（高）和 W（宽）维度按空间二维坐标赋位置编码（视频则额外沿时间轴 T 递增），让模型天生保留空间方位感（比如准确分辨“屏幕左侧的障碍物”还是“右后视镜盲区”）。',
            '3）**`model.safetensors.index.json` 与权重合并**：7B/8B+ 模型通常会按约 4~5 GB 切分成多个 `.safetensors` 文件。若你用 LoRA 微调后执行 `merge_and_unload()` 导出部署，记得同步验证 `config.json`（特别是 `torch_dtype`、`tie_word_embeddings`）、`generation_config.json`、`tokenizer_config.json` 与 `preprocessor_config.json` 全部完整拷贝到输出目录，缺任何一个 `vLLM` 都可能报错或渲染失真！',
          ],
        },
        {
          type: 'callout',
          tone: 'cockpit',
          title: '车端视觉 Token 数量预算实战经验',
          body: [
            '假如仪表/舱外 1080p 图像直接按默认上限 `max_pixels=12845056` 送入 Qwen2.5-VL，单张图即可膨胀出数千个 `<|image_pad|>` Token，不仅把首字延迟 (TTFT) 拖到几秒，还会在 GRPO `G=8` 采样时迅速撑爆激活与 KV Cache！',
            '实践中常根据座舱看板文字清晰度需求，在训练与推理两端对齐收紧 `min_pixels = 256 * 28 * 28`、`max_pixels = 768 * 28 * 28`（约 256~768 个视觉 Token/图），在车机响应速度与视觉识别精度之间取得最佳平衡。',
          ],
        },
      ],
    },
  ],
}
