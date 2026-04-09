import fs from 'fs';
import path from 'path';

// 获取活动历史数据
function getActivityHistory(sourceVaultPath) {
  const activityDataPath = path.join(sourceVaultPath, '.obsidian/plugins/obsidian-activity-history/data.json');
  if (!fs.existsSync(activityDataPath)) {
    return null;
  }
  
  const data = JSON.parse(fs.readFileSync(activityDataPath, 'utf8'));
  return data.activityHistory[0].size;
}

// 生成活动热力图 HTML
function generateActivityHeatmap(activityData) {
  if (!activityData) return '';
  
  const colors = ['#ebedf0', '#c6e48b', '#7bc96f', '#239a3b', '#196127'];
  const today = new Date();
  const year = today.getFullYear();
  
  // 确保使用正确的时区
  const startDate = new Date(Date.UTC(year, 0, 1)); // 今年1月1日 UTC
  const endDate = new Date(Date.UTC(year, 11, 31)); // 今年12月31日 UTC
  
  let html = '<div class="activity-heatmap">\n';
  html += '<style>\n';
  html += '.activity-heatmap { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }\n';
  html += '.activity-heatmap .heatmap-grid { display: grid; grid-template-rows: repeat(7, 1fr); grid-auto-flow: column; gap: 3px; }\n';
  html += '.activity-heatmap .heatmap-cell { width: 10px; height: 10px; border-radius: 2px; box-sizing: border-box; }\n';
  html += '.activity-heatmap .heatmap-legend { display: flex; align-items: center; margin-top: 10px; }\n';
  html += '.activity-heatmap .legend-cell { width: 10px; height: 10px; border-radius: 2px; margin-right: 3px; }\n';
  html += '.activity-heatmap .legend-text { font-size: 12px; color: #666; }\n';
  html += '.activity-heatmap .month-first-day { border-top: 2px solid #ffd700; }\n';
  html += '@media (prefers-color-scheme: dark) {\n';
  html += '  .activity-heatmap .month-first-day { border-top-color: #00ffff; }\n';
  html += '}\n';
  html += '</style>\n';
  
  // 计算今年的第一天是星期几（0是周日，1是周一，...）
  const firstDayOfYear = startDate.getUTCDay();
  const firstMonday = new Date(startDate);
  // 调整到最近的周一
  firstMonday.setUTCDate(startDate.getUTCDate() - (firstDayOfYear === 0 ? 6 : firstDayOfYear - 1));
  
  // 计算今年的最后一天是星期几
  const lastDayOfYear = endDate.getUTCDay();
  const lastSunday = new Date(endDate);
  // 调整到最近的周日
  lastSunday.setUTCDate(endDate.getUTCDate() + (7 - lastDayOfYear));
  
  // 计算总周数
  const totalWeeks = Math.ceil((lastSunday - firstMonday) / (7 * 24 * 60 * 60 * 1000));
  
  html += '<div class="heatmap-grid">\n';
  
  // 生成热力图格子
  let currentMonth = -1;
  for (let week = 0; week < totalWeeks; week++) {
    for (let day = 0; day < 7; day++) {
      const date = new Date(firstMonday);
      date.setUTCDate(firstMonday.getUTCDate() + week * 7 + day);
      const dateStr = date.toISOString().split('T')[0];
      
      // 检查日期是否在今年范围内
      if (date < startDate || date > endDate) {
        html += `<div class="heatmap-cell" style="background-color: transparent"></div>\n`;
        continue;
      }
      
      // 检查是否是新的月份的第一天（除了1月）
      const month = date.getUTCMonth();
      const isFirstDayOfMonth = date.getUTCDate() === 1;
      const isMonthFirstDay = isFirstDayOfMonth && month !== 0 && month !== currentMonth;
      if (isMonthFirstDay) {
        currentMonth = month;
      }
      
      const activity = activityData.find(a => a.date === dateStr);
      const value = activity ? activity.value : 0;
      
      // 根据活动值确定颜色
      let colorIndex = 0;
      if (value > 0) {
        if (value < 1000) colorIndex = 1;
        else if (value < 5000) colorIndex = 2;
        else if (value < 10000) colorIndex = 3;
        else colorIndex = 4;
      }
      
      const cellClass = isMonthFirstDay ? 'heatmap-cell month-first-day' : 'heatmap-cell';
      html += `<div class="${cellClass}" style="background-color: ${colors[colorIndex]}" title="${dateStr}: ${value} bytes"></div>\n`;
    }
  }
  
  html += '</div>\n';
  
  // 添加图例
  html += '<div class="heatmap-legend">\n';
  html += '<span class="legend-text">活动量:</span>\n';
  colors.forEach((color, index) => {
    const text = index === 0 ? '无' : 
                index === 1 ? '少' :
                index === 2 ? '中' :
                index === 3 ? '多' : '很多';
    html += `<div class="legend-cell" style="background-color: ${color}" title="${text}"></div>\n`;
  });
  html += '</div>\n';
  
  html += '</div>';
  return html;
}

