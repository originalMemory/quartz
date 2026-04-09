import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { processFileDataview } from './dataview-processor.js';
import { processTimeline } from './timeline-processor.js';
import { processHomepage } from './homepage-processor.js';
import { processFigureStats } from './figure-stats-processor.js';

// 配置你的Obsidian库路径
const sourceVaultPath = './note'; // 源 Obsidian 库目录
const targetPath = './content'; // 目标 Quartz 内容目录

// 要处理的特定文件
const targetFiles = ['首页.md', '手办统计.md'];

// 处理单个文件
async function processFile(sourceFilePath, targetFilePath) {
  // 确保目标目录存在
  const targetDir = path.dirname(targetFilePath);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  // 读取源文件内容
  let content = fs.readFileSync(sourceFilePath, 'utf8');
  
  // 处理 dataview 查询
  content = processFileDataview(content, sourceVaultPath);
  
  // 处理 timeline 标签
  content = processTimeline(content);

  // 如果是首页，进行特殊处理
  if (path.basename(sourceFilePath) === '首页.md') {
    content = processHomepage(content, sourceVaultPath);
  }

  // 如果是手办统计页面，进行特殊处理
  if (path.basename(sourceFilePath) === '手办统计.md') {
    content = processFigureStats(content, sourceVaultPath);
  }

  // 写入目标文件
  fs.writeFileSync(targetFilePath, content);
}

// 主函数
async function main() {
  console.log('开始预处理特定文件...');
  console.log(`源目录: ${sourceVaultPath}`);
  console.log(`目标目录: ${targetPath}`);
  
  // 清理同步冲突文件
  const cleanScriptPath = path.join(sourceVaultPath, 'script', 'clean_sync_conflicts.sh');
  if (fs.existsSync(cleanScriptPath)) {
    console.log('🧹 清理同步冲突文件...');
    try {
      execSync(`bash "${cleanScriptPath}"`, { stdio: 'inherit' });
      console.log('✅ 同步冲突文件清理完成');
    } catch (error) {
      console.warn('⚠️  清理同步冲突文件时出现错误:', error.message);
    }
  } else {
    console.log('ℹ️  未找到清理脚本，跳过同步冲突清理');
  }
  
  if (!fs.existsSync(sourceVaultPath)) {
    console.error(`错误: 源目录不存在 ${sourceVaultPath}`);
    console.log('请确保源目录路径正确，或者创建该目录');
    return;
  }
  
  // 只处理特定文件
  for (const filename of targetFiles) {
    const sourceFilePath = path.join(sourceVaultPath, filename);
    const targetFilePath = path.join(targetPath, filename);
    
    if (fs.existsSync(sourceFilePath)) {
      console.log(`处理文件: ${filename}`);
      await processFile(sourceFilePath, targetFilePath);
    } else {
      console.warn(`警告: 文件不存在 ${sourceFilePath}`);
    }
  }
  
  console.log('预处理完成!');
}

main().catch(console.error);
