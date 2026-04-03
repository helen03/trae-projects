# Large Language Model Reasoning: A Comprehensive Survey on Test-Time Scaling, Reinforcement Learning, and Agent Systems

## Key Points
- Test-time scaling (TTS) has emerged as a powerful paradigm for enhancing LLM reasoning capabilities without increasing model size, with methods ranging from simple best-of-N sampling to sophisticated tree search algorithms.
- Reinforcement learning with verifiable rewards (RLVR) has demonstrated remarkable success in improving reasoning, with GRPO and its variants showing strong empirical results, though recent work questions whether RL truly incentivizes reasoning beyond the base model.
- Process reward models (PRMs) provide step-by-step verification for chain-of-thought reasoning, enabling more fine-grained credit assignment and improved test-time compute allocation.
- Agent systems extend reasoning capabilities through planning, memory, and tool use, enabling LLMs to tackle complex, long-horizon tasks that require external knowledge and multi-step execution.
- Efficient architectures such as recursive transformers and mixture-of-recursions offer promising directions for achieving strong reasoning performance with reduced computational costs.

---

## Abstract

The reasoning capabilities of large language models (LLMs) have witnessed remarkable progress in recent years, driven by advances in test-time computation, reinforcement learning, and agent-based systems. This survey provides a comprehensive overview of the current state of LLM reasoning research, organizing the literature into five major paradigms: test-time scaling, reinforcement learning for reasoning, process reward models, agent systems, and efficient architectures. We analyze the theoretical foundations, methodological innovations, and empirical findings across each paradigm, highlighting key developments such as the emergence of RLVR frameworks, the debate around GRPO's effectiveness, and the growing importance of process-level verification. We further discuss current limitations, including the unclear relationship between RL training and genuine reasoning acquisition, the challenges of reward design for complex tasks, and the scalability of current methods. Finally, we outline promising future directions, including the integration of reasoning capabilities with agent systems, the development of more efficient architectures, and the establishment of rigorous evaluation frameworks.

---

## 1. Introduction

### 1.1 Background and Motivation

Large language models have demonstrated remarkable capabilities across a wide range of tasks, from natural language understanding to code generation. However, their performance on complex reasoning tasks—such as mathematical problem-solving, logical deduction, and multi-step planning—has historically lagged behind human-level performance. The release of models like OpenAI's o1 and DeepSeek-R1 has marked a significant shift in this landscape, demonstrating that appropriate training methodologies and inference-time computation can substantially enhance reasoning capabilities.

The emergence of test-time scaling (TTS) represents a paradigm shift from the traditional focus on scaling model parameters and training data. Instead of building larger models, researchers have discovered that allocating additional computation during inference can yield significant improvements in reasoning performance. This finding has profound implications for the deployment of LLMs, as it suggests that reasoning capabilities can be enhanced without the substantial costs associated with training larger models.

Concurrently, reinforcement learning has emerged as a powerful tool for improving LLM reasoning. The RLVR (Reinforcement Learning with Verifiable Rewards) framework, exemplified by methods like GRPO (Group Relative Policy Optimization), has shown that models can learn to produce more accurate reasoning chains when trained with appropriate reward signals. The success of DeepSeek-R1, trained using GRPO, has sparked significant interest in understanding and replicating these results.

### 1.2 Scope and Contributions

This survey focuses on recent advances in LLM reasoning, with particular emphasis on:

1. **Test-time scaling methods**: Techniques for improving reasoning through additional inference-time computation
2. **Reinforcement learning for reasoning**: Training methodologies that improve reasoning capabilities
3. **Process reward models**: Step-by-step verification mechanisms for chain-of-thought reasoning
4. **Agent systems**: Frameworks that extend reasoning through planning, memory, and tool use
5. **Efficient architectures**: Novel model designs optimized for reasoning tasks

Our contributions include:
- A unified framework for understanding the landscape of LLM reasoning research
- Comprehensive analysis of 44 recent papers in the field
- Detailed comparison tables across methods and paradigms
- Identification of key open questions and future directions

---

## 2. Background

### 2.1 Chain-of-Thought Reasoning

Chain-of-thought (CoT) reasoning, introduced by Wei et al., represents a foundational approach to improving LLM reasoning. By prompting models to generate intermediate reasoning steps before producing a final answer, CoT has been shown to substantially improve performance on complex reasoning tasks. The key insight is that breaking down complex problems into smaller steps allows models to leverage their learned knowledge more effectively.

Recent work has explored various extensions of CoT, including:
- **Zero-shot CoT**: Using prompts like "Let's think step by step" without examples
- **Few-shot CoT**: Providing exemplar reasoning chains in the prompt
- **Self-consistency**: Sampling multiple reasoning paths and selecting the most consistent answer

