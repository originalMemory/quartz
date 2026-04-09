import fs from 'fs';
import path from 'path';

// 处理手办统计的 dataviewjs 代码块
export function processFigureStats(content, sourceVaultPath) {
  // 处理统计部分的 dataviewjs
  const statsRegex = /^# 统计\s*\n\s*```dataviewjs\s*\n([\s\S]*?)\n\s*```/m;
  const statsMatch = content.match(statsRegex);
  
  if (statsMatch) {
    content = processStatsSection(content, statsMatch, statsRegex, sourceVaultPath);
  }

  // 处理补款部分的 dataviewjs
  const remainRegex = /^# 补款\s*\n\s*```dataviewjs\s*\n([\s\S]*?)\n\s*```/m;
  const remainMatch = content.match(remainRegex);
  
  if (remainMatch) {
    content = processRemainSection(content, remainMatch, sourceVaultPath);
  }

  return content;
}

// 处理统计部分
function processStatsSection(content, match, regex, sourceVaultPath) {
  // 获取所有手办购买记录
  const figures = getFigurePages(sourceVaultPath);
  
  // 计算统计数据
  let totalDeposit = 0;
  let totalRemain = 0;
  let totalArrived = 0;
  let totalDiscard = 0;
  let totalBreach = 0;

  let totalDepositMoney = 0;
  let totalDepositRemainMoney = 0;
  let totalRemainMoney = 0;
  let totalArrivedMoney = 0;
  let totalDiscardMoney = 0;
  let totalBreachMoney = 0;
  let totalMoney = 0;

  let curMonDeposit = 0;
  let curYearDeposit = 0;
  let curMonRemain = 0;
  let curMonArrived = 0;

  let curMonDepositMoney = 0;
  let curMonDepositRemainMoney = 0;
  let curMonRemainMoney = 0;

  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();

  // 处理每个手办记录
  figures.forEach(figure => {
    const orderDate = new Date(figure.date);
    const remainDate = new Date(figure.remainDate);
    const arrivedDate = new Date(figure.arrivedDate);

    if (orderDate.getFullYear() === currentYear) {
      curYearDeposit++;
    }

    if (figure.phase === '预定') {
      totalDeposit++;
      totalDepositMoney += figure.deposit;
      totalDepositRemainMoney += figure.total - figure.deposit;
      totalMoney += figure.deposit;

      if (orderDate.getFullYear() === currentYear && (orderDate.getMonth() + 1) === currentMonth) {
        curMonDeposit++;
        curMonDepositMoney += figure.deposit;
        curMonDepositRemainMoney += figure.total - figure.deposit;
      }
    } else if (figure.phase === '补款') {
      totalRemain++;
      totalRemainMoney += figure.remaining;
      totalMoney += figure.total;

      if (remainDate.getFullYear() === currentYear && (remainDate.getMonth() + 1) === currentMonth) {
        curMonRemain++;
        curMonRemainMoney += figure.remaining;
      }
    } else if (figure.phase === '到货') {
      totalArrived++;
      totalArrivedMoney += figure.total;
      totalMoney += figure.total;

      if (arrivedDate.getFullYear() === currentYear && (arrivedDate.getMonth() + 1) === currentMonth) {
        curMonArrived++;
      }
    } else if (figure.phase === '放弃') {
      totalDiscard++;
      totalDiscardMoney += figure.deposit;
      totalMoney += figure.deposit;
    } else if (figure.phase === '跑单') {
      totalBreach++;
      totalBreachMoney += figure.deposit;
      totalMoney += figure.deposit;
    }
  });

  function emphasize(value) {
    return `<span style="color: green;">${value}</span>`;
  }

  // 生成输出
  let output = '# 统计\n\n';
  output += `总计预定 ${emphasize(totalDeposit)} 个，总定金 ${emphasize(totalDepositMoney)} 元，待补款 ${emphasize(totalDepositRemainMoney)} 元。\n\n`;
  output += `总计补款待到货 ${emphasize(totalRemain)} 个，总补款 ${emphasize(totalRemainMoney)} 元。\n\n`;
  output += `总计到货 ${emphasize(totalArrived)} 个，总补款 ${emphasize(totalArrivedMoney)} 元。\n\n`;
  output += `总计放弃 ${emphasize(totalDiscard)} 个, 跑单 ${emphasize(totalBreach)} 个，总损失 ${emphasize(totalDiscardMoney + totalBreachMoney)} 元。\n\n`;
  output += `总计支出 ${emphasize(totalMoney)} 元。\n\n`;

  output += '<hr></hr>\n\n';

  output += `本月预定 ${emphasize(curMonDeposit)} 个，总定金 ${emphasize(curMonDepositMoney)} 元，待补款 ${emphasize(curMonDepositRemainMoney)} 元。\n\n`;
  output += `本月补款待到货 ${emphasize(curMonRemain)} 个，总补款 ${emphasize(curMonRemainMoney)} 元。\n\n`;
  output += `本月到货 ${emphasize(curMonArrived)} 个。\n\n`;
  output += `今年已经预定了 ${emphasize(curYearDeposit)} 个了，月均预定 ${emphasize((curYearDeposit / currentMonth).toFixed(2))} 个。`;

  // 替换原始内容
  return content.replace(regex, output);
}

