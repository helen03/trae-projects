# AppID配置指南

## 一、需要配置的AppID列表

### 1.1 微信小程序
- **用途**：微信小程序登录、支付、分享
- **获取方式**：微信公众平台注册小程序后获得
- **格式**：`wx`开头，18位字符串
- **示例**：`wx1234567890abcdef`

### 1.2 微信支付商户号
- **用途**：微信支付功能
- **获取方式**：微信支付商户平台申请
- **格式**：10位数字
- **示例**：`1234567890`

### 1.3 支付宝小程序
- **用途**：支付宝小程序登录、支付
- **获取方式**：支付宝开放平台创建小程序后获得
- **格式**：`2023`开头，16位数字
- **示例**：`2023123456789012`

### 1.4 百度小程序
- **用途**：百度小程序登录
- **获取方式**：百度智能小程序平台注册后获得
- **格式**：数字字符串
- **示例**：`12345678`

### 1.5 抖音小程序
- **用途**：抖音小程序登录
- **获取方式**：字节跳动开发者平台创建小程序后获得
- **格式**：数字字符串
- **示例**：`1234567890`

---

## 二、配置文件位置

### 2.1 前端配置文件

```
frontend/src/manifest.json          # 主要配置文件
frontend/src/mp-weixin/project.config.json    # 微信小程序
frontend/src/mp-alipay/mini.project.json      # 支付宝小程序
frontend/src/mp-baidu/project.config.json     # 百度小程序
frontend/src/mp-toutiao/project.config.json   # 抖音小程序
```

### 2.2 后端配置文件

```
backend/.env                        # 环境变量配置
backend/src/config/payment.js       # 支付配置
backend/src/config/oauth.js         # 第三方登录配置
```

---

## 三、详细配置步骤

### 3.1 微信小程序配置

#### 步骤1：注册小程序
1. 访问 https://mp.weixin.qq.com/
2. 点击"立即注册" → 选择"小程序"
3. 填写邮箱、密码完成注册
4. 邮箱激活账号
5. 信息登记（个人/企业）

#### 步骤2：获取AppID
1. 登录小程序后台
2. 开发 → 开发管理 → 开发设置
3. 复制"AppID(小程序ID)"

#### 步骤3：配置服务器域名
1. 开发 → 开发管理 → 开发设置 → 服务器域名
2. 添加request合法域名：`https://your-domain.com`
3. 添加uploadFile合法域名：`https://your-domain.com`
4. 添加downloadFile合法域名：`https://your-domain.com`

#### 步骤4：修改配置文件

**manifest.json**
```json
{
  "mp-weixin": {
    "appid": "你的微信小程序AppID",
    "setting": {
      "urlCheck": false
    }
  }
}
```

**project.config.json**
```json
{
  "appid": "你的微信小程序AppID"
}
```

---

### 3.2 微信支付配置

#### 步骤1：申请微信支付商户号
1. 登录微信支付商户平台 https://pay.weixin.qq.com/
2. 提交企业资质审核
3. 等待审核通过（3-7个工作日）

#### 步骤2：获取API密钥
1. 账户中心 → API安全
2. 设置API密钥（32位字符）
3. 下载API证书

#### 步骤3：绑定小程序
1. 产品中心 → AppID账号管理
2. 关联AppID
3. 输入小程序AppID
4. 在小程序后台确认绑定

#### 步骤4：配置后端环境变量

**.env**
```bash
# 微信支付配置
WECHAT_APPID=你的微信小程序AppID
WECHAT_MCHID=你的商户号
WECHAT_KEY=你的API密钥
WECHAT_NOTIFY_URL=https://your-domain.com/api/payments/wechat/notify
```

---

### 3.3 支付宝小程序配置

#### 步骤1：创建小程序
1. 访问 https://open.alipay.com/
2. 登录支付宝账号
3. 进入"小程序" → "创建小程序"
4. 填写小程序信息

#### 步骤2：获取AppID
1. 小程序详情页
2. 复制"APPID"

#### 步骤3：配置应用网关
1. 开发设置 → 应用网关
2. 填写：`https://your-domain.com/api/payments/alipay/notify`

#### 步骤4：生成密钥
1. 开发设置 → 接口加签方式
2. 选择"公钥"模式
3. 生成密钥对
4. 上传公钥到支付宝

#### 步骤5：修改配置文件

**manifest.json**
```json
{
  "mp-alipay": {
    "appid": "你的支付宝小程序AppID"
  }
}
```

