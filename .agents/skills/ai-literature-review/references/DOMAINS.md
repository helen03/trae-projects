# Domain-Specific Method Categories

## Deep Learning

### Architecture Design
1. **Convolutional Networks** (ResNet, EfficientNet, ConvNeXt)
2. **Vision Transformers** (ViT, Swin, DeiT)
3. **State Space Models** (Mamba, S4, H3)
4. **Hybrid Architectures** (ConvNeXt-V2, VMamba)
5. **Neural Architecture Search** (DARTS, ProxylessNAS)

### Training Techniques
1. **Optimization** (AdamW, LAMB, SAM)
2. **Regularization** (Dropout, DropPath, Label Smoothing)
3. **Normalization** (BatchNorm, LayerNorm, RMSNorm)
4. **Learning Rate Scheduling** (Cosine, Warmup)
5. **Mixed Precision Training** (FP16, BF16)

### Self-Supervised Learning
1. **Contrastive Learning** (SimCLR, MoCo, BYOL)
2. **Masked Autoencoders** (MAE, BEiT)
3. **Self-Distillation** (DINO, DINOv2)
4. **Other Methods** (Barlow Twins, VICReg)

### Key Benchmarks
- ImageNet (classification)
- COCO (detection/segmentation)
- ADE20K (semantic segmentation)

---

## Large Language Models

### Pre-training & Scaling
1. **Scaling Laws** (Chinchilla, LLaMA scaling)
2. **Architecture Variants** (GPT, LLaMA, Mistral, Qwen)
3. **Efficient Attention** (FlashAttention, Multi-Query, GQA)
4. **Position Encoding** (RoPE, ALiBi, YaRN)
5. **Mixture of Experts** (Mixtral, DeepSeek-MoE)

### Instruction Tuning & Alignment
1. **Instruction Tuning** (FLAN, Alpaca, WizardLM)
2. **RLHF** (PPO, DPO, KTO)
3. **Constitutional AI** (Anthropic approach)
4. **Safety Alignment** (Red teaming, refusal training)

### Reasoning Capabilities
1. **Chain-of-Thought** (CoT, ToT, GoT)
2. **Self-Consistency** (Majority voting)
3. **Program-of-Thoughts** (Code-assisted reasoning)
4. **Process Reward Models** (PRM)

### Efficient Inference
1. **Quantization** (GPTQ, AWQ, GGUF)
2. **Pruning** (SparseGPT, Wanda)
3. **Speculative Decoding** (Draft models)
4. **KV Cache Optimization** (PagedAttention)

### Multimodal LLMs
1. **Vision-Language** (GPT-4V, LLaVA, Qwen-VL)
2. **Audio-Language** (Whisper, AudioPaLM)
3. **Video Understanding** (Video-LLaMA, InternVideo)
4. **Unified Models** (Gemini, GPT-4o)

### Key Benchmarks
- MMLU, GSM8K, HumanEval (reasoning)
- MT-Bench, AlpacaEval (instruction following)
- HellaSwag, WinoGrande (common sense)

---

## Mechanistic Interpretability

### Circuit Analysis
1. **Induction Heads** (Copy-suppression, pattern completion)
2. **Attention Head Circuits** (Previous token, duplicate detection)
3. **MLP Circuits** (Knowledge storage, feature computation)
4. **Residual Stream Analysis** (Layer-wise contributions)

### Probing Methods
1. **Linear Probes** (Feature detection in activations)
2. **Nonlinear Probes** (Complex feature extraction)
3. **Structural Probes** (Syntactic information)
4. **Contrastive Probing** (Feature disentanglement)

### Feature Visualization
1. **Activation Maximization** (Neuron visualization)
2. **Saliency Maps** (Input attribution)
3. **Attention Visualization** (Head patterns)
4. **Logit Lens** (Layer-wise predictions)

### Key Methods & Tools
- TransformerLens (mechanistic analysis)
- Circuits (anthropic research)
- Logit Lens & Tuned Lens
- Sparse Autoencoders (feature extraction)

### Key Benchmarks
- IOI (Indirect Object Identification)
- Greater-Than (comparison tasks)
- Docstring (code understanding)

---

## Causal Interpretability

### Causal Tracing
1. **Activation Patching** (Intervention on activations)
2. **Path Patching** (Circuit identification)
3. **Resample Ablation** (Causal effect estimation)
4. **Causal Scrubbing** (Hypothesis testing)

