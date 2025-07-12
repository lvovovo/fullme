# 富米内部系统 - 阿里云部署配置指南

## 🚀 部署步骤

### 1. 快速配置（推荐）

使用自动配置脚本：

```bash
# 运行配置向导
npm run config
```

脚本会引导您：
- 选择域名或IP配置
- 自动生成.env文件
- 验证配置正确性

### 2. 手动配置

如果需要手动配置，创建 `.env` 文件：

```bash
# 创建环境配置文件
nano .env
```

添加以下内容（**重要：修改BASE_URL为您的实际域名**）：

```env
# 应用基本配置
NODE_ENV=production
PORT=3000
SESSION_SECRET=fumi-guest-service-secret-key-2024

# 重要：公网访问地址 - 请修改为您的实际域名
BASE_URL=https://your-domain.com

# 数据库配置
DB_TYPE=sqlite

# 微信公众号配置（如需要）
WECHAT_APP_ID=your_app_id_here
WECHAT_APP_SECRET=your_app_secret_here
WECHAT_TOKEN=fumi_wechat_token_2024
```

### 3. 域名配置示例

假设您的阿里云域名是 `fumi.example.com`，则配置：

```env
BASE_URL=https://fumi.example.com
```

或者使用IP地址（不推荐用于微信）：
```env
BASE_URL=http://123.456.789.123:3000
```

### 4. 微信公众号配置

部署后，在微信公众号后台设置：
- 服务器地址：`https://your-domain.com/wechat`
- Token：与环境变量中的 WECHAT_TOKEN 保持一致

### 5. 启动服务

```bash
# 安装依赖
npm install

# 初始化数据库
npm run init-db

# 启动服务
npm start
```

## ⚠️ 重要提醒

1. **必须设置正确的BASE_URL**，否则微信二维码无法扫描
2. 确保阿里云安全组开放3000端口
3. 建议使用HTTPS域名提高安全性
4. 首次部署后记得修改默认管理员密码

## 🔧 问题排查

如果二维码扫描失败：
1. 检查 `.env` 文件中的 `BASE_URL` 是否正确
2. 确认域名可以正常访问
3. 查看服务器日志：`pm2 logs` 或控制台输出 