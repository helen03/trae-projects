/**
 * 差异计算引擎 - 基于 diff 库实现文本差异计算和高亮
 */

import * as Diff from 'diff';
import {
  DiffBlock,
  DiffBlockType,
  LineChange,
  CharDiff,
  ComparisonResult,
  DiffOptions,
  WordDiffResult
} from './types';

export class DiffEngine {
  /**
   * 计算两个文本的差异
   */
  static computeDiff(
    oldText: string,
    newText: string,
    options: DiffOptions = {}
  ): ComparisonResult {
    const {
      ignoreWhitespace = false,
      ignoreCase = false,
      contextLines = 3,
      wordLevel = false,
      charLevel = false
    } = options;

    // 预处理文本
    const oldContent = this.preprocessText(oldText);
    const newContent = this.preprocessText(newText);

    // 计算行级差异
    const lineDiff = Diff.diffLines(oldContent, newContent, {
      ignoreWhitespace,
      ignoreCase
    });

    // 构建差异块
    const blocks = this.buildDiffBlocks(lineDiff, oldContent, newContent, contextLines);

    // 计算统计信息
    const summary = this.calculateSummary(blocks);

    // 计算单词级差异（如果需要）
    let wordDiff: WordDiffResult | undefined;
    if (wordLevel) {
      wordDiff = this.computeWordDiff(oldContent, newContent);
    }

    // 字符级差异处理
    if (charLevel) {
      this.addCharLevelDiffs(blocks);
    }

    return {
      fromVersionId: '',
      toVersionId: '',
      fromVersionNumber: 0,
      toVersionNumber: 0,
      blocks,
      summary,
      wordDiff
    };
  }

  /**
   * 计算补丁格式的差异
   */
  static createPatch(
    oldFileName: string,
    newFileName: string,
    oldText: string,
    newText: string,
    options: DiffOptions = {}
  ): string {
    const { ignoreWhitespace = false, ignoreCase = false } = options;

    return Diff.createPatch(
      oldFileName,
      oldText,
      newText,
      '',
      '',
      { ignoreWhitespace, ignoreCase }
    );
  }

  /**
   * 应用补丁
   */
  static applyPatch(text: string, patch: string): string {
    const result = Diff.applyPatch(text, patch);
    if (result === false) {
      throw new Error('Failed to apply patch - conflict detected');
    }
    return result;
  }

  /**
   * 计算字符级差异
   */
  static computeCharDiff(oldText: string, newText: string): CharDiff[] {
    const diffs = Diff.diffChars(oldText, newText);
    const result: CharDiff[] = [];
    let position = 0;

    for (const diff of diffs) {
      const length = diff.value.length;
      result.push({
        type: diff.added ? 'added' : diff.removed ? 'removed' : 'unchanged',
        value: diff.value,
        start: position,
        end: position + length
      });
      position += length;
    }

    return result;
  }

  /**
   * 计算单词级差异
   */
  static computeWordDiff(oldText: string, newText: string): WordDiffResult {
    const diffs = Diff.diffWords(oldText, newText);
    const added: string[] = [];
    const removed: string[] = [];
    const unchanged: string[] = [];

    for (const diff of diffs) {
      if (diff.added) {
        added.push(diff.value);
      } else if (diff.removed) {
        removed.push(diff.value);
      } else {
        unchanged.push(diff.value);
      }
    }

    return { added, removed, unchanged };
  }

  /**
   * 计算变更统计
   */
  static calculateChangeStats(oldText: string, newText: string): {
    added: number;
    deleted: number;
    modified: number;
  } {
    const diffs = Diff.diffLines(oldText, newText);
    let added = 0;
    let deleted = 0;
    let modified = 0;

    for (const diff of diffs) {
      if (diff.added) {
        added += diff.count || 0;
      } else if (diff.removed) {
        deleted += diff.count || 0;
      }
    }

    // 估算修改行数（近似值）
    modified = Math.min(added, deleted);
    added -= modified;
    deleted -= modified;

    return { added, deleted, modified };
  }

