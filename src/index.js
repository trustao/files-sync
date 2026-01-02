const { program } = require('commander');
const pkg = require('../package.json');

// 导入命令
const shareCommand = require('./commands/share');
const syncCommand = require('./commands/sync');
const statusCommand = require('./commands/status');
const stopCommand = require('./commands/stop');
const configCommand = require('./commands/config');

// 设置版本和描述
program
  .version(pkg.version)
  .description(pkg.description);

// 定义分享命令
program
  .command('share <path>')
  .description('分享文件或目录')
  .option('-p, --port <port>', '服务器端口', parseInt)
  .option('-s, --secret <secret>', '认证密钥')
  .action(shareCommand);

// 定义同步命令
program
  .command('sync <url>')
  .description('同步文件')
  .option('-d, --destination <destination>', '目标目录')
  .option('-s, --secret <secret>', '认证密钥')
  .option('-i, --interval <interval>', '同步间隔（毫秒）', parseInt)
  .action(syncCommand);

// 定义状态命令
program
  .command('status')
  .description('查看当前同步或分享的状态')
  .action(statusCommand);

// 定义停止命令
program
  .command('stop [id]')
  .description('中断同步或分享')
  .action(stopCommand);

// 定义配置命令
program
  .command('config')
  .description('配置工具')
  .option('-s, --set <key=value>', '设置配置项')
  .option('-g, --get <key>', '获取配置项')
  .option('-l, --list', '列出所有配置项')
  .action(configCommand);

// 解析命令行参数
program.parse(process.argv);

// 如果没有指定命令，显示帮助信息
if (!program.args.length) {
  program.help();
}