**mini.project.json**
```json
{
  "appid": "你的支付宝小程序AppID"
}
```

**.env**
```bash
# 支付宝配置
ALIPAY_APPID=你的支付宝小程序AppID
ALIPAY_PRIVATE_KEY=你的应用私钥
ALIPAY_PUBLIC_KEY=支付宝公钥
ALIPAY_NOTIFY_URL=https://your-domain.com/api/payments/alipay/notify
```

---

### 3.4 百度小程序配置

#### 步骤1：注册小程序
1. 访问 https://smartprogram.baidu.com/
2. 登录百度账号
3. 创建小程序

#### 步骤2：获取AppID
1. 小程序设置
2. 复制"App Key"

#### 步骤3：修改配置文件

**manifest.json**
```json
{
  "mp-baidu": {
    "appid": "你的百度小程序AppID"
  }
}
```

**project.config.json**
```json
{
  "appid": "你的百度小程序AppID"
}
```

---

### 3.5 抖音小程序配置

#### 步骤1：创建小程序
1. 访问 https://developer.open-douyin.com/
2. 登录抖音账号
3. 创建小程序

#### 步骤2：获取AppID
1. 小程序详情
2. 复制"AppID"

#### 步骤3：修改配置文件

**manifest.json**
```json
{
  "mp-toutiao": {
    "appid": "你的抖音小程序AppID"
  }
}
```

**project.config.json**
```json
{
  "appid": "你的抖音小程序AppID"
}
```

---

## 四、配置检查清单

### 4.1 微信小程序
- [ ] 小程序AppID已配置
- [ ] 服务器域名已配置
- [ ] 业务域名已配置（如有webview）
- [ ] 支付商户号已绑定
- [ ] 隐私协议已设置
- [ ] 用户隐私保护指引已填写

### 4.2 微信支付
- [ ] 商户号已申请
- [ ] API密钥已设置
- [ ] API证书已下载
- [ ] 支付目录已配置
- [ ] 授权目录已配置
- [ ] 回调URL已配置

### 4.3 支付宝小程序
- [ ] 小程序AppID已配置
- [ ] 应用网关已配置
- [ ] 接口加签方式已设置
- [ ] 应用公钥已上传
- [ ] 支付宝公钥已保存
- [ ] 回调URL已配置

### 4.4 百度小程序
- [ ] 小程序AppID已配置
- [ ] 服务器域名已配置
- [ ] 业务域名已配置

### 4.5 抖音小程序
- [ ] 小程序AppID已配置
- [ ] 服务器域名已配置
- [ ] 业务域名已配置

---

## 五、常见问题

### Q1: 小程序提示"AppID不合法"
- 检查AppID是否填写正确
- 检查manifest.json格式是否正确
- 确认小程序是否已注册成功

### Q2: 支付提示"商户号未绑定"
- 在微信商户平台绑定小程序AppID
- 在小程序后台确认绑定
- 等待10分钟后重试

### Q3: 支付宝支付提示"签名错误"
- 检查私钥格式是否正确
- 确认使用的是应用私钥，不是支付宝公钥
- 检查字符编码是否为UTF-8

### Q4: 请求提示"不在合法域名列表中"
- 在小程序后台添加服务器域名
- 确保使用HTTPS协议
- 等待5-10分钟生效

### Q5: 本地开发正常，发布后异常
- 检查是否配置了生产环境AppID
- 检查服务器域名是否配置正确
- 检查HTTPS证书是否有效

---

## 六、配置验证

### 6.1 微信小程序验证
```bash
# 使用微信开发者工具
# 1. 导入项目
# 2. 填写AppID
# 3. 查看控制台是否有错误
# 4. 测试登录、支付功能
```

### 6.2 后端验证
```bash
# 测试微信支付配置
curl -X POST https://your-domain.com/api/payments/wechat/config \
  -H "Authorization: Bearer YOUR_TOKEN"

# 测试支付宝配置
curl -X POST https://your-domain.com/api/payments/alipay/config \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 七、安全注意事项

1. **密钥保护**
   - 不要将密钥提交到Git仓库
   - 使用环境变量存储敏感信息
   - 定期更换API密钥

2. **域名安全**
   - 只配置必要的域名
   - 使用HTTPS协议
   - 定期检查域名解析

3. **权限管理**
   - 限制服务器IP访问
   - 设置API调用频率限制
   - 启用操作日志记录

---

**配置完成后，请务必进行完整的功能测试！**
