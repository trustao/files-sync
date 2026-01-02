const crypto = require('crypto');
const fs = require('fs');

// 计算文件哈希值（同步版本）
function calculateFileHash(filePath) {
  const hash = crypto.createHash('sha256');
  const content = fs.readFileSync(filePath);
  hash.update(content);
  return hash.digest('hex');
}

// 生成唯一ID
function generateId() {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

// 确保目录存在
function ensureDirectoryExists(directoryPath) {
  if (!fs.existsSync(directoryPath)) {
    fs.mkdirSync(directoryPath, { recursive: true });
  }
}

// 比较两个文件是否相同
function compareFiles(file1, file2) {
  return file1.size === file2.size && file1.mtime === file2.mtime && file1.hash === file2.hash;
}

module.exports = {
  calculateFileHash,
  generateId,
  ensureDirectoryExists,
  compareFiles
};
