#!/bin/bash
# ============================================
# 第三阶段：配置项目并启动
# ============================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}============================================${NC}"
echo -e "${GREEN}  刷题平台项目配置${NC}"
echo -e "${GREEN}============================================${NC}"
echo ""

if [ "$EUID" -ne 0 ]; then 
    echo -e "${RED}请使用 root 用户运行此脚本${NC}"
    exit 1
fi

# 检查项目目录
cd /opt/app || {
    echo -e "${RED}项目目录不存在: /opt/app${NC}"
    echo -e "${YELLOW}请先运行 02_setup_ubuntu2204.sh${NC}"
    exit 1
}

PROJECT_DIR="/opt/app"
SERVER_DIR="$PROJECT_DIR/server"
CLIENT_DIR="$PROJECT_DIR/client"
DEPLOY_DIR="$PROJECT_DIR/deploy"

# 1. 数据库初始化
echo ""
echo -e "${GREEN}[1/6] 初始化数据库...${NC}"

read -p "请输入 MySQL root 密码: " MYSQL_PWD

# 创建数据库
echo -e "  创建数据库 quiz_platform..."
mysql -u root -p"$MYSQL_PWD" <<EOF
CREATE DATABASE IF NOT EXISTS quiz_platform 
    CHARACTER SET utf8mb4 
    COLLATE utf8mb4_unicode_ci;
EOF

# 导入 Schema
echo -e "  导入表结构..."
mysql -u root -p"$MYSQL_PWD" quiz_platform < "$SERVER_DIR/src/db/schema.sql"
echo -e "  ✓ 数据库初始化完成"

# 2. 配置 .env
echo ""
echo -e "${GREEN}[2/6] 配置环境变量...${NC}"

if [ ! -f "$SERVER_DIR/.env" ]; then
    cp "$SERVER_DIR/.env.example" "$SERVER_DIR/.env"
    echo -e "  ✓ .env 文件已创建"
else
    echo -e "  ✓ .env 文件已存在"
fi

echo ""
echo "请编辑 $SERVER_DIR/.env，填入以下配置："
echo ""
echo "  DB_HOST=127.0.0.1"
echo "  DB_PORT=3306"
echo "  DB_USER=root"
echo "  DB_PASSWORD=$MYSQL_PWD"
echo "  DB_NAME=quiz_platform"
echo ""
echo "  JWT_SECRET=（生成一个随机字符串作为密钥）"
echo "  JWT_EXPIRES_IN=7d"
echo ""
echo "  MIMO_API_KEY=（你的 MiMo API Key）"
echo "  DEEPSEEK_API_KEY=（你的 DeepSeek API Key）"
echo ""

read -p "是否现在打开 .env 编辑? (y/n, 默认 n) " EDIT_ENV
if [[ $EDIT_ENV =~ ^[Yy]$ ]]; then
    nano "$SERVER_DIR/.env"
else
    echo -e "  跳过，稍后可以手动编辑: $SERVER_DIR/.env"
fi

# 3. 安装前端依赖并构建
echo ""
echo -e "${GREEN}[3/6] 构建前端...${NC}"
cd "$CLIENT_DIR"
if [ ! -d "node_modules" ]; then
    npm install
fi
npm run build
echo -e "  ✓ 前端构建完成"

# 4. 配置 Nginx
echo ""
echo -e "${GREEN}[4/6] 配置 Nginx...${NC}"

read -p "请输入你的域名（例如 quiz.example.com）: " DOMAIN

if [ -z "$DOMAIN" ]; then
    echo -e "${YELLOW}  警告: 未输入域名，Nginx 配置不会设置${NC}"
else
    # 复制 Nginx 配置模板并替换域名
    cp "$DEPLOY_DIR/nginx_site.conf" /etc/nginx/sites-available/quiz-platform
    sed -i "s/你的域名/$DOMAIN/g" /etc/nginx/sites-available/quiz-platform
    ln -sf /etc/nginx/sites-available/quiz-platform /etc/nginx/sites-enabled/quiz-platform
    rm -f /etc/nginx/sites-enabled/default  # 删除默认配置

    # 测试 Nginx 配置
    nginx -t
    if [ $? -eq 0 ]; then
        systemctl reload nginx
        echo -e "  ✓ Nginx 配置完成"
    else
        echo -e "${RED}  Nginx 配置有误，请检查${NC}"
    fi
fi

# 5. 启动后端服务
echo ""
echo -e "${GREEN}[5/6] 启动后端服务...${NC}"
cd "$SERVER_DIR"
pm2 reload ecosystem.config.js 2>/dev/null || pm2 start ecosystem.config.js
pm2 save
pm2 startup 2>&1 | head -3

sleep 2
echo -e "  ✓ PM2 服务状态:"
pm2 status

# 6. SSL 证书（可选）
echo ""
echo -e "${GREEN}[6/6] SSL 证书（可选）...${NC}"
if [ -n "$DOMAIN" ]; then
    read -p "是否现在申请免费 SSL 证书? (y/n) " SSL
    if [[ $SSL =~ ^[Yy]$ ]]; then
        certbot --nginx -d "$DOMAIN"
        echo -e "  ✓ SSL 配置完成"
    fi
fi

echo ""
echo -e "${GREEN}============================================${NC}"
echo -e "${GREEN}  🎉 部署完成！${NC}"
echo -e "${GREEN}============================================${NC}"
echo ""

if [ -n "$DOMAIN" ]; then
    echo -e "访问地址: https://$DOMAIN"
else
    echo -e "访问地址: http://服务器IP"
fi

echo ""
echo "常用命令:"
echo "  pm2 status      # 查看服务状态"
echo "  pm2 logs        # 查看服务日志"
echo "  pm2 restart quiz-platform  # 重启服务"
echo ""
