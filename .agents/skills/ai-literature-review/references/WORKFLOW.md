# 7-Phase Literature Review Workflow

## Phase 1: Project Initialization

Create project structure:
```
project_root/
├── CLAUDE.md              # Writing guidelines
├── IMPLEMENTATION_PLAN.md # Staged plan
├── manuscript_draft.md    # Main manuscript
└── figures/               # Figure placeholders
```

**Actions:**
1. Create `CLAUDE.md` from template (see TEMPLATES.md)
2. Create `IMPLEMENTATION_PLAN.md` with stages
3. Initialize empty `manuscript_draft.md`

## Phase 2: Literature Collection

### Data Sources

#### 1. ArXiv MCP (Latest AI/ML Methods)

Best for: Cutting-edge research, preprints, AI/ML advances

**Search Strategy:**
```
Query: "[topic] AND (transformer OR neural network OR deep learning)"
Categories: cs.LG, cs.CL, cs.CV, cs.AI, stat.ML
Date: Last 2-3 years for recent methods
Max results: 50-100 per query
```

**Workflow:**
1. Use `search_papers` with topic keywords
2. Review titles and abstracts for relevance
3. Use `download_paper` for key papers
4. Use `read_paper` to extract method details

**Example Queries:**
- "large language model interpretability"
- "causal inference machine learning"
- "reinforcement learning from human feedback"
- "mechanistic interpretability transformer"

#### 2. Semantic Scholar (Citations & Related Work)

Best for: Finding highly-cited papers, tracing citation networks

**Search Strategy:**
- Use WebSearch with "site:semanticscholar.org [topic]"
- Look for survey papers and highly-cited works
- Trace citation networks for foundational papers

#### 3. Zotero (Existing Library & Organization)

Best for: Managing collected references, existing collections

**Workflow:**
1. Connect to Zotero API or use Zotero-MCP
2. Browse existing collections by topic
3. Export metadata for citation management

#### 4. Google Scholar (Comprehensive Search)

Best for: Comprehensive coverage, finding seminal works

**Search Strategy:**
- Use WebSearch with "site:scholar.google.com [topic] survey"
- Look for "state of the art" and "review" papers
- Check citation counts for impact

### Collection Workflow

**Actions:**
1. **ArXiv search** - Latest methods and architectures (50-100 papers)
2. **Semantic Scholar search** - Citation networks, related work
3. **Zotero check** - Existing relevant collections
4. **WebSearch** - Supplementary sources (OpenReview, PMLR, NeurIPS, ICML)
5. **Categorize** papers by method/application
6. Create literature matrix:

| Category | Subcategory | Key Papers | Count | Source |
|----------|-------------|------------|-------|--------|
| Methods  | Transformer | [refs]     | N     | ArXiv  |
| Methods  | LLM         | [refs]     | N     | ArXiv  |
| Theory   | Interpretability | [refs] | N   | Mixed  |
| Benchmarks | Evaluation | [refs]    | N     | Mixed  |

7. **Gap analysis** - Identify missing topics or time periods
8. **Targeted search** - Fill gaps with additional queries

## Phase 3: Outline Development

**Actions:**
1. Define section headings based on literature categories
2. Map papers to sections
3. Plan comparison tables
4. Design figure placeholders

**Output:** Detailed outline in IMPLEMENTATION_PLAN.md

## Phase 4: Section Writing

For each major section:

1. **Write introduction** (1-2 paragraphs on motivation)
2. **Describe methods** using standard template
3. **Add performance data** with consistent metrics
4. **Write limitations** paragraph
5. **Create comparison table**
6. **Update references**

**Progress tracking:** Use TodoWrite for each section

## Phase 5: Tables and Figures

**Required tables:**
- Table 1: Datasets and Benchmarks
- Table 2: Method Comparison
- Table 3: Applications (if applicable)

**Figure placeholders:**
- Figure 1: Review overview/taxonomy
- Figure 2: Method evolution timeline
- Figure 3: Representative architectures
- Figure 4: Evaluation framework

## Phase 6: Quality Assurance

**Structure check:**
- [ ] Key Points present
- [ ] All sections have summary tables
- [ ] Consistent heading hierarchy

**Content check:**
- [ ] All major methods covered
- [ ] Limitations discussed
- [ ] Future directions articulated

**Language check:**
- [ ] Hedging language used
- [ ] Terminology consistent
- [ ] Transitions smooth

**Reference check:**
- [ ] 80-120 references
- [ ] Recent literature included
- [ ] Organized by topic

## Phase 7: Incremental Updates

When new literature becomes available:

1. **Categorize** new papers
2. **Update CLAUDE.md** reference sources
3. **Update IMPLEMENTATION_PLAN.md** with new stage
4. **Identify insertion points** in manuscript
5. **Update sections** with new methods
6. **Add new sections** if new paradigm emerges
7. **Update tables** with new data
8. **Expand references**

**Version control:**
```markdown
## Change Log
### [Date] - v1.1
- Added Section 3.X [New Category]
- Updated Table 2 with N new methods
- Added references #XX-#YY
```

---

## Domain-Specific Search Strategies

### Deep Learning
```
ArXiv categories: cs.LG, cs.CV
Keywords: "architecture", "training", "optimization", "self-supervised"
Key venues: NeurIPS, ICML, ICLR, CVPR
```

### Large Language Models
```
ArXiv categories: cs.CL, cs.LG, cs.AI
Keywords: "language model", "LLM", "transformer", "scaling"
Key venues: ACL, EMNLP, NAACL, NeurIPS
```

### Mechanistic Interpretability
```
ArXiv categories: cs.LG, cs.CL
Keywords: "interpretability", "mechanistic", "circuit", "probing"
Key venues: ICLR, NeurIPS, ICML
```

### Causal Inference & Interpretability
```
ArXiv categories: cs.LG, stat.ML
Keywords: "causal", "counterfactual", "treatment effect", "intervention"
Key venues: NeurIPS, ICML, UAI, AISTATS
```

### Reinforcement Learning
```
ArXiv categories: cs.LG, cs.AI
Keywords: "reinforcement learning", "policy gradient", "RLHF", "alignment"
Key venues: NeurIPS, ICML, ICLR, AAAI
```
