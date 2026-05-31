#!/bin/bash
# ============================================
# 第二阶段：部署 — 在重装后的 Ubuntu 22.04 上执行
# ============================================
set -e

echo "============================================"
echo "  刷题平台 — Ubuntu 22.04 环境部署"
echo "============================================"
echo ""

# ============ 1. 系统更新 + 基础工具 ============
echo ">>> [1/8] 系统更新 + 基础工具..."
apt update -y && apt upgrade -y
apt install -y curl wget git vim build-essential unzip net-tools software-properties-common
echo "  完成"

# ============ 2. Node.js 20 LTS ============
echo ">>> [2/8] 安装 Node.js 20 LTS..."
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs
npm install -g pm2
echo "  Node.js $(node -v)"
echo "  npm $(npm -v)"
echo "  PM2 $(pm2 -v)"

# ============ 3. Python 3 ============
echo ">>> [3/8] 安裝 Python3..."
apt install -y python3 python3-pip
echo "  Python $(python3 --version)"
echo "  完成"

# ============ 4. Nginx ============
echo ">>> [4/8] 安装 Nginx..."
apt install -y nginx
systemctl enable nginx
systemctl start nginx
echo "  Nginx $(nginx -v 2>&1)"

# ============ 5. MySQL 8.0 ============
echo ">>> [5/8] 安装 MySQL 8.0..."
apt install -y mysql-server
systemctl enable mysql
systemctl start mysql

echo "  请手动执行 MySQL 安全初始化和导入备份:"
echo "    sudo mysql_secure_installation"
echo "    mysql -u root -p < 你的备份文件.sql"
echo ""

# ============ 6. Certbot (SSL) ============
echo ">>> [6/8] 安装 Certbot..."
apt install -y certbot python3-certbot-nginx
echo "  完成"

# ============ 7. 文件解析工具全家桶 ============
echo ">>> [7/8] 安装文件解析工具..."
apt install -y \
  libreoffice-headless \
  pandoc \
  poppler-utils \
  tesseract-ocr tesseract-ocr-chi-sim \
  ghostscript \
  antiword \
  imagemagick
echo "  pandoc $(pandoc --version | head -1)"
echo "  tesseract $(tesseract --version 2>&1 | head -1)"
echo "  LibreOffice $(soffice --version 2>&1 | head -1)"
echo "  完成"

# ============ 8. 防火墙 ============
echo ">>> [8/8] 配置防火墙..."
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
ufw status verbose

# ============ 创建项目目录 ============
echo ""
echo ">>> 创建项目目录..."
mkdir -p /opt/app
chmod 755 /opt/app

echo ""
echo "============================================"
echo "  环境部署完成！"
echo ""
echo "  手动操作清单:"
echo "  1. sudo mysql_secure_installation  (设置 root 密码、删除测试库)"
echo "  2. mysql -u root -p < 备份.sql    (恢复数据)"
echo "  3. certbot --nginx -d 你的域名     (配置 HTTPS)"
echo "  4. 上传项目代码到 /opt/app/"
echo "============================================"