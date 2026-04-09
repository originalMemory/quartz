FROM node:22-slim AS builder
WORKDIR /usr/src/app
COPY package.json .
COPY package-lock.json* .
RUN npm ci

FROM node:22-slim
WORKDIR /usr/src/app
COPY --from=builder /usr/src/app/ /usr/src/app/
COPY . .

# 更换为国内镜像源并安装 cron 和时区包
RUN echo "deb https://mirrors.aliyun.com/debian/ bookworm main contrib non-free non-free-firmware" > /etc/apt/sources.list && \
    echo "deb https://mirrors.aliyun.com/debian/ bookworm-updates main contrib non-free non-free-firmware" >> /etc/apt/sources.list && \
    echo "deb https://mirrors.aliyun.com/debian-security bookworm-security main contrib non-free non-free-firmware" >> /etc/apt/sources.list && \
    apt-get update && \
    apt-get install -y ca-certificates curl && \
    update-ca-certificates && \
    apt-get install -y cron tzdata supervisor vim nano

# 复制启动脚本、crontab 文件和 supervisor 配置并设置执行权限
COPY start.sh /usr/src/app/
COPY crontab /usr/src/app/
COPY supervisord.conf /etc/supervisor/conf.d/quartz.conf
RUN chmod +x /usr/src/app/start.sh

# 注意：custom_tools 目录可以通过挂载覆盖，实现代码热更新
# 启动时使用: -v $(pwd)/custom_tools:/usr/src/app/custom_tools

CMD ["/usr/src/app/start.sh"]
