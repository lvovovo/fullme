# 富米内部系统 - 开发指南

## 开发环境设置

### 系统要求
- Node.js v14+
- MySQL 5.7+
- Git

### 安装依赖
```bash
npm install
```

### 环境变量配置
项目使用以下环境变量，可在开发环境中设置：
- `PORT` - 应用端口（默认3000）
- `NODE_ENV` - 环境类型（development/production）

## 开发流程

### 分支管理
- `main` - 主分支，保持稳定可发布状态
- `dev` - 开发分支，新功能集成测试
- `feature/*` - 功能分支，用于开发新功能

### 代码提交规范
提交信息格式：`[模块]: 具体改动`

例如：
- `[客房服务]: 添加门店管理功能`
- `[财务模块]: 修复交易记录计算问题`
- `[全局]: 优化页面加载性能`

### 开发模式启动
```bash
npm run dev
```

## 项目结构

```
├── app.js                 # 主应用入口
├── config/                # 配置文件
│   └── database.js        # 数据库配置
├── controllers/           # 控制器
├── models/                # 数据模型
├── routes/                # 路由定义
├── middleware/            # 中间件
├── views/                 # 视图模板
├── public/                # 静态资源
└── sql/                   # SQL脚本
```

## 核心模块开发指南

### 客房服务模块
该模块处理门店、房间和客户反馈管理。

**主要文件**:
- `controllers/guestServiceController.js`
- `models/Store.js`, `models/Room.js`, `models/Feedback.js`
- `routes/guest-service.js`
- `views/guest-service/*`

**开发重点**:
- 保持门店与房间的层级关系
- 优化二维码生成功能
- 确保反馈处理流程完整

### 财务管理模块
该模块处理公司信息、股东和交易记录。

**主要文件**:
- `controllers/financeController.js`
- `models/Company.js`, `models/Shareholder.js`, `models/Transaction.js`
- `routes/finance.js`
- `views/finance/*`

**开发重点**:
- 确保交易类型逻辑准确
- 股东持股比例计算准确
- 批量导入功能的数据验证

## 性能优化指南

### 数据库优化
- 使用连接池管理数据库连接
- 关键字段添加索引
- 复杂查询使用JOIN优化

### 前端优化
- 关键CSS内联
- 静态资源压缩和缓存
- 延迟加载非关键资源

## 测试指南

### 单元测试
使用Jest进行模型和控制器测试

### 集成测试
测试完整的功能流程，如反馈提交和处理

### 性能测试
使用ApacheBench或JMeter测试系统在负载下的表现

## 部署指南

### Sealos云操作系统部署步骤
1. 构建Docker镜像
2. 上传到Sealos容器仓库
3. 创建部署配置
4. 设置环境变量和数据库连接

### 数据库迁移
1. 导出本地开发数据库
2. 导入到生产数据库
3. 验证数据完整性

## 常见问题

### 数据库连接问题
检查连接参数和网络设置，确保MySQL服务器可访问

### 二维码生成问题
确保QRCode库正确安装，检查数据格式

### 性能优化
参考性能优化指南，检查数据库查询和前端资源加载 