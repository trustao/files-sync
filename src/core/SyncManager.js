const { generateId } = require('../utils/helpers');
const fs = require('fs');
const path = require('path');

// 任务状态文件路径
const TASKS_FILE = path.join(process.cwd(), '.tasks.json');

class SyncManager {
  constructor() {
    this.tasks = new Map();
    // 从文件中恢复任务状态
    this.loadTasks();
  }

  // 单例模式
  static getInstance() {
    if (!SyncManager.instance) {
      SyncManager.instance = new SyncManager();
    }
    return SyncManager.instance;
  }

  // 保存任务状态到文件
  saveTasks() {
    const tasksArray = Array.from(this.tasks.values());
    fs.writeFileSync(TASKS_FILE, JSON.stringify(tasksArray, null, 2));
  }

  // 从文件中加载任务状态
  loadTasks() {
    try {
      if (fs.existsSync(TASKS_FILE)) {
        const tasksArray = JSON.parse(fs.readFileSync(TASKS_FILE, 'utf8'));
        tasksArray.forEach(task => {
          this.tasks.set(task.id, task);
        });
        console.log(`已从文件中恢复 ${tasksArray.length} 个任务`);
      }
    } catch (error) {
      console.error('加载任务状态失败：', error);
    }
  }

  // 添加任务
  addTask(task) {
    const id = generateId();
    this.tasks.set(id, {
      id,
      ...task
    });
    // 保存任务状态到文件
    this.saveTasks();
    return id;
  }

  // 获取所有任务
  getTasks() {
    return Array.from(this.tasks.values());
  }

  // 获取单个任务
  getTask(id) {
    return this.tasks.get(id);
  }

  // 更新任务状态
  updateTaskStatus(id, status) {
    const task = this.tasks.get(id);
    if (task) {
      task.status = status;
      this.tasks.set(id, task);
      // 保存任务状态到文件
      this.saveTasks();
      return true;
    }
    return false;
  }

  // 更新任务进度
  updateTaskProgress(id, progress) {
    const task = this.tasks.get(id);
    if (task) {
      task.progress = progress;
      this.tasks.set(id, task);
      // 保存任务状态到文件
      this.saveTasks();
      return true;
    }
    return false;
  }

  // 停止指定任务
  stopTask(id) {
    const task = this.tasks.get(id);
    if (task) {
      this.tasks.delete(id);
      // 保存任务状态到文件
      this.saveTasks();
      return true;
    }
    return false;
  }

  // 移除任务
  removeTask(id) {
    const result = this.stopTask(id);
    // 保存任务状态到文件
    this.saveTasks();
    return result;
  }

  // 停止所有任务
  stopAllTasks() {
    const count = this.tasks.size;
    this.tasks.clear();
    // 保存任务状态到文件
    this.saveTasks();
    return count;
  }
}

module.exports = SyncManager;
