#!/usr/bin/env python3
import os
import re
from pathlib import Path

def process_file(file_path):
    with open(file_path, 'r', encoding='utf-8') as f:
        lines = f.readlines()
    
    # 检查前10行是否包含空的概要字段和天气字段
    has_empty_summary = False
    has_empty_weather = False
    summary_line_index = -1
    weather_line_index = -1
    
    for i, line in enumerate(lines[:10]):
        if line.strip() == '概要:':
            has_empty_summary = True
            summary_line_index = i
        elif line.strip() == '天气:':
            has_empty_weather = True
            weather_line_index = i
    
    if not has_empty_summary:
        return False

    if not has_empty_weather:
        weather_line_index = summary_line_index + 2
        has_empty_weather = True
        lines.insert(weather_line_index, '天气: \n')
    
    modified = False
    
    # 查找符合条件的"xxx一天"行
    for i, line in enumerate(lines):
        line = line.strip()
        if line.endswith('一天……') and len(line) < 30:
            # 更新概要
            if has_empty_summary:
                line = line.strip('。')
                lines[summary_line_index] = f'概要: {line}\n'
                print(f'更新概要: {line}')
                modified = True
            
            # 移除该行
            lines.pop(i)
            
            # 如果下一行是空行，也移除
            if i < len(lines) and lines[i].strip() == '':
                lines.pop(i)
            
            # 检查下一行是否可以作为天气
            if i < len(lines):
                next_line = lines[i].strip()
                if (len(next_line) <= 6 and 
                    not next_line.endswith('。') and 
                    has_empty_weather):
                    lines[weather_line_index] = f'天气: {next_line}\n'
                    lines.pop(i)
                    print(f'更新天气: {next_line}')
                    modified = True
            
            # 写回文件
            if modified:
                with open(file_path, 'w', encoding='utf-8') as f:
                    f.writelines(lines)
            return True
    
    return False

def main():
    diary_dir = Path('content/日记/2016')
    processed_count = 0
    
    for md_file in diary_dir.rglob('*.md'):
        if process_file(md_file):
            processed_count += 1
            print(f'已处理: {md_file}')
    
    print(f'\n总共处理了 {processed_count} 个文件')

if __name__ == '__main__':
    main() 