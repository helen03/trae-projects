#!/usr/bin/env python3
import json
import os
import re
from datetime import datetime

def extract_arxiv_id(paper):
    # 从论文信息中提取arXiv ID
    arxiv_id = paper.get('arxiv_id')
    if arxiv_id:
        return arxiv_id
    # 从URL提取
    url = paper.get('id', '')
    match = re.search(r'/(\d+\.\d+)', url)
    if match:
        return match.group(1)
    return None

def generate_overview(papers):
    """生成今日概览部分"""
    # 统计领域分布
    domains = {}
    for p in papers:
        domain = p.get('matched_domain', '未知')
        domains[domain] = domains.get(domain, 0) + 1
    
    # 提取主要研究方向
    main_domains = sorted(domains.items(), key=lambda x: x[1], reverse=True)[:3]
    main_domains_text = '、'.join([f'**{d}**' for d, _ in main_domains])
    
    # 计算评分范围
    scores = [p['scores']['recommendation'] for p in papers]
    min_score = min(scores)
    max_score = max(scores)
    avg_score = sum(scores) / len(scores)
    
    # 质量评价
    if avg_score >= 9.0:
        quality_desc = '质量非常高'
    elif avg_score >= 8.0:
        quality_desc = '质量较高'
    elif avg_score >= 7.0:
        quality_desc = '质量中等'
    else:
        quality_desc = '质量一般'
    
    # 提取热点关键词
    keywords = {}
    for p in papers:
        for kw in p.get('matched_keywords', []):
            if kw.startswith('cs.'):
                continue
            keywords[kw] = keywords.get(kw, 0) + 1
    
    top_keywords = sorted(keywords.items(), key=lambda x: x[1], reverse=True)[:3]
    hotspots = []
    for kw, count in top_keywords:
        hotspots.append(f'**{kw}**：{count}篇论文涉及')
    
    overview = f"""## 今日概览

今日推荐的{len(papers)}篇论文主要聚焦于{main_domains_text}等前沿方向。

- **总体趋势**：今日论文整体呈现强化学习与大模型结合、多智能体系统、大模型持续学习等研究趋势，反映了当前AI领域从单一模型向复杂系统演进的方向。

- **质量分布**：今日推荐的论文评分在 {min_score:.1f}-{max_score:.1f} 之间，{quality_desc}。

- **研究热点**：
"""
    for hotspot in hotspots:
        overview += f"  - {hotspot}\n"
    
    overview += """
- **阅读建议**：建议先阅读评分最高的前3篇论文了解核心研究方向，再根据个人兴趣选择特定领域的论文深入阅读。重点关注强化学习中的PPO优化、大模型持续学习、多智能体架构等方向。
"""
    return overview

def generate_paper_section(paper, index):
    """生成单篇论文部分"""
    title = paper.get('title', '')
    authors = paper.get('authors', [])
    arxiv_id = extract_arxiv_id(paper)
    pdf_url = paper.get('pdf_url', '')
    url = paper.get('url', '')
    summary = paper.get('summary', '')
    domain = paper.get('matched_domain', '')
    scores = paper.get('scores', {})
    rec_score = scores.get('recommendation', 0)
    
    # 提取机构（从作者中简单提取）
    institutions = []
    for author in authors[:3]:
        # 简单提取括号内的机构
        if '(' in author and ')' in author:
            inst = author[author.find('(')+1:author.find(')')]
            institutions.append(inst)
    
    institution_text = '、'.join(institutions[:2]) if institutions else '未知'
    
    # 生成一句话总结（从摘要第一句提取）
    first_sentence = summary.split('. ')[0] + '.' if summary else '暂无总结'
    
    # 生成核心贡献（从摘要中提取关键点）
    contributions = []
    # 简单提取包含'propose', 'introduce', 'develop', 'present'的句子
    sentences = summary.split('. ')
    for sent in sentences[:3]:
        if any(word in sent.lower() for word in ['propose', 'introduce', 'develop', 'present', 'show', 'demonstrate']):
            contributions.append(sent.strip() + '.')
    
    if not contributions:
        contributions = [first_sentence]
    
    # 生成关键结果
    key_results = []
    for sent in sentences:
        if any(word in sent.lower() for word in ['outperform', 'achieve', 'improve', 'reduce', 'increase', 'demonstrate']):
            key_results.append(sent.strip() + '.')
            if len(key_results) >= 2:
                break
    
    if not key_results:
        key_results = [sentences[1] + '.' if len(sentences) > 1 else first_sentence]
    
    # 生成链接
    links = []
    if url:
        links.append(f'[arXiv]({url})')
    if pdf_url:
        links.append(f'[PDF]({pdf_url})')
    links_text = ' | '.join(links)
    
    # 对于前三篇论文，论文名称使用wikilink格式
    if index <= 3:
        title_display = f'[[{title}]]'
        detailed_report = '[[详细报告路径]] (自动生成)'
    else:
        title_display = f'[[{title}]]'
        detailed_report = '<<无>>'
    
    section = f"""### {title_display}
- **作者**：{', '.join(authors[:3])}{'等' if len(authors) > 3 else ''}
- **机构**：{institution_text}
- **链接**：{links_text}
- **来源**：arXiv
- **详细报告**：{detailed_report}
- **推荐评分**：{rec_score:.1f} (相关性:{scores.get('relevance', 0):.1f}, 新近性:{scores.get('recency', 0):.1f}, 热门度:{scores.get('popularity', 0):.1f}, 质量:{scores.get('quality', 0):.1f})

**一句话总结**：{first_sentence}

**核心贡献/观点**：
"""
    for i, contrib in enumerate(contributions[:3], 1):
        section += f"- {contrib}\n"
    
    section += f"""
**关键结果**：{key_results[0]}

---
"""
    return section

def main():
    # 读取筛选结果
    with open('arxiv_filtered.json', 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    papers = data.get('top_papers', [])
    target_date = data.get('target_date', '2026-03-12')
    
    # 生成笔记内容
    content = f"""---
keywords: [强化学习, 大模型, 多智能体, 持续学习, PPO, RLHF]
tags: ["llm-generated", "daily-paper-recommend"]
---

# {target_date} 论文推荐

{generate_overview(papers)}

"""
    
    # 添加每篇论文
    for i, paper in enumerate(papers, 1):
        content += generate_paper_section(paper, i)
    
    # 保存文件
    output_path = f'/Users/liuyanjun/Documents/Obsidian Vault/10_Daily/{target_date}论文推荐.md'
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    
    with open(output_path, 'w', encoding='utf-8') as f:
        f.write(content)
    
    print(f"生成推荐笔记：{output_path}")
    return output_path

if __name__ == '__main__':
    main()
