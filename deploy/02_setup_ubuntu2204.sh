#!/bin/bash
# ============================================
# 第二阶段：在新 Ubuntu 22.04 服务器上部署
# ============================================

set -e

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}============================================${NC}"
echo -e "${GREEN}  刷题平台部署脚本 - Ubuntu 22.04${NC}"
echo -e "${GREEN}============================================${NC}"
echo ""

# 检查是否是 root
if [ "$EUID" -ne 0 ]; then 
    echo -e "${RED}请使用 root 用户运行此脚本${NC}"
    echo -e "${RED}执行: sudo su${NC}"
    exit 1
fi

# 检查 Ubuntu 版本
UBUNTU_VERSION=$(lsb_release -rs)
if [ "$UBUNTU_VERSION" != "22.04" ]; then
    echo -e "${YELLOW}警告: 此脚本针对 Ubuntu 22.04 设计，但当前版本是 $UBUNTU_VERSION${NC}"
    read -p "是否继续执行? (y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# 1. 系统更新
echo ""
echo -e "${GREEN}[1/12] 更新系统...${NC}"
apt update && apt upgrade -y

# 2. 基础工具
echo ""
echo -e "${GREEN}[2/12] 安装基础工具...${NC}"
apt install -y curl wget git vim build-essential unzip software-properties-common ca-certificates lsb-release apt-transport-https

# 3. Node.js 20 LTS
echo ""
echo -e "${GREEN}[3/12] 安装 Node.js 20 LTS...${NC}"
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs
echo -e "  ✓ Node.js 版本: $(node -v)"
echo -e "  ✓ npm 版本: $(npm -v)"

# 4. Python 3
echo ""
echo -e "${GREEN}[4/12] 安装 Python 3...${NC}"
apt install -y python3 python3-pip python3-venv
echo -e "  ✓ Python 版本: $(python3 --version)"

# 5. MySQL 8.0
echo ""
echo -e "${GREEN}[5/12] 安装 MySQL 8.0...${NC}"
apt install -y mysql-server
systemctl start mysql
systemctl enable mysql
echo -e "  ✓ MySQL 版本: $(mysql --version)"

# 6. Nginx
echo ""
echo -e "${GREEN}[6/12] 安装 Nginx...${NC}"
apt install -y nginx
systemctl start nginx
systemctl enable nginx
echo -e "  ✓ Nginx 版本: $(nginx -v 2>&1)"

# 7. Certbot
echo ""
echo -e "${GREEN}[7/12] 安装 Certbot (SSL)...${NC}"
apt install -y certbot python3-certbot-nginx

# 8. 文件解析工具
echo ""
echo -e "${GREEN}[8/12] 安装文件解析工具...${NC}"
apt install -y libreoffice-headless pandoc poppler-utils tesseract-ocr tesseract-ocr-chi-sim ghostscript antiword imagemagick
echo -e "  ✓ LibreOffice 版本: $(soffice --version 2>&1 | head -1)"
echo -e "  ✓ Pandoc 版本: $(pandoc --version | head -1)"

# 9. 防火墙
echo ""
echo -e "${GREEN}[9/12] 配置防火墙...${NC}"
ufw allow 22/tcp comment 'SSH'
ufw allow 80/tcp comment 'HTTP'
ufw allow 443/tcp comment 'HTTPS'
ufw --force enable
echo -e "  ✓ 防火墙状态:"
ufw status

# 10. 克隆项目
echo ""
echo -e "${GREEN}[10/12] 克隆项目代码...${NC}"
cd /opt
if [ -d "app" ]; then
    echo -e "${YELLOW}  /opt/app 目录已存在，正在备份...${NC}"
    mv app app.bak.$(date +%Y%m%d_%H%M%S)
fi
git clone https://github.com/yibu-cmd/quiz_platform.git app
cd app

# 11. 安装后端依赖
echo ""
echo -e "${GREEN}[11/12] 安装后端依赖...${NC}"
cd server
npm install
npm install -g pm2

# 12. 配置环境变量
echo ""
echo -e "${GREEN}[12/12] 配置环境变量...${NC}"
cd /opt/app/server
cp .env.example .env

echo ""
echo -e "${GREEN}============================================${NC}"
echo -e "${GREEN}  基础环境安装完成！${NC}"
echo -e "${GREEN}============================================${NC}"
echo ""
echo "下一步需要手动操作："
echo ""
echo "1. 配置 MySQL（如果需要恢复备份）"
echo "2. 编辑 /opt/app/server/.env，填入配置"
echo "3. 初始化数据库"
echo "4. 配置 Nginx"
echo "5. 构建前端"
echo ""
echo "继续执行下一步脚本：./03_configure_project.sh"
echo ""
