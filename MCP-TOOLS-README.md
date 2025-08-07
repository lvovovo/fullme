# 反馈系统 MCP 工具套件

本文档详细介绍如何安装、配置和使用反馈系统的MCP（Model Context Protocol）工具套件。

## 🎯 概述

MCP工具套件为Claude Code提供了强大的扩展功能，包括：

1. **数据库MCP工具** - 直接查询和分析SQLite数据库
2. **微信API MCP工具** - 自动化微信公众号操作
3. **文件处理MCP工具** - 批量处理图片、Excel等文件
4. **监控MCP工具** - 系统性能监控和日志分析

## 📁 文件结构

```
e:\code\feedback_new\
├── mcp-tools\                      # MCP工具目录
│   ├── database-mcp\              # 数据库工具
│   ├── wechat-api-mcp\            # 微信API工具
│   ├── file-processing-mcp\       # 文件处理工具
│   └── monitoring-mcp\            # 监控工具
├── mcp-config\                     # 配置文件
│   └── claude-code-settings.json  # Claude Code配置
├── scripts\                        # 脚本文件
│   ├── install-mcp-tools.bat      # 安装脚本
│   ├── start-mcp-servers.bat      # 启动脚本
│   └── test-mcp-connections.js    # 测试脚本
└── MCP-TOOLS-README.md            # 本文档
```

## 🚀 快速开始

### 第一步：安装MCP工具

运行安装脚本：
```bash
cd e:\code\feedback_new\scripts
install-mcp-tools.bat
```

这将自动安装所有MCP工具的依赖包。

### 第二步：配置Claude Code

1. **打开Claude Code设置**
   - 按 `Ctrl + ,` 或通过菜单打开设置
   
2. **找到MCP配置部分**
   - 搜索 "MCP" 或 "Model Context Protocol"
   
3. **导入配置文件**
   - 导入 `mcp-config\claude-code-settings.json` 文件
   - 或手动添加以下配置：

```json
{
  "mcpServers": {
    "feedback-database": {
      "command": "node",
      "args": ["./mcp-tools/database-mcp/server.js"],
      "cwd": "e:\\code\\feedback_new",
      "env": { "NODE_ENV": "production" }
    },
    "feedback-wechat-api": {
      "command": "node", 
      "args": ["./mcp-tools/wechat-api-mcp/server.js"],
      "cwd": "e:\\code\\feedback_new",
      "env": { "NODE_ENV": "production" }
    },
    "feedback-file-processing": {
      "command": "node",
      "args": ["./mcp-tools/file-processing-mcp/server.js"],
      "cwd": "e:\\code\\feedback_new",
      "env": { "NODE_ENV": "production" }
    },
    "feedback-monitoring": {
      "command": "node",
      "args": ["./mcp-tools/monitoring-mcp/server.js"],
      "cwd": "e:\\code\\feedback_new",
      "env": { "NODE_ENV": "production" }
    }
  }
}
```

4. **重启Claude Code**
   - 保存设置并重启Claude Code

### 第三步：测试连接

运行测试脚本验证安装：
```bash
cd e:\code\feedback_new\scripts
node test-mcp-connections.js
```

## 🛠️ 工具详细说明

### 1. 数据库MCP工具

**功能**：
- 执行SQL查询
- 获取反馈统计
- 分析门店绩效
- 查看表结构
- 管理微信权限

**可用命令**：
- `query_database` - 执行自定义SQL查询
- `get_feedback_stats` - 获取反馈统计信息
- `get_store_performance` - 获取门店绩效数据
- `get_table_structure` - 查看表结构
- `list_tables` - 列出所有数据库表
- `get_wechat_permissions` - 获取微信权限用户

**使用示例**：
```
请使用数据库工具查询最近7天的反馈统计
```

### 2. 微信API MCP工具

**功能**：
- 发送模板消息
- 获取用户信息
- 创建二维码
- 发送客服消息
- 反馈通知自动化

**可用命令**：
- `send_template_message` - 发送模板消息
- `get_user_info` - 获取用户信息
- `create_qr_code` - 创建二维码
- `send_custom_message` - 发送客服消息
- `get_access_token` - 获取访问令牌
- `send_feedback_notification` - 发送反馈通知

**使用示例**：
```
请使用微信工具向用户 openid123 发送反馈处理通知
```

