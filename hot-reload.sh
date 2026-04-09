#!/bin/bash

# 设置变量
CONTAINER_NAME="quartz"
PORT="8090"

echo "🔄 开始热更新 Quartz 容器..."

# 检查容器是否存在
if ! docker ps -a --format "table {{.Names}}" | grep -q "^$CONTAINER_NAME$"; then
    echo "❌ 容器 $CONTAINER_NAME 不存在，请先运行 ./update-docker.sh 创建容器"
    exit 1
fi

# 1. 拉取最新代码
echo "📥 拉取最新代码..."
if git pull; then
    echo "✅ 代码更新成功"
else
    echo "⚠️  代码更新失败或没有新内容"
fi

# 2. 重启容器（这会重新加载挂载的 custom_tools 目录）
echo "🔄 重启容器以加载最新代码..."
docker restart $CONTAINER_NAME

# 检查容器是否启动成功
sleep 3
if docker ps --format "table {{.Names}}" | grep -q "^$CONTAINER_NAME$"; then
    echo "✅ 容器重启成功"
    echo "🌐 访问地址: http://localhost:$PORT"
    echo "📋 容器状态:"
    docker ps | grep $CONTAINER_NAME
    echo ""
    echo "💡 提示：custom_tools 目录的更改已生效，无需重新构建镜像"
else
    echo "❌ 容器重启失败"
    echo "📋 查看容器日志:"
    docker logs $CONTAINER_NAME
    exit 1
fi

echo "🎉 热更新完成！" 