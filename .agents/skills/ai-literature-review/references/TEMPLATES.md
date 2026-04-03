# Project File Templates

## CLAUDE.md Template

```markdown
# [Topic] Literature Review Writing Guidelines

## Terminology Standardization

| Unified Term | Avoid Using |
|--------------|-------------|
| [standard term 1] | [variant 1], [variant 2] |
| [standard term 2] | [variant 1], [variant 2] |
```

## Reference Sources

### ArXiv MCP (Latest Methods)
```
Search queries:
- "[topic] transformer" (cs.LG, cs.CL)
- "[topic] deep learning" (cs.LG, cs.CV)
Date range: 2022-present
Downloaded papers: [list paper IDs]
```

### Semantic Scholar
```
Search queries:
- "[topic] survey"
- "[topic] state of the art"
Focus: Highly-cited papers, surveys
```

### Zotero Database
```
API: http://localhost:23119/api/users/[USER_ID]/
Collections:
- [Collection 1]: collections/[KEY]/items
- [Collection 2]: collections/[KEY]/items
```

### Literature Categories
1. **[Category 1]**: [description, N papers]
2. **[Category 2]**: [description, N papers]
3. **[Category 3]**: [description, N papers]

## Key Methods to Cover

| Category | Methods | Status |
|----------|---------|--------|
| [Cat 1] | [Method A], [Method B] | [ ] |
| [Cat 2] | [Method C], [Method D] | [ ] |

## Performance Data Summary

| Method | Benchmark | Metric | Score | Source |
|--------|-----------|--------|-------|--------|
| [Method 1] | [Benchmark] | [Metric] | X.XX | [ref] |

## Quality Checklist

### Structure
- [ ] Key Points section (3-5 bullets)
- [ ] Table per major section
- [ ] Figure placeholders with captions

### Content
- [ ] All major methods covered
- [ ] Limitations for each category
- [ ] Future directions articulated

### Language
- [ ] Hedging language used
- [ ] Consistent terminology
- [ ] All claims cited
```

---

## IMPLEMENTATION_PLAN.md Template

```markdown
# Implementation Plan: [Review Title]

## Overview
- **Topic**: [specific topic]
- **Target venues**: [venue 1], [venue 2]
- **Target length**: [word count], [ref count]

## Stage 1: Literature Collection
**Goal**: Gather comprehensive corpus
**Status**: Not Started

### ArXiv MCP (AI/ML Methods)
- [ ] Search "[topic]" in cs.LG, cs.CL, cs.CV
- [ ] Search "[topic] transformer/attention" in cs.LG
- [ ] Download key papers (target: 50-100)
- [ ] Extract method details from downloaded papers

### Semantic Scholar
- [ ] Search "[topic] survey"
- [ ] Search "[topic] state of the art"
- [ ] Collect highly-cited papers (target: 30-50)

### Additional Sources
- [ ] Search OpenReview for [keywords]
- [ ] Search PMLR for [keywords]
- [ ] Check Zotero existing collections

### Organization
- [ ] Export all to Zotero
- [ ] Categorize by method/application
- [ ] Gap analysis

## Stage 2: Outline Development
**Goal**: Define paper structure
**Status**: Not Started

- [ ] Draft section headings
- [ ] Map literature to sections
- [ ] Plan comparison tables
- [ ] Design figure placeholders

## Stage 3: Section 1-2 (Introduction, Benchmarks)
**Goal**: Write foundation sections
**Status**: Not Started

- [ ] 1.1 Background and Motivation
- [ ] 1.2 Technical Challenges
- [ ] 1.3 Scope and Contributions
- [ ] 2.1 Datasets and Benchmarks (Table 1)
- [ ] 2.2 Evaluation Metrics

## Stage 4: Section 3 (Methods)
**Goal**: Write method sections
**Status**: Not Started

- [ ] 3.1 [Category 1]
- [ ] 3.2 [Category 2]
- [ ] ...
- [ ] Method comparison table (Table 2)

## Stage 5: Section 4-5 (Applications, Discussion)
**Goal**: Write application and discussion sections
**Status**: Not Started

- [ ] 4.1 [Application 1]
- [ ] 4.2 [Application 2]
- [ ] 5.1 Current Limitations
- [ ] 5.2 Future Directions

## Stage 6: Section 6 (Conclusion)
**Goal**: Write conclusion section
**Status**: Not Started

- [ ] 6. Conclusion

## Stage 7: Integration & Polish
**Goal**: Finalize manuscript
**Status**: Not Started

- [ ] Unify terminology
- [ ] Cross-reference check
- [ ] Language polish
- [ ] Reference formatting

## Key Literature Mapping

| Section | Key Papers |
|---------|------------|
| 3.1 | [Paper A], [Paper B] |
| 3.2 | [Paper C], [Paper D] |

## Literature Sources Summary

| Source | Query/Collection | Papers | Status |
|--------|------------------|--------|--------|
| ArXiv | [query 1] | N | [ ] |
| ArXiv | [query 2] | N | [ ] |
| Semantic Scholar | [query] | N | [ ] |
| Zotero | [collection name] | N | [ ] |
```

---

## Comparison Table Templates

### Dataset/Benchmark Table
```markdown
**Table 1. Datasets and Benchmarks for [Task]**

| Dataset/Benchmark | Year | Size | Task Type | Access |
|-------------------|------|------|-----------|--------|
| [Name] | 20XX | N | [type] | [link] |
```

### Method Comparison Table
```markdown
**Table 2. Methods for [Task]**

| Reference | Category | Architecture | Benchmark | Metric | Score | Innovation |
|-----------|----------|--------------|-----------|--------|-------|------------|
| [Author] [ref] | [Cat] | [Arch] | [Bench] | [Metric] | X.XX | [1-line summary] |
```

### Application Table
```markdown
**Table 3. Applications of [Method/Technology]**

| Domain | Application | Method | Key Results |
|--------|-------------|--------|-------------|
| [Domain] | [Application] | [Method] | [results] |
```

---

## Figure Templates

### Figure 1: Review Overview/Taxonomy
```markdown
> **[Figure 1]** *Taxonomy of [Topic] Methods*
> A hierarchical diagram showing the categorization of methods covered in this review.
> Main branches: [Category 1], [Category 2], [Category 3].
> Sub-branches for each method type with key papers noted.
```

### Figure 2: Method Evolution Timeline
```markdown
> **[Figure 2]** *Evolution of [Topic] Methods*
> A timeline showing the development of key methods from [Year] to present.
> Markers for seminal papers and major breakthroughs.
> Color-coded by category.
```

### Figure 3: Architecture Diagram
```markdown
> **[Figure 3]** *Representative Architecture*
> A schematic diagram of [Method Name] architecture.
> Key components labeled with brief descriptions.
> Data flow indicated with arrows.
```