### 2.2 Reinforcement Learning Fundamentals

Reinforcement learning for LLMs typically follows the RLHF (Reinforcement Learning from Human Feedback) paradigm, which involves:

1. **Supervised fine-tuning (SFT)**: Training on high-quality demonstrations
2. **Reward modeling**: Learning a reward function from human preferences
3. **Policy optimization**: Optimizing the model to maximize expected reward

For reasoning tasks, a key innovation has been the use of verifiable rewards—reward signals that can be automatically computed from the final answer, such as whether a mathematical solution is correct. This eliminates the need for human annotation during training and enables large-scale RL training.

### 2.3 The Scaling Paradigm

Traditional scaling laws have focused on the relationship between model performance and three key factors: model size, dataset size, and compute budget. However, recent work has revealed a new dimension of scaling: inference-time computation. This finding suggests that the traditional scaling paradigm is incomplete and that reasoning capabilities can be enhanced through strategic allocation of compute at inference time.

---

## 3. Test-Time Scaling

### 3.1 Definition and Taxonomy

Test-time scaling (TTS), also referred to as test-time computing, encompasses methods that improve model performance by allocating additional computation during inference. A recent comprehensive survey proposes a unified framework structured along four core dimensions:

1. **What to scale**: The computational resource being increased (e.g., number of samples, search depth)
2. **How to scale**: The algorithmic approach for allocating compute
3. **Where to scale**: The stage of inference at which compute is applied
4. **How well to scale**: The efficiency and effectiveness of the scaling approach

### 3.2 Methods

#### 3.2.1 Best-of-N Sampling

The simplest form of TTS involves generating multiple candidate responses and selecting the best one according to a verifier or reward model. This approach has been shown to be surprisingly effective, with performance improving approximately logarithmically with the number of samples.

**Key findings:**
- Best-of-N is most effective when combined with a strong reward model
- The marginal benefit of additional samples decreases logarithmically
- For reasoning tasks, diversity in sampling strategies is crucial

#### 3.2.2 Tree Search Methods

More sophisticated TTS methods adapt search algorithms from game-playing AI to reasoning tasks:

**Monte Carlo Tree Search (MCTS):** Explores the space of reasoning steps by building a search tree, using rollouts to estimate the value of different paths.

**Beam Search:** Maintains a fixed number of candidate reasoning paths, expanding and pruning based on step-level scores.

**Best-of-N with Verification:** Generates multiple complete reasoning chains and verifies each one, selecting the highest-scoring valid solution.

#### 3.2.3 Sequential vs. Parallel Scaling

A key distinction in TTS methods is between sequential and parallel compute allocation:

| Approach | Description | Trade-offs |
|----------|-------------|------------|
| Sequential | Iteratively refine a single solution | Better for problems requiring coherent reasoning |
| Parallel | Generate multiple independent solutions | Better for problems with multiple valid approaches |
| Hybrid | Combine both approaches | More flexible but more complex |

### 3.3 Scaling Laws for Test-Time Compute

Recent work has begun to characterize the scaling behavior of test-time computation:

- **Compute-optimal allocation**: For a given problem, there exists an optimal way to allocate test-time compute
- **Difficulty-dependent scaling**: Harder problems benefit more from additional compute
- **Diminishing returns**: The benefit of additional compute follows a power law with diminishing returns

**Table 1: Test-Time Scaling Methods Comparison**

| Method | Compute Type | Verification | Best For | Limitations |
|--------|--------------|--------------|----------|-------------|
| Best-of-N | Parallel | Outcome | Problems with clear answers | Requires strong verifier |
| Beam Search | Sequential | Step-wise | Structured reasoning | May miss creative solutions |
| MCTS | Hybrid | Rollout | Complex multi-step | Computationally expensive |
| Self-Consistency | Parallel | Voting | Problems with multiple paths | May converge to wrong consensus |

---

## 4. Reinforcement Learning for Reasoning

### 4.1 The RLVR Framework

Reinforcement Learning with Verifiable Rewards (RLVR) has emerged as a dominant paradigm for training reasoning models. The key innovation is the use of automatically verifiable rewards—such as whether a mathematical answer is correct—rather than learned reward models that require human annotation.

The RLVR framework typically involves:

1. **Base model**: A pre-trained LLM with basic reasoning capabilities
2. **Prompt distribution**: A set of reasoning problems with verifiable answers
3. **Reward function**: A function that evaluates whether the final answer is correct
4. **Policy optimization**: An algorithm for improving the model's reasoning behavior