// 递归统计目录下的所有 Markdown 文件数量
function countMarkdownFiles(dir) {
  let count = 0;
  const items = fs.readdirSync(dir);
  
  for (const item of items) {
    if (item.startsWith('.')) continue; // 跳过所有隐藏目录
    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);
    
    if (stat.isDirectory()) {
      // 递归统计子目录
      count += countMarkdownFiles(fullPath);
    } else if (item.endsWith('.md')) {
      // 统计 Markdown 文件
      count++;
    }
  }
  
  return count;
}

// 统计标签和待办
function countTagsAndTasks(dir) {
  const tags = new Set();
  let taskCount = 0;
  
  function processFile(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    
    // 统计标签
    const tagMatches = content.match(/#[a-zA-Z0-9\u4e00-\u9fa5_-]+/g) || [];
    tagMatches.forEach(tag => tags.add(tag));
    
    // 统计待办
    const taskMatches = content.match(/- \[ \] .+/g) || [];
    taskCount += taskMatches.length;
  }
  
  function traverseDir(dir) {
    const items = fs.readdirSync(dir);
    
    for (const item of items) {
      if (item.startsWith('.')) continue; // 跳过所有隐藏目录
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        traverseDir(fullPath);
      } else if (item.endsWith('.md')) {
        processFile(fullPath);
      }
    }
  }
  
  traverseDir(dir);
  return { tagCount: tags.size, taskCount };
}

// 获取最早创建的笔记时间
function getEarliestNoteTime(dir) {
  let earliestTime = null;
  
  function processFile(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    const createdMatch = content.match(/created:\s*(\d{4}-\d{2}-\d{2})/);
    
    if (createdMatch) {
      const createdDate = new Date(createdMatch[1]);
      if (!earliestTime || createdDate < earliestTime) {
        earliestTime = createdDate;
      }
    }
  }
  
  function traverseDir(dir) {
    const items = fs.readdirSync(dir);
    
    for (const item of items) {
      if (item.startsWith('.')) continue; // 跳过所有隐藏目录
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        traverseDir(fullPath);
      } else if (item.endsWith('.md')) {
        processFile(fullPath);
      }
    }
  }
  
  traverseDir(dir);
  return earliestTime;
}

// 获取往年今天的文件列表
function getFilesFromSameDay(dir) {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  const targetDate = `${month}-${day}`;
  
  const files = [];
  
  function traverseDir(dir) {
    const items = fs.readdirSync(dir);
    
    for (const item of items) {
      if (item.startsWith('.')) continue; // 跳过所有隐藏目录
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        traverseDir(fullPath);
      } else if (item.endsWith('.md')) {
        // 读取文件内容，检查 frontmatter 中的 created 日期
        const content = fs.readFileSync(fullPath, 'utf8');
        const createdMatch = content.match(/created:\s*(\d{4}-\d{2}-\d{2})/);
        
        if (createdMatch) {
          const createdDate = createdMatch[1];
          if (createdDate.endsWith(targetDate)) {
            // 提取文件名（不含扩展名）作为链接文本
            const fileName = path.basename(item, '.md');
            files.push(`[[${fileName}]]`);
          }
        }
      }
    }
  }
  
  traverseDir(dir);
  return files;
}

