# Claude Code 使用指南

## 🚀 快速开始

### 1. 环境变量配置

已为您设置好环境变量：

```bash
ANTHROPIC_AUTH_TOKEN=sk-Nj9PKU9CxXmtKk944yJLlzzyldkhVQg63weJXNAi01R2iWKD
ANTHROPIC_BASE_URL=https://anyrouter.top
```

### 2. 启动Claude Code

在当前PowerShell终端中运行：

```bash
claude
```

### 3. 初始设置步骤

当您首次运行`claude`命令时，会出现以下设置步骤：

1. **选择主题** - 选择您喜欢的界面主题，按Enter确认
2. **确认安全须知** - 阅读并按Enter确认
3. **Terminal配置** - 使用默认配置，按Enter确认
4. **信任工作目录** - 确认信任当前项目目录，按Enter确认

### 4. 开始使用

设置完成后，您就可以开始与Claude Code进行交互了！

## 🔧 功能特性

### 代码分析和编辑
- 文件分析和理解
- 代码重构建议
- Bug修复协助

### 命令行操作
- Bash命令执行
- Git操作协助
- 项目管理

### 智能协助
- 代码解释和文档生成
- 最佳实践建议
- 技术问题解答

## 📋 常用命令示例

### 分析项目结构
```
请分析这个项目的整体结构和架构
```

### 代码审查
```
请审查这个文件的代码质量和潜在问题
```

### 功能实现
```
帮我实现一个用户登录功能
```

### Bug修复
```
这个错误是什么原因，如何修复？
```

## ⚠️ 注意事项

1. **网络连接**: 确保能够访问 `https://anyrouter.top`
2. **API限制**: 注意API调用频率，避免过度使用
3. **数据安全**: 不要分享敏感信息或密钥
4. **项目备份**: 在进行重大更改前建议备份项目

## 🔄 如果遇到问题

### API连接问题
如果遇到连接问题，请检查：
- 网络连接是否正常
- 环境变量是否正确设置
- API密钥是否有效

### 重新设置环境变量
如果需要重新设置，在PowerShell中运行：
```powershell
$env:ANTHROPIC_AUTH_TOKEN = "sk-Nj9PKU9CxXmtKk944yJLlzzyldkhVQg63weJXNAi01R2iWKD"
$env:ANTHROPIC_BASE_URL = "https://anyrouter.top"
```

### 验证配置
检查环境变量是否正确：
```powershell
echo $env:ANTHROPIC_AUTH_TOKEN
echo $env:ANTHROPIC_BASE_URL
```

## 📞 技术支持

如果遇到技术问题：
1. 检查网络连接
2. 验证API密钥
3. 查看错误日志
4. 重启终端重试

## 🎯 最佳实践

1. **明确描述**: 清楚地描述您的需求和问题
2. **提供上下文**: 分享相关的代码片段和错误信息
3. **逐步操作**: 对于复杂任务，分步骤进行
4. **验证结果**: 在应用建议前先理解和验证

---

**现在您可以在当前PowerShell终端中运行 `claude` 命令开始使用了！** 🚀