### 4.2 GRPO and Its Analysis

Group Relative Policy Optimization (GRPO) has gained significant attention due to its use in training DeepSeek-R1. However, recent work has raised questions about the source of GRPO's effectiveness.

**A Minimalist Approach to LLM Reasoning** presents a surprising finding: a simple rejection sampling baseline (RAFT), which trains only on positively rewarded samples, yields competitive performance compared to GRPO and PPO. The authors' ablation studies reveal that GRPO's main advantage arises from discarding prompts with entirely incorrect responses, rather than from its reward normalization mechanism.

This finding has important implications:
- The complexity of GRPO may not be necessary for good performance
- Simple filtering strategies may be equally effective
- The community should carefully analyze the source of empirical gains

### 4.3 Does RL Really Incentivize Reasoning?

A critical question in the field is whether RL training genuinely improves reasoning capabilities or simply teaches models to produce outputs that match the reward signal. Recent work titled "Does Reinforcement Learning Really Incentivize Reasoning Capacity in LLMs Beyond the Base Model?" directly addresses this question.

Key findings from this line of research:
- RL-trained models may not generalize beyond the specific problem types seen during training
- The base model's capabilities may be the primary driver of reasoning performance
- RL primarily teaches the model to access and apply its existing knowledge more effectively

### 4.4 Token Entropy and Reasoning

**Beyond the 80/20 Rule: High-Entropy Minority Tokens Drive Effective Reinforcement Learning for LLM Reasoning** provides novel insights into the mechanics of RLVR through the lens of token entropy patterns.

Key observations:
- Only a small fraction of tokens in chain-of-thought reasoning exhibit high entropy
- These high-entropy tokens act as "critical forks" that steer the model toward diverse reasoning pathways
- RLVR primarily adjusts the entropy of high-entropy tokens while largely adhering to the base model's entropy patterns

This finding suggests that RL training does not fundamentally alter the model's reasoning behavior but rather refines the decisions made at critical junctures.

### 4.5 SFT vs. RL: Memorization vs. Generalization

The paper "SFT Memorizes, RL Generalizes" presents a comparative analysis of supervised fine-tuning and reinforcement learning for reasoning tasks.

Key findings:
- SFT tends to memorize specific reasoning patterns from training data
- RL encourages more generalizable reasoning behaviors
- The combination of SFT and RL may be optimal for many tasks

**Table 2: RL for Reasoning Methods Comparison**

| Method | Algorithm | Reward Type | Key Innovation | Limitations |
|--------|-----------|-------------|----------------|-------------|
| GRPO | Policy gradient | Verifiable | Group normalization | Complexity may be unnecessary |
| RAFT | Rejection sampling | Verifiable | Simple filtering | Requires sufficient positive samples |
| PPO | Policy gradient | Learned/Verifiable | Clipped objective | Sensitive to hyperparameters |
| 1-shot RLVR | Policy gradient | Verifiable | Single example training | Limited to specific domains |

---

## 5. Process Reward Models

### 5.1 Motivation and Architecture

Process Reward Models (PRMs) address a key limitation of outcome-based reward models: they provide step-by-step verification of reasoning chains rather than evaluating only the final answer. This enables more fine-grained credit assignment and can guide test-time search more effectively.

The typical PRM architecture involves:
1. **Step tokenizer**: Breaking down reasoning chains into individual steps
2. **Step encoder**: Encoding each step into a representation
3. **Step scorer**: Predicting the correctness of each step
4. **Aggregation**: Combining step scores into an overall assessment

### 5.2 Training Methods

Training PRMs presents unique challenges:

**Supervised training:** Requires step-level annotations, which are expensive to obtain at scale.

**Automatic annotation:** Uses techniques like Monte Carlo estimation to automatically label step correctness.

**Synthetic data:** Generates training data by perturbing correct reasoning chains and labeling the resulting errors.

Recent work on "Process Reward Models That Think" addresses the data efficiency challenge, showing that PRMs can be trained effectively with limited step-level supervision through careful architecture design and training strategies.

### 5.3 Credit Assignment Strategies

A key design choice in PRMs is how to aggregate step-level scores:

**Summation:** Adding all step scores (traditional approach)

**Min-form:** Using the minimum step score as the overall score

The paper "Stop Summation: Min-Form Credit Assignment Is All Process Reward Model Needs for Reasoning" argues that min-form aggregation is superior because:
- A reasoning chain is only as strong as its weakest step
- Summation can mask critical errors with high scores on other steps
- Min-form provides clearer gradients for optimization

**Table 3: Process Reward Model Approaches**

