/**
 * OT (Operational Transformation) 转换引擎
 * 处理并发编辑冲突的核心算法
 */

import { OTOperation } from './operation';
import { OperationType } from '../../types/collaboration';

/**
 * 转换结果
 */
export interface TransformResult {
  operation1Prime: OTOperation; // 转换后的操作1
  operation2Prime: OTOperation; // 转换后的操作2
}

/**
 * 操作转换引擎
 */
export class OTTransformationEngine {
  /**
   * 转换两个并发操作
   * 当操作A和操作B并发执行时，将A转换为A'使其可以在B之后应用
   * 将B转换为B'使其可以在A之后应用
   */
  static transform(op1: OTOperation, op2: OTOperation): TransformResult {
    // 如果操作来自同一个客户端，不需要转换
    if (op1.clientId === op2.clientId) {
      return {
        operation1Prime: op1.clone(),
        operation2Prime: op2.clone()
      };
    }

    // 根据操作类型进行转换
    const result = this.transformByType(op1, op2);
    return result;
  }

  /**
   * 根据操作类型进行转换
   */
  private static transformByType(op1: OTOperation, op2: OTOperation): TransformResult {
    const type1 = op1.type;
    const type2 = op2.type;

    // Insert vs Insert
    if (type1 === OperationType.INSERT && type2 === OperationType.INSERT) {
      return this.transformInsertInsert(op1, op2);
    }

    // Insert vs Delete
    if (type1 === OperationType.INSERT && type2 === OperationType.DELETE) {
      return this.transformInsertDelete(op1, op2);
    }

    // Delete vs Insert
    if (type1 === OperationType.DELETE && type2 === OperationType.INSERT) {
      const result = this.transformInsertDelete(op2, op1);
      return {
        operation1Prime: result.operation2Prime,
        operation2Prime: result.operation1Prime
      };
    }

    // Delete vs Delete
    if (type1 === OperationType.DELETE && type2 === OperationType.DELETE) {
      return this.transformDeleteDelete(op1, op2);
    }

    // Replace vs 其他
    if (type1 === OperationType.REPLACE || type2 === OperationType.REPLACE) {
      return this.transformReplace(op1, op2);
    }

    // 默认情况：直接返回克隆
    return {
      operation1Prime: op1.clone(),
      operation2Prime: op2.clone()
    };
  }

  /**
   * 转换两个插入操作
   */
  private static transformInsertInsert(op1: OTOperation, op2: OTOperation): TransformResult {
    const pos1 = op1.position;
    const pos2 = op2.position;
    const len1 = op1.content?.length || 0;
    const len2 = op2.content?.length || 0;

    const op1Prime = op1.clone();
    const op2Prime = op2.clone();

    if (pos1 < pos2) {
      // op1在op2之前插入，op2的位置需要后移
      op2Prime.position = pos2 + len1;
    } else if (pos1 > pos2) {
      // op1在op2之后插入，op1的位置需要后移
      op1Prime.position = pos1 + len2;
    } else {
      // 在同一位置插入，使用客户端ID决定顺序（确定性冲突解决）
      if (op1.clientId < op2.clientId) {
        op2Prime.position = pos2 + len1;
      } else {
        op1Prime.position = pos1 + len2;
      }
    }

    return { operation1Prime: op1Prime, operation2Prime: op2Prime };
  }

  /**
   * 转换插入和删除操作
   */
  private static transformInsertDelete(insertOp: OTOperation, deleteOp: OTOperation): TransformResult {
    const insertPos = insertOp.position;
    const deletePos = deleteOp.position;
    const insertLen = insertOp.content?.length || 0;
    const deleteLen = deleteOp.length || 0;

    const insertPrime = insertOp.clone();
    const deletePrime = deleteOp.clone();

    if (insertPos <= deletePos) {
      // 插入在删除之前，删除的位置需要后移
      deletePrime.position = deletePos + insertLen;
    } else if (insertPos >= deletePos + deleteLen) {
      // 插入在删除之后，插入的位置需要前移
      insertPrime.position = insertPos - deleteLen;
    } else {
      // 插入在删除范围内，删除的长度需要增加
      deletePrime.length = deleteLen + insertLen;
    }

    return { operation1Prime: insertPrime, operation2Prime: deletePrime };
  }