// 处理补款部分
function processRemainSection(content, match, sourceVaultPath) {
  // 获取所有补款状态的手办
  const figures = getFigurePages(sourceVaultPath).filter(f => f.phase === '补款');
  
  // 按补款日期排序
  figures.sort((a, b) => {
    const dateA = new Date(a.remainDate);
    const dateB = new Date(b.remainDate);
    return dateA - dateB;
  });

  function emphasize(value) {
    return `<span style="color: green;">${value}</span>`;
  }

  // 生成输出
  let output = '# 补款\n\n';
  const today = new Date();

  figures.forEach(figure => {
    const remainDate = new Date(figure.remainDate);
    const timeDifference = today.getTime() - remainDate.getTime();
    const daysDifference = Math.floor(timeDifference / (1000 * 3600 * 24));
    output += `${emphasize(figure.name)} 已经补款 ${emphasize(daysDifference)} 天了。\n\n`;
  });

  if (figures.length === 0) {
    output += '没有补款中的手办。';
  }

  // 替换原始内容
  return content.replace(match[0], output);
}

// 获取所有手办购买记录
function getFigurePages(sourceVaultPath) {
  const figuresDir = path.join(sourceVaultPath, '手办/购买记录');
  const figures = [];

  if (!fs.existsSync(figuresDir)) {
    return figures;
  }

  const files = fs.readdirSync(figuresDir);
  files.forEach(file => {
    if (file.endsWith('.md')) {
      const filePath = path.join(figuresDir, file);
      const content = fs.readFileSync(filePath, 'utf8');
      const frontmatter = parseFrontmatter(content);
      
      if (frontmatter) {
        figures.push({
          name: file.replace('.md', ''),
          date: frontmatter.figureOrderDate,
          remainDate: frontmatter.figureRemainDate,
          arrivedDate: frontmatter.figureGetDate,
          deposit: parseFloat(frontmatter.figureDeposit) || 0,
          remaining: parseFloat(frontmatter.figureRemain) || 0,
          total: parseFloat(frontmatter.figureTotal) || 0,
          phase: frontmatter.figurePhase
        });
      }
    }
  });

  return figures;
}

// 解析 frontmatter
function parseFrontmatter(content) {
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return null;

  const frontmatter = {};
  const lines = match[1].split('\n');
  
  lines.forEach(line => {
    const [key, ...valueParts] = line.split(':');
    if (key && valueParts.length > 0) {
      const value = valueParts.join(':').trim();
      frontmatter[key.trim()] = value;
    }
  });

  return frontmatter;
} 