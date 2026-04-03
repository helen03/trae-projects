# 应用部署指南

## 一、服务器环境准备

### 1.1 服务器选择

| 平台 | 推荐配置 | 价格参考 |
|------|----------|----------|
| 阿里云 ECS | 2核4G 5M带宽 | 约100元/月 |
| 腾讯云 CVM | 2核4G 5M带宽 | 约100元/月 |
| 华为云 ECS | 2核4G 5M带宽 | 约100元/月 |
| AWS EC2 | t3.medium | 约150元/月 |

### 1.2 系统环境

```bash
# 推荐系统
Ubuntu 20.04 LTS / CentOS 7 / Debian 11

# 更新系统
sudo apt update && sudo apt upgrade -y  # Ubuntu/Debian
sudo yum update -y  # CentOS
```

### 1.3 安装Node.js

```bash
# 使用nvm安装（推荐）
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 18
nvm use 18
node -v  # 验证安装

# 或使用apt安装
sudo apt install nodejs npm -y
```

### 1.4 安装PM2

```bash
npm install -g pm2
pm2 -v  # 验证安装
```

### 1.5 安装Nginx

```bash
# Ubuntu/Debian
sudo apt install nginx -y

# CentOS
sudo yum install nginx -y

# 启动Nginx
sudo systemctl start nginx
sudo systemctl enable nginx
```

### 1.6 安装MySQL（可选，如果使用SQLite则跳过）

```bash
# Ubuntu/Debian
sudo apt install mysql-server -y

# CentOS
sudo yum install mysql-server -y

# 启动MySQL
sudo systemctl start mysql
sudo systemctl enable mysql

# 安全配置
sudo mysql_secure_installation
```

---

## 二、后端部署

### 2.1 上传代码

```bash
# 方式1：使用git
git clone https://github.com/yourusername/promise-keeper.git /var/www/promise-keeper

# 方式2：使用scp
scp -r backend/ user@server:/var/www/promise-keeper/

# 方式3：使用rsync
rsync -avz --exclude='node_modules' backend/ user@server:/var/www/promise-keeper/
```

### 2.2 安装依赖

```bash
cd /var/www/promise-keeper/backend
npm install --production
```

### 2.3 配置环境变量

```bash
# 创建.env文件
cat > .env << 'EOF'
# 服务器配置
NODE_ENV=production
PORT=3000
HOST=0.0.0.0

# 数据库配置（SQLite）
DB_PATH=./data/promise_keeper.db

# 数据库配置（MySQL，可选）
# DB_HOST=localhost
# DB_PORT=3306
# DB_NAME=promise_keeper
# DB_USER=your_username
# DB_PASSWORD=your_password

# JWT配置
JWT_SECRET=your_super_secret_key_here_change_this_in_production
JWT_EXPIRES_IN=7d

# 微信支付配置
WECHAT_APPID=your_wechat_appid
WECHAT_MCHID=your_merchant_id
WECHAT_KEY=your_api_key
WECHAT_NOTIFY_URL=https://your-domain.com/api/payments/wechat/notify

# 支付宝配置
ALIPAY_APPID=your_alipay_appid
ALIPAY_PRIVATE_KEY=your_private_key
ALIPAY_PUBLIC_KEY=alipay_public_key
ALIPAY_NOTIFY_URL=https://your-domain.com/api/payments/alipay/notify

# AI配置（可选）
DEEPSEEK_API_KEY=your_deepseek_api_key
OPENAI_API_KEY=your_openai_api_key
QWEN_API_KEY=your_qwen_api_key

# 推送配置（可选）
FCM_SERVER_KEY=your_fcm_server_key

# 日志配置
LOG_LEVEL=info
LOG_FILE=./logs/app.log
EOF
```

### 2.4 创建数据目录

```bash
mkdir -p /var/www/promise-keeper/backend/data
mkdir -p /var/www/promise-keeper/backend/logs
mkdir -p /var/www/promise-keeper/backend/uploads

# 设置权限
chmod 755 /var/www/promise-keeper/backend/data
chmod 755 /var/www/promise-keeper/backend/logs
chmod 755 /var/www/promise-keeper/backend/uploads
```