### 3. 文件处理MCP工具

**功能**：
- 图片处理和优化
- Excel文件读写
- 文件压缩和解压
- 批量文件操作
- 反馈图片优化

**可用命令**：
- `process_image` - 处理单个图片
- `process_excel` - 处理Excel文件
- `create_zip` - 创建压缩文件
- `extract_zip` - 解压文件
- `batch_file_operation` - 批量文件操作
- `optimize_feedback_images` - 优化反馈图片
- `generate_report_excel` - 生成Excel报告

**使用示例**：
```
请使用文件处理工具优化上传目录中的所有反馈图片
```

### 4. 监控MCP工具

**功能**：
- 系统性能监控
- 进程管理
- 日志文件分析
- 应用健康检查
- 监控报告生成

**可用命令**：
- `get_system_info` - 获取系统信息
- `get_process_info` - 获取进程信息
- `analyze_log_file` - 分析日志文件
- `check_app_health` - 应用健康检查
- `get_performance_metrics` - 获取性能指标
- `monitor_feedback_system` - 监控反馈系统
- `generate_monitoring_report` - 生成监控报告

**使用示例**：
```
请使用监控工具检查反馈系统的整体健康状况
```

## 🔧 高级配置

### 自定义配置路径

如需修改配置路径，请编辑 `mcp-config/claude-code-settings.json` 文件中的 `cwd` 字段。

### 环境变量配置

每个MCP工具支持以下环境变量：
- `NODE_ENV` - 运行环境（development/production）
- `DEBUG` - 调试模式开关
- `LOG_LEVEL` - 日志级别

### 端口配置

MCP工具使用stdio通信，无需配置端口。

## 🐛 故障排除

### 常见问题

1. **MCP工具无法启动**
   - 检查Node.js版本（推荐v18+）
   - 运行 `install-mcp-tools.bat` 重新安装依赖

2. **Claude Code无法连接MCP服务器**
   - 检查配置文件路径是否正确
   - 重启Claude Code
   - 查看Claude Code错误日志

3. **数据库连接失败**
   - 确认数据库文件存在：`data/fumi.db`
   - 检查文件权限

4. **微信API调用失败**
   - 检查微信配置文件：`config/wechat.js`
   - 验证AppID和AppSecret

### 调试模式

启用调试模式：
1. 修改环境变量 `DEBUG=true`
2. 设置 `LOG_LEVEL=debug`
3. 查看详细日志输出

### 日志文件位置

- 数据库MCP：`mcp-tools/database-mcp/database.log`
- 微信API MCP：`mcp-tools/wechat-api-mcp/wechat.log`
- 文件处理MCP：`mcp-tools/file-processing-mcp/processing.log`
- 监控MCP：`mcp-tools/monitoring-mcp/monitoring.log`

## 📋 使用场景示例

### 场景1：数据分析
```
请使用数据库工具分析最近30天的反馈趋势，包括：
1. 每日反馈数量统计
2. 按状态分类的反馈分布
3. 各门店的反馈处理效率
```

### 场景2：批量图片优化
```
请使用文件处理工具：
1. 批量优化上传目录中的反馈图片
2. 将图片压缩到最大宽度1200px
3. 质量设置为85%
4. 生成处理报告
```

### 场景3：系统监控
```
请使用监控工具：
1. 检查系统整体健康状况
2. 分析最近的应用日志
3. 生成性能监控报告
4. 检查是否有异常情况
```

### 场景4：微信自动化
```
请使用微信工具：
1. 向所有管理员发送系统状态通知
2. 为新反馈生成专用二维码
3. 批量获取用户基本信息
```

## 🔄 更新和维护

### 更新MCP工具

1. 拉取最新代码
2. 重新运行 `install-mcp-tools.bat`
3. 重启Claude Code

### 备份配置

定期备份 `mcp-config/claude-code-settings.json` 文件。

### 性能优化

- 定期清理日志文件
- 优化数据库查询
- 监控系统资源使用

## 🆘 技术支持

如遇到问题，请：
1. 查看本文档的故障排除部分
2. 检查日志文件中的错误信息
3. 运行 `test-mcp-connections.js` 诊断问题
4. 在项目Issues中提交问题报告

---

**注意**：首次配置需要重启Claude Code才能生效。所有MCP工具都已经过测试，确保与您的反馈系统完全兼容。