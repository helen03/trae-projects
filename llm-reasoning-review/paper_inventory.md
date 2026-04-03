# LLM Reasoning Literature Review - Paper Inventory

**Source Folder:** `/Users/liuyanjun/Downloads/2026`
**Total Papers:** 44
**Date:** 2025-02-15

---

## Topic Clusters

### Cluster 1: Test-Time Scaling & Inference-Time Computation (8 papers)

| # | Title | Key Contribution |
|---|-------|------------------|
| 1 | A Survey on Test-Time Scaling in Large Language Models | Comprehensive survey on TTS methods |
| 2 | A Survey of Frontiers in LLM Reasoning | Inference scaling, learning to reason |
| 3 | 100 Days After DeepSeek-R1 | Replication studies for reasoning LLMs |
| 4 | Reasoning Models Can Be Effective Without Thinking | Questions necessity of explicit thinking |
| 5 | Inference-Time Scaling for Generalist Reward Modeling | RM with more inference compute |
| 6 | It's All Connected: Test-Time Memorization | Attentional bias, online optimization |
| 7 | One-Minute Video Generation with Test-Time Training | TTT for video generation |
| 8 | Continuous Thought Machines | Novel architecture for reasoning |

### Cluster 2: Reinforcement Learning for Reasoning (10 papers)

| # | Title | Key Contribution |
|---|-------|------------------|
| 1 | A Minimalist Approach to LLM Reasoning | RAFT vs GRPO analysis |
| 2 | Beyond the 80/20 Rule | High-entropy tokens drive RL |
| 3 | Does Reinforcement Learning Really Incentivize Reasoning | Critical analysis of RL benefits |
| 4 | Reinforcement Learning for Reasoning with One Training Example | 1-shot RLVR |
| 5 | SFT Memorizes, RL Generalizes | Comparative study |
| 6 | LLMs are Greedy Agents | RL effects on decision-making |
| 7 | NoisyRollout | Data augmentation for visual reasoning |
| 8 | Intrinsic Credit Assignment for Long Horizon Interaction | ΔBelief-RL |
| 9 | Synthetic Data Generation & Multi-Step RL | Multi-step reasoning |
| 10 | Training LLMs to Reason in Continuous Latent Space | Latent reasoning |

### Cluster 3: Process Reward Models (3 papers)

| # | Title | Key Contribution |
|---|-------|------------------|
| 1 | Process Reward Models That Think | Data-efficient PRMs |
| 2 | Stop Summation: Min-Form Credit Assignment | Min-form for PRMs |
| 3 | Inference-Time Scaling for Generalist Reward Modeling | Generalist RM scaling |

### Cluster 4: LLM Agents & Planning (5 papers)

| # | Title | Key Contribution |
|---|-------|------------------|
| 1 | Agentic Large Language Models | Comprehensive agent survey |
| 2 | Plan-and-Act | Long-horizon task planning |
| 3 | Rethinking Memory in LLM based Agents | Memory representations |
| 4 | A Survey of Personalization: From RAG to Agent | Personalization survey |
| 5 | LLMs are Greedy Agents | Agent decision-making |

### Cluster 5: Tool Use & Search (3 papers)

| # | Title | Key Contribution |
|---|-------|------------------|
| 1 | ZeroSearch | Simulated search for RL training |
| 2 | ToolRL | Reward design for tool learning |
| 3 | Synthetic Data Generation & Multi-Step RL | Tool use with RL |

### Cluster 6: Continual Learning (2 papers)

| # | Title | Key Contribution |
|---|-------|------------------|
| 1 | A Comprehensive Survey of Continual Learning | Theory, method, application |
| 2 | Learning Dynamics in Continual Pre-Training | CPT learning dynamics |

### Cluster 7: Efficient Architecture (3 papers)

| # | Title | Key Contribution |
|---|-------|------------------|
| 1 | Mixture-of-Recursions | Dynamic recursive depths |
| 2 | Less is More: Recursive Reasoning | Tiny networks for reasoning |
| 3 | Command A | Enterprise-ready LLM |

### Cluster 8: Multimodal & Video (4 papers)

| # | Title | Key Contribution |
|---|-------|------------------|
| 1 | NoisyRollout | Visual reasoning with RL |
| 2 | T*: Re-thinking Temporal Search | Long-form video understanding |
| 3 | Frame Context Packing | Video diffusion models |
| 4 | Seeing from Another Perspective | Multi-view understanding in MLLMs |

### Cluster 9: Other Topics (6 papers)

| # | Title | Topic |
|---|-------|-------|
| 1 | Diffusion Transformers with Representation Autoencoders | Generative models |
| 2 | Back to Basics: Let Denoising Generative Models Denoise | Diffusion models |
| 3 | Perception Encoder | Visual embeddings |
| 4 | OpenDriveVLA | Autonomous driving |
| 5 | On The Landscape of Spoken Language Models | Speech models |
| 6 | Combinatorial Optimization for All | LLM for optimization |
| 7 | Difference-in-Differences Designs | Causal inference |
| 8 | A Comprehensive Survey in LLM(-Agent) Full Stack Safety | Safety |
| 9 | Rethinking Graph Structure Learning | Graph learning |

---

## Key Themes for Review

1. **Test-Time Scaling**: How to improve reasoning at inference time
2. **RL for Reasoning**: GRPO, RLVR, reward design
3. **Process Reward Models**: Step-by-step verification
4. **Agent Systems**: Planning, memory, tool use
5. **Efficient Architectures**: Recursive models, MoE

## Timeline of Key Developments

```
2024 Q4: DeepSeek-R1 release
2025 Q1: GRPO analysis, RAFT baseline
2025 Q2: Test-time scaling surveys, PRM advances
2025 Q3: Agent memory frameworks, ZeroSearch
```
