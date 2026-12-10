import { ch1Foundations } from './ch1-foundations'
import { ch2SftFlow } from './ch2-sft-flow'
import { ch3SftPrinciples } from './ch3-sft-principles'
import { ch4RlFlow } from './ch4-rl-flow'
import { ch5RlPrinciples } from './ch5-rl-principles'
import { ch6RlAlgorithms } from './ch6-rl-algorithms'
import { ch7HardwareCodesign } from './ch7-hardware-codesign'
import { ch8QwenFolder } from './ch8-qwen-folder'
import { ch9Inference } from './ch9-inference'
import { ch10Jev } from './ch10-jev'
import { ch11VerlLlamaFactory } from './ch11-verl-llamafactory'
import { ch12FullDuplex } from './ch12-full-duplex'
import { ch13Mtp } from './ch13-mtp'
import { ch14SophonQwen4 } from './ch14-sophon-qwen4'
import type { Chapter } from './types'

export const CHAPTERS: Chapter[] = [
  ch1Foundations,
  ch2SftFlow,
  ch3SftPrinciples,
  ch4RlFlow,
  ch5RlPrinciples,
  ch6RlAlgorithms,
  ch7HardwareCodesign,
  ch8QwenFolder,
  ch9Inference,
  ch10Jev,
  ch11VerlLlamaFactory,
  ch12FullDuplex,
  ch13Mtp,
  ch14SophonQwen4,
]

export function getChapterBySlug(slug: string): Chapter | undefined {
  return CHAPTERS.find((c) => c.slug === slug)
}

export function getTotalSectionsCount(): number {
  return CHAPTERS.reduce((acc, ch) => acc + ch.sections.length, 0)
}