// 获取所有任务（只遍历一次文件系统）
function getAllTasks(dir) {
  const allTasks = [];
  const now = new Date();
  // 创建当天的开始时间（本地时区）
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  function processFile(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n');
    
    for (const line of lines) {
      const taskMatch = line.match(/- \[ \] (.+?)(?:\s+📅 (\d{4}-\d{2}-\d{2}))?$/);
      if (taskMatch) {
        const taskText = taskMatch[1];
        let dueDate = null;
        
        if (taskMatch[2]) {
          // 解析日期字符串，确保使用本地时区
          const [year, month, day] = taskMatch[2].split('-').map(Number);
          // 使用本地时区创建日期，避免时区转换问题
          dueDate = new Date(year, month - 1, day, 12, 0, 0); // 设置为中午12点避免时区问题
        }
        
        if (dueDate) {
          const fileName = path.basename(filePath, '.md');
          allTasks.push({
            text: taskText,
            dueDate: dueDate,
            dateStr: taskMatch[2],
            fullText: `- [ ] ${taskText} 📅 ${taskMatch[2]} [[${fileName}]]`
          });
        }
      }
    }
  }
  
  function traverseDir(dir) {
    const items = fs.readdirSync(dir);
    
    for (const item of items) {
      if (item.startsWith('.')) continue; // 跳过所有隐藏目录
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        traverseDir(fullPath);
      } else if (item.endsWith('.md')) {
        processFile(fullPath);
      }
    }
  }
  
  traverseDir(dir);
  return { allTasks, today };
}

// 根据类型筛选任务
function filterTasks(allTasks, today, type) {
  const filteredTasks = [];
  function isSameDay(date1, date2) {
    return date1.getFullYear() === date2.getFullYear() &&
           date1.getMonth() === date2.getMonth() &&
           date1.getDate() === date2.getDate();
  }
  for (const task of allTasks) {
    let shouldInclude = false;
    switch (type) {
      case 'overdue':
        shouldInclude = task.dueDate < today && !isSameDay(task.dueDate, today);
        break;
      case 'today':
        shouldInclude = isSameDay(task.dueDate, today);
        break;
      case 'threeDays':
        const threeDaysLater = new Date(today);
        threeDaysLater.setDate(today.getDate() + 2); // 今天 + 2天 = 3天内
        shouldInclude = (task.dueDate >= today && task.dueDate <= threeDaysLater);
        break;
      case 'twoWeeks':
        const twoWeeksLater = new Date(today);
        twoWeeksLater.setDate(today.getDate() + 13); // 今天 + 13天 = 2周内
        shouldInclude = (task.dueDate >= today && task.dueDate <= twoWeeksLater);
        break;
    }
    if (shouldInclude) {
      filteredTasks.push(task.fullText);
    }
  }
  return filteredTasks;
}