### 2.5 使用PM2启动服务

```bash
# 创建PM2配置文件
cat > ecosystem.config.js << 'EOF'
module.exports = {
  apps: [{
    name: 'promise-keeper-api',
    script: './src/app.js',
    instances: 'max',  // 根据CPU核心数启动多个实例
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true,
    max_memory_restart: '500M',  // 内存超过500M自动重启
    restart_delay: 3000,
    max_restarts: 10,
    min_uptime: '10s',
    watch: false,
    merge_logs: true,
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    // 自动重启策略
    autorestart: true,
    // 崩溃后重启
    exp_backoff_restart_delay: 100,
    // 健康检查
    health_check_grace_period: 30000,
    // 监听端口
    listen_timeout: 8000,
    // 关闭超时
    kill_timeout: 5000,
    // 优雅关闭
    wait_ready: true
  }]
};
EOF

# 启动服务
pm2 start ecosystem.config.js

# 保存PM2配置
pm2 save

# 设置开机自启
pm2 startup
# 按照提示执行生成的命令
```

### 2.6 PM2常用命令

```bash
# 查看状态
pm2 status
pm2 list

# 查看日志
pm2 logs
pm2 logs promise-keeper-api --lines 100

# 重启服务
pm2 restart promise-keeper-api

# 停止服务
pm2 stop promise-keeper-api

# 删除服务
pm2 delete promise-keeper-api

# 监控
pm2 monit

# 查看详细信息
pm2 show promise-keeper-api
```

---

## 三、前端部署

### 3.1 构建前端代码

```bash
cd /var/www/promise-keeper/frontend

# 安装依赖
npm install

# 构建H5版本
npm run build:h5

# 构建微信小程序
npm run build:mp-weixin

# 构建支付宝小程序
npm run build:mp-alipay

# 构建App
npm run build:app
```

### 3.2 部署H5版本

```bash
# 创建H5部署目录
sudo mkdir -p /var/www/html/promise-keeper

# 复制构建文件
sudo cp -r dist/build/h5/* /var/www/html/promise-keeper/

# 设置权限
sudo chown -R www-data:www-data /var/www/html/promise-keeper
```

---

## 四、Nginx配置

### 4.1 配置反向代理

```bash
sudo nano /etc/nginx/sites-available/promise-keeper
```

添加以下内容：

```nginx
# API服务
server {
    listen 80;
    server_name api.your-domain.com;
    
    # 重定向到HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.your-domain.com;
    
    # SSL证书配置
    ssl_certificate /path/to/your/fullchain.pem;
    ssl_certificate_key /path/to/your/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;
    
    # 安全头
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    
    # 日志
    access_log /var/log/nginx/promise-keeper-api-access.log;
    error_log /var/log/nginx/promise-keeper-api-error.log;
    
    # 客户端文件大小限制
    client_max_body_size 50M;
    
    # 反向代理到Node.js
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # 超时设置
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
    
    # 静态文件缓存
    location /uploads/ {
        alias /var/www/promise-keeper/backend/uploads/;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}

# H5前端
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com www.your-domain.com;
    
    ssl_certificate /path/to/your/fullchain.pem;
    ssl_certificate_key /path/to/your/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;
    
    # Gzip压缩
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/xml+rss application/json;
    
    # 日志
    access_log /var/log/nginx/promise-keeper-web-access.log;
    error_log /var/log/nginx/promise-keeper-web-error.log;
    
    # 根目录
    root /var/www/html/promise-keeper;
    index index.html;
    
    # 静态文件缓存
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        access_log off;
    }
    
    # 前端路由支持
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # API代理
    location /api/ {
        proxy_pass http://localhost:3000/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 4.2 启用配置

```bash
# 创建符号链接
sudo ln -s /etc/nginx/sites-available/promise-keeper /etc/nginx/sites-enabled/

# 测试配置
sudo nginx -t

# 重载Nginx
sudo systemctl reload nginx
```

---

## 五、SSL证书配置

### 5.1 使用Let's Encrypt免费证书

```bash
# 安装Certbot
sudo apt install certbot python3-certbot-nginx -y

