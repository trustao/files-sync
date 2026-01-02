const SyncManager = require('../core/SyncManager');

// 停止命令
async function stopCommand(id) {
  const manager = SyncManager.getInstance();
  
  if (id) {
    // 停止指定ID的任务
    const success = manager.stopTask(id);
    if (success) {
      console.log(`已停止任务 ${id}`);
    } else {
      console.error(`错误：任务 ${id} 不存在`);
      process.exit(1);
    }
  } else {
    // 停止所有任务
    const count = manager.stopAllTasks();
    console.log(`已停止 ${count} 个任务`);
  }
}

module.exports = stopCommand;
