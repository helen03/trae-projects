# 写作辅助系统 - 版本控制系统

## 概述

本模块实现了完整的文档版本控制系统，支持：
- 版本历史记录与自动保存
- 文本差异对比与高亮显示
- 版本回滚与恢复
- 分支管理（创建、切换、合并）
- 版本标签管理
- 合并请求与冲突解决

## 数据模型

### DocumentBranch（分支）
- 支持多分支版本控制
- 默认分支自动创建
- 分支保护与权限管理

### DocumentVersionV2（版本）
- 完整的版本历史记录
- 增量存储（差异存储）
- 自动保存标记
- 版本标签支持

### VersionComparison（对比缓存）
- 缓存版本对比结果
- 提高重复对比性能

### MergeRequest（合并请求）
- 分支合并工作流
- 冲突检测与解决

## API 端点

### 版本管理
```
POST   /api/versions/versions              # 创建新版本
GET    /api/versions/documents/:id/versions # 获取版本历史
GET    /api/versions/versions/:id          # 获取版本详情
POST   /api/versions/versions/:id/rollback # 回滚到指定版本
DELETE /api/versions/versions/:id          # 删除版本
```

### 版本对比
```
GET /api/versions/compare/:from/:to                    # 对比两个版本
POST /api/versions/documents/:id/versions/:id/compare-current  # 对比与当前内容
GET /api/versions/diff/:from/:to/patch                 # 获取差异补丁
GET /api/versions/diff/:from/:to/html                  # 生成HTML差异
```

### 分支管理
```
POST   /api/versions/branches              # 创建分支
GET    /api/versions/documents/:id/branches # 获取分支列表
GET    /api/versions/branches/:id          # 获取分支详情
PATCH  /api/versions/branches/:id          # 更新分支
DELETE /api/versions/branches/:id          # 删除分支
POST   /api/versions/documents/:id/branches/:id/set-default  # 设置默认分支
```

### 合并管理
```
POST /api/versions/merge-requests          # 创建合并请求
GET  /api/versions/documents/:id/merge-requests  # 获取合并请求列表
POST /api/versions/merge-requests/:id/merge     # 执行合并
```

### 标签管理
```
POST   /api/versions/versions/:id/tags     # 添加标签
GET    /api/versions/versions/:id/tags     # 获取标签列表
DELETE /api/versions/tags/:id              # 删除标签
```

### 自动保存
```
GET    /api/versions/auto-save-config      # 获取自动保存配置
PATCH  /api/versions/auto-save-config      # 更新自动保存配置
POST   /api/versions/save                  # 手动保存
GET    /api/versions/documents/:id/auto-save-history  # 获取自动保存历史
```

### 统计与导出
```
GET /api/versions/documents/:id/version-stats  # 获取版本统计
GET /api/versions/versions/:id/export          # 导出版本
```

## 使用示例

### 创建新版本
```typescript
const response = await fetch('/api/versions/versions', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    documentId: 'doc-uuid',
    title: '文档标题',
    content: '文档内容',
    commitMessage: '更新第一章'
  })
});
```

### 对比版本
```typescript
const response = await fetch('/api/versions/compare/v1-uuid/v2-uuid?wordLevel=true');
const result = await response.json();
// result 包含差异块、统计信息等
```

### 创建分支
```typescript
const response = await fetch('/api/versions/branches', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    documentId: 'doc-uuid',
    name: 'feature-branch',
    description: '特性分支',
    baseVersionId: 'version-uuid'
  })
});
```

### 回滚版本
```typescript
const response = await fetch('/api/versions/versions/version-uuid/rollback', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    documentId: 'doc-uuid',
    commitMessage: '回滚到之前版本'
  })
});
```

## 差异对比选项

- `ignoreWhitespace`: 忽略空白字符差异
- `ignoreCase`: 忽略大小写差异
- `contextLines`: 上下文行数（默认3行）
- `wordLevel`: 启用单词级差异分析
- `charLevel`: 启用字符级差异高亮

## 自动保存配置

默认配置：
- 启用状态：true
- 保存间隔：30秒
- 最大版本数：50
- 保留天数：30天

## 技术栈

- Node.js + TypeScript
- Prisma ORM
- diff 库（文本差异计算）
- PostgreSQL（数据存储）

## 文件结构

```
src/services/version/
├── types.ts           # 类型定义
├── diff-engine.ts     # 差异计算引擎
├── version.service.ts # 版本控制服务
├── auto-save.service.ts # 自动保存服务
├── index.ts           # 模块导出
└── README.md          # 说明文档
```
