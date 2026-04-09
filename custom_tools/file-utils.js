import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

// 检查是否为隐藏文件或文件夹
export function isHidden(fileName) {
  return fileName.startsWith('.');
}

// 检查是否为软链接
export function isSymlink(filePath) {
  try {
    return fs.lstatSync(filePath).isSymbolicLink();
  } catch (error) {
    return false;
  }
}

// 清空目录
export function clearDirectory(dirPath) {
  if (fs.existsSync(dirPath)) {
    console.log(`正在删除目标目录: ${dirPath}`);
    try {
      fs.rmSync(dirPath, { recursive: true, force: true });
      console.log('目标目录删除完成');
    } catch (error) {
      console.error(`删除目录时出错: ${error.message}`);
      throw error;
    }
  }
  
  console.log(`重新创建目标目录: ${dirPath}`);
  fs.mkdirSync(dirPath, { recursive: true });
  console.log('目标目录创建完成');
}

// 复制文件
export function copyFile(sourceFilePath, targetFilePath) {
  const targetDir = path.dirname(targetFilePath);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  fs.copyFileSync(sourceFilePath, targetFilePath);
}

// 获取文件的元数据
export function getFileMetadata(filePath, sourceVaultPath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const parsed = matter(content);
    
    const fileName = path.basename(filePath, '.md');
    const relativePath = path.relative(sourceVaultPath, filePath);
    
    return {
      file: {
        name: fileName,
        path: relativePath,
        link: `[[${fileName}]]`
      },
      frontmatter: parsed.data,
      content: parsed.content
    };
  } catch (error) {
    console.error(`读取文件元数据失败 ${filePath}:`, error.message);
    return null;
  }
}

// 获取所有 Markdown 文件
export function getAllMarkdownFiles(dir) {
  const files = [];
  
  function walkDir_internal(currentDir) {
    try {
      const items = fs.readdirSync(currentDir);
      items.forEach(item => {
        if (isHidden(item)) {
          return;
        }

        const itemPath = path.join(currentDir, item);
        
        // 检查是否为软链接，如果是则跳过
        if (isSymlink(itemPath)) {
          console.log(`跳过软链接: ${itemPath}`);
          return;
        }
        
        try {
          const stat = fs.statSync(itemPath);
          
          if (stat.isDirectory()) {
            walkDir_internal(itemPath);
          } else if (item.endsWith('.md')) {
            files.push(itemPath);
          }
        } catch (error) {
          console.error(`处理文件时出错 ${itemPath}:`, error.message);
        }
      });
    } catch (error) {
      console.error(`读取目录时出错 ${currentDir}:`, error.message);
    }
  }
  
  walkDir_internal(dir);
  return files;
}

// 遍历源目录，处理文件并复制到目标目录
export function walkDir(sourceDir, targetDir, processFileCallback) {
  if (!fs.existsSync(sourceDir)) {
    console.error(`源目录不存在: ${sourceDir}`);
    return;
  }
  
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  
  const files = fs.readdirSync(sourceDir);
  files.forEach(file => {
    if (isHidden(file)) {
      console.log(`跳过隐藏文件/文件夹: ${file}`);
      return;
    }

    const sourceFilePath = path.join(sourceDir, file);
    const targetFilePath = path.join(targetDir, file);
    
    // 检查是否为软链接，如果是则跳过
    if (isSymlink(sourceFilePath)) {
      console.log(`跳过软链接: ${sourceFilePath}`);
      return;
    }
    
    try {
      if (fs.statSync(sourceFilePath).isDirectory()) {
        walkDir(sourceFilePath, targetFilePath, processFileCallback);
      } else if (sourceFilePath.endsWith('.md')) {
        console.log(`处理 Markdown 文件: ${sourceFilePath}`);
        processFileCallback(sourceFilePath, targetFilePath);
      } else {
        console.log(`复制文件: ${sourceFilePath}`);
        copyFile(sourceFilePath, targetFilePath);
      }
    } catch (error) {
      console.error(`处理文件时出错 ${sourceFilePath}:`, error.message);
    }
  });
}
