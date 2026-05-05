# 快速部署指南

## 服务器信息
- 公网 IP: 82.157.193.119

## 服务器操作步骤

### 1. 连接服务器
```bash
ssh root@82.157.193.119
```

### 2. 克隆代码（如果还没有）
```bash
mkdir -p /var/www/lexiang
cd /var/www/lexiang
git clone YOUR_REPO_URL .  # 替换为你的 Git 仓库地址
```

### 3. 配置后端
```bash
cd /var/www/lexiang/backend
cp .env.example .env

# 编辑 .env，内容如下：
cat > .env << 'EOF'
PORT=3001
HOST=0.0.0.0
CORS_ORIGIN=http://82.157.193.119
EOF
```

### 4. 安装 PM2（如果没有）
```bash
npm install -g pm2
```

### 5. 启动后端
```bash
cd /var/www/lexiang/backend
npm install --production
pm2 start src/index.js --name lexiang-backend
pm2 save
pm2 startup  # 设置开机自启
```

### 6. 构建前端
```bash
cd /var/www/lexiang/frontend
npm install
npm run build
```

### 7. 安装 Nginx（推荐）或用 Node 直接托管

**方式A: Nginx（推荐）**
```bash
# 安装 Nginx
apt install nginx -y  # Ubuntu/Debian
# 或 yum install nginx -y  # CentOS

# 配置 Nginx
cat > /etc/nginx/sites-available/lexiang << 'EOF'
server {
    listen 80;
    server_name 82.157.193.119;

    root /var/www/lexiang/frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location /uploads {
        proxy_pass http://127.0.0.1:3001;
    }
}
EOF

ln -s /etc/nginx/sites-available/lexiang /etc/nginx/sites-enabled/
nginx -t
systemctl restart nginx
```

**方式B: 简单托管（不用 Nginx）**
```bash
cd /var/www/lexiang/frontend
npm install -g serve
pm2 start "serve -s dist -l 80" --name lexiang-frontend
```

## 验证

访问: http://82.157.193.119

## 常用命令

```bash
# 查看状态
pm2 status

# 查看日志
pm2 logs lexiang-backend

# 重启服务
pm2 restart lexiang-backend

# 停止服务
pm2 stop lexiang-backend
```

## 注意事项

- 确保防火墙开放 80 和 3001 端口
- 前端已配置 API 地址为 http://82.157.193.119:3001/api
- 建议用 Nginx 反向代理，更安全