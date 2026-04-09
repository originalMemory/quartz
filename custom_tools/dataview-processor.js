import path from 'path';
import { getFileMetadata, getAllMarkdownFiles } from './file-utils.js';

// 格式化日期为 yyyy-MM-dd 格式
function formatDate(value) {
  if (!value) return '';
  
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }
  
  const date = new Date(value);
  if (isNaN(date.getTime())) {
    return String(value);
  }
  
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  
  return `${year}-${month}-${day}`;
}

// 检查值是否为日期类型
function isDateValue(value) {
  if (!value) return false;
  
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return true;
  }
  
  return !isNaN(Date.parse(value));
}

// 处理表达式（如 file.link as Title）
function processExpression(expr, metadata) {
  if (!metadata) return '';
  
  const cleanExpr = expr.split(' as ')[0].trim();
  
  if (cleanExpr === 'file.link') {
    return metadata.file.link;
  } else if (cleanExpr === 'file.name') {
    return metadata.file.name;
  } else if (cleanExpr === 'file.path') {
    return metadata.file.path;
  } else if (cleanExpr.includes(' + ')) {
    let result = cleanExpr;
    result = result.replace(/"([^"]+)"/g, '$1');
    result = result.replace(/\s*\+\s*cover\s*\+?\s*/g, (match) => {
      const cover = metadata.frontmatter.cover;
      return cover || '';
    });
    result = result.replace(/\s*\+\s*/g, '');
    return result;
  } else if (cleanExpr.startsWith('"') && cleanExpr.endsWith('"')) {
    return cleanExpr.slice(1, -1);
  } else if (cleanExpr === 'cover') {
    const cover = metadata.frontmatter.cover;
    return cover || '';
  } else {
    const fieldValue = metadata.frontmatter[cleanExpr] || '';
    
    if (cleanExpr.toLowerCase().includes('date') && isDateValue(fieldValue)) {
      return formatDate(fieldValue);
    }
    
    return fieldValue;
  }
}