  /**
   * 转换两个删除操作
   */
  private static transformDeleteDelete(op1: OTOperation, op2: OTOperation): TransformResult {
    const pos1 = op1.position;
    const pos2 = op2.position;
    const len1 = op1.length || 0;
    const len2 = op2.length || 0;

    const op1Prime = op1.clone();
    const op2Prime = op2.clone();

    if (pos1 + len1 <= pos2) {
      // op1完全在op2之前
      op2Prime.position = pos2 - len1;
    } else if (pos2 + len2 <= pos1) {
      // op2完全在op1之前
      op1Prime.position = pos1 - len2;
    } else {
      // 删除范围有重叠
      const end1 = pos1 + len1;
      const end2 = pos2 + len2;

      if (pos1 <= pos2 && end1 >= end2) {
        // op1包含op2
        op2Prime.length = 0; // op2被完全覆盖
        op1Prime.length = len1 - len2;
      } else if (pos2 <= pos1 && end2 >= end1) {
        // op2包含op1
        op1Prime.length = 0; // op1被完全覆盖
        op2Prime.length = len2 - len1;
        op2Prime.position = pos2;
      } else if (pos1 < pos2) {
        // op1在左，op2在右，有重叠
        const overlap = end1 - pos2;
        op1Prime.length = len1 - overlap;
        op2Prime.position = pos1;
        op2Prime.length = len2 - overlap;
      } else {
        // op2在左，op1在右，有重叠
        const overlap = end2 - pos1;
        op2Prime.length = len2 - overlap;
        op1Prime.position = pos2;
        op1Prime.length = len1 - overlap;
      }
    }

    return { operation1Prime: op1Prime, operation2Prime: op2Prime };
  }

  /**
   * 转换替换操作
   */
  private static transformReplace(op1: OTOperation, op2: OTOperation): TransformResult {
    // 将替换操作分解为删除+插入，分别转换后再组合
    // 这里简化处理，实际实现需要更复杂的逻辑
    const op1Prime = op1.clone();
    const op2Prime = op2.clone();

    if (op1.type === OperationType.REPLACE) {
      const deleteLen = op1.length || 0;
      const insertLen = op1.content?.length || 0;

      if (op2.type === OperationType.INSERT) {
        if (op2.position <= op1.position) {
          op1Prime.position = op1.position + (op2.content?.length || 0);
        }
      } else if (op2.type === OperationType.DELETE) {
        const op2End = op2.position + (op2.length || 0);
        if (op2End <= op1.position) {
          op1Prime.position = op1.position - (op2.length || 0);
        } else if (op2.position >= op1.position + deleteLen) {
          // op2在op1之后，不需要调整
        } else {
          // 有重叠，需要调整删除长度
          if (op2.position <= op1.position) {
            const overlapBefore = op1.position - op2.position;
            op1Prime.position = op2.position;
            op1Prime.length = deleteLen + overlapBefore;
          }
        }
      }
    }

    if (op2.type === OperationType.REPLACE) {
      const deleteLen2 = op2.length || 0;
      const insertLen2 = op2.content?.length || 0;

      if (op1.type === OperationType.INSERT) {
        if (op1.position <= op2.position) {
          op2Prime.position = op2.position + (op1.content?.length || 0);
        }
      } else if (op1.type === OperationType.DELETE) {
        const op1End = op1.position + (op1.length || 0);
        if (op1End <= op2.position) {
          op2Prime.position = op2.position - (op1.length || 0);
        }
      }
    }

    return { operation1Prime: op1Prime, operation2Prime: op2Prime };
  }

