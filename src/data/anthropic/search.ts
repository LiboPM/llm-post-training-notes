import type { AnthropicPost } from './types'

export function postSearchText(p: AnthropicPost): string {
  return [
    p.pointTitle,
    p.originalTitle,
    p.oneLiner,
    p.bullets.join(' '),
    p.tags.join(' '),
    p.keywords.join(' '),
    p.updateNote ?? '',
    p.author ?? '',
  ]
    .join(' ')
    .toLowerCase()
}
