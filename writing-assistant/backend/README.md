# 写作辅助系统 - 用户认证服务

基于 Node.js + TypeScript + Express + Prisma + PostgreSQL 的用户认证系统。

## 功能特性

- **多种登录方式**
  - 邮箱 + 密码登录
  - 手机号 + 验证码登录
  - 邮箱 + 验证码登录

- **用户注册**
  - 支持邮箱/手机号注册
  - 验证码验证
  - 密码强度检查

- **JWT 认证**
  - Access Token + Refresh Token 双令牌机制
  - 令牌自动刷新
  - 令牌撤销

- **多设备会话管理**
  - 支持多设备同时在线
  - 设备指纹识别
  - 设备信任管理
  - 远程登出设备

- **安全特性**
  - 密码加密存储 (bcrypt)
  - 登录频率限制
  - 验证码频率限制
  - 账户锁定机制
  - 会话过期管理

## 技术栈

- **运行时**: Node.js 18+
- **语言**: TypeScript 5.0+
- **框架**: Express 4.18+
- **ORM**: Prisma 5.7+
- **数据库**: PostgreSQL 14+
- **认证**: JWT (jsonwebtoken)
- **密码加密**: bcrypt
- **验证**: express-validator
- **日志**: winston
- **限流**: express-rate-limit

## 项目结构

```
backend/
├── src/
│   ├── config/           # 配置文件
│   ├── controllers/      # 控制器
│   ├── middleware/       # 中间件
│   ├── models/           # 数据模型
│   ├── routes/           # 路由定义
│   ├── services/         # 业务逻辑
│   ├── types/            # TypeScript 类型
│   ├── utils/            # 工具函数
│   └── index.ts          # 入口文件
├── prisma/
│   └── schema.prisma     # Prisma 数据模型
├── tests/                # 测试文件
├── .env.example          # 环境变量示例
├── package.json
└── tsconfig.json
```

## 快速开始

### 1. 安装依赖

```bash
cd /Users/liuyanjun/Documents/trae_projects/writing-assistant/backend
npm install
```

### 2. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env 文件，配置数据库连接和其他参数
```

### 3. 初始化数据库

```bash
# 生成 Prisma 客户端
npm run db:generate

# 运行数据库迁移
npm run db:migrate
```

### 4. 启动服务

```bash
# 开发模式
npm run dev

# 生产模式
npm run build
npm start
```

服务将在 http://localhost:3000 启动。

## API 文档

### 认证相关

#### 用户登录
```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "method": "email_password",
  "email": "user@example.com",
  "password": "Password123"
}
```

#### 用户注册
```http
POST /api/v1/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "Password123",
  "code": "123456",
  "nickname": "用户名"
}
```

#### 发送验证码
```http
POST /api/v1/auth/verification/send
Content-Type: application/json

{
  "identifier": "user@example.com",
  "type": "email",
  "purpose": "login"
}
```

#### 刷新令牌
```http
POST /api/v1/auth/refresh
Content-Type: application/json

{
  "refreshToken": "your-refresh-token"
}
```

#### 用户登出
```http
POST /api/v1/auth/logout
Authorization: Bearer your-access-token
Content-Type: application/json

{
  "refreshToken": "your-refresh-token"
}
```

### 会话管理

#### 获取所有会话
```http
GET /api/v1/sessions
Authorization: Bearer your-access-token
```

#### 结束指定会话
```http
DELETE /api/v1/sessions/:sessionId
Authorization: Bearer your-access-token
```

### 设备管理

#### 获取所有设备
```http
GET /api/v1/devices
Authorization: Bearer your-access-token
```

#### 移除设备
```http
DELETE /api/v1/devices/:deviceId
Authorization: Bearer your-access-token
```

#### 设置设备信任状态
```http
POST /api/v1/devices/:deviceId/trust
Authorization: Bearer your-access-token
Content-Type: application/json

{
  "isTrusted": true
}
```

## 数据模型

### User (用户表)
- id: UUID (主键)
- email: 邮箱 (唯一)
- phone: 手机号 (唯一)
- passwordHash: 密码哈希
- nickname: 昵称
- avatar: 头像URL
- status: 账户状态 (ACTIVE/INACTIVE/SUSPENDED/DELETED)
- emailVerified: 邮箱是否验证
- phoneVerified: 手机是否验证

### Session (会话表)
- id: UUID (主键)
- userId: 用户ID (外键)
- deviceId: 设备ID (外键)
- ipAddress: IP地址
- userAgent: 用户代理
- status: 会话状态 (ACTIVE/EXPIRED/REVOKED/LOGGED_OUT)
- startedAt: 开始时间
- lastActiveAt: 最后活动时间
- expiresAt: 过期时间

### Device (设备表)
- id: UUID (主键)
- userId: 用户ID (外键)
- deviceType: 设备类型
- deviceName: 设备名称
- fingerprint: 设备指纹
- isTrusted: 是否信任设备
- isCurrent: 是否当前设备
- firstLoginAt: 首次登录时间
- lastLoginAt: 最后登录时间

### RefreshToken (刷新令牌表)
- id: UUID (主键)
- userId: 用户ID (外键)
- deviceId: 设备ID (外键)
- tokenHash: 令牌哈希
- expiresAt: 过期时间
- revokedAt: 撤销时间
- revokedReason: 撤销原因

## 环境变量配置

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| NODE_ENV | 运行环境 | development |
| PORT | 服务端口 | 3000 |
| DATABASE_URL | 数据库连接URL | - |
| JWT_SECRET | JWT密钥 | - |
| JWT_REFRESH_SECRET | JWT刷新密钥 | - |
| JWT_ACCESS_EXPIRATION | Access Token过期时间 | 15m |
| JWT_REFRESH_EXPIRATION | Refresh Token过期时间 | 7d |
| BCRYPT_ROUNDS | 密码加密轮数 | 12 |
| SMS_CODE_EXPIRATION | 短信验证码过期时间(秒) | 300 |
| EMAIL_CODE_EXPIRATION | 邮箱验证码过期时间(秒) | 600 |
| TWILIO_ACCOUNT_SID | Twilio账户SID | - |
| TWILIO_AUTH_TOKEN | Twilio认证令牌 | - |
| SMTP_HOST | SMTP服务器地址 | - |
| SMTP_USER | SMTP用户名 | - |
| SMTP_PASS | SMTP密码 | - |

## 开发命令

```bash
# 启动开发服务器
npm run dev

# 构建项目
npm run build

# 运行测试
npm test

# 代码检查
npm run lint

# 类型检查
npm run type-check

# 数据库迁移
npm run db:migrate

# 生成Prisma客户端
npm run db:generate

# 打开Prisma Studio
npm run db:studio
```

## 许可证

MIT