### Intervention Studies
1. **Ablation Studies** (Zero, random, mean ablation)
2. **Activation Addition** (Steering behaviors)
3. **Weight Editing** (Knowledge modification)
4. **Prompt Engineering** (Behavior control)

### Counterfactual Analysis
1. **Counterfactual Examples** (Minimal edits)
2. **Causal Mediation Analysis** (Path effects)
3. **Necessity & Sufficiency** (Causal roles)
4. **Counterfactual Training** (Robustness)

### Key Methods
- Causal Tracing (Meng et al.)
- Activation Patching (Wang et al.)
- Causal Scrubbing (Chan et al.)
- ROME/MEMIT (Knowledge editing)

---

## Causal Inference

### Causal Discovery
1. **Constraint-based** (PC, FCI, IC)
2. **Score-based** (GES, NOTEARS)
3. **Functional Models** (LiNGAM, ANM)
4. **Deep Learning** (CGNN, DAG-GNN)

### Treatment Effect Estimation
1. **Propensity Score** (Matching, IPTW)
2. **Doubly Robust** (AIPW, DR-Learner)
3. **Meta-Learners** (T-learner, S-learner, X-learner)
4. **Causal Forests** (GRF, BART)

### Structural Causal Models
1. **SCM Framework** (Pearl's do-calculus)
2. **Identification** (Backdoor, Frontdoor, IV)
3. **Counterfactual Reasoning** (Three-step)
4. **Mediation Analysis** (Direct/indirect effects)

### Causal Reinforcement Learning
1. **Causal Bandits** (Structure-aware exploration)
2. **Causal MDPs** (Factored representations)
3. **Offline Causal RL** (Counterfactual policy evaluation)
4. **Causal World Models** (Structured dynamics)

### Key Benchmarks
- IHDP, Jobs (treatment effect)
- Sachs, DREAM (causal discovery)
- CausalRLBench (causal RL)

---

## Reinforcement Learning

### Value-Based Methods
1. **DQN Variants** (Double, Dueling, Rainbow)
2. **Distributional RL** (C51, QR-DQN, IQN)
3. **Offline RL** (CQL, IQL, TD3+BC)
4. **Model-Free** (SAC, TD3, PPO)

### Policy Gradient Methods
1. **REINFORCE & Variants** (VPG, A2C, A3C)
2. **PPO & TRPO** (Trust region methods)
3. **SAC** (Maximum entropy)
4. **Deterministic Policy Gradient** (DDPG, TD3)

### Model-Based RL
1. **World Models** (Dreamer, DreamerV3)
2. **MBPO** (Model-based policy optimization)
3. **MuZero/AlphaZero** (Search + learning)
4. **TD-MPC** (Temporal difference model predictive control)

### Multi-Agent RL
1. **Independent Learning** (IQL, IPPO)
2. **Centralized Training** (Q-Mix, MAPPO)
3. **Communication** (CommNet, TarMAC)
4. **Adversarial** (Self-play, Population-based)

### RLHF & Alignment
1. **PPO-based RLHF** (OpenAI approach)
2. **Direct Preference Optimization** (DPO)
3. **Kahneman-Tversky Optimization** (KTO)
4. **Iterative DPO** (IPO, rDPO)

### Key Benchmarks
- Atari, MuJoCo (classic control)
- ProcGen, Crafter (generalization)
- HumanEval, MBPP (code generation with RLHF)

---

## General AI/ML Evaluation Metrics

### Classification & Detection
- **Accuracy, Precision, Recall, F1**
- **AUC-ROC, AUC-PR**
- **mAP (mean Average Precision)**

### Language Models
- **Perplexity** (language modeling)
- **BLEU, ROUGE** (generation quality)
- **BERTScore, MoverScore** (semantic similarity)

### Reinforcement Learning
- **Episode Return** (cumulative reward)
- **Sample Efficiency** (learning speed)
- **Success Rate** (task completion)

### Interpretability
- **Faithfulness** (attribution accuracy)
- **Completeness** (coverage of behavior)
- **Compactness** (explanation simplicity)

### Causal Inference
- **ATE/ATT** (Average Treatment Effects)
- **PEHE** (Precision in Estimation of Heterogeneous Effect)
- **SHD** (Structural Hamming Distance for graphs)
