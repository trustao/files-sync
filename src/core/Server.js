const net = require('net');
const fs = require('fs');
const path = require('path');
const FileWatcher = require('./FileWatcher');
const SyncManager = require('./SyncManager');
const { calculateFileHash } = require('../utils/helpers');
const { parseIgnoreFile, shouldIgnore } = require('../utils/ignore');

class Server {
  constructor(options) {
    this.path = options.path;
    this.port = options.port;
    this.secret = options.secret;
    this.server = null;
    this.clients = new Set();
    this.watcher = null;
    this.taskId = null;
  }

  async start() {
    // 创建TCP服务器
    this.server = net.createServer((socket) => {
      this.handleConnection(socket);
    });

    // 启动服务器
    this.server.listen(this.port, () => {
      console.log(`服务器已启动，监听端口 ${this.port}`);
    });

    // 检查是否有已保存的任务
    const savedTasks = SyncManager.getInstance().getTasks();
    let existingTask = null;

    // 查找相同配置的任务
    for (const task of savedTasks) {
      if (task.type === 'share' && task.path === this.path && task.port === this.port) {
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
        type: 'share',
        status: 'running',
        path: this.path,
        port: this.port,
        createdAt: Date.now()
      });
    }

    // 启动文件监听
    this.startFileWatcher();

    // 处理服务器关闭
    this.server.on('close', () => {
      console.log('服务器已关闭');
      this.cleanup();
    });

    // 处理错误
    this.server.on('error', (err) => {
      console.error('服务器错误：', err);
      this.cleanup();
    });
  }

  handleConnection(socket) {
    console.log('新客户端连接：', socket.remoteAddress);
    this.clients.add(socket);

    // 处理客户端消息
    socket.on('data', (data) => {
      this.handleMessage(socket, data);
    });

    // 处理客户端断开连接
    socket.on('end', () => {
      console.log('客户端断开连接：', socket.remoteAddress);
      this.clients.delete(socket);
    });

    // 处理错误
    socket.on('error', (err) => {
      console.error('客户端错误：', err);
      this.clients.delete(socket);
    });
  }

  handleMessage(socket, data) {
    try {
      // 处理可能的分片消息
      if (!socket.buffer) {
        socket.buffer = '';
      }
      socket.buffer += data.toString();
      const messages = socket.buffer.split('\n');
      socket.buffer = messages.pop();

      for (const messageStr of messages) {
        if (!messageStr) continue;
        
        const message = JSON.parse(messageStr);
        
        switch (message.type) {
          case 'AUTH':
            this.handleAuth(socket, message);
            break;
          case 'GET_FILE_LIST':
            this.handleGetFileList(socket, message);
            break;
          case 'GET_FILE':
            this.handleGetFile(socket, message);
            break;
          default:
            console.error('未知消息类型：', message.type);
        }
      }
    } catch (err) {
      console.error('处理消息错误：', err);
      socket.write(JSON.stringify({
        type: 'ERROR',
        error: '无效的消息格式'
      }) + '\n');
    }
  }

  handleAuth(socket, message) {
    if (message.secret === this.secret) {
      socket.write(JSON.stringify({
        type: 'AUTH_SUCCESS'
      }) + '\n');
      socket.authenticated = true;
    } else {
      socket.write(JSON.stringify({
        type: 'AUTH_FAILED',
        error: '认证失败'
      }) + '\n');
      socket.end();
    }
  }

  handleGetFileList(socket, message) {
    if (!socket.authenticated) {
      socket.write(JSON.stringify({
        type: 'ERROR',
        error: '未认证'
      }) + '\n');
      return;
    }

    const fileList = this.getFileList(this.path);
    socket.write(JSON.stringify({
      type: 'FILE_LIST',
      files: fileList
    }) + '\n');
  }

  handleGetFile(socket, message) {
    if (!socket.authenticated) {
      socket.write(JSON.stringify({
        type: 'ERROR',
        error: '未认证'
      }) + '\n');
      return;
    }

    const filePath = path.join(this.path, message.filePath);
    this.sendFile(socket, filePath, message.filePath);
  }

  getFileList(rootPath) {
    const fileList = [];
    // 解析.filesyncignore文件
    const ignoreRules = parseIgnoreFile(rootPath);
    
    function traverse(dir, relativePath = '') {
      const files = fs.readdirSync(dir);
      
      for (const file of files) {
        const filePath = path.join(dir, file);
        const stats = fs.statSync(filePath);
        const relPath = path.join(relativePath, file);
        
        // 检查是否应该忽略该文件或目录
        if (shouldIgnore(relPath, ignoreRules)) {
          continue;
        }
        
        if (stats.isDirectory()) {
          traverse(filePath, relPath);
        } else {
          fileList.push({
            path: relPath,
            size: stats.size,
            mtime: stats.mtime.getTime(),
            hash: calculateFileHash(filePath)
          });
        }
      }
    }
    
    traverse(rootPath);
    return fileList;
  }

  sendFile(socket, filePath, relativePath) {
    const stats = fs.statSync(filePath);
    
    // 发送文件头
    socket.write(JSON.stringify({
      type: 'FILE_START',
      file: {
        path: relativePath,
        size: stats.size
      }
    }) + '\n', () => {
      // 在FILE_START消息发送完成后，再发送文件内容
      // 创建可读流，发送文件内容
      const stream = fs.createReadStream(filePath);
      
      stream.on('data', (chunk) => {
        socket.write(chunk);
      });

      stream.on('end', () => {
        // 发送文件结束标记
        socket.write('\n', () => {
          // 在文件内容发送完成后，再发送FILE_END消息
          socket.write(JSON.stringify({
            type: 'FILE_END',
            path: relativePath
          }) + '\n');
        });
      });

      stream.on('error', (err) => {
        console.error('发送文件错误：', err);
        socket.write(JSON.stringify({
          type: 'ERROR',
          error: '发送文件失败'
        }) + '\n');
      });
    });
  }

  startFileWatcher() {
    this.watcher = new FileWatcher(this.path);
    
    this.watcher.on('change', (filePath) => {
      // 推送文件变更通知给所有客户端
      const relativePath = path.relative(this.path, filePath);
      this.broadcastFileChange(relativePath);
    });

    this.watcher.start();
  }

  broadcastFileChange(filePath) {
    const stats = fs.statSync(path.join(this.path, filePath));
    const message = JSON.stringify({
      type: 'FILE_CHANGED',
      file: {
        path: filePath,
        size: stats.size,
        mtime: stats.mtime.getTime(),
        hash: calculateFileHash(path.join(this.path, filePath))
      }
    }) + '\n';

    for (const client of this.clients) {
      if (client.authenticated) {
        client.write(message);
      }
    }
  }

  cleanup() {
    // 关闭文件监听
    if (this.watcher) {
      this.watcher.stop();
      this.watcher = null;
    }

    // 关闭所有客户端连接
    for (const client of this.clients) {
      client.end();
    }
    this.clients.clear();

    // 移除任务
    if (this.taskId) {
      SyncManager.getInstance().removeTask(this.taskId);
      this.taskId = null;
    }
  }

  stop() {
    if (this.server) {
      this.server.close();
      this.server = null;
    }
    this.cleanup();
  }
}

module.exports = Server;
