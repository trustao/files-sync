const net = require('net');
const fs = require('fs');
const path = require('path');
const SyncManager = require('./SyncManager');
const { ensureDirectoryExists, compareFiles } = require('../utils/helpers');

class Client {
  constructor(options) {
    this.url = options.url;
    this.destination = options.destination;
    this.secret = options.secret;
    this.interval = options.interval;
    this.socket = null;
    this.taskId = null;
    this.syncTimer = null;
    this.currentFile = null;
    this.fileStream = null;
    this.buffer = '';

    // 解析URL
    const urlParts = new URL(this.url);
    this.host = urlParts.hostname;
    this.port = parseInt(urlParts.port) || 3000;
  }

  async start() {
    // 确保目标目录存在
    ensureDirectoryExists(this.destination);

    // 检查是否有已保存的任务
    const savedTasks = SyncManager.getInstance().getTasks();
    let existingTask = null;

    // 查找相同配置的任务
    for (const task of savedTasks) {
      if (task.type === 'sync' && task.destination === this.destination && task.url === this.url) {
        existingTask = task;
        break;
      }
    }

    if (existingTask) {
      // 恢复现有任务
      this.taskId = existingTask.id;
      console.log(`已恢复任务 ${this.taskId}`);
    } else {
      // 注册新任务到SyncManager
      this.taskId = SyncManager.getInstance().addTask({
        type: 'sync',
        status: 'connecting',
        path: this.destination,
        url: this.url,
        destination: this.destination,
        createdAt: Date.now()
      });
    }

    // 连接到服务器
    this.connect();

    // 启动定期同步
    this.startPeriodicSync();
  }

  connect() {
    // 创建TCP连接
    this.socket = net.createConnection(this.port, this.host, () => {
      console.log(`已连接到服务器 ${this.host}:${this.port}`);
      SyncManager.getInstance().updateTaskStatus(this.taskId, 'connected');
      
      // 发送认证信息
      this.authenticate();
    });

    // 处理服务器消息
    this.socket.on('data', (data) => {
      this.handleMessage(data);
    });

    // 处理连接断开
    this.socket.on('end', () => {
      console.log('与服务器的连接已断开');
      SyncManager.getInstance().updateTaskStatus(this.taskId, 'disconnected');
      this.reconnect();
    });

    // 处理错误
    this.socket.on('error', (err) => {
      console.error('连接错误：', err);
      SyncManager.getInstance().updateTaskStatus(this.taskId, 'error');
      this.reconnect();
    });
  }

  authenticate() {
    this.socket.write(JSON.stringify({
      type: 'AUTH',
      secret: this.secret
    }) + '\n');
  }

  handleMessage(data) {
    // 如果正在接收文件，直接处理文件内容
    if (this.currentFile && this.fileStream) {
      // 检查是否是Buffer类型
      if (Buffer.isBuffer(data)) {
        // 查找FILE_END消息
        const dataStr = data.toString();
        if (dataStr.includes('FILE_END')) {
          // 查找FILE_END消息的位置
          const endMessageStart = dataStr.indexOf('{"type":"FILE_END"');
          if (endMessageStart > -1) {
            // 写入文件内容部分
            this.fileStream.write(data.slice(0, endMessageStart));
            
            // 处理FILE_END消息
            const endMessage = dataStr.substring(endMessageStart);
            try {
              const parsed = JSON.parse(endMessage);
              this.handleParsedMessage(parsed);
            } catch (err) {
              console.error('解析FILE_END消息错误：', err);
            }
          } else {
            // 没有找到完整的FILE_END消息，写入全部数据
            this.fileStream.write(data);
          }
        } else {
          // 没有FILE_END消息，写入全部数据
          this.fileStream.write(data);
        }
      } else {
        // 字符串类型，检查是否包含FILE_END
        if (data.includes('FILE_END')) {
          const endMessageStart = data.indexOf('{"type":"FILE_END"');
          if (endMessageStart > -1) {
            // 写入文件内容部分
            this.fileStream.write(data.substring(0, endMessageStart));
            
            // 处理FILE_END消息
            const endMessage = data.substring(endMessageStart);
            try {
              const parsed = JSON.parse(endMessage);
              this.handleParsedMessage(parsed);
            } catch (err) {
              console.error('解析FILE_END消息错误：', err);
            }
          } else {
            // 没有找到完整的FILE_END消息，写入全部数据
            this.fileStream.write(data);
          }
        } else {
          // 没有FILE_END消息，写入全部数据
          this.fileStream.write(data);
        }
      }
      return;
    }

    // 不是文件接收模式，处理JSON消息
    // 转换数据为字符串
    const dataStr = data.toString();
    
    // 处理可能的分片消息
    this.buffer += dataStr;
    
    // 查找完整的JSON消息
    let newlineIndex;
    while ((newlineIndex = this.buffer.indexOf('\n')) > -1) {
      const message = this.buffer.substring(0, newlineIndex);
      this.buffer = this.buffer.substring(newlineIndex + 1);
      
      if (!message) continue;
      
      // 只处理以{开头的消息，确保是JSON
      if (message.trim().startsWith('{')) {
        try {
          const parsed = JSON.parse(message);
          this.handleParsedMessage(parsed);
        } catch (err) {
          // 如果解析失败，可能是文件内容混入，直接清空缓冲区
          console.error('解析JSON消息错误：', err);
          this.buffer = '';
        }
      } else {
        // 不是JSON消息，可能是文件内容，直接清空缓冲区
        console.warn('收到非JSON消息，可能是文件内容，清空缓冲区');
        this.buffer = '';
      }
    }
  }