  /**
   * 转换操作序列
   * 将新操作与历史操作序列进行转换
   */
  static transformAgainstHistory(
    newOp: OTOperation,
    historyOps: OTOperation[]
  ): OTOperation {
    let transformedOp = newOp.clone();

    for (const historyOp of historyOps) {
      const result = this.transform(transformedOp, historyOp);
      transformedOp = result.operation1Prime;
    }

    return transformedOp;
  }

  /**
   * 合并两个操作（如果可能）
   */
  static compose(op1: OTOperation, op2: OTOperation): OTOperation | null {
    // 检查是否可以合并
    if (op1.clientId !== op2.clientId) {
      return null;
    }

    // 插入+插入（连续）
    if (op1.type === OperationType.INSERT && op2.type === OperationType.INSERT) {
      const endPos = op1.position + (op1.content?.length || 0);
      if (endPos === op2.position) {
        return OTOperation.createInsert(
          op1.position,
          (op1.content || '') + (op2.content || ''),
          op1.clientId,
          op1.documentId,
          op2.revision,
          op1.attributes
        );
      }
    }

    // 删除+删除（连续）
    if (op1.type === OperationType.DELETE && op2.type === OperationType.DELETE) {
      if (op1.position === op2.position) {
        return OTOperation.createDelete(
          op1.position,
          (op1.length || 0) + (op2.length || 0),
          op1.clientId,
          op1.documentId,
          op2.revision
        );
      }
    }

    // 删除+插入（同一位置）= 替换
    if (op1.type === OperationType.DELETE && op2.type === OperationType.INSERT) {
      if (op1.position === op2.position) {
        return OTOperation.createReplace(
          op1.position,
          op1.length || 0,
          op2.content || '',
          op1.clientId,
          op1.documentId,
          op2.revision,
          op2.attributes
        );
      }
    }

    return null;
  }

  /**
   * 反转操作（用于撤销）
   */
  static invert(operation: OTOperation, document: string): OTOperation {
    switch (operation.type) {
      case OperationType.INSERT:
        // 插入的逆操作是删除
        return OTOperation.createDelete(
          operation.position,
          operation.content?.length || 0,
          operation.clientId,
          operation.documentId,
          operation.revision
        );

      case OperationType.DELETE:
        // 删除的逆操作是插入被删除的内容
        const deletedContent = document.slice(
          operation.position,
          operation.position + (operation.length || 0)
        );
        return OTOperation.createInsert(
          operation.position,
          deletedContent,
          operation.clientId,
          operation.documentId,
          operation.revision
        );

      case OperationType.REPLACE:
        // 替换的逆操作是用原内容替换新内容
        const originalContent = document.slice(
          operation.position,
          operation.position + (operation.length || 0)
        );
        return OTOperation.createReplace(
          operation.position,
          operation.content?.length || 0,
          originalContent,
          operation.clientId,
          operation.documentId,
          operation.revision
        );

      default:
        return operation.clone();
    }
  }
}

/**
 * 操作历史管理器
 */
export class OperationHistory {
  private operations: OTOperation[] = [];
  private maxHistorySize: number;

  constructor(maxHistorySize: number = 1000) {
    this.maxHistorySize = maxHistorySize;
  }

  /**
   * 添加操作到历史
   */
  add(operation: OTOperation): void {
    this.operations.push(operation);

    // 限制历史大小
    if (this.operations.length > this.maxHistorySize) {
      this.operations.shift();
    }
  }

  /**
   * 获取从指定版本开始的所有操作
   */
  getOperationsFromRevision(revision: number): OTOperation[] {
    return this.operations.filter(op => op.revision >= revision);
  }

  /**
   * 获取指定版本的操作
   */
  getOperationAtRevision(revision: number): OTOperation | undefined {
    return this.operations.find(op => op.revision === revision);
  }

  /**
   * 获取当前版本号
   */
  getCurrentRevision(): number {
    return this.operations.length > 0
      ? Math.max(...this.operations.map(op => op.revision))
      : 0;
  }

  /**
   * 清空历史
   */
  clear(): void {
    this.operations = [];
  }

  /**
   * 获取所有操作
   */
  getAllOperations(): OTOperation[] {
    return [...this.operations];
  }
}
