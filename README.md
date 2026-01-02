# Files Sync

一个基于Node.js的局域网文件同步工具，支持命令行操作，主从节点模式，单向同步。

## 功能特性

- ✅ 通过命令行分享任意目录或文件
- ✅ 生成分享命令，方便其他机器使用
- ✅ 支持实时同步，当分享端文件改变时自动同步
- ✅ 支持定期同步，可配置同步间隔
- ✅ 支持查看当前同步或分享的状态
- ✅ 支持中断同步
- ✅ 支持配置管理
- ✅ 服务重启后自动恢复任务
- ✅ 支持类似.gitignore的.filesyncignore文件
- ✅ 改进的错误处理机制
- ✅ 支持大文件传输
- ✅ 首次使用自动生成安全秘钥
- ✅ 仅支持局域网使用
- ✅ 无需UI界面，通过命令行操作

## 安装

```bash
# 安装依赖
npm install

# 全局安装（可选）
npm install -g .
```

## 使用方法

### 1. 分享文件或目录

```bash
# 分享当前目录
files-sync share .

# 分享指定目录，使用自定义端口
files-sync share /path/to/directory -p 3001

# 分享指定文件
files-sync share /path/to/file.txt
```

分享成功后，会生成一段命令，其他机器可以执行该命令来同步文件。

### 2. 同步文件

```bash
# 同步文件，会提示输入目标目录
files-sync sync http://192.168.1.100:3000 -s your-secret-key

# 指定目标目录
files-sync sync http://192.168.1.100:3000 -d /path/to/destination -s your-secret-key

# 设置同步间隔为60秒
files-sync sync http://192.168.1.100:3000 -i 60000 -s your-secret-key
```

### 3. 查看状态

```bash
# 查看当前同步或分享的状态
files-sync status
```

### 4. 中断同步

```bash
# 中断指定ID的同步或分享
files-sync stop <task-id>

# 中断所有同步或分享
files-sync stop
```

### 5. 配置工具

```bash
# 列出所有配置项
files-sync config --list

# 获取指定配置项
files-sync config --get PORT

# 设置配置项
files-sync config --set PORT=3001
```

### 6. 使用.filesyncignore文件

在分享目录下创建`.filesyncignore`文件，可以忽略特定文件或目录，语法与.gitignore类似：

```
# 忽略所有.txt文件
*.txt

# 忽略subdir目录
subdir/

# 忽略特定文件
large-file.txt

# 忽略隐藏文件
.*
```

当分享端存在`.filesyncignore`文件时，同步端只会同步未被忽略的文件和目录。

## 配置项

| 配置项 | 描述 | 默认值 |
|-------|------|-------|
| PORT | 服务器端口 | 3000 |
| SYNC_INTERVAL | 默认同步间隔（毫秒） | 30000 |
| SECRET_KEY | 认证密钥 | default-secret-key |
| LOG_LEVEL | 日志级别 | info |
| REAL_TIME_SYNC | 是否开启实时同步 | true |
| MAX_CONCURRENT_TRANSFERS | 并发传输数 | 5 |

## 安全考虑

### 内置安全措施

1. **IP白名单限制**
   - 仅允许本地网络访问（127.0.0.1, 10.x.x.x, 172.16.x.x-172.31.x.x, 192.168.x.x）
   - 自动拒绝外部网络连接

2. **连接限制**
   - 最大同时连接数：10
   - 连接频率限制：1秒/次

3. **认证保护**
   - 认证失败3次后IP锁定30秒
   - 强认证密钥要求

4. **访问控制**
   - 仅监听本地网络接口
   - 详细的访问日志记录

### 使用建议

- 仅在局域网内使用，不建议在公网暴露
- 使用复杂的认证密钥，定期更换
- 监控访问日志，及时发现异常连接
- 只共享必要的文件，避免共享敏感数据
- 定期更新工具，获取最新安全补丁

## 技术栈

- Node.js
- TCP 协议
- Chokidar（文件监听）
- Commander（命令行界面）
- Dotenv（配置管理）

## 注意事项

1. 确保防火墙允许工具使用的端口
2. 大文件传输可能会占用较多网络带宽
3. 实时同步可能会增加系统资源消耗
4. 仅支持单向同步，从分享端到同步端

## 许可证

ISC
