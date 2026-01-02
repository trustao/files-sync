const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// 配置文件路径
const CONFIG_FILE = path.resolve(process.cwd(), '.env');

// 生成随机秘钥
function generateSecretKey() {
  const crypto = require('crypto');
  return crypto.randomBytes(32).toString('hex');
}

// 加载配置
function loadConfig() {
  // 检查.env文件是否存在
  const envExists = fs.existsSync(CONFIG_FILE);
  
  // 加载.env文件
  dotenv.config();

  // 默认配置
  const defaultConfig = {
    PORT: 3000,
    SYNC_INTERVAL: 30000,
    SECRET_KEY: 'default-secret-key',
    LOG_LEVEL: 'info',
    REAL_TIME_SYNC: true,
    MAX_CONCURRENT_TRANSFERS: 5
  };

  // 合并配置
  const config = {
    ...defaultConfig,
    ...process.env
  };

  // 转换类型
  config.PORT = parseInt(config.PORT);
  config.SYNC_INTERVAL = parseInt(config.SYNC_INTERVAL);
  config.REAL_TIME_SYNC = config.REAL_TIME_SYNC === 'true';
  config.MAX_CONCURRENT_TRANSFERS = parseInt(config.MAX_CONCURRENT_TRANSFERS);

  // 如果没有指定秘钥或使用默认秘钥，生成一个随机秘钥
  if (!envExists || config.SECRET_KEY === 'default-secret-key') {
    config.SECRET_KEY = generateSecretKey();
    // 保存生成的秘钥到.env文件
    saveConfig(config);
    console.log(`已生成随机秘钥并保存到.env文件: ${config.SECRET_KEY}`);
  }

  return config;
}

// 保存配置
function saveConfig(config) {
  // 只保存项目相关的配置项，不保存系统环境变量
  const projectConfigKeys = [
    'PORT',
    'SYNC_INTERVAL',
    'SECRET_KEY',
    'LOG_LEVEL',
    'REAL_TIME_SYNC',
    'MAX_CONCURRENT_TRANSFERS'
  ];
  
  let content = '';
  
  projectConfigKeys.forEach(key => {
    if (config[key] !== undefined) {
      content += `${key}=${config[key]}\n`;
    }
  });

  fs.writeFileSync(CONFIG_FILE, content);
}

// 获取配置
function getConfig() {
  return loadConfig();
}

// 更新配置
function updateConfig(updates) {
  const currentConfig = loadConfig();
  const newConfig = {
    ...currentConfig,
    ...updates
  };
  
  saveConfig(newConfig);
  return newConfig;
}

module.exports = {
  loadConfig,
  saveConfig,
  getConfig,
  updateConfig
};
