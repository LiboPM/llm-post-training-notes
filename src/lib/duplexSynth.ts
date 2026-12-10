export const FRAME = 0.08 // 80 ms per frame

export interface Seg {
  who: 'user' | 'assistant'
  start: number
  end: number
  text: string
}

export type TurnTuple = [userText: string, userDur: number, botText: string, botDur: number]

export type UserFrameLabel = 'quiet' | 'talk'
export type BotFrameLabel = 'SILENCE' | 'SPEAK' | 'EPAD'

export interface UniformRng {
  uniform: (min: number, max: number) => number
}

export function createSeededRng(seed = 42): UniformRng {
  let state = seed >>> 0
  const nextFloat = () => {
    state = (1664525 * state + 1013904223) >>> 0
    return state / 0x100000000
  }
  return {
    uniform(min: number, max: number) {
      return min + nextFloat() * (max - min)
    },
  }
}

export function buildTurnTaking(
  turns: TurnTuple[],
  gap = 0.8,
  userGap: [number, number] = [0.5, 3.0],
  rng: UniformRng = createSeededRng(0),
): Seg[] {
  let t = 0.0
  const segs: Seg[] = []
  for (const [userText, userDur, botText, botDur] of turns) {
    segs.push({ who: 'user', start: t, end: t + userDur, text: userText })
    t += userDur + gap
    segs.push({ who: 'assistant', start: t, end: t + botDur, text: botText })
    t += botDur + rng.uniform(userGap[0], userGap[1])
  }
  return segs
}

export function buildInterruption(
  userText: string,
  userDur: number,
  botText: string,
  botDur: number,
  interruptAt: number,
  interruptText: string,
  interruptDur: number,
  reactDelay: number,
  gap = 0.8,
): Seg[] {
  const segs: Seg[] = [{ who: 'user', start: 0.0, end: userDur, text: userText }]
  const botStart = userDur + gap
  const user2Start = botStart + interruptAt
  const botStop = Math.min(botStart + botDur, user2Start + reactDelay)
  segs.push({ who: 'assistant', start: botStart, end: botStop, text: botText })
  segs.push({ who: 'user', start: user2Start, end: user2Start + interruptDur, text: interruptText })
  return segs
}

export function frameLabels(
  segs: Seg[],
  total?: number,
): { usr: UserFrameLabel[]; bot: BotFrameLabel[] } {
  const maxEnd = segs.reduce((acc, s) => Math.max(acc, s.end), 0)
  const totalSec = total ?? maxEnd + FRAME
  const n = Math.round(totalSec / FRAME)
  const bot: BotFrameLabel[] = Array.from({ length: n }, () => 'SILENCE')
  const usr: UserFrameLabel[] = Array.from({ length: n }, () => 'quiet')

  for (const s of segs) {
    const a = Math.round(s.start / FRAME)
    const b = Math.round(s.end / FRAME)
    for (let i = Math.max(0, a); i < Math.min(b, n); i += 1) {
      if (s.who === 'assistant') {
        bot[i] = 'SPEAK'
      } else {
        usr[i] = 'talk'
      }
    }
    if (s.who === 'assistant' && b >= 0 && b < n) {
      bot[b] = 'EPAD'
    }
  }
  return { usr, bot }
}

export function timingOnlyNegative(
  segs: Seg[],
  kind: 'turn' | 'interrupt',
  rng: UniformRng = createSeededRng(1),
  overrideValue?: number,
): Seg[] {
  const out: Seg[] = segs.map((s) => ({ ...s }))
  if (kind === 'turn') {
    const user0 = out.find((s) => s.who === 'user')
    const bot0 = out.find((s) => s.who === 'assistant')
    if (bot0 && user0) {
      const targetGap = overrideValue ?? rng.uniform(2.0, 5.0)
      const currentGap = bot0.start - user0.end
      const shift = targetGap - currentGap
      bot0.start += shift
      bot0.end += shift
    }
  } else if (kind === 'interrupt') {
    const userSegs = out.filter((s) => s.who === 'user')
    const user2 = userSegs[userSegs.length - 1]
    const bot = out.find((s) => s.who === 'assistant')
    if (user2 && bot) {
      const negDelay = overrideValue ?? rng.uniform(3.0, 5.0)
      bot.end = user2.start + negDelay
    }
  }
  return out
}

export function durationStats(segs: Seg[], refUserEnd: number): { response_gap: number } {
  const bot = segs.find((s) => s.who === 'assistant')
  if (!bot) return { response_gap: 0 }
  return { response_gap: Number((bot.start - refUserEnd).toFixed(2)) }
}

export function countFrameStats(usr: UserFrameLabel[], bot: BotFrameLabel[]) {
  let botSpeakFrames = 0
  let overlapFrames = 0
  for (let i = 0; i < Math.min(usr.length, bot.length); i += 1) {
    if (bot[i] === 'SPEAK') botSpeakFrames += 1
    if (usr[i] === 'talk' && bot[i] === 'SPEAK') overlapFrames += 1
  }
  return {
    totalFrames: bot.length,
    botSpeakFrames,
    overlapFrames,
    overlapSec: Number((overlapFrames * FRAME).toFixed(2)),
  }
}
