const SyncManager = require('../core/SyncManager');

// 状态命令
async function statusCommand() {
  const manager = SyncManager.getInstance();
  const tasks = manager.getTasks();

  if (tasks.length === 0) {
    console.log('没有正在运行的同步或分享任务');
    return;
  }

  console.log('当前任务状态：');
  console.log('====================================');
  
  tasks.forEach(task => {
    console.log(`ID: ${task.id}`);
    console.log(`类型: ${task.type}`);
    console.log(`状态: ${task.status}`);
    console.log(`路径: ${task.path}`);
    console.log(`创建时间: ${new Date(task.createdAt).toLocaleString()}`);
    if (task.progress) {
      console.log(`进度: ${task.progress.completed}/${task.progress.total} 文件`);
    }
    console.log('====================================');
  });
}

module.exports = statusCommand;