# 申请证书
sudo certbot --nginx -d your-domain.com -d www.your-domain.com -d api.your-domain.com

# 自动续期测试
sudo certbot renew --dry-run
```

### 5.2 手动配置证书

```bash
# 将证书文件上传到服务器
# 通常包括：
# - fullchain.pem（证书链）
# - privkey.pem（私钥）

# 设置权限
sudo chmod 600 /path/to/privkey.pem
sudo chmod 644 /path/to/fullchain.pem
```

---

## 六、域名配置

### 6.1 域名解析

在域名服务商处添加以下DNS记录：

| 类型 | 主机记录 | 记录值 | TTL |
|------|----------|--------|-----|
| A | @ | 你的服务器IP | 600 |
| A | www | 你的服务器IP | 600 |
| A | api | 你的服务器IP | 600 |

### 6.2 验证解析

```bash
# 使用dig命令验证
dig your-domain.com

# 或使用nslookup
nslookup your-domain.com
```

---

## 七、数据库备份

### 7.1 SQLite备份脚本

```bash
# 创建备份脚本
cat > /var/www/promise-keeper/backend/scripts/backup.sh << 'EOF'
#!/bin/bash

# 备份目录
BACKUP_DIR="/var/backups/promise-keeper"
DB_FILE="/var/www/promise-keeper/backend/data/promise_keeper.db"
DATE=$(date +%Y%m%d_%H%M%S)

# 创建备份目录
mkdir -p $BACKUP_DIR

# 备份数据库
cp $DB_FILE $BACKUP_DIR/promise_keeper_$DATE.db

# 压缩备份
gzip $BACKUP_DIR/promise_keeper_$DATE.db

# 删除7天前的备份
find $BACKUP_DIR -name "*.db.gz" -mtime +7 -delete

# 记录日志
echo "[$(date)] Backup completed: promise_keeper_$DATE.db.gz" >> $BACKUP_DIR/backup.log
EOF

chmod +x /var/www/promise-keeper/backend/scripts/backup.sh
```

### 7.2 设置定时备份

```bash
# 编辑crontab
crontab -e

# 添加每天凌晨3点备份
0 3 * * * /var/www/promise-keeper/backend/scripts/backup.sh
```

---

## 八、监控配置

### 8.1 安装Node Exporter（Prometheus监控）

```bash
# 下载并安装
wget https://github.com/prometheus/node_exporter/releases/download/v1.5.0/node_exporter-1.5.0.linux-amd64.tar.gz
tar xvfz node_exporter-1.5.0.linux-amd64.tar.gz
sudo mv node_exporter-1.5.0.linux-amd64/node_exporter /usr/local/bin/

# 创建systemd服务
sudo cat > /etc/systemd/system/node_exporter.service << 'EOF'
[Unit]
Description=Node Exporter
After=network.target

[Service]
User=node_exporter
Group=node_exporter
Type=simple
ExecStart=/usr/local/bin/node_exporter

[Install]
WantedBy=multi-user.target
EOF

# 启动服务
sudo useradd -rs /bin/false node_exporter
sudo systemctl daemon-reload
sudo systemctl start node_exporter
sudo systemctl enable node_exporter
```

### 8.2 应用健康检查

```bash
# 创建健康检查脚本
cat > /var/www/promise-keeper/backend/scripts/health-check.sh << 'EOF'
#!/bin/bash

API_URL="http://localhost:3000/api/health"
LOG_FILE="/var/log/promise-keeper-health.log"

# 发送健康检查请求
response=$(curl -s -o /dev/null -w "%{http_code}" $API_URL)

if [ $response -eq 200 ]; then
    echo "[$(date)] Health check passed (HTTP $response)" >> $LOG_FILE
else
    echo "[$(date)] Health check failed (HTTP $response)" >> $LOG_FILE
    # 发送告警（可集成钉钉/企业微信/邮件）
    # curl -X POST "your-webhook-url" -H "Content-Type: application/json" -d '{"text":"API服务异常"}'
fi
EOF

chmod +x /var/www/promise-keeper/backend/scripts/health-check.sh