  /**
   * 生成统一差异格式（Unified Diff）
   */
  static generateUnifiedDiff(
    oldText: string,
    newText: string,
    options: { contextLines?: number } = {}
  ): string {
    const { contextLines = 3 } = options;
    const patch = Diff.createPatch(
      'old',
      oldText,
      newText,
      '',
      '',
      { context: contextLines }
    );
    return patch;
  }

  /**
   * 解析统一差异格式
   */
  static parseUnifiedDiff(patch: string): Diff.ParsedDiff[] {
    return Diff.parsePatch(patch);
  }

  /**
   * 预处理文本
   */
  private static preprocessText(text: string): string {
    // 确保文本以换行符结尾，便于行级比较
    if (!text.endsWith('\n')) {
      text += '\n';
    }
    return text;
  }

  /**
   * 构建差异块
   */
  private static buildDiffBlocks(
    diffs: Diff.Change[],
    oldContent: string,
    newContent: string,
    contextLines: number
  ): DiffBlock[] {
    const blocks: DiffBlock[] = [];
    const oldLines = oldContent.split('\n');
    const newLines = newContent.split('\n');

    let oldLineNum = 1;
    let newLineNum = 1;

    for (let i = 0; i < diffs.length; i++) {
      const diff = diffs[i];
      const lines = diff.value.split('\n').filter((_, idx, arr) => 
        idx < arr.length - 1 || diff.value.endsWith('\n')
      );

      if (diff.added) {
        // 新增内容
        const block: DiffBlock = {
          type: DiffBlockType.ADDED,
          oldStart: oldLineNum,
          oldEnd: oldLineNum,
          newStart: newLineNum,
          newEnd: newLineNum + lines.length - 1,
          oldContent: [],
          newContent: lines
        };
        blocks.push(block);
        newLineNum += lines.length;
      } else if (diff.removed) {
        // 删除内容
        // 检查是否是修改（下一个diff是added且行数相近）
        const nextDiff = diffs[i + 1];
        if (nextDiff?.added && Math.abs(lines.length - nextDiff.value.split('\n').length) <= 2) {
          // 这是一个修改块
          const newLinesContent = nextDiff.value.split('\n').filter((_, idx, arr) =>
            idx < arr.length - 1 || nextDiff.value.endsWith('\n')
          );
          
          const block: DiffBlock = {
            type: DiffBlockType.MODIFIED,
            oldStart: oldLineNum,
            oldEnd: oldLineNum + lines.length - 1,
            newStart: newLineNum,
            newEnd: newLineNum + newLinesContent.length - 1,
            oldContent: lines,
            newContent: newLinesContent,
            lineChanges: this.computeLineChanges(lines, newLinesContent, oldLineNum, newLineNum)
          };
          blocks.push(block);
          
          oldLineNum += lines.length;
          newLineNum += newLinesContent.length;
          i++; // 跳过下一个diff
        } else {
          // 纯删除
          const block: DiffBlock = {
            type: DiffBlockType.REMOVED,
            oldStart: oldLineNum,
            oldEnd: oldLineNum + lines.length - 1,
            newStart: newLineNum,
            newEnd: newLineNum,
            oldContent: lines,
            newContent: []
          };
          blocks.push(block);
          oldLineNum += lines.length;
        }
      } else {
        // 未变更内容
        // 只保留部分上下文行
        if (blocks.length === 0 || i === diffs.length - 1) {
          // 开头或结尾，保留所有行
          const block: DiffBlock = {
            type: DiffBlockType.UNCHANGED,
            oldStart: oldLineNum,
            oldEnd: oldLineNum + lines.length - 1,
            newStart: newLineNum,
            newEnd: newLineNum + lines.length - 1,
            oldContent: lines,
            newContent: lines
          };
          blocks.push(block);
        } else {
          // 中间部分，限制上下文行数
          const startOffset = Math.max(0, lines.length - contextLines);
          const contextContent = lines.slice(startOffset);
          
          if (contextContent.length > 0) {
            const block: DiffBlock = {
              type: DiffBlockType.UNCHANGED,
              oldStart: oldLineNum + startOffset,
              oldEnd: oldLineNum + lines.length - 1,
              newStart: newLineNum + startOffset,
              newEnd: newLineNum + lines.length - 1,
              oldContent: contextContent,
              newContent: contextContent
            };
            blocks.push(block);
          }
        }
        
        oldLineNum += lines.length;
        newLineNum += lines.length;
      }
    }

    return this.mergeAdjacentBlocks(blocks);
  }

