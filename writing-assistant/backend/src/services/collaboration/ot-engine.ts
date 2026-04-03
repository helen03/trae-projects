/**
 * 操作转换(OT)引擎实现
 * Operational Transformation Engine
 *
 * 基于经典的OT算法实现，支持文本协同编辑中的操作转换
 */

import {
  Operation,
  OperationType,
  RetainOperation,
  InsertOperation,
  DeleteOperation,
  TransformResult,
  DocumentState,
  DocumentVersion,
} from '../../types/collaboration/ot.types';

/**
 * 创建保留操作
 */
export function createRetain(count: number): RetainOperation {
  return { type: OperationType.RETAIN, count };
}

/**
 * 创建插入操作
 */
export function createInsert(text: string, attributes?: Record<string, any>): InsertOperation {
  return { type: OperationType.INSERT, text, attributes };
}

/**
 * 创建删除操作
 */
export function createDelete(count: number): DeleteOperation {
  return { type: OperationType.DELETE, count };
}

/**
 * 操作工具类
 */
export class OperationUtils {
  /**
   * 计算操作的长度（对文档内容的净影响）
   */
  static getLength(operations: Operation[]): number {
    return operations.reduce((length, op) => {
      switch (op.type) {
        case OperationType.RETAIN:
          return length + op.count;
        case OperationType.INSERT:
          return length + op.text.length;
        case OperationType.DELETE:
          return length - op.count;
        default:
          return length;
      }
    }, 0);
  }

  /**
   * 计算操作的目标长度（应用后的文档长度）
   */
  static getTargetLength(operations: Operation[]): number {
    return operations.reduce((length, op) => {
      switch (op.type) {
        case OperationType.RETAIN:
          return length + op.count;
        case OperationType.INSERT:
          return length + op.text.length;
        case OperationType.DELETE:
          return length;
        default:
          return length;
      }
    }, 0);
  }

  /**
   * 计算操作的源长度（应用前的文档长度）
   */
  static getSourceLength(operations: Operation[]): number {
    return operations.reduce((length, op) => {
      switch (op.type) {
        case OperationType.RETAIN:
          return length + op.count;
        case OperationType.INSERT:
          return length;
        case OperationType.DELETE:
          return length + op.count;
        default:
          return length;
      }
    }, 0);
  }

  /**
   * 检查操作是否为空（无实际效果）
   */
  static isNoop(operations: Operation[]): boolean {
    return operations.every(op => {
      switch (op.type) {
        case OperationType.RETAIN:
          return op.count === 0;
        case OperationType.INSERT:
          return op.text.length === 0;
        case OperationType.DELETE:
          return op.count === 0;
        default:
          return true;
      }
    });
  }

  /**
   * 简化操作序列（合并相邻的同类操作）
   */
  static simplify(operations: Operation[]): Operation[] {
    const result: Operation[] = [];

    for (const op of operations) {
      if (this.isNoop([op])) continue;

      const lastOp = result[result.length - 1];

      if (lastOp && lastOp.type === op.type) {
        switch (op.type) {
          case OperationType.RETAIN:
            (lastOp as RetainOperation).count += (op as RetainOperation).count;
            break;
          case OperationType.INSERT:
            (lastOp as InsertOperation).text += (op as InsertOperation).text;
            break;
          case OperationType.DELETE:
            (lastOp as DeleteOperation).count += (op as DeleteOperation).count;
            break;
        }
      } else {
        result.push({ ...op });
      }
    }

    return result;
  }

  /**
   * 反转操作（用于撤销）
   */
  static invert(operations: Operation[], documentContent: string): Operation[] {
    const result: Operation[] = [];
    let index = 0;

    for (const op of operations) {
      switch (op.type) {
        case OperationType.RETAIN:
          result.push(createRetain(op.count));
          index += op.count;
          break;
        case OperationType.INSERT:
          // 插入的反向操作是删除
          result.push(createDelete(op.text.length));
          break;
        case OperationType.DELETE:
          // 删除的反向操作是插入被删除的文本
          const deletedText = documentContent.substring(index, index + op.count);
          result.push(createInsert(deletedText));
          index += op.count;
          break;
      }
    }

    return result.reverse();
  }
}

/**
 * OT转换引擎
 */
export class OTEngine {
  /**
   * 转换操作对 (operationA, operationB)
   * 返回转换后的 (operationA', operationB')
   * 使得: apply(apply(S, operationA), operationB') = apply(apply(S, operationB), operationA')
   */
  static transform(
    operationA: Operation[],
    operationB: Operation[]
  ): TransformResult {
    const newOpsA: Operation[] = [];
    const newOpsB: Operation[] = [];

    let i = 0;
    let j = 0;

    while (i < operationA.length || j < operationB.length) {
      const opA = operationA[i];
      const opB = operationB[j];

      // 如果A已经处理完
      if (!opA) {
        newOpsB.push(opB);
        j++;
        continue;
      }

      // 如果B已经处理完
      if (!opB) {
        newOpsA.push(opA);
        i++;
        continue;
      }

      // 处理不同类型的操作组合
      const result = this.transformPair(opA, opB);
      newOpsA.push(...result.newOpA);
      newOpsB.push(...result.newOpB);

      if (result.consumeA) i++;
      if (result.consumeB) j++;
    }

    return {
      operationA: OperationUtils.simplify(newOpsA),
      operationB: OperationUtils.simplify(newOpsB),
    };
  }

  /**
   * 转换单个操作对
   */
  private static transformPair(
    opA: Operation,
    opB: Operation
  ): { newOpA: Operation[]; newOpB: Operation[]; consumeA: boolean; consumeB: boolean } {
    // 情况1: 两个都是RETAIN
    if (opA.type === OperationType.RETAIN && opB.type === OperationType.RETAIN) {
      const retainA = opA as RetainOperation;
      const retainB = opB as RetainOperation;

      if (retainA.count === retainB.count) {
        return {
          newOpA: [createRetain(retainA.count)],
          newOpB: [createRetain(retainB.count)],
          consumeA: true,
          consumeB: true,
        };
      } else if (retainA.count > retainB.count) {
        return {
          newOpA: [createRetain(retainB.count)],
          newOpB: [createRetain(retainB.count)],
          consumeA: false,
          consumeB: true,
        };
      } else {
        return