// 解析 dataview 查询语法
export function parseDataviewQuery(query) {
  const lines = query.trim().split('\n').map(line => line.trim()).filter(line => line);
  
  const result = {
    type: 'list',
    columns: [],
    from: null,
    sort: null,
    limit: null,
    where: null,
    withoutId: false
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase();
    const originalLine = lines[i];

    if (line.startsWith('table')) {
      result.type = 'table';
      if (line.includes('without id')) {
        result.withoutId = true;
      }
      i++;
      while (i < lines.length && !lines[i].toLowerCase().startsWith('from')) {
        if (lines[i].trim()) {
          const column = lines[i].replace(/,$/, '').trim();
          result.columns.push(column);
        }
        i++;
      }
      i--;
    } else if (line.startsWith('list')) {
      result.type = 'list';
      const listContent = originalLine.substring(4).trim();
      if (listContent) {
        result.columns.push(listContent);
      }
    } else if (line.startsWith('from ')) {
      result.from = originalLine.substring(5).trim().replace(/"/g, '');
    } else if (line.startsWith('sort ')) {
      result.sort = originalLine.substring(5).trim();
    } else if (line.startsWith('limit ')) {
      result.limit = parseInt(originalLine.substring(6).trim());
    } else if (line.startsWith('where ')) {
      result.where = originalLine.substring(6).trim();
    }
  }

  return result;
}

// 解析 where 条件
function parseWhereCondition(whereClause) {
  if (!whereClause) return null;
  
  const operators = ['!=', '>=', '<=', '=', '>', '<'];
  
  for (const op of operators) {
    if (whereClause.includes(op)) {
      const parts = whereClause.split(op);
      if (parts.length === 2) {
        const field = parts[0].trim();
        let value = parts[1].trim();
        
        if ((value.startsWith('"') && value.endsWith('"')) || 
            (value.startsWith("'") && value.endsWith("'"))) {
          value = value.slice(1, -1);
        }
        
        return { field, operator: op, value };
      }
    }
  }
  
  return null;
}

// 评估 where 条件
function evaluateWhereCondition(metadata, condition) {
  if (!condition) return true;
  
  const { field, operator, value } = condition;
  let fieldValue = metadata.frontmatter[field];
  
  if (fieldValue === undefined || fieldValue === null) {
    return false;
  }
  
  const fieldStr = String(fieldValue);
  const valueStr = String(value);
  
  switch (operator) {
    case '=':
      return fieldStr === valueStr;
    case '!=':
      return fieldStr !== valueStr;
    case '>':
      if (!isNaN(fieldValue) && !isNaN(value)) {
        return Number(fieldValue) > Number(value);
      }
      return fieldStr > valueStr;
    case '<':
      if (!isNaN(fieldValue) && !isNaN(value)) {
        return Number(fieldValue) < Number(value);
      }
      return fieldStr < valueStr;
    case '>=':
      if (!isNaN(fieldValue) && !isNaN(value)) {
        return Number(fieldValue) >= Number(value);
      }
      return fieldStr >= valueStr;
    case '<=':
      if (!isNaN(fieldValue) && !isNaN(value)) {
        return Number(fieldValue) <= Number(value);
      }
      return fieldStr <= valueStr;
    default:
      return true;
  }
}

// 处理 dataview 查询
export function processDataviewQuery(query, sourceVaultPath) {
  function isDateString(value) {
    return value && typeof value === 'string' && !isNaN(Date.parse(value));
  }

  try {
    const parsed = parseDataviewQuery(query);
    let files = getAllMarkdownFiles(sourceVaultPath);
    
    if (parsed.from) {
      const fromPath = path.join(sourceVaultPath, parsed.from);
      files = files.filter(file => {
        const relativePath = path.relative(sourceVaultPath, file);
        return relativePath.startsWith(parsed.from);
      });
    }
    
    const filesWithMetadata = files
      .map(file => getFileMetadata(file, sourceVaultPath))
      .filter(metadata => metadata !== null);
    
    let filteredFiles = filesWithMetadata;
    if (parsed.where) {
      const whereCondition = parseWhereCondition(parsed.where);
      if (whereCondition) {
        filteredFiles = filesWithMetadata.filter(metadata => 
          evaluateWhereCondition(metadata, whereCondition)
        );
      }
    }
    
    if (parsed.sort) {
      filteredFiles.sort((a, b) => {
        const sortField = parsed.sort.replace('desc', '').replace('asc', '').trim();
        let aVal, bVal;
        
        if (sortField === 'file.name') {
          aVal = a.file.name;
          bVal = b.file.name;
        } else {
          aVal = a.frontmatter[sortField] || '';
          bVal = b.frontmatter[sortField] || '';
        }
        
        let comparison = 0;
        
        if (!isNaN(aVal) && !isNaN(bVal)) {
          comparison = Number(aVal) - Number(bVal);
        }
        else if (isDateString(aVal) && isDateString(bVal)) {
          comparison = new Date(aVal) - new Date(bVal);
        }
        else {
          const aStr = String(aVal);
          const bStr = String(bVal);
          comparison = aStr.localeCompare(bStr);
        }
        
        const isDesc = parsed.sort.includes('desc');
        return isDesc ? -comparison : comparison;
      });
    }
    
    const limitedFiles = parsed.limit ? filteredFiles.slice(0, parsed.limit) : filteredFiles;
    
    if (parsed.type === 'table') {
      let markdown = '';
      
      const headers = parsed.columns.map(col => {
        if (col.includes(' as ')) {
          return col.split(' as ')[1].trim();
        }
        if (col.includes('![]') && col.includes('cover')) {
          return '封面';
        }
        return col.replace(/"/g, '');
      });
      
      if (!parsed.withoutId) {
        headers.unshift('ID');
      }
      
      markdown += '| ' + headers.join(' | ') + ' |\n';
      markdown += '| ' + headers.map(() => '---').join(' | ') + ' |\n';
      
      limitedFiles.forEach((metadata, index) => {
        const row = parsed.columns.map(col => {
          return processExpression(col, metadata);
        });
        
        if (!parsed.withoutId) {
          row.unshift((index + 1).toString());
        }
        
        markdown += '| ' + row.join(' | ') + ' |\n';
      });
      
      return markdown;
    } else {
      if (parsed.columns.length > 0) {
        return limitedFiles.map(metadata => {
          const content = parsed.columns.map(col => processExpression(col, metadata)).join(' ');
          return `- ${content}`;
        }).join('\n');
      } else {
        return limitedFiles.map(metadata => `- ${metadata.file.link}`).join('\n');
      }
    }
    
  } catch (error) {
    console.error('解析 dataview 查询时出错:', error);
    return `<!-- 解析查询时出错: ${error.message} -->`;
  }
}

// 处理文件中的 dataview 查询
export function processFileDataview(content, sourceVaultPath) {
  const dvRegex = /```dataview(?!js)(.+?)```/gs;
  let matches;
  const dvReplacements = [];
  
  while ((matches = dvRegex.exec(content)) !== null) {
    const [fullMatch, query] = matches;
    dvReplacements.push({ fullMatch, query });
  }

  let processedContent = content;
  for (const replacement of dvReplacements) {
    try {
      const rendered = processDataviewQuery(replacement.query, sourceVaultPath);
      processedContent = processedContent.replace(replacement.fullMatch, rendered);
    } catch (error) {
      console.error(`处理查询时出错:`, error.message);
      processedContent = processedContent.replace(
        replacement.fullMatch,
        `${replacement.fullMatch}\n<!-- 错误: ${error.message} -->`
      );
    }
  }

  return processedContent;
}
