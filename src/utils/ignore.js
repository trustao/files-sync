const fs = require('fs');
const path = require('path');

// 简单的glob匹配实现
function globMatch(filePath, pattern) {
  // 转换为正则表达式
  let regex = pattern
    .replace(/\./g, '\\.')
    .replace(/\*/g, '.*')
    .replace(/\?/g, '.')
    .replace(/\[([^\]]+)\]/g, '([$1])')
    .replace(/\{([^}]+)\}/g, '($1)')
    .replace(/\//g, '\\/');

  // 处理目录匹配
  if (pattern.endsWith('/')) {
    regex += '.*';
  }

  regex = `^${regex}$`;
  return new RegExp(regex).test(filePath);
}

// 解析.filesyncignore文件
function parseIgnoreFile(rootPath) {
  const ignorePath = path.join(rootPath, '.filesyncignore');
  let ignoreRules = [];

  try {
    if (fs.existsSync(ignorePath)) {
      const content = fs.readFileSync(ignorePath, 'utf8');
      ignoreRules = content
        .split('\n')
        .map(line => line.trim())
        .filter(line => line && !line.startsWith('#')); // 忽略空行和注释
    }
  } catch (error) {
    console.error('读取.filesyncignore文件失败：', error);
  }

  return ignoreRules;
}

// 检查文件是否应该被忽略
function shouldIgnore(filePath, ignoreRules) {
  // 如果没有忽略规则，不忽略任何文件
  if (!ignoreRules || ignoreRules.length === 0) {
    return false;
  }

  // 检查是否匹配任何忽略规则
  return ignoreRules.some(rule => {
    // 处理目录匹配
    if (rule.endsWith('/')) {
      // 如果规则以/结尾，只匹配目录
      return globMatch(filePath, rule) || globMatch(filePath, `${rule}**`);
    } else {
      // 否则匹配文件和目录
      return globMatch(filePath, rule);
    }
  });
}

module.exports = {
  parseIgnoreFile,
  shouldIgnore
};
