# CLAUDE.md

本文件为Claude Code (claude.ai/code) 在此代码库中工作提供指导。

## 开发命令

### 核心命令
```bash
# 启动应用程序（开发模式，自动重载）
npm run dev

# 启动应用程序（生产模式）
npm start

# 初始化数据库表和默认数据
npm run init-db

# 初始化微信权限系统
npm run init-wechat

# 初始化罗盘酒店管理系统数据表
npm run init-luopan

# 运行完整功能测试
npm test

# 从头开始完整安装
npm run setup

# 配置部署基础URL
npm run config

# 测试配置
npm run test-config
```


### 测试
```bash
npm test                      # 运行完整功能测试
node scripts/quick-validation.js  # 快速系统验证
```

## 项目结构

### 项目结构
- `config/` - 数据库、微信配置文件  
- `controllers/` - 业务逻辑处理器
- `models/` - 数据库模型（Feedback、Store、User、WechatPermission等）
- `routes/` - HTTP路由定义
- `services/` - 外部服务集成（微信API、罗盘API、AI服务）
- `views/` - EJS模板文件
- `public/` - 静态资源文件
- `sql/` - 数据库初始化脚本

## 架构概览

### 核心系统
这是一个基于Node.js和Express构建的酒店客服管理系统（MVP），专注于通过微信集成和二维码实现反馈收集功能。

### 关键组件

**应用程序结构：**
- `app.js` - 主Express应用程序，包含中间件、会话管理和路由配置
- `controllers/` - 业务逻辑处理器（管理员、客房服务、微信、财务、罗盘）
- `models/` - 使用自定义查询接口的数据库模型
- `services/` - 外部服务集成（微信API、AI服务、罗盘API、企业微信）
- `routes/` - HTTP路由定义和中间件
- `views/` - EJS模板文件，用于Web界面
- `config/` - 数据库、微信和外部服务的配置文件

**数据库层：**
- 通过`config/database.js`支持SQLite（默认）和MySQL
- 统一查询接口抽象数据库差异
- 模型使用自定义ORM模式和静态方法
- 启用外键约束确保数据完整性

**微信集成：**
- 用户权限的OAuth2网页授权流程
- 反馈更新的模板消息通知
- 房间特定反馈收集的二维码生成
- 基于权限的访问控制系统

**核心模块：**
- `Feedback` - 支持图片上传的客户反馈
- `Store/Room` - 多地点酒店管理
- `WechatPermission` - 微信用户授权和角色管理
- `User` - 管理员用户认证和会话
- `Company/Shareholder` - 带法人跟踪的财务实体管理
- `Transaction` - 财务交易处理
- `LuopanHotel` - 外部酒店管理系统集成
- `RevenueStats/RoomStats` - 酒店绩效分析和统计

### 数据流程
1. **二维码生成**：房间生成唯一的二维码链接到反馈表单
2. **微信授权**：用户通过微信OAuth进行权限认证
3. **反馈收集**：客户提交反馈并可选上传图片
4. **管理员通知**：微信模板消息通知管理员
5. **状态管理**：反馈状态从待处理→处理中→已解决

### 会话管理
- 基于文件的会话存储在`./sessions/`目录
- 24小时会话过期和自动清理
- 通过`res.locals`在所有模板中提供用户上下文

### 环境配置
数据库类型由`DB_TYPE`环境变量控制（sqlite/mysql）。微信功能需要正确配置`WECHAT_APP_ID`、`WECHAT_APP_SECRET`和管理员OpenID。

**额外环境变量：**
- `ENABLE_AI_FEATURES` - Claude API功能开关
- `SOB_CODE`、`SOB_PASSWORD`、`HOTELGROUP_ID` - 罗盘API认证
- `CLAUDE_API_KEY` - AI服务集成
- 企业微信自动通知的webhook URL

### 文件上传系统
- 图片存储在`public/uploads/feedback/`
- Multer中间件限制5MB和图片类型验证
- 自动目录创建和唯一文件名生成

### 安全特性
- bcrypt密码哈希
- Express会话安全cookie设置
- 文件上传类型和大小限制
- 通过参数化查询防止SQL注入


## 功能模块

### 反馈系统
- 二维码生成和房间反馈收集
- 微信OAuth授权和权限管理
- 图片上传和状态跟踪

### 财务管理
- 公司和股东管理
- 交易记录和Excel导入
- 财务仪表板

### 罗盘集成
- 酒店数据同步
- 收入统计和入住率分析
- API数据集成