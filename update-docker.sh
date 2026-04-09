#!/bin/bash

# 设置变量
IMAGE_NAME="quartz"
CONTAINER_NAME="quartz"
PORT="8090"

echo "🚀 开始更新 Quartz Docker 容器..."

# 1. 拉取最新代码
echo "📥 拉取最新代码..."
if git pull; then
    echo "✅ 代码更新成功"
else
    echo "⚠️  代码更新失败或没有新内容"
fi

# 2. 停止并删除旧容器
echo "📦 停止并删除旧容器..."
docker stop $CONTAINER_NAME 2>/dev/null || echo "容器 $CONTAINER_NAME 不存在或已停止"
docker rm $CONTAINER_NAME 2>/dev/null || echo "容器 $CONTAINER_NAME 不存在或已删除"

# 3. 删除旧镜像
echo "🗑️  删除旧镜像..."
docker rmi $IMAGE_NAME 2>/dev/null || echo "镜像 $IMAGE_NAME 不存在或已删除"

# 4. 构建新镜像
echo "🔨 构建新镜像..."
docker build -t $IMAGE_NAME .

# 检查构建是否成功
if [ $? -eq 0 ]; then
    echo "✅ 镜像构建成功"
else
    echo "❌ 镜像构建失败"
    exit 1
fi

# 4. 启动新容器
echo "🚀 启动新容器..."
docker run -d \
    --name $CONTAINER_NAME \
    -p $PORT:8080 \
    -l "net.unraid.docker.icon=https://quartz.zituoguan.com/favicon.ico" \
    -l "net.unraid.docker.webui=http://[IP]:[PORT:8090]/" \
    -v /mnt/cache/ssd/note:/usr/src/app/note \
    -v $(pwd)/content:/usr/src/app/content \
    -v $(pwd)/custom_tools:/usr/src/app/custom_tools \
    $IMAGE_NAME

# 检查容器是否启动成功
if [ $? -eq 0 ]; then
    echo "✅ 容器启动成功"
    echo "🌐 访问地址: http://localhost:$PORT"
    echo "📋 容器状态:"
    docker ps | grep $CONTAINER_NAME
else
    echo "❌ 容器启动失败"
    exit 1
fi

echo "🎉 更新完成！" 