  handleParsedMessage(message) {
    switch (message.type) {
      case 'AUTH_SUCCESS':
        console.log('认证成功');
        SyncManager.getInstance().updateTaskStatus(this.taskId, 'syncing');
        // 开始第一次同步
        this.startSync();
        break;
      case 'AUTH_FAILED':
        console.error('认证失败：', message.error);
        SyncManager.getInstance().updateTaskStatus(this.taskId, 'failed');
        this.socket.end();
        break;
      case 'FILE_LIST':
        this.handleFileList(message.files);
        break;
      case 'FILE_START':
        this.handleFileStart(message.file);
        break;
      case 'FILE_END':
        this.handleFileEnd(message);
        break;
      case 'FILE_CHANGED':
        this.handleFileChanged(message.file);
        break;
      case 'ERROR':
        console.error('服务器错误：', message.error);
        break;
      default:
        console.error('未知消息类型：', message.type);
    }
  }

  startSync() {
    // 请求文件列表
    this.socket.write(JSON.stringify({
      type: 'GET_FILE_LIST'
    }) + '\n');
  }

  async handleFileList(files) {
    console.log(`收到 ${files.length} 个文件列表`);
    
    // 更新任务进度
    SyncManager.getInstance().updateTaskProgress(this.taskId, {
      completed: 0,
      total: files.length
    });

    // 同步文件
    await this.syncFiles(files);
  }

  async syncFiles(files) {
    let completed = 0;

    for (const file of files) {
      const localFilePath = path.join(this.destination, file.path);
      
      // 检查本地文件是否存在且相同
      let needSync = true;
      if (fs.existsSync(localFilePath)) {
        const stats = fs.statSync(localFilePath);
        const localFile = {
          size: stats.size,
          mtime: stats.mtime.getTime()
        };
        
        if (compareFiles(localFile, file)) {
          needSync = false;
        }
      }

      if (needSync) {
        // 下载文件
        console.log(`开始下载文件：${file.path}`);
        await this.downloadFile(file.path);
        console.log(`完成下载文件：${file.path}`);
      } else {
        console.log(`文件已存在且相同，跳过：${file.path}`);
      }
      
      // 更新进度
      completed++;
      SyncManager.getInstance().updateTaskProgress(this.taskId, {
        completed,
        total: files.length
      });
    }

    // 更新任务状态为已完成
    SyncManager.getInstance().updateTaskStatus(this.taskId, 'completed');
    console.log('同步完成');
  }

  downloadFile(filePath) {
    return new Promise((resolve) => {
      // 保存回调函数
      this.currentDownloadResolve = resolve;
      
      // 发送下载请求
      this.socket.write(JSON.stringify({
        type: 'GET_FILE',
        filePath
      }) + '\n', () => {
        console.log(`已发送GET_FILE请求：${filePath}`);
      });
    });
  }

  handleFileStart(file) {
    const filePath = path.join(this.destination, file.path);
    
    // 确保目录存在
    ensureDirectoryExists(path.dirname(filePath));
    
    // 创建文件流
    this.currentFile = file;
    this.fileStream = fs.createWriteStream(filePath);
  }

  handleFileEnd(message) {
    if (this.fileStream) {
      this.fileStream.end();
      this.fileStream = null;
      this.currentFile = null;
      
      console.log(`已下载文件：${message.path}`);
      
      // 调用回调函数
      if (this.currentDownloadResolve) {
        this.currentDownloadResolve();
        this.currentDownloadResolve = null;
      }
    }
  }

  handleFileChanged(file) {
    console.log(`文件已变更：${file.path}`);
    // 立即同步变更的文件
    this.downloadFile(file.path);
  }

  startPeriodicSync() {
    this.syncTimer = setInterval(() => {
      console.log('执行定期同步...');
      this.startSync();
    }, this.interval);
  }

  reconnect() {
    // 尝试重新连接
    setTimeout(() => {
      console.log('尝试重新连接...');
      SyncManager.getInstance().updateTaskStatus(this.taskId, 'connecting');
      this.connect();
    }, 5000);
  }

  stop() {
    // 停止定期同步
    if (this.syncTimer) {
      clearInterval(this.syncTimer);
      this.syncTimer = null;
    }

    // 关闭连接
    if (this.socket) {
      this.socket.end();
      this.socket = null;
    }

    // 关闭文件流
    if (this.fileStream) {
      this.fileStream.end();
      this.fileStream = null;
      this.currentFile = null;
    }

    // 更新任务状态
    SyncManager.getInstance().updateTaskStatus(this.taskId, 'stopped');
  }
}

module.exports = Client;
