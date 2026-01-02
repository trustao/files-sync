const Client = require('../core/Client');
const { getConfig } = require('../utils/config');
const readline = require('readline');
const path = require('path');

// 同步命令
async function syncCommand(url, options) {
  const config = getConfig();
  let destination = options.destination;
  const secret = options.secret || config.SECRET_KEY;
  const interval = options.interval || config.SYNC_INTERVAL;

  // 如果没有指定目标目录，提示用户输入
  if (!destination) {
    destination = await promptDestination();
  }
  
  // 将相对路径转换为绝对路径
  const absoluteDestination = path.resolve(destination);

  console.log(`正在同步 ${url} 到 ${absoluteDestination} ...`);
  console.log(`同步间隔：${interval}ms`);

  const client = new Client({
    url,
    destination: absoluteDestination,
    secret,
    interval
  });

  await client.start();
}

// 提示用户输入目标目录
function promptDestination() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise((resolve) => {
    rl.question('请输入目标目录：', (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

module.exports = syncCommand;
