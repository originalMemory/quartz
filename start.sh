#!/bin/bash

# 设置时区为中国时区
export TZ=Asia/Shanghai
echo "Asia/Shanghai" > /etc/timezone
ln -sf /usr/share/zoneinfo/Asia/Shanghai /etc/localtime
dpkg-reconfigure -f noninteractive tzdata

# 创建软链接
chmod +x /usr/src/app/custom_tools/create-symlinks.sh
/usr/src/app/custom_tools/create-symlinks.sh

# 启动 cron 服务
echo "启动 cron 服务..."
service cron start

# 加载 crontab 配置
echo "加载 crontab 配置..."
crontab /usr/src/app/crontab

# 执行初始构建
echo "执行初始构建..."
npm run prebuild

# 启动 supervisord 管理服务
echo "启动 supervisord..."
exec /usr/bin/supervisord -c /etc/supervisor/conf.d/quartz.conf 