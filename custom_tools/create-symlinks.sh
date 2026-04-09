#!/bin/bash

# 获取脚本所在目录的绝对路径
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
# 获取项目根目录
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

# 定义源目录和目标目录
SOURCE_DIR="$ROOT_DIR/note"
TARGET_DIR="$ROOT_DIR/content"

echo "源目录: $SOURCE_DIR"
echo "目标目录: $TARGET_DIR"

# 确保目标目录存在
mkdir -p "$TARGET_DIR"

# 清理目标目录中已存在的软链接
echo "清理已存在的软链接..."
for item in "$TARGET_DIR"/*; do
    if [[ -L "$item" ]]; then
        echo "删除软链接: $item"
        rm "$item"
    fi
done

# 遍历源目录中的所有文件夹
echo "创建新的软链接..."
for dir in "$SOURCE_DIR"/*/; do
    # 获取文件夹名称
    dirname=$(basename "$dir")
    
    # 跳过 . 开头的隐藏文件夹
    if [[ $dirname == .* ]]; then
        echo "跳过隐藏文件夹: $dirname"
        continue
    fi
    
    # 跳过模板文件夹
    if [[ $dirname == "模板" ]]; then
        echo "跳过模板文件夹: $dirname"
        continue
    fi
    
    # 检查源目录是否为软链接，如果是则跳过
    if [[ -L "$dir" ]]; then
        echo "跳过软链接: $dir"
        continue
    fi
    
    # 在目标目录中创建指向源目录的软链接
    ln -sf "$dir" "$TARGET_DIR/$dirname"
    echo "已创建软链接: $TARGET_DIR/$dirname -> $dir"
done

echo "所有文件夹软链接创建完成！" 