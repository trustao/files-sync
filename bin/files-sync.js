#!/usr/bin/env node

const path = require('path');

// 设置工作目录为项目根目录
process.chdir(path.resolve(__dirname, '..'));

// 导入主入口文件
require('../src/index.js');
