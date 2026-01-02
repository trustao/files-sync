const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// 配置文件路径
const CONFIG_FILE = path.resolve(process.cwd(), '.env');

// 加载配置
function loadConfig() {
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

  return config;
}

// 保存配置
function saveConfig(config) {
  let content = '';
  
  Object.entries(config).forEach(([key, value]) => {
    content += `${key}=${value}\n`;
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