# 每5分钟检查一次
crontab -e
*/5 * * * * /var/www/promise-keeper/backend/scripts/health-check.sh
```

---

## 九、防火墙配置

### 9.1 UFW防火墙（Ubuntu）

```bash
# 安装UFW
sudo apt install ufw -y

# 默认拒绝所有传入连接
sudo ufw default deny incoming

# 默认允许所有传出连接
sudo ufw default allow outgoing

# 允许SSH
sudo ufw allow 22/tcp

# 允许HTTP
sudo ufw allow 80/tcp

# 允许HTTPS
sudo ufw allow 443/tcp

# 启用防火墙
sudo ufw enable

# 查看状态
sudo ufw status verbose
```

### 9.2 防火墙规则（CentOS）

```bash
# 使用firewalld
sudo firewall-cmd --permanent --add-service=ssh
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --reload

# 查看状态
sudo firewall-cmd --list-all
```

---

## 十、更新部署

### 10.1 代码更新流程

```bash
# 1. 进入项目目录
cd /var/www/promise-keeper

# 2. 拉取最新代码
git pull origin main

# 3. 安装新依赖
cd backend
npm install --production

# 4. 执行数据库迁移（如有）
npm run migrate

# 5. 重启服务
pm2 restart promise-keeper-api

# 6. 查看状态
pm2 status
pm2 logs
```

### 10.2 前端更新

```bash
# 1. 构建新版本
cd /var/www/promise-keeper/frontend
npm install
npm run build:h5

# 2. 备份旧版本
sudo mv /var/www/html/promise-keeper /var/www/html/promise-keeper-backup-$(date +%Y%m%d)

# 3. 部署新版本
sudo cp -r dist/build/h5 /var/www/html/promise-keeper

# 4. 设置权限
sudo chown -R www-data:www-data /var/www/html/promise-keeper

# 5. 清理备份（保留最近3个）
ls -t /var/www/html/promise-keeper-backup-* | tail -n +4 | xargs rm -rf
```

---

## 十一、常见问题

### 11.1 服务无法启动

```bash
# 查看错误日志
pm2 logs

# 检查端口占用
sudo lsof -i :3000

# 检查环境变量
cat .env

# 检查文件权限
ls -la
```

### 11.2 数据库连接失败

```bash
# 检查数据库文件权限
ls -la data/

# 检查磁盘空间
df -h

# 检查数据库文件完整性
sqlite3 data/promise_keeper.db ".tables"
```

### 11.3 Nginx 502错误

```bash
# 检查后端服务是否运行
pm2 status

# 检查Nginx错误日志
sudo tail -f /var/log/nginx/error.log

# 检查端口监听
sudo netstat -tlnp | grep 3000
```

### 11.4 SSL证书问题

```bash
# 检查证书有效期
openssl x509 -in /path/to/cert.pem -noout -dates

# 测试证书配置
sudo nginx -t

# 重新加载证书
sudo systemctl reload nginx
```

---

## 十二、安全加固

### 12.1 SSH安全

```bash
# 编辑SSH配置
sudo nano /etc/ssh/sshd_config

# 修改以下配置
PermitRootLogin no
PasswordAuthentication no
MaxAuthTries 3
ClientAliveInterval 300
ClientAliveCountMax 2

# 重启SSH服务
sudo systemctl restart sshd
```

### 12.2 禁用不必要的服务

```bash
# 查看运行的服务
sudo systemctl list-units --type=service --state=running

# 禁用不需要的服务
sudo systemctl disable cups
sudo systemctl disable bluetooth
```

### 12.3 安装Fail2ban

```bash
# 安装
sudo apt install fail2ban -y

# 配置
sudo cat > /etc/fail2ban/jail.local << 'EOF'
[DEFAULT]
bantime = 3600
findtime = 600
maxretry = 3

[sshd]
enabled = true
port = ssh
filter = sshd
logpath = /var/log/auth.log
maxretry = 3
EOF

# 启动服务
sudo systemctl start fail2ban
sudo systemctl enable fail2ban
```

---

**部署完成！** 现在您的应用应该可以通过 `https://your-domain.com` 访问了。
