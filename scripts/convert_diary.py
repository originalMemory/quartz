import re
import os
import frontmatter
import yaml
from collections import OrderedDict

def convert_diary(input_file, output_file):
    # 读取文件内容
    with open(input_file, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # 解析 frontmatter
    post = frontmatter.loads(content)
    metadata = post.metadata
    
    # 检查是否已经处理过
    if '概要' in metadata and '🌙概要🌙' not in metadata:
        print(f'跳过已处理的文件: {input_file}')
        return False
    
    # 1. 处理 frontmatter
    new_metadata = {}
    
    # 保持原始顺序
    keys = list()
    for key in metadata.keys():
        if key == '🌙概要🌙':
            new_metadata['概要'] = metadata['🌙概要🌙']
            keys.append('概要')
        elif key == '🌻心情🌻':
            new_metadata['心情'] = metadata['🌻心情🌻']
            keys.append('心情')
        elif key == '☁️天气☁️':
            area = metadata.get('🌍位置🌍')
            weather = metadata.get('☁️天气☁️')
            temp = metadata.get('🌡️温度🌡️')
            if area and weather and temp:
                new_metadata['天气'] = f"{area} {weather} {temp}"
            elif area and weather:
                new_metadata['天气'] = f"{area} {weather}"
            elif weather:
                new_metadata['天气'] = weather
            keys.append('天气')
        elif key in ['tags', 'cover', 'banner', 'banner_x', 'banner_y', 'created', 'updated']:
            new_metadata[key] = metadata[key]
            keys.append(key)
    
    # 处理天气相关属性
    weather_attrs = {
        '🌍位置🌍': metadata.get('🌍位置🌍'),
        '☁️天气☁️': metadata.get('☁️天气☁️'),
        '🌡️温度🌡️': metadata.get('🌡️温度🌡️')
    }
    
    # 如果所有天气相关属性都存在且有值，则合并
    if all(weather_attrs.values()):
        weather_str = f"{weather_attrs['🌍位置🌍']} {weather_attrs['☁️天气☁️']} {weather_attrs['🌡️温度🌡️']}"
        new_metadata['天气'] = weather_str
        keys.append('天气')
    else:
        # 如果无法合并，只保留天气属性
        if weather_attrs['☁️天气☁️']:
            new_metadata['天气'] = weather_attrs['☁️天气☁️']
            keys.append('天气')
    
    # 如果概要为空，检查内容中是否有以"一天。"结尾的行
    if not new_metadata.get('概要'):
        summary_match = re.search(r'^(.+一天。)(?:\n|$)', post.content, re.MULTILINE)
        if summary_match:
            summary = summary_match.group(1).rstrip('。')
            if len(summary) < 30:
                new_metadata['概要'] = summary
                print(f'找到概要: {summary}')
                # 移除该行及其后的空行
                post.content = re.sub(r'^.+一天。(?:\n|$)(?:\n|$)', '', post.content, flags=re.MULTILINE)
    
    # 2. 处理内容部分
    content = post.content
    
    # 移除正文开头的 --- 及其后的空行
    content = re.sub(r'^---\n+(?=\n|$)', '', content)
    
    # 移除 content 头部的空行
    content = re.sub(r'^\n+', '', content)
    
    # 移除 blank 前的 --- 及其后的空行
    content = re.sub(r'\n---\n+\n> \[!blank\]', r'\n> [!blank]', content)
    
    # 移除多余的空行（连续两个以上的空行）
    content = re.sub(r'\n{3,}', '\n\n', content)
    
    # 检查并处理 --- 和 << 连在一起的情况
    content = re.sub(r'---\n<<', '---\n\n<<', content)
    
    # 确保 content 末尾有空行
    if not content.endswith('\n'):
        content += '\n'
    
    # 修正一言格式
    content = re.sub(r'>\[!quote\] 一言\n(.*?)\n', r'>[!quote] 一言\n>\n> \1\n', content)
    
    # 删除任务部分
    content = re.sub(r'# 任务\n\n````col.*?````\n', '', content, flags=re.DOTALL)
    
    # 删除当天创建文件部分
    content = re.sub(r'>\[!summary\] 当天创建文件.*?```\n', '', content, flags=re.DOTALL)
    
    # 删除日志标题
    content = re.sub(r'# 日志\n\n', '', content)
    
    # 修正 timeline 格式
    content = re.sub(r'> \[!blank\] \n> \[timeline(\d+)::timeline\]\n', 
                    r'<div class="timeline-container" data-dv-key="timeline\1"></div>\n\n', content)
    
    # 提取早中晚餐信息并创建表格
    meals = {}
    for meal in ['🍚早餐🍚', '🍚中餐🍚', '🍚晚餐🍚']:
        if meal in metadata:
            meals[meal.replace('🍚', '').replace('🍚', '')] = metadata[meal] if metadata[meal] is not None else ''
    
    # 创建表格
    table = "| 早餐 | 中餐 | 晚餐 |\n| --- | --- | --- |\n"
    table += f"| {meals.get('早餐', '')} | {meals.get('中餐', '')} | {meals.get('晚餐', '')} |\n\n"
    
    # 检查文件中是否已存在早中晚餐表格
    if not re.search(r'\| 早餐 \| 中餐 \| 晚餐 \|', content):
        # 检查是否存在 timeline
        has_timeline = bool(re.search(r'<div class="timeline-container"', content))
        
        if has_timeline:
            # 在 timeline 后插入表格
            content = re.sub(r'(<div class="timeline-container".*?</div>\n\n)',
                            r'\1' + table,
                            content)
        else:
            # 在最后一个 --- 之前插入表格
            parts = content.split('---')
            if len(parts) > 1:
                content = '---'.join(parts[:-1]) + table + '---' + parts[-1]
    
    # 修正天气部分格式
    weather_pattern = r'--- start-multi-column:.*?--- end-multi-column'
    weather_content = re.search(weather_pattern, content, re.DOTALL)
    if weather_content:
        weather_text = weather_content.group(0)
        # 提取天气信息
        weather_info = re.findall(r' - (.*?): (.*?)(?:\n|$)', weather_text)
        
        # 提取月相图片信息
        moon_img_match = re.search(r'src="(https://lsky\.xuanniao\.fun:10000/.*?\.jpg)"', weather_text)
        moon_img_src = moon_img_match.group(1) if moon_img_match else ''
        
        # 从NASA URL中提取图片名
        nasa_img_match = re.search(r'https://svs\.gsfc\.nasa\.gov/vis/.*?\.jpg', weather_text)
        nasa_img_src = nasa_img_match.group(0) if nasa_img_match else ''
        nasa_img_name = ''
        if nasa_img_src:
            nasa_img_name = nasa_img_src.replace('https://svs.gsfc.nasa.gov/', '')
        
        # 构建新的天气格式
        new_weather = '> [!multi-column]\n>\n>> [!info] 详情\n>>\n'
        for info in weather_info:
            new_weather += f'>>  - {info[0]}: {info[1]}\n'
        new_weather += '>\n>> [!info] 月相\n>> \n'
        if moon_img_src:
            new_weather += f'>> ![{nasa_img_name}]({moon_img_src})\n'
        else:
            new_weather += '>> ![image.png](<% moon.lskyUrl %>)\n'
        new_weather += '> \n'
        
        # 替换天气部分
        content = re.sub(weather_pattern, new_weather, content, flags=re.DOTALL)
    
    # 处理API数据行
    content = re.sub(r'^({"fxDate".*?)$', r'>\1', content, flags=re.MULTILINE)
    
    # 创建新的 frontmatter
    new_post = frontmatter.Post(content, **new_metadata)
    
    # 写入新文件，保持原始顺序
    with open(output_file, 'w', encoding='utf-8') as f:
        # 写入 frontmatter 分隔符
        f.write('---\n')
        
        # 按照原始顺序写入 metadata
        for key in keys:
            if key in new_metadata:
                value = new_metadata[key]
                if isinstance(value, list):
                    f.write(f'{key}:\n')
                    for item in value:
                        f.write(f'  - {item}\n')
                else:
                    value = '' if value is None else value
                    f.write(f'{key}: {value}\n')
        
        # 写入 frontmatter 结束分隔符和内容
        f.write('---\n\n')
        f.write(content)
    return True

def main():
    # 获取当前目录下的所有日记文件
    diary_dir = 'note/日记/2019'
    backup_dir = diary_dir.replace('note', 'backups')
    
    # 确保备份目录存在
    os.makedirs(backup_dir, exist_ok=True)
    
    for root, dirs, files in os.walk(diary_dir):
        for file in files:
            if file.endswith('.md') and not file.startswith('.'):
                input_file = os.path.join(root, file)
                output_file = input_file + '.new'
                # 计算备份文件的相对路径
                rel_path = os.path.relpath(input_file, diary_dir)
                backup_file = os.path.join(backup_dir, rel_path)
                
                try:
                    if convert_diary(input_file, output_file):
                        # 确保备份文件的目录存在
                        os.makedirs(os.path.dirname(backup_file), exist_ok=True)
                        # 备份原文件
                        os.rename(input_file, backup_file)
                        # 重命名新文件
                        os.rename(output_file, input_file)
                        print(f'Successfully converted {input_file}')
                    else:
                        continue
                except Exception as e:
                    print(f'Error converting {input_file}: {str(e)}')
                    if os.path.exists(output_file):
                        os.remove(output_file)

if __name__ == '__main__':
    main() 