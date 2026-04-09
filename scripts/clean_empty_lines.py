#!/usr/bin/env python3
import os
import re

def clean_empty_lines(file_path):
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # 将2个或更多连续空行替换为1个空行
    cleaned_content = re.sub(r'\n{3,}', '\n\n', content)
    
    # 如果内容有变化，则写入文件
    if cleaned_content != content:
        with open(file_path, 'w', encoding='utf-8') as f:
            f.write(cleaned_content)
        print(f"已处理: {file_path}")

def process_directory(directory):
    for root, _, files in os.walk(directory):
        for file in files:
            if file.endswith('.md'):
                file_path = os.path.join(root, file)
                clean_empty_lines(file_path)

if __name__ == '__main__':
    diary_dir = 'note/日记'
    if os.path.exists(diary_dir):
        process_directory(diary_dir)
        print("处理完成！")
    else:
        print(f"错误：目录 {diary_dir} 不存在") 