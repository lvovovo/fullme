# MCP 工具快速设置指南

## ⚡ 3分钟快速设置

### 步骤1：安装 (1分钟)
```bash
cd e:\code\feedback_new\scripts
install-mcp-tools.bat
```

### 步骤2：配置Claude Code (1分钟)
1. 打开Claude Code设置 (`Ctrl + ,`)
2. 搜索 "MCP" 
3. 导入配置文件：`mcp-config\claude-code-settings.json`
4. 重启Claude Code

### 步骤3：测试 (1分钟)  
```bash
cd e:\code\feedback_new\scripts
node test-mcp-connections.js
```

## 🎯 立即可用的功能

安装完成后，您就可以使用以下MCP工具：

### 💾 数据库工具
```
请查询最近7天的反馈统计数据
```

### 💬 微信工具
```
请向用户发送反馈处理完成的通知消息
```

### 📁 文件处理工具
```
请批量优化上传目录中的反馈图片
```

### 📊 监控工具
```
请检查系统当前的运行状态和性能指标
```

## ❓ 如果遇到问题

1. **MCP工具找不到？**
   - 检查Claude Code是否重启
   - 验证配置文件路径

2. **连接失败？**
   - 重新运行 `install-mcp-tools.bat`
   - 检查Node.js版本 (需要v18+)

3. **需要详细文档？**
   - 查看 `MCP-TOOLS-README.md`

---

**🎉 设置完成后，您将拥有4个强大的MCP工具来增强Claude Code的功能！**