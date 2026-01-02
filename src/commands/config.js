const { getConfig, updateConfig } = require('../utils/config');

// 配置命令
async function configCommand(options) {
  if (options.set) {
    // 设置配置项
    const [key, value] = options.set.split('=');
    if (!key || value === undefined) {
      console.error('错误：请使用格式 --set key=value');
      process.exit(1);
    }
    
    const newConfig = updateConfig({ [key]: value });
    console.log(`已设置 ${key}=${value}`);
  } else if (options.get) {
    // 获取配置项
    const config = getConfig();
    if (config[options.get] !== undefined) {
      console.log(`${options.get}=${config[options.get]}`);
    } else {
      console.error(`错误：配置项 ${options.get} 不存在`);
      process.exit(1);
    }
  } else if (options.list) {
    // 列出所有配置项
    const config = getConfig();
    console.log('当前配置：');
    Object.entries(config).forEach(([key, value]) => {
      console.log(`${key}=${value}`);
    });
  } else {
    // 显示帮助信息
    console.log('配置命令使用方法：');
    console.log('  files-sync config --set key=value  设置配置项');
    console.log('  files-sync config --get key        获取配置项');
    console.log('  files-sync config --list           列出所有配置项');
  }
}

module.exports = configCommand;
