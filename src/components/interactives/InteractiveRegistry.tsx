import type { InteractiveId } from '@/data/chapters/types'
import { AttentionFlowAnim } from './AttentionFlowAnim'
import { LossMaskingAnim } from './LossMaskingAnim'
import { ExposureBiasAnim } from './ExposureBiasAnim'
import { RlLoopAnim } from './RlLoopAnim'
import { PpoClippingAnim } from './PpoClippingAnim'
import { GrpoNormalizationAnim } from './GrpoNormalizationAnim'
import { AlgorithmMatrix } from './AlgorithmMatrix'
import { ZeroShardingAnim } from './ZeroShardingAnim'
import { RingAllReduceAnim } from './RingAllReduceAnim'
import { MemoryCalculator } from './MemoryCalculator'
import { QwenFolderExplorer } from './QwenFolderExplorer'
import { ChatTemplateRenderer } from './ChatTemplateRenderer'
import { KvCacheAnim } from './KvCacheAnim'
import { PagedAttentionAnim } from './PagedAttentionAnim'
import { SpeculativeDecodingAnim } from './SpeculativeDecodingAnim'
import { SdRejectionSamplingAnim } from './SdRejectionSamplingAnim'
import { EagleFeatureVsTokenAnim } from './EagleFeatureVsTokenAnim'
import { EagleTreeAttentionAnim } from './EagleTreeAttentionAnim'
import { Eagle3TttFusionAnim } from './Eagle3TttFusionAnim'

export function InteractiveEmbed({ id }: { id: InteractiveId }) {
  switch (id) {
    case 'attention-flow':
      return <AttentionFlowAnim />
    case 'loss-masking':
      return <LossMaskingAnim />
    case 'exposure-bias':
      return <ExposureBiasAnim />
    case 'rl-loop':
      return <RlLoopAnim />
    case 'ppo-clipping':
      return <PpoClippingAnim />
    case 'grpo-normalization':
      return <GrpoNormalizationAnim />
    case 'algorithm-matrix':
      return <AlgorithmMatrix />
    case 'zero-sharding':
      return <ZeroShardingAnim />
    case 'ring-all-reduce':
      return <RingAllReduceAnim />
    case 'memory-calculator':
      return <MemoryCalculator />
    case 'qwen-folder-explorer':
      return <QwenFolderExplorer />
    case 'chat-template-renderer':
      return <ChatTemplateRenderer />
    case 'kv-cache':
      return <KvCacheAnim />
    case 'paged-attention':
      return <PagedAttentionAnim />
    case 'speculative-decoding':
      return <SpeculativeDecodingAnim />
    case 'sd-rejection-sampling':
      return <SdRejectionSamplingAnim />
    case 'eagle-feature-vs-token':
      return <EagleFeatureVsTokenAnim />
    case 'eagle-tree-attention':
      return <EagleTreeAttentionAnim />
    case 'eagle3-ttt-fusion':
      return <Eagle3TttFusionAnim />
  }
}
