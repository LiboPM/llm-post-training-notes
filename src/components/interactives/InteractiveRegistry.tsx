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
import { JevPrimitivesAnim } from './JevPrimitivesAnim'
import { JevCalibrationAnim } from './JevCalibrationAnim'
import { JevGatingRoutingAnim } from './JevGatingRoutingAnim'
import { JevRlcdAnim } from './JevRlcdAnim'
import { SftRlPipelineBridgeAnim } from './SftRlPipelineBridgeAnim'
import { LfDataPipelineAnim } from './LfDataPipelineAnim'
import { VerlStepTimelineAnim } from './VerlStepTimelineAnim'
import { HybridEngineReshardingAnim } from './HybridEngineReshardingAnim'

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
    case 'jev-primitives-vs-llm':
      return <JevPrimitivesAnim />
    case 'jev-calibration-reliability':
      return <JevCalibrationAnim />
    case 'jev-gating-routing':
      return <JevGatingRoutingAnim />
    case 'jev-rlcd-training':
      return <JevRlcdAnim />
    case 'sft-rl-pipeline-bridge':
      return <SftRlPipelineBridgeAnim />
    case 'lf-data-pipeline':
      return <LfDataPipelineAnim />
    case 'verl-step-timeline':
      return <VerlStepTimelineAnim />
    case 'hybrid-engine-resharding':
      return <HybridEngineReshardingAnim />
  }
}
