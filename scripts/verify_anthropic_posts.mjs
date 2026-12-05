// 校验 Anthropic 工程技术点数据：字段齐全、URL 为 canonical /research/ 链接、tags 合法、slug 唯一、按日期新到旧排序。
// 运行：pnpm verify:anthropic（依赖 Node 22.18+ 的原生 TypeScript 类型剥离）
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = path.resolve(import.meta.dirname, '..')
const load = (p) => import(pathToFileURL(path.join(root, p)).href)

const { ANTHROPIC_POSTS: posts } = await load('src/data/anthropic/posts.ts')
const { ANTHROPIC_TAGS: allowedTags } = await load('src/data/anthropic/types.ts')

const errors = []
const err = (slug, msg) => errors.push(`[${slug}] ${msg}`)
const nonEmpty = (v) => typeof v === 'string' && v.trim().length > 0
const validDate = (d) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false
  const t = new Date(`${d}T00:00:00Z`)
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d
}

if (!Array.isArray(posts) || posts.length === 0) errors.push('ANTHROPIC_POSTS 为空')

const seen = new Set()
posts.forEach((p, i) => {
  const id = p.slug || `#${i}`
  if (!nonEmpty(p.slug)) err(id, '缺少 slug')
  else if (seen.has(p.slug)) err(id, 'slug 重复')
  seen.add(p.slug)

  if (!validDate(p.date)) err(id, `date 不是合法的 YYYY-MM-DD：${p.date}`)
  if (!nonEmpty(p.pointTitle)) err(id, '缺少技术点标题 pointTitle')
  if (!nonEmpty(p.originalTitle)) err(id, '缺少原文英文标题 originalTitle')
  if (!nonEmpty(p.oneLiner)) err(id, '缺少 oneLiner')
  if (!nonEmpty(p.relevance)) err(id, '缺少编者解读 relevance')

  if (!nonEmpty(p.url)) err(id, '缺少原文 URL')
  else {
    if (!/^https:\/\/www\.anthropic\.com\/research\/[^\s/?#]+$/.test(p.url))
      err(id, `url 必须是 https://www.anthropic.com/research/<slug>：${p.url}`)
    else if (p.url.split('/').pop() !== p.slug) err(id, `slug 与 url 末段不一致：${p.slug} vs ${p.url}`)
  }

  if (!Array.isArray(p.tags) || p.tags.length === 0) err(id, '缺少 tags')
  else {
    for (const t of p.tags) if (!allowedTags.includes(t)) err(id, `未知标签：${t}`)
    if (new Set(p.tags).size !== p.tags.length) err(id, 'tags 内有重复')
  }

  if (!Array.isArray(p.bullets) || p.bullets.length < 3 || p.bullets.length > 6)
    err(id, `技术要点需为 3–6 条，当前 ${p.bullets?.length ?? 0}`)
  else if (p.bullets.some((b) => !nonEmpty(b))) err(id, '存在空的技术要点')
  if (!Array.isArray(p.keywords)) err(id, 'keywords 必须是数组')

  if (i > 0 && validDate(p.date) && validDate(posts[i - 1].date) && p.date > posts[i - 1].date)
    err(id, `排序错误：${p.date} 出现在更早的 ${posts[i - 1].date} 之后，数组必须新到旧`)
})

const { CLAUDE_CODE_GUIDE: guide } = await load('src/data/anthropic/guide.ts')
for (const u of [guide.homeUrl, guide.prefaceUrl, ...guide.parts.map((x) => x.href).filter(Boolean)]) {
  if (!u.startsWith('https://bcefghj.github.io/claude-code-complete-guide_v2/')) err('guide', `延伸阅读链接必须指向书的站点：${u}`)
  if (/github\.com/.test(u)) err('guide', `不得链接源码仓库：${u}`)
}

if (errors.length) {
  console.error(`verify:anthropic 失败（${errors.length} 个问题）：`)
  for (const e of errors) console.error(`  - ${e}`)
  process.exit(1)
}
const years = [...new Set(posts.map((p) => p.date.slice(0, 4)))].join(' / ')
console.log(
  `verify:anthropic OK：${posts.length} 篇，${posts[posts.length - 1].date} .. ${posts[0].date}（${years}），字段、URL、标签与排序均通过。`,
)
