// 校验面经内嵌位置表：每道题 / 每道手撕题都有位置，位置指向真实存在的章节小节，且没有多余的键。
// 运行：node scripts/verify_interview_placement.mjs
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8')

const questionIds = []
const qDir = 'src/data/interview/questions'
for (const f of fs.readdirSync(path.join(root, qDir))) {
  for (const m of read(`${qDir}/${f}`).matchAll(/^ {4}id: '([^']+)'/gm)) questionIds.push(m[1])
}

const codingIds = [...read('src/data/interview/coding.ts').matchAll(/^ {4}id: '([^']+)'/gm)].map((m) => m[1])

const sectionIds = new Set()
const chapterDir = 'src/data/chapters'
const chapterFiles = fs.readdirSync(path.join(root, chapterDir)).filter((f) => /^ch\d/.test(f))
const refs = new Set()
for (const f of chapterFiles) {
  const src = read(`${chapterDir}/${f}`)
  const slug = src.match(/slug: '([^']+)'/)?.[1]
  for (const m of src.matchAll(/^ {6}id: '(ch\d+-[^']+)'/gm)) refs.add(`${slug}#${m[1]}`)
}

const placementSrc = read('src/data/interview/placement.ts')
const [qBlock, cBlock] = placementSrc.split('export const CODING_PLACEMENTS')
const parse = (block) => {
  const out = new Map()
  for (const m of block.matchAll(/^ {2}'?([\w-]+)'?: \[([^\]]*)\]/gm)) {
    out.set(m[1], [...m[2].matchAll(/'([^']+)'/g)].map((x) => x[1]))
  }
  return out
}
const qMap = parse(qBlock)
const cMap = parse(cBlock)

const errors = []
const check = (kind, ids, map) => {
  for (const id of ids) {
    const list = map.get(id)
    if (!list || list.length === 0) errors.push(`${kind} ${id}: 没有内嵌位置`)
    else for (const ref of list) if (!refs.has(ref)) errors.push(`${kind} ${id}: 位置 ${ref} 不存在`)
  }
  for (const id of map.keys()) if (!ids.includes(id)) errors.push(`${kind} ${id}: 位置表中多余的键`)
}
check('question', questionIds, qMap)
check('coding', codingIds, cMap)
void sectionIds

if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}
const perSection = new Map()
for (const list of [...qMap.values(), ...cMap.values()]) for (const r of list) perSection.set(r, (perSection.get(r) ?? 0) + 1)
console.log(`OK  ${questionIds.length} 道题 + ${codingIds.length} 道手撕均已内嵌；覆盖 ${perSection.size}/${refs.size} 个小节`)
console.log('每小节条数:', [...perSection.entries()].map(([k, v]) => `${k.split('#')[1]}=${v}`).join(' '))