  /**
   * 计算行级变更详情
   */
  private static computeLineChanges(
    oldLines: string[],
    newLines: string[],
    oldStart: number,
    newStart: number
  ): LineChange[] {
    const changes: LineChange[] = [];
    const maxLines = Math.max(oldLines.length, newLines.length);

    for (let i = 0; i < maxLines; i++) {
      const oldLine = oldLines[i] || '';
      const newLine = newLines[i] || '';

      if (oldLine !== newLine) {
        const change: LineChange = {
          oldLine: oldStart + i,
          newLine: newStart + i,
          type: !oldLine ? 'added' : !newLine ? 'removed' : 'modified',
          oldText: oldLine,
          newText: newLine
        };

        // 如果是修改，计算字符级差异
        if (change.type === 'modified') {
          change.charDiffs = this.computeCharDiff(oldLine, newLine);
        }

        changes.push(change);
      }
    }

    return changes;
  }

  /**
   * 合并相邻的相同类型块
   */
  private static mergeAdjacentBlocks(blocks: DiffBlock[]): DiffBlock[] {
    if (blocks.length <= 1) return blocks;

    const merged: DiffBlock[] = [blocks[0]];

    for (let i = 1; i < blocks.length; i++) {
      const current = blocks[i];
      const last = merged[merged.length - 1];

      // 如果是相同类型的未变更块，合并它们
      if (last.type === DiffBlockType.UNCHANGED && current.type === DiffBlockType.UNCHANGED) {
        last.oldContent.push(...current.oldContent);
        last.newContent.push(...current.newContent);
        last.oldEnd = current.oldEnd;
        last.newEnd = current.newEnd;
      } else {
        merged.push(current);
      }
    }

    return merged;
  }

  /**
   * 计算统计信息
   */
  private static calculateSummary(blocks: DiffBlock[]): {
    additions: number;
    deletions: number;
    modifications: number;
    totalChanges: number;
  } {
    let additions = 0;
    let deletions = 0;
    let modifications = 0;

    for (const block of blocks) {
      switch (block.type) {
        case DiffBlockType.ADDED:
          additions += block.newContent.length;
          break;
        case DiffBlockType.REMOVED:
          deletions += block.oldContent.length;
          break;
        case DiffBlockType.MODIFIED:
          modifications += Math.max(block.oldContent.length, block.newContent.length);
          break;
      }
    }

    return {
      additions,
      deletions,
      modifications,
      totalChanges: additions + deletions + modifications
    };
  }

  /**
   * 添加字符级差异到块
   */
  private static addCharLevelDiffs(blocks: DiffBlock[]): void {
    for (const block of blocks) {
      if (block.type === DiffBlockType.MODIFIED && block.lineChanges) {
        for (const change of block.lineChanges) {
          if (change.type === 'modified') {
            change.charDiffs = this.computeCharDiff(change.oldText, change.newText);
          }
        }
      }
    }
  }

  /**
   * 生成HTML格式的差异高亮
   */
  static generateHtmlDiff(
    oldText: string,
    newText: string,
    options: {
      addedClass?: string;
      removedClass?: string;
      unchangedClass?: string;
    } = {}
  ): string {
    const {
      addedClass = 'diff-added',
      removedClass = 'diff-removed',
      unchangedClass = 'diff-unchanged'
    } = options;

    const result = this.computeDiff(oldText, newText);
    let html = '<div class="diff-container">\n';

    for (const block of result.blocks) {
      switch (block.type) {
        case DiffBlockType.ADDED:
          html += `<div class="${addedClass}">\n`;
          for (const line of block.newContent) {
            html += `  <div class="diff-line diff-line-added">+ ${this.escapeHtml(line)}</div>\n`;
          }
          html += '</div>\n';
          break;

        case DiffBlockType.REMOVED:
          html += `<div class="${removedClass}">\n`;
          for (const line of block.oldContent) {
            html += `  <div class="diff-line diff-line-removed">- ${this.escapeHtml(line)}</div>\n`;
          }
          html += '</div>\n`;
          break;

        case DiffBlockType.MODIFIED:
          html += `<div class="${removedClass}">\n`;
          for (const line of block.oldContent) {
            html += `  <div class="diff-line diff-line-removed">- ${this.escapeHtml(line)}</div>\n`;
          }
          html += '</div>\n';
          html += `<div class="${addedClass}">\n`;
          for (const line of block.newContent) {
            html += `  <div class="diff-line diff-line-added">+ ${this.escapeHtml(line)}</div>\n`;
          }
          html += '</div>\n';
          break;

        case DiffBlockType.UNCHANGED:
          html += `<div class="${unchangedClass}">\n`;
          for (const line of block.oldContent) {
            html += `  <div class="diff-line">  ${this.escapeHtml(line)}</div>\n`;
          }
          html += '</div>\n';
          break;
      }
    }

    html += '</div>';
    return html;
  }

