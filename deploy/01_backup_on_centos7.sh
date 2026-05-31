#!/bin/bash
# ============================================
# 第一阶段：在旧 CentOS 7 服务器上备份
# ============================================

set -e

BACKUP_DIR="/root/backup_$(date +%Y%m%d_%H%M%S)"
BACKUP_TAR="/root/quiz_platform_backup_$(date +%Y%m%d).tar.gz"

echo "============================================"
echo "  刷题平台备份脚本 - CentOS 7"
echo "  备份目录: $BACKUP_DIR"
echo "============================================"
echo ""

# 1. 创建备份目录
mkdir -p "$BACKUP_DIR"
cd "$BACKUP_DIR"

# 2. 备份 MySQL
echo "[1/5] 备份 MySQL 数据库..."
read -p "请输入 MySQL root 密码: " MYSQL_PASSWORD
if [ -z "$MYSQL_PASSWORD" ]; then
    mysqldump -u root --all-databases --single-transaction --routines --triggers > all_databases.sql
else
    mysqldump -u root -p"$MYSQL_PASSWORD" --all-databases --single-transaction --routines --triggers > all_databases.sql
fi
echo "  ✓ MySQL 备份完成"

# 3. 备份 Nginx
echo "[2/5] 备份 Nginx 配置..."
if [ -d /etc/nginx ]; then
    cp -r /etc/nginx nginx_config
    echo "  ✓ Nginx 配置备份完成"
else
    echo "  跳过: /etc/nginx 目录不存在"
fi

# 4. 备份 PM2 进程
echo "[3/5] 备份 PM2 配置..."
if command -v pm2 &> /dev/null; then
    pm2 save 2>/dev/null || true
    cp -r "$HOME/.pm2" pm2_backup 2>/dev/null || true
    echo "  ✓ PM2 备份完成"
else
    echo "  跳过: PM2 未安装"
fi

# 5. 打包压缩
echo "[4/5] 创建压缩包..."
cd /root
tar -czf "$BACKUP_TAR" -C "$(dirname "$BACKUP_DIR")" "$(basename "$BACKUP_DIR")"

echo "[5/5] 备份完成！"
echo ""
echo "============================================"
echo "  ✓ 备份文件: $BACKUP_TAR"
echo ""
echo "  请将此文件下载到本地："
echo "  scp root@服务器IP:$BACKUP_TAR ./"
echo ""
echo "  下载完成后，去服务器商家后台重装系统"
echo "  选择: Ubuntu 22.04 LTS"
echo "============================================"
