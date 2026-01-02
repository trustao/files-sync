const chokidar = require('chokidar');
const EventEmitter = require('events');
const { parseIgnoreFile, shouldIgnore } = require('../utils/ignore');
const path = require('path');

class FileWatcher extends EventEmitter {
  constructor(path) {
    super();
    this.path = path;
    this.watcher = null;
  }

  start() {
    // 解析.filesyncignore文件
    const ignoreRules = parseIgnoreFile(this.path);
    
    // 创建文件监听器
    this.watcher = chokidar.watch(this.path, {
      ignored: (filePath) => {
        // 忽略隐藏文件
        if (/\/\./.test(filePath)) {
          return true;
        }
        // 检查是否匹配.filesyncignore规则
        const relativePath = path.relative(this.path, filePath);
        return shouldIgnore(relativePath, ignoreRules);
      },
      persistent: true,
      usePolling: false, // 使用原生文件系统事件
      ignoreInitial: true, // 忽略初始扫描
      followSymlinks: true,
      awaitWriteFinish: {
        stabilityThreshold: 100,
        pollInterval: 100
      } // 等待文件写入完成
    });

    // 监听文件变化事件
    this.watcher.on('all', (event, filePath) => {
      this.emit('change', filePath);
    });

    // 监听错误事件
    this.watcher.on('error', (error) => {
      console.error('文件监听错误：', error);
      this.emit('error', error);
    });

    console.log(`正在监听 ${this.path} 的文件变化...`);
  }

  stop() {
    if (this.watcher) {
      this.watcher.close();
      this.watcher = null;
      console.log(`已停止监听 ${this.path}`);
    }
  }
}

module.exports = FileWatcher;
