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
import { BpeMergeAnim } from './BpeMergeAnim'
import { EmbeddingSpaceAnim } from './EmbeddingSpaceAnim'
import { AttentionNumericAnim } from './AttentionNumericAnim'
import { RopeRotationAnim } from './RopeRotationAnim'
import { TransformerPipelineAnim } from './TransformerPipelineAnim'
import { DuplexTimelineAnim } from './DuplexTimelineAnim'
import { DuplexTokenLayoutViz } from './DuplexTokenLayoutViz'
import { DuplexDataSynthAnim } from './DuplexDataSynthAnim'
import { DuplexTrainingPipelineExplorer } from './DuplexTrainingPipelineExplorer'
import { MtpSpeculativeAnim } from './MtpSpeculativeAnim'
import { SophonAudioPipelineAnim } from './SophonAudioPipelineAnim'
import { SophonSwigluAnim } from './SophonSwigluAnim'
import { SophonDistillationAnim } from './SophonDistillationAnim'
import { SophonPlaceholderSwapAnim } from './SophonPlaceholderSwapAnim'

export function InteractiveEmbed({ id, variant }: { id: InteractiveId; variant?: string }) {
  switch (id) {
    case 'attention-flow':
      return <AttentionFlowAnim initialMode={variant === 'bpe' ? 'bpe' : 'attention'} />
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
    case 'bpe-merge':
      return <BpeMergeAnim />
    case 'embedding-space':
      return <EmbeddingSpaceAnim />
    case 'attention-numeric':
      return <AttentionNumericAnim />
    case 'rope-rotation':
      return <RopeRotationAnim />
    case 'transformer-pipeline':
      return <TransformerPipelineAnim />
    case 'duplex-timeline':
      return <DuplexTimelineAnim />
    case 'duplex-token-layout':
      return <DuplexTokenLayoutViz />
    case 'duplex-data-synth':
      return <DuplexDataSynthAnim />
    case 'duplex-training-pipeline':
      return <DuplexTrainingPipelineExplorer />
    case 'mtp-speculative':
      return <MtpSpeculativeAnim />
    case 'sophon-audio-pipeline':
      return <SophonAudioPipelineAnim />
    case 'sophon-swiglu':
      return <SophonSwigluAnim />
    case 'sophon-distillation':
      return <SophonDistillationAnim />
    case 'sophon-placeholder-swap':
      return <SophonPlaceholderSwapAnim />
  }
}
