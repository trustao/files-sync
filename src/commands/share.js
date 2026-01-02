const Server = require('../core/Server');
const { getConfig } = require('../utils/config');
const path = require('path');

// 分享命令
async function shareCommand(relativePath, options) {
  const config = getConfig();
  const port = options.port || config.PORT;
  const secret = options.secret || config.SECRET_KEY;
  
  // 将相对路径转换为绝对路径
  const absolutePath = path.resolve(relativePath);

  console.log(`正在分享 ${absolutePath} ...`);
  console.log(`服务器端口：${port}`);
  console.log(`分享链接：files-sync sync http://${getLocalIp()}:${port} -s ${secret}`);

  const server = new Server({
    path: absolutePath,
    port,
    secret
  });

  await server.start();
}

// 获取本地IP地址
function getLocalIp() {
  const os = require('os');
  const interfaces = os.networkInterfaces();
  
  for (const iface of Object.values(interfaces)) {
    for (const alias of iface) {
      if (alias.family === 'IPv4' && !alias.internal) {
        return alias.address;
      }
    }
  }
  
  return '127.0.0.1';
}

module.exports = shareCommand;
