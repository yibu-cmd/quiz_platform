# 刷题平台部署指南

## 完整部署流程

### 第一阶段：备份旧数据（在 CentOS 7 旧服务器上）

```bash
# 进入 deploy 目录
cd /opt/app/deploy

# 赋予执行权限
chmod +x 01_backup_on_centos7.sh

# 执行备份脚本
./01_backup_on_centos7.sh

# 备份完成后，下载备份文件到本地
# scp root@旧服务器IP:/root/quiz_platform_backup_*.tar.gz ./
# 然后去商家后台重装 Ubuntu 22.04
```

---

### 第二阶段：搭建新环境（在 Ubuntu 22.04 新服务器上）

```bash
# 登录服务器
ssh root@新服务器IP

# 克隆项目
cd /opt
git clone https://github.com/yibu-cmd/quiz_platform.git app
cd app/deploy

# 赋予执行权限
chmod +x 02_setup_ubuntu2204.sh

# 执行环境搭建脚本
./02_setup_ubuntu2204.sh
```

---

### 第三阶段：配置并启动项目

```bash
# 继续执行配置脚本
cd /opt/app/deploy
chmod +x 03_configure_project.sh
./03_configure_project.sh
```

按提示依次填写：
1. MySQL root 密码
2. 是否编辑 .env（填入 API Key 等）
3. 你的域名
4. 是否申请 SSL 证书

---

## 常用维护命令

```bash
# 查看后端服务状态
pm2 status

# 查看日志
pm2 logs quiz-platform

# 重启服务
pm2 restart quiz-platform

# 停止服务
pm2 stop quiz-platform

# Nginx 操作
nginx -t                   # 测试配置
systemctl reload nginx     # 平滑重启
systemctl restart nginx    # 完全重启

# MySQL 操作
systemctl start mysql
systemctl stop mysql
systemctl restart mysql
```

---

## 项目结构

```
/opt/app
├── server/          # 后端代码
├── client/          # 前端代码
│   └── dist/        # 前端构建产物（Nginx 指向这里）
├── deploy/          # 部署脚本
└── uploads/         # 上传文件目录
```