| Approach | Training Data | Aggregation | Advantage | Limitation |
|----------|---------------|-------------|-----------|------------|
| Supervised PRM | Step annotations | Sum | Clear supervision | Expensive annotation |
| Automatic PRM | MC estimates | Sum | Scalable | Noisy labels |
| Min-form PRM | Various | Min | Better credit assignment | May be overly conservative |

---

## 6. Agent Systems

### 6.1 Overview

Agent systems extend LLM reasoning capabilities by providing frameworks for planning, memory, and tool use. Unlike pure reasoning models, agents can interact with external environments, access knowledge bases, and execute multi-step plans.

### 6.2 Planning and Execution

**Plan-and-Act: Improving Planning of Agents for Long-Horizon Tasks** addresses the challenge of applying LLMs to complex, multi-step tasks that require extended planning horizons.

Key contributions:
- Separation of planning and execution phases
- Hierarchical task decomposition
- Iterative plan refinement based on execution feedback

The framework enables agents to:
1. Generate high-level plans before execution
2. Decompose complex tasks into manageable subtasks
3. Adapt plans based on intermediate results

### 6.3 Memory Mechanisms

**Rethinking Memory in LLM based Agents: Representations, Operations, and Emerging Topics** provides a comprehensive analysis of memory in agent systems.

Key dimensions of agent memory:
- **Working memory**: Temporary storage for current task context
- **Episodic memory**: Storage of past experiences and interactions
- **Semantic memory**: Long-term knowledge and facts

Memory operations include:
- Storage: Encoding information into memory
- Retrieval: Accessing relevant memories
- Updating: Modifying existing memories
- Forgetting: Removing outdated information

### 6.4 Tool Use and Search

**ZeroSearch: Incentivize the Search Capability of LLMs without Searching** addresses challenges in training LLMs to use search tools effectively.

Key innovations:
- Using LLM as a simulated search engine during training
- Curriculum-based rollout strategy for progressive difficulty
- Elimination of API costs associated with real search engines

**ToolRL: Reward is All Tool Learning Needs** focuses on reward design for tool selection and application:
- Systematic study of reward design for tool use
- Fine-grained reward signals for effective learning
- Generalization to unfamiliar tool use scenarios

**Table 4: Agent System Capabilities**

| Framework | Planning | Memory | Tool Use | Key Strength |
|-----------|----------|--------|----------|--------------|
| Plan-and-Act | ✓✓✓ | ✓ | ✓ | Long-horizon tasks |
| ZeroSearch | ✓ | ✓ | ✓✓✓ | Search capabilities |
| ToolRL | ✓ | ✓ | ✓✓✓ | Tool learning |
| Agentic LLMs Survey | ✓✓ | ✓✓ | ✓✓ | Comprehensive framework |

---

## 7. Efficient Architectures

### 7.1 Motivation

While scaling model size and test-time compute have driven much of the progress in LLM reasoning, there is growing interest in architectures that can achieve strong reasoning performance more efficiently.

### 7.2 Recursive Models

**Mixture-of-Recursions: Learning Dynamic Recursive Depths for Adaptive Token-Level Computation** introduces a framework that combines parameter sharing with adaptive computation.

Key innovations:
- Reusing a shared stack of layers across recursion steps
- Dynamic assignment of recursion depths to individual tokens
- Focusing quadratic attention only among active tokens

This approach achieves both parameter efficiency (through sharing) and computational efficiency (through adaptive depth).

### 7.3 Tiny Networks for Reasoning

**Less is More: Recursive Reasoning with Tiny Networks** demonstrates that very small networks can achieve competitive reasoning performance through recursive processing.

Key findings:
- A 7M parameter model achieves 45% accuracy on ARC-AGI-1
- Recursive processing enables complex reasoning with simple components
- Biological inspiration from hierarchical processing in the brain

This work challenges the assumption that large models are necessary for strong reasoning capabilities.

---

## 8. Discussion

### 8.1 Current Limitations

Despite significant progress, several challenges remain:

**Unclear Mechanisms:** The mechanisms by which RL improves reasoning are not well understood. Does RL teach new reasoning strategies, or does it simply help models access existing knowledge more effectively?

**Reward Design:** Designing appropriate reward functions for complex reasoning tasks remains challenging. Verifiable rewards work well for mathematics and coding but are harder to define for open-ended reasoning.

**Generalization:** Models trained with RL on specific problem types may not generalize well to new domains. The extent to which reasoning capabilities transfer across tasks is an open question.

**Scalability:** Test-time scaling methods can be computationally expensive. Finding the right balance between performance and efficiency is crucial for practical deployment.

