export interface GuidePart {
  label: string
  title: string
  /** 仅填已核实存在的页面；未核实的篇章只展示标题，不生成链接 */
  href?: string
}

const BASE = 'https://bcefghj.github.io/claude-code-complete-guide_v2/'

export const CLAUDE_CODE_GUIDE = {
  title: '《Claude Code 完全指南 V2》',
  subtitle: '第三方源码导读 · 作者 bcefghj · 未声明许可证',
  homeUrl: BASE,
  prefaceUrl: `${BASE}part00-preface/`,
  summary:
    '这是社区作者 bcefghj 基于 2026 年 3 月 Claude Code npm 包意外附带的 source map 还原出的约 51 万行 TypeScript 写成的源码导读，共 20 篇约 200 页，覆盖 Agent 核心循环、提示词拼装、工具系统、权限与安全、上下文压缩、记忆、多 Agent、Hooks/Skills/Plugins、性能成本等主题，并附 8 个实战 Lab。它不是官方文档，也没有声明许可证；素材来自泄露源码，阅读时请自行评估合规性，官方做法以 Anthropic 文档和工程博客为准。',
  disclaimer:
    '本站仅提供带说明的外链引用：不复制、改写或镜像该书内容，也不链接任何源码仓库。作者为个人，书籍自 2026-04-03 起无更新记录，章节质量未经本站逐章核实。',
  topicHint:
    '书中第 5、8、9、10、16 篇的主题大致对应工程博客里的上下文工程、记忆、多智能体与 Skills 等话题；仅为主题对应，本站没有逐页核对书中说法是否与官方博客一致。',
  parts: [
    { label: '前言', title: '关于本书、学习路线图、术语表、环境搭建', href: `${BASE}part00-preface/` },
    { label: '第 1 篇', title: '背景故事' },
    { label: '第 2 篇', title: '小白快速上手' },
    { label: '第 3 篇', title: '架构全景' },
    { label: '第 4 篇', title: '核心循环（QueryEngine）' },
    { label: '第 5 篇', title: '提示词工程', href: `${BASE}part05-prompt-engineering/` },
    { label: '第 6 篇', title: '工具系统' },
    { label: '第 7 篇', title: '权限与安全' },
    { label: '第 8 篇', title: '上下文管理', href: `${BASE}part08-context-management/` },
    { label: '第 9 篇', title: '记忆系统' },
    { label: '第 10 篇', title: '多 Agent 系统', href: `${BASE}part10-multi-agent/` },
    { label: '第 11 篇', title: '终端 UI' },
    { label: '第 12 篇', title: 'Bridge 桥接' },
    { label: '第 13 篇', title: '状态管理' },
    { label: '第 14 篇', title: '服务与集成' },
    { label: '第 15 篇', title: '隐藏功能' },
    { label: '第 16 篇', title: 'Hooks / Skills / Plugins', href: `${BASE}part16-hooks-skills-plugins/` },
    { label: '第 17 篇', title: '性能与成本' },
    { label: '第 18 篇', title: '遥测与生命周期' },
    { label: '第 19 篇', title: '实战 Lab（Lab 1 到 Lab 8）' },
    { label: '第 20 篇', title: '总结与展望' },
    { label: '附录', title: '源码文件索引、命令速查表、自测题、推荐阅读、中英术语对照' },
  ] satisfies GuidePart[],
}
