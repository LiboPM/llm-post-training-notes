import { Badge } from '@/components/ui/badge'
import type { DifficultyLevel } from '@/data/chapters/types'

export function LevelBadge({ level }: { level: DifficultyLevel }) {
  const variant =
    level === '入门' ? 'beginner' : level === '进阶' ? 'intermediate' : 'advanced'
  return <Badge variant={variant}>{level}</Badge>
}
