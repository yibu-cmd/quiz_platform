#!/bin/bash
# ============================================
# 第一阶段：备份 — 在 CentOS 7 当前服务器上执行
# ============================================
set -e

BACKUP_DIR="/root/backup_$(date +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR"

echo ">>> 1/5 备份 MySQL 所有数据库..."
mysqldump -u root -p --all-databases --single-transaction --routines --triggers \
  > "$BACKUP_DIR/all_databases.sql"
echo "  完成: $BACKUP_DIR/all_databases.sql"

echo ">>> 2/5 备份 Nginx 配置..."
cp -r /etc/nginx "$BACKUP_DIR/nginx_config"
echo "  完成: $BACKUP_DIR/nginx_config"

echo ">>> 3/5 备份 PM2 进程列表..."
pm2 list 2>/dev/null && pm2 save --force 2>/dev/null
cp -r ~/.pm2 "$BACKUP_DIR/pm2_backup" 2>/dev/null || echo "  PM2 备份跳过"

echo ">>> 4/5 备份 Node.js 项目目录（如果有）..."
if [ -d /opt/app ] || [ -d /home ]; then
  find /opt /home -maxdepth 3 -name "package.json" -exec dirname {} \; | while read dir; do
    echo "  发现项目: $dir"
    cp -r "$dir" "$BACKUP_DIR/projects_$(basename "$dir")" 2>/dev/null || true
  done
fi

echo ">>> 5/5 打包备份..."
tar -czf "$BACKUP_DIR.tar.gz" -C "$BACKUP_DIR" .
echo ""
echo "============================================"
echo "  备份完成！"
echo "  文件: $BACKUP_DIR.tar.gz"
echo ""
echo "  请下载到本地:"
echo "  scp root@服务器IP:$BACKUP_DIR.tar.gz ./"
echo ""
echo "  确认下载成功后，去商家面板重装 Ubuntu 22.04"
echo "============================================"