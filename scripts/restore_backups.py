import os

def restore_backups():
    # 获取当前目录下的所有备份文件
    note_dir = 'note/日记/2019'
    backup_dir = note_dir.replace('note', 'backups')
    
    for root, dirs, files in os.walk(backup_dir):
        for file in files:
            if file.endswith('.md'):
                backup_file = os.path.join(root, file)
                # 计算目标文件的相对路径
                rel_path = os.path.relpath(backup_file, backup_dir)
                target_file = os.path.join(note_dir, rel_path)
                
                try:
                    # 确保目标目录存在
                    os.makedirs(os.path.dirname(target_file), exist_ok=True)
                    
                    # 如果目标文件存在，先删除
                    if os.path.exists(target_file):
                        os.remove(target_file)
                    
                    # 复制备份文件到目标位置
                    with open(backup_file, 'r', encoding='utf-8') as src:
                        with open(target_file, 'w', encoding='utf-8') as dst:
                            dst.write(src.read())
                    
                    print(f'Successfully restored {target_file}')
                except Exception as e:
                    print(f'Error restoring {backup_file}: {str(e)}')

if __name__ == '__main__':
    restore_backups() 