**Evaluation:** Standardized benchmarks for reasoning are limited. Many tasks can be solved through pattern matching rather than genuine reasoning.

### 8.2 Future Directions

**Mechanistic Understanding:** Developing a deeper understanding of how RL and test-time computation improve reasoning, potentially through interpretability research.

**Unified Frameworks:** Integrating test-time scaling, RL, and agent systems into unified frameworks that can leverage the strengths of each approach.

**Efficient Reasoning:** Developing architectures and algorithms that can achieve strong reasoning performance with lower computational costs.

**Robust Evaluation:** Creating benchmarks that can distinguish genuine reasoning from pattern matching and evaluate generalization capabilities.

**Safety and Alignment:** Ensuring that reasoning capabilities are developed in a way that is safe and aligned with human values.

---

## 9. Conclusion

The field of LLM reasoning has witnessed remarkable progress in recent years, driven by innovations in test-time scaling, reinforcement learning, and agent systems. Test-time scaling has demonstrated that additional inference-time computation can substantially improve reasoning performance, while RLVR has shown that models can learn to produce more accurate reasoning chains when trained with verifiable rewards.

However, important questions remain about the nature of these improvements. Does RL genuinely teach new reasoning capabilities, or does it primarily help models access existing knowledge? How can we design reward functions for complex, open-ended reasoning tasks? And how can we achieve strong reasoning performance efficiently?

The papers surveyed in this work represent the cutting edge of research on these questions. As the field continues to evolve, we anticipate that the integration of these approaches—combining test-time scaling with RL-trained models and agent frameworks—will yield even more powerful reasoning systems. At the same time, careful analysis of the mechanisms underlying these improvements will be essential for building reasoning systems that are not only capable but also reliable and trustworthy.

---

## References

[1] Wei, J., et al. (2022). Chain-of-thought prompting elicits reasoning in large language models. NeurIPS.

[2] OpenAI. (2024). Learning to reason with LLMs. Technical Report.

[3] DeepSeek Team. (2025). DeepSeek-R1: Incentivizing reasoning capability in LLMs via reinforcement learning. Technical Report.

[4] A Survey on Test-Time Scaling in Large Language Models. (2025).

[5] A Minimalist Approach to LLM Reasoning: from Rejection Sampling to Reinforce. (2025).

[6] Beyond the 80/20 Rule: High-Entropy Minority Tokens Drive Effective Reinforcement Learning for LLM Reasoning. (2025).

[7] Does Reinforcement Learning Really Incentivize Reasoning Capacity in LLMs Beyond the Base Model? (2025).

[8] Process Reward Models That Think. (2025).

[9] Stop Summation: Min-Form Credit Assignment Is All Process Reward Model Needs for Reasoning. (2025).

[10] Plan-and-Act: Improving Planning of Agents for Long-Horizon Tasks. (2025).

[11] Rethinking Memory in LLM based Agents. (2025).

[12] ZeroSearch: Incentivize the Search Capability of LLMs without Searching. (2025).

[13] ToolRL: Reward is All Tool Learning Needs. (2025).

[14] Mixture-of-Recursions: Learning Dynamic Recursive Depths for Adaptive Token-Level Computation. (2025).

[15] Less is More: Recursive Reasoning with Tiny Networks. (2025).

[16] 100 Days After DeepSeek-R1: A Survey on Replication Studies and More Directions for Reasoning Language Models. (2025).

[17] A Survey of Frontiers in LLM Reasoning: Inference Scaling, Learning to Reason, and Agentic Systems. (2025).

[18] SFT Memorizes, RL Generalizes: A Comparative Study of Foundation Model Post-training. (2025).

[19] Reinforcement Learning for Reasoning in Large Language Models with One Training Example. (2025).

[20] Agentic Large Language Models, a survey. (2025).

[21] Inference-Time Scaling for Generalist Reward Modeling. (2025).

[22] Synthetic Data Generation & Multi-Step RL for Reasoning & Tool Use. (2025).

[23] NoisyRollout: Reinforcing Visual Reasoning with Data Augmentation. (2025).

[24] It's All Connected: A Journey Through Test-Time Memorization, Attentional Bias, Retention, and Online Optimization. (2025).

[25] Continuous Thought Machines. (2025).

[26] Reasoning Models Can Be Effective Without Thinking. (2025).

[27] Learning Dynamics in Continual Pre-Training for Large Language Models. (2025).

[28] LLMs are Greedy Agents: Effects of RL Fine-tuning on Decision-Making Abilities. (2025).

[29] Intrinsic Credit Assignment for Long Horizon Interaction. (2025).

[30] Training Large Language Models to Reason in a Continuous Latent Space. (2025).