// 处理首页的特殊内容
export function processHomepage(content, sourceVaultPath) {
  // 处理日期计算相关的 dataviewjs 代码块
  const dateCalcRegex = /```dataviewjs\nfunction getDiffdayCnt[\s\S]*?dv\.paragraph[\s\S]*?```/g;
  
  let result = content.replace(dateCalcRegex, (match) => {
    // 提取日期计算代码
    const code = match.replace(/```dataviewjs\n|\n```/g, '');
    
    // 执行日期计算
    const buildTime = new Date();
    const year = buildTime.getFullYear();
    const month = String(buildTime.getMonth() + 1).padStart(2, '0');
    const day = String(buildTime.getDate()).padStart(2, '0');
    const hours = String(buildTime.getHours()).padStart(2, '0');
    const minutes = String(buildTime.getMinutes()).padStart(2, '0');
    const startOfYear = new Date(year, 0, 1);
    const endOfYear = new Date(year + 1, 0, 1);
    const dayUnit = 60 * 60 * 24 * 1000;
    const beforeDayCnt = Math.floor((buildTime - startOfYear) / dayUnit);
    const afterDayCnt = Math.floor((endOfYear - buildTime) / dayUnit);
    
    // 返回计算后的文本
    return `构建时间是 ${year}-${month}-${day} ${hours}:${minutes}，今年已经过去了 ${beforeDayCnt} 天，到年底还有 ${afterDayCnt} 天。`;
  });

  // 处理笔记统计相关的 dataviewjs 代码块
  const noteStatsRegex = /```dataviewjs\nconst ftMd[\s\S]*?dv\.paragraph[\s\S]*?```/g;
  result = result.replace(noteStatsRegex, (match) => {
    const buildTime = new Date();
    const earliestTime = getEarliestNoteTime(sourceVaultPath);
    
    let years = 0;
    let days = 0;
    
    if (earliestTime) {
      const diffTime = buildTime - earliestTime;
      years = Math.floor(diffTime / (365 * 24 * 60 * 60 * 1000));
      days = Math.floor((diffTime % (365 * 24 * 60 * 60 * 1000)) / (24 * 60 * 60 * 1000));
    }
    
    // 计算总文件数
    const totalFiles = countMarkdownFiles(sourceVaultPath);
    
    // 计算标签和待办数量
    const { tagCount, taskCount } = countTagsAndTasks(sourceVaultPath);
    
    // 返回统计结果
    return `已记笔记 ${years} 年 ${days} 天。共创建 ${totalFiles} 篇文档、${tagCount} 个标签、${taskCount} 个待办。`;
  });

  // 处理往年今天的文件列表
  const sameDayFilesRegex = /```dataviewjs\s*const day[\s\S]*?dv\.list[\s\S]*?```/g;
  result = result.replace(sameDayFilesRegex, (match) => {
    const files = getFilesFromSameDay(sourceVaultPath);
    if (files.length === 0) {
      return '今天没有往年创建的文件。';
    }
    return files.join('\n> ');
  });

  // 先收集所有任务（只遍历一次文件系统）
  const { allTasks, today } = getAllTasks(sourceVaultPath);

  // 处理任务列表
  const tasksRegex = /```tasks\n([\s\S]*?)```/g;
  result = result.replace(tasksRegex, (match, tasksContent) => {
    let type = 'overdue';
    if (tasksContent.includes('due on today')) {
      type = 'today';
    } else if (tasksContent.includes('due before in 3 days')) {
      type = 'threeDays';
    } else if (tasksContent.includes('due before in two weeks')) {
      type = 'twoWeeks';
    }
    
    const tasks = filterTasks(allTasks, today, type);
    if (tasks.length === 0) {
      return '没有待办任务。';
    }
    return tasks.join('\n>> ');
  });

  // 处理活动热力图
  const activityHeatmapRegex = /```ActivityHistory\n\/\n```/g;
  result = result.replace(activityHeatmapRegex, (match) => {
    const activityData = getActivityHistory(sourceVaultPath);
    if (!activityData) {
      return '无法获取活动数据。';
    }
    return generateActivityHeatmap(activityData);
  });

  // 处理 dataview 内联查询
  const inlineQueryRegex = /\$=dv\.pages\('"日记\/\d{4}"'\)\.file\.length/g;
  result = result.replace(inlineQueryRegex, (match) => {
    // 从匹配中提取年份
    const yearMatch = match.match(/\d{4}/);
    const year = yearMatch ? yearMatch[0] : new Date().getFullYear();
    
    // 计算指定年份的日记文件数量
    const diaryPath = path.join(sourceVaultPath, '日记', year.toString());
    console.log('计算日记文件数，路径:', diaryPath);
    
    let fileCount = 0;
    if (fs.existsSync(diaryPath)) {
      fileCount = countMarkdownFiles(diaryPath);
      console.log('找到的日记文件数:', fileCount);
    } else {
      console.log('日记目录不存在:', diaryPath);
    }
    
    return fileCount.toString();
  });

  return result;
} 