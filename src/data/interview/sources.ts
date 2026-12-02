import type { InterviewSource } from './types'

/**
 * 面经来源登记表。
 * 规则：只登记检索时实际打开并读过正文的公开页面；URL 原样保存；
 * 牛客页面常仅显示“05-02”之类无年份日期，dateNote 如实保留，不臆测年份。
 */
export const SOURCES: InterviewSource[] = [
  // ───────── 字节跳动 ─────────
  { id: 'by-nc-1', company: '字节', platform: '牛客网', title: '字节暑期大模型算法实习一面分享', url: 'https://www.nowcoder.com/feed/main/detail/e089fb6678594fcd91645792d08ca2c8', dateNote: '页面显示 05-02（未标年份）', kind: '亲历帖' },
  { id: 'by-nc-2', company: '字节', platform: '牛客网', title: '字节大模型日常实习一面面经', url: 'https://www.nowcoder.com/feed/main/detail/da2c88bc9d324a34a4334dbb73151ca1', dateNote: '页面显示 02-06（未标年份）', kind: '亲历帖' },
  { id: 'by-nc-3', company: '字节', platform: '牛客网', title: '字节大模型算法暑期实习面经（一二三面）', url: 'https://www.nowcoder.com/feed/main/detail/0a36b958ef864c8db004bd45694ec9a6', dateNote: '页面显示 05-08（未标年份）', kind: '亲历帖' },
  { id: 'by-nc-4', company: '字节', platform: '牛客网', title: '26届秋招｜字节大模型算法岗面经', url: 'https://www.nowcoder.com/feed/main/detail/029a292419294b4a8227acde5a00124b', dateNote: '2025-11-01', kind: '亲历帖' },
  { id: 'by-nc-5', company: '字节', platform: '牛客网', title: '字节大模型算法岗三面面经（整理答案版）', url: 'https://www.nowcoder.com/feed/main/detail/0533ab4bb1cd44fdac1920483c40e231', dateNote: '页面显示 03-29（未标年份）', kind: '亲历帖', note: '帖内含作者自带的参考答案，仅作线索，不当作权威答案。' },
  { id: 'by-nc-6', company: '字节', platform: '牛客网', title: '重在参与:字节多模态大模型算法岗面经', url: 'https://www.nowcoder.com/feed/main/detail/7604918efc574981a47d32337939a6a3', dateNote: '页面显示 02-10（未标年份）', kind: '亲历帖' },
  { id: 'by-nc-7', company: '字节', platform: '牛客网', title: '字节｜多模态大模型算法一面', url: 'https://www.nowcoder.com/feed/main/detail/d3bf42da7de1444face03a3f64532be0', dateNote: '页面显示 07-25（未标年份）', kind: '亲历帖' },
  { id: 'by-nc-8', company: '字节', platform: '牛客网', title: '字节 豆包AI大模型(日常) 二面', url: 'https://www.nowcoder.com/discuss/929100802218553344', dateNote: '页面显示 09-14（未标年份）', kind: '亲历帖', note: '帖子偏 Agent 应用开发方向，主要用于 Agent 工程类题目。' },
  { id: 'by-ms-1', company: '字节', platform: '面试库 (mshiku)', title: '字节跳动 · 后训练 一面_28道真题', url: 'https://mshiku.com/e/16527/', dateNote: '页面未标注日期', kind: '聚合站整理', note: '聚合站整理，含站点自带“参考答法”，本站不直接采信。' },
  { id: 'by-ms-2', company: '字节', platform: '面试库 (mshiku)', title: '字节跳动 · 算法工程师 一二三面（26届校招，多模态大模型）', url: 'https://mshiku.com/e/4078/', dateNote: '页面未标注日期', kind: '聚合站整理' },
  { id: 'by-ml-1', company: '字节', platform: '面试真题站 (mianlingai)', title: '10.28 字节大模型实习算法一面：DPO/PPO/GRPO 与手撕 MHA', url: 'https://mj.mianlingai.com/interview/bytedance-llm-algo-intern-2933957/', dateNote: '标题标注 10.28（未标年份）', kind: '聚合站整理' },
  { id: 'by-ml-2', company: '字节', platform: '面试真题站 (mianlingai)', title: '10.22 字节跳动大模型算法三面：Transformer 复杂度推导与训练工程追问', url: 'https://mj.mianlingai.com/interview/bytedance-llm-algorithm-2931321/', dateNote: '标题标注 10.22（未标年份）', kind: '聚合站整理' },
  { id: 'by-ml-3', company: '字节', platform: '面试真题站 (mianlingai)', title: '字节大模型算法三面：从 Transformer 复杂度推到成本结构', url: 'https://mj.mianlingai.com/interview/bytedance-llm-algorithm-third-round-946798743163088896/', dateNote: '页面未标注日期', kind: '聚合站整理', note: '与 by-ml-2 题目高度重叠，可能是同一场面试的不同整理版本；统计“高频”时按两篇保守计入。' },
  { id: 'by-mst-1', company: '字节', platform: '面栈 (MianStack)', title: '字节跳动 · 大模型算法面经 · 一面 · 2026-04-12', url: 'https://mianstack.com/interview/mj-nc-2026-1859/?view=questions', dateNote: '2026-04-12', kind: '聚合站整理', note: '站点注明转载自牛客原帖。' },
  { id: 'by-mds-1', company: '字节', platform: '面试大师 (mianshidashi)', title: '多轮对话 Agent 做强化学习时，reward 应如何设计…（字节跳动 算法面经解析）', url: 'https://mianshidashi.cn/interview-questions/bytedance/algorithm-engineer/bytedance-algorithm-multiturn-agent-rl-reward-design', dateNote: '站点标注 2026 年 6 月整理', kind: '聚合站整理', note: '站点自述“来源只支持字节/懂车帝 Agent 算法实习面试问到多轮对话强化学习”，不含内部 reward 细节。' },
  { id: 'by-mds-2', company: '字节', platform: '面试大师 (mianshidashi)', title: 'Function Call / Agent 工具调用不正确时，如何用 SFT 或 GRPO 设计数据与奖励函数…（字节跳动 AI 应用开发面经解析）', url: 'https://mianshidashi.cn/interview-questions/bytedance/ai-application-development/bytedance-ai-application-function-call-grpo-training', dateNote: '站点标注 2026 年 6 月整理', kind: '聚合站整理' },
  { id: 'by-rp-1', company: '字节', platform: 'RoboPrep', title: '字节跳动 Seed｜字节seed多模态一面面经', url: 'https://robo-prep.vercel.app/interviews/bytedance-seed-2026-06-019200', dateNote: '2026 夏季', kind: '亲历帖' },

  // ───────── 阿里巴巴 ─────────
  { id: 'al-163', company: '阿里', platform: '网易订阅', title: '大模型面经 - 通义实验室（作者：小森）', url: 'https://www.163.com/dy/article/JQURFD8L0553URHV.html', dateNote: '2025-03-18', kind: '亲历帖' },
  { id: 'al-csdn-1', company: '阿里', platform: 'CSDN（魔乐社区）', title: '阿里通义实验室大模型方向三轮面试经历', url: 'https://modelers.csdn.net/69a560787bbde9200b9ba3a3.html', dateNote: '2025-09-09', kind: '亲历帖', note: '内容与 al-163 几乎一致，疑似转载；统计“高频”时二者只计一篇。' },
  { id: 'al-nc-1', company: '阿里', platform: '牛客网', title: '阿里面经-阿里大模型算法岗面经-01（含面经 02、04）', url: 'https://www.nowcoder.com/discuss/923309531445071872', dateNote: '帖内标注 2026 年 5~7 月多场', kind: '亲历帖' },
  { id: 'al-nc-2', company: '阿里', platform: '牛客网', title: '阿里千问C端算法实习一面', url: 'https://www.nowcoder.com/feed/main/detail/0a27ed2afed74ad2b6bc3eadb3bdf32e', dateNote: '页面显示 08-10（未标年份）', kind: '亲历帖' },
  { id: 'al-ms-1', company: '阿里', platform: '面试库 (mshiku)', title: '阿里巴巴 · 大模型算法 面试（9月，已offer）_11道真题', url: 'https://mshiku.com/e/14868/', dateNote: '页面称 9 月投稿（未标年份）', kind: '聚合站整理', note: '聚合站整理，含站点自带“参考答法”，本站不直接采信。' },
  { id: 'al-ms-2', company: '阿里', platform: '面试库 (mshiku)', title: '阿里 · 大模型算法 面经高频考点盘点（2025，阿里系）', url: 'https://mshiku.com/e/2987/', dateNote: '页面称统计 2025 年牛客阿里系面经', kind: '汇总统计', note: '这是对多篇面经的词频统计，不是单场面试记录；统计数字为原作者所述，本站未复核。' },
  { id: 'al-ms-3', company: '阿里', platform: '面试库 (mshiku)', title: '阿里巴巴 · 通义实验室 一面（2025 秋招，大模型方向）', url: 'https://mshiku.com/e/14719/', dateNote: '2025 秋招', kind: '聚合站整理' },
  { id: 'al-csdn-2', company: '阿里', platform: 'CSDN（智能体开发者社区）', title: '大模型算法面试全攻略：百度、腾讯、阿里三巨头面试经验分享', url: 'https://adg.csdn.net/69730f06437a6b40336b72fa.html', dateNote: '页面未标注日期', kind: '亲历帖', note: '同一帖含腾讯 PCG 与阿里淘天多模态两部分；按公司分别引用。' },

  // ───────── 腾讯 ─────────
  { id: 'tx-mst-1', company: '腾讯', platform: '面栈 (MianStack)', title: '腾讯 · 后训练面经 · 一面、二面（CSIG，日常实习）', url: 'https://mianstack.com/interview/mj-nc-2026-0872/', dateNote: '2026-10-11', kind: '聚合站整理', note: '站点注明转载自牛客原帖《腾讯日常实习csig业务后训练一二面面经》。' },
  { id: 'tx-nc-1', company: '腾讯', platform: '牛客网', title: '腾讯大模型算法岗一二面面经', url: 'https://www.nowcoder.com/feed/main/detail/c46b16d3177a446fa0b04e19dfc2eb6c', dateNote: '页面显示 11-29（未标年份）', kind: '亲历帖' },
  { id: 'tx-nc-2', company: '腾讯', platform: '牛客网', title: '腾讯混元多模态一面', url: 'https://www.nowcoder.com/feed/main/detail/fba49ebe6edf46d2b497499352bf343f', dateNote: '页面未显示日期', kind: '亲历帖' },
  { id: 'tx-nc-3', company: '腾讯', platform: '牛客网', title: '鹅厂面试官："你做了三个月 RAG，召回率多少？"腾讯面经超全整理', url: 'https://www.nowcoder.com/discuss/878945851924627456', dateNote: '帖内样本日期为 2026-04', kind: '汇总统计', note: '作者对 15 篇腾讯面经的转述整理，偏 AI 应用 / Agent 开发方向。' },
  { id: 'tx-csdn-1', company: '腾讯', platform: 'CSDN（脑启社区）', title: '【腾讯混元面经】大模型面试全解析：从训练流程到RLHF', url: 'https://nanhubrain.csdn.net/6a1d3fa2662f9a54cb78bb23.html', dateNote: '2025-09-08', kind: '亲历帖' },
  { id: 'tx-csdn-2', company: '腾讯', platform: 'CSDN（智能体开发者社区）', title: '【腾讯大模型一面面经】从LoRA到GRPO，八股+代码+项目全方位解析', url: 'https://adg.csdn.net/69708b9c437a6b40336aa4cf.html', dateNote: '2025-10-05', kind: '亲历帖' },
  { id: 'tx-mst-2', company: '腾讯', platform: '面栈 (MianStack)', title: '腾讯元宝 · 面经合集 · 一面、二面 · 2026-07-03', url: 'https://mianstack.com/interview/mj-xhs-2026-0531/', dateNote: '2026-07-03', kind: '聚合站整理', note: '偏 AI 应用 / Agent 开发社招。' },
  { id: 'tx-jd', company: '腾讯', platform: 'OfferSeek（招聘聚合）', title: '混元多模态-全模态Agentic Model研究（岗位描述）', url: 'https://offerseek.ai/jobs/152694', dateNote: '页面更新于 2026/11/14', kind: '岗位描述', note: '岗位描述，只用于说明技能方向，不是面试真题。' },
  { id: 'tx-csdn-pcg', company: '腾讯', platform: 'CSDN（智能体开发者社区）', title: '大模型算法面试全攻略：百度、腾讯、阿里三巨头面试经验分享（腾讯 PCG 部分）', url: 'https://adg.csdn.net/69730f06437a6b40336b72fa.html', dateNote: '页面未标注日期', kind: '亲历帖', note: '与 al-csdn-2 为同一帖的腾讯部分。' },

  // ───────── 综合参考 ─────────
  { id: 'x-nc-infra', company: '综合', platform: '牛客网', title: 'AI infra 人才库面经总结', url: 'https://www.nowcoder.com/feed/main/detail/371046883e184a9386d9b44532e1a34f', dateNote: '页面显示 03-03（未标年份）', kind: '汇总统计', note: '未注明具体公司，故标为综合；偏 AI Infra 方向。' },
  { id: 'x-keep-1', company: '综合', platform: '个人博客 (keepkeen.github.io)', title: '2025—2026 国内大模型算法岗招聘、面经与笔试汇总', url: 'https://keepkeen.github.io/blog/llm-recruit-interview-roundup/', dateNote: '更新至 2026-09-08', kind: '汇总统计', note: '作者对公开面经的证据分级汇总；本站仅引用其对“公司/方向”的概括性信息。' },
  { id: 'x-keep-2', company: '综合', platform: '个人博客 (keepkeen.github.io)', title: '2025—2027 大模型算法岗题库与证据账本', url: 'https://keepkeen.github.io/blog/llm-algo-interview-evidence/', dateNote: '页面未标注更新日期', kind: '汇总统计', note: '含字节 / 阿里 / 腾讯多条带证据等级的公开复盘摘要。' },
  { id: 'x-mst-topic', company: '综合', platform: '面栈 (MianStack)', title: 'PPO、DPO、GRPO，后训练面试怎么区分？｜题目与参考回答', url: 'https://mianstack.com/topics/posttraining-ppo-dpo-grpo/', dateNote: '页面未标注日期', kind: '聚合站整理', note: '按题聚合了 19 篇面经的题面；参考回答为站点自撰。' },
  { id: 'x-zero-3d', company: '综合', platform: '个人博客 (ricardokevins.github.io)', title: '大模型面试题库 · ZeRO 与 3D 并行深度解析（显存定量分析）', url: 'https://ricardokevins.github.io/notes/llm-interview-question-bank/chapters/028.html', dateNote: '页面未标注日期', kind: 'GitHub 题库', note: '用于核对显存估算口径，非面经。' },
  { id: 'x-gh-1', company: '综合', platform: 'GitHub', title: 'Imironman123/llm-interview-notes：大模型面试面经合集（497 题）', url: 'https://github.com/Imironman123/llm-interview-notes', dateNote: '仓库 README', kind: 'GitHub 题库' },
  { id: 'x-gh-2', company: '综合', platform: 'GitHub', title: 'km1994/LLMs_interview_notes：大模型面试宝典', url: 'https://github.com/km1994/LLMs_interview_notes', dateNote: '仓库 README', kind: 'GitHub 题库' },
  { id: 'x-gh-3', company: '综合', platform: 'GitHub', title: 'MisterBooo/llm-interview-questions：大模型面试题图解 100', url: 'https://github.com/MisterBooo/llm-interview-questions', dateNote: '仓库 README', kind: 'GitHub 题库' },
  { id: 'x-gh-4', company: '综合', platform: 'GitHub', title: 'zieang88888/llm-interview-zh：大模型面试 100 问', url: 'https://github.com/zieang88888/llm-interview-zh', dateNote: '仓库 README', kind: 'GitHub 题库' },
]

export const SOURCE_MAP: Record<string, InterviewSource> = Object.fromEntries(
  SOURCES.map((s) => [s.id, s]),
)

/** 统计“高频”时需要合并的转载关系：key 的内容并入 value。 */
export const DUPLICATE_OF: Record<string, string> = {
  'al-csdn-1': 'al-163',
  'by-ml-3': 'by-ml-2',
}