  /**
   * 生成Markdown格式的差异
   */
  static generateMarkdownDiff(oldText: string, newText: string): string {
    const result = this.computeDiff(oldText, newText);
    let markdown = '## 版本对比\n\n';
    markdown += `**新增:** ${result.summary.additions} 行 | `;
    markdown += `**删除:** ${result.summary.deletions} 行 | `;
    markdown += `**修改:** ${result.summary.modifications} 行\n\n`;
    markdown += '```diff\n';

    for (const block of result.blocks) {
      switch (block.type) {
        case DiffBlockType.ADDED:
          for (const line of block.newContent) {
            markdown += `+${line}\n`;
          }
          break;

        case DiffBlockType.REMOVED:
          for (const line of block.oldContent) {
            markdown += `-${line}\n`;
          }
          break;

        case DiffBlockType.MODIFIED:
          for (const line of block.oldContent) {
            markdown += `-${line}\n`;
          }
          for (const line of block.newContent) {
            markdown += `+${line}\n`;
          }
          break;

        case DiffBlockType.UNCHANGED:
          for (const line of block.oldContent) {
            markdown += ` ${line}\n`;
          }
          break;
      }
    }

    markdown += '```\n';
    return markdown;
  }

  /**
   * HTML转义
   */
  private static escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /**
   * 检测冲突
   */
  static detectConflicts(
    baseText: string,
    sourceText: string,
    targetText: string
  ): { hasConflicts: boolean; conflicts: Array<{ start: number; end: number }> } {
    const conflicts: Array<{ start: number; end: number }> = [];
    
    // 计算base到source的变更
    const baseToSource = Diff.diffLines(baseText, sourceText);
    // 计算base到target的变更
    const baseToTarget = Diff.diffLines(baseText, targetText);

    // 简单的冲突检测：检查两个分支是否修改了相同的行
    const sourceChanges = this.extractChangeRanges(baseToSource);
    const targetChanges = this.extractChangeRanges(baseToTarget);

    for (const sourceChange of sourceChanges) {
      for (const targetChange of targetChanges) {
        if (this.rangesOverlap(sourceChange, targetChange)) {
          conflicts.push({
            start: Math.min(sourceChange.start, targetChange.start),
            end: Math.max(sourceChange.end, targetChange.end)
          });
        }
      }
    }

    return {
      hasConflicts: conflicts.length > 0,
      conflicts
    };
  }

  /**
   * 提取变更范围
   */
  private static extractChangeRanges(diffs: Diff.Change[]): Array<{ start: number; end: number }> {
    const ranges: Array<{ start: number; end: number }> = [];
    let lineNum = 0;

    for (const diff of diffs) {
      const lines = diff.value.split('\n').length - 1;
      
      if (diff.added || diff.removed) {
        ranges.push({
          start: lineNum,
          end: lineNum + lines
        });
      }
      
      if (!diff.added) {
        lineNum += lines;
      }
    }

    return ranges;
  }

  /**
   * 检查范围是否重叠
   */
  private static rangesOverlap(
    range1: { start: number; end: number },
    range2: { start: number; end: number }
  ): boolean {
    return range1.start < range2.end && range2.start < range1.end;
  }
}

export default DiffEngine;
