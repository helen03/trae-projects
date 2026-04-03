/**
 * OT (Operational Transformation) 操作实现
 * 基于文本的协同编辑算法核心
 */

import { Operation, OperationType, TextOperation } from '../../types/collaboration';
import { v4 as uuidv4 } from 'uuid';

/**
 * 操作类 - 表示一个文本操作
 */
export class OTOperation implements Operation {
  id: string;
  type: OperationType;
  position: number;
  content?: string;
  length?: number;
  attributes?: Record<string, any>;
  revision: number;
  clientId: string;
  timestamp: number;
  documentId: string;

  constructor(
    type: OperationType,
    position: number,
    clientId: string,
    documentId: string,
    revision: number = 0,
    content?: string,
    length?: number,
    attributes?: Record<string, any>
  ) {
    this.id = uuidv4();
    this.type = type;
    this.position = position;
    this.clientId = clientId;
    this.documentId = documentId;
    this.revision = revision;
    this.content = content;
    this.length = length;
    this.attributes = attributes;
    this.timestamp = Date.now();
  }

  /**
   * 创建插入操作
   */
  static createInsert(
    position: number,
    content: string,
    clientId: string,
    documentId: string,
    revision: number = 0,
    attributes?: Record<string, any>
  ): OTOperation {
    return new OTOperation(
      OperationType.INSERT,
      position,
      clientId,
      documentId,
      revision,
      content,
      undefined,
      attributes
    );
  }

  /**
   * 创建删除操作
   */
  static createDelete(
    position: number,
    length: number,
    clientId: string,
    documentId: string,
    revision: number = 0
  ): OTOperation {
    return new OTOperation(
      OperationType.DELETE,
      position,
      clientId,
      documentId,
      revision,
      undefined,
      length
    );
  }

  /**
   * 创建保留操作
   */
  static createRetain(
    position: number,
    length: number,
    clientId: string,
    documentId: string,
    revision: number = 0,
    attributes?: Record<string, any>
  ): OTOperation {
    return new OTOperation(
      OperationType.RETAIN,
      position,
      clientId,
      documentId,
      revision,
      undefined,
      length,
      attributes
    );
  }

  /**
   * 创建替换操作
   */
  static createReplace(
    position: number,
    length: number,
    content: string,
    clientId: string,
    documentId: string,
    revision: number = 0,
    attributes?: Record<string, any>
  ): OTOperation {
    return new OTOperation(
      OperationType.REPLACE,
      position,
      clientId,
      documentId,
      revision,
      content,
      length,
      attributes
    );
  }

  /**
   * 克隆操作
   */
  clone(): OTOperation {
    const op = new OTOperation(
      this.type,
      this.position,
      this.clientId,
      this.documentId,
      this.revision,
      this.content,
      this.length,
      this.attributes ? { ...this.attributes } : undefined
    );
    op.id = this.id;
    op.timestamp = this.timestamp;
    return op;
  }

  /**
   * 应用操作到文本
   */
  apply(text: string): string {
    switch (this.type) {
      case OperationType.INSERT:
        if (!this.content) return text;
        return text.slice(0, this.position) + this.content + text.slice(this.position);

      case OperationType.DELETE:
        if (!this.length) return text;
        return text.slice(0, this.position) + text.slice(this.position + this.length);

      case OperationType.RETAIN:
        return text;

      case OperationType.REPLACE:
        if (!this.length || this.content === undefined) return text;
        return text.slice(0, this.position) + this.content + text.slice(this.position + this.length);

      default:
        return text;
    }
  }

  /**
   * 获取操作后的光标位置变化
   */
  getCursorDelta(): number {
    switch (this.type) {
      case OperationType.INSERT:
        return this.content?.length || 0;
      case OperationType.DELETE:
        return -(this.length || 0);
      case OperationType.REPLACE:
        return (this.content?.length || 0) - (this.length || 0);
      default:
        return 0;
    }
  }

  /**
   * 序列化为JSON
   */
  toJSON(): Operation {
    return {
      id: this.id,
      type: this.type,
      position: this.position,
      content: this.content,
      length: this.length,
      attributes: this.attributes,
      revision: this.revision,
      clientId: this.clientId,
      timestamp: this.timestamp,
      documentId: this.documentId
    };
  }

  /**
   * 从JSON反序列化
   */
  static fromJSON(json: Operation): OTOperation {
    const op = new OTOperation(
      json.type,
      json.position,
      json.clientId,
      json.documentId,
      json.revision,
      json.content,
      json.length,
      json.attributes
    );
    op.id = json.id;
    op.timestamp = json.timestamp;
    return op;
  }
}

/**
 * 操作组合 - 将多个操作组合成一个操作序列
 */
export class OperationComposer {
  private operations: OTOperation[] = [];

  /**
   * 添加操作
   */
  add(operation: OTOperation): void {
    this.operations.push(operation);
  }

  /**
   * 获取所有操作
   */
  getOperations(): OTOperation[] {
    return [...this.operations];
  }

  /**
   * 清空操作
   */
  clear(): void {
    this.operations = [];
  }

  /**
   * 应用所有操作到文本
   */
  apply(text: string): string {
    return this.operations.reduce((currentText, op) => op.apply(currentText), text);
  }

  /**
   * 压缩操作 - 合并相邻的同类操作
   */
  compress(): OTOperation[] {
    if (this.operations.length === 0) return [];

    const compressed: OTOperation[] = [];
    let current = this.operations[0].clone();

    for (let i = 1; i < this.operations.length; i++) {
      const next = this.operations[i];

      // 尝试合并相邻操作
      if (this.canMerge(current, next)) {
        current = this.merge(current, next);
      } else {
        compressed.push(current);
        current = next.clone();
      }
    }

    compressed.push(current);
    return compressed;
  }

  /**
   * 检查两个操作是否可以合并
   */
  private canMerge(op1: OTOperation, op2: OTOperation): boolean {
    // 相同类型的插入操作且位置连续
    if (op1.type === OperationType.INSERT && op2.type === OperationType.INSERT) {
      return op1.position + (op1.content?.length || 0) === op2.position;
    }

    // 相同类型的删除操作且位置连续
    if (op1.type === OperationType.DELETE && op2.type === OperationType.DELETE) {
      return op1.position === op2.position;
    }

    return false;
  }

  /**
   * 合并两个操作
   */
  private merge(op1: OTOperation, op2: OTOperation): OTOperation {
    if (op1.type === OperationType.INSERT && op2.type === OperationType.INSERT) {
      return OTOperation.createInsert(
        op1.position,
        (op1.content || '') + (op2.content || ''),
        op1.clientId,
        op1.documentId,
        op1.revision,
        op1.attributes
      );
    }

    if (op1.type === OperationType.DELETE && op2.type === OperationType.DELETE) {
      return OTOperation.createDelete(
        op1.position,
        (op1.length || 0) + (op2.length || 0),
        op1.clientId,
        op1.documentId,
        op1.revision
      );
    }

    return op2.clone();
  }
}
