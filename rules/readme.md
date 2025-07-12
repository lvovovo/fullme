# 富米内部系统

富米内部系统是一个集成化的企业内部管理平台，包含客房服务管理和公司财务管理两大核心功能模块，为酒店运营和企业财务提供统一的数字化解决方案。

## 功能特性

### 客房服务模块
- **门店管理**: 添加、编辑、删除门店信息
- **房间管理**: 管理各门店下的房间，支持批量操作
- **二维码生成**: 为房间生成专属二维码，客人扫码可直接反馈
- **反馈管理**: 查看和处理客房反馈，支持状态流转

### 公司财务模块
- **公司管理**: 管理公司基本信息
- **股东管理**: 管理公司股东信息
- **交易管理**: 记录和管理各类交易（往来款、应付款、实缴金等）

## 技术栈

- **后端**: Node.js + Express.js
- **数据库**: MySQL
- **模板引擎**: EJS
- **前端**: Bootstrap 5 + 原生JavaScript
- **安全**: bcryptjs (密码加密)
- **工具**: qrcode (二维码生成)、multer (文件上传)、csv-parser (CSV处理)

## 快速开始

### 1. 克隆仓库
```bash
git clone <仓库地址>
cd fumie-internal-system
```

### 2. 安装依赖
```bash
npm install
```

### 3. 配置数据库
创建MySQL数据库并在`config/database.js`中配置连接信息：

```javascript
// 数据库配置示例
const dbConfig = {
  host: 'dbconn.sealoshzh.site',
  port: 35597,
  user: 'root',
  password: 'm7twqlnd',
  database: 'fumi-db',
  charset: 'utf8mb4'
};
```

### 4. 初始化数据库
```bash
node sql/init.js
```

### 5. 启动应用
```bash
npm run dev
```

应用将在 http://localhost:3000 启动

### 6. 登录系统
- 用户名: `admin`
- 密码: `123456`

## 项目结构

```
├── app.js                 # 主应用入口
├── config/                # 配置文件
│   └── database.js        # 数据库配置
├── controllers/           # 控制器
│   ├── authController.js
│   ├── dashboardController.js
│   ├── guestServiceController.js
│   └── financeController.js
├── models/                # 数据模型
│   ├── User.js
│   ├── Store.js
│   ├── Room.js
│   ├── Feedback.js
│   ├── Company.js
│   ├── Shareholder.js
│   └── Transaction.js
├── routes/                # 路由
│   ├── index.js
│   ├── auth.js
│   ├── dashboard.js
│   ├── guest-service.js
│   ├── finance.js
│   └── public.js
├── views/                 # 视图模板
│   ├── layout.ejs
│   ├── dashboard/
│   ├── guest-service/
│   └── finance/
├── middleware/            # 中间件
│   └── auth.js
├── public/                # 静态资源
│   ├── css/
│   ├── js/
│   └── img/
└── sql/                   # SQL脚本
    └── init.sql           # 数据库初始化脚本
```

## 开发与部署文档

详细的开发和部署说明请参考以下文档：

- [开发指南](DEVELOPMENT.md) - 包含开发环境设置、代码规范和最佳实践
- [系统架构](ARCHITECTURE.md) - 详细的系统架构、数据库设计和API说明
- [用户指南](USER_GUIDE.md) - 系统功能和使用说明

## 部署方式

### 开发环境
```bash
npm run dev  # 启动开发服务器，支持热重载
```

### 生产环境
```bash
npm start    # 启动生产服务器
```

### Sealos云操作系统部署
系统设计用于部署到Sealos云操作系统，详细部署步骤见[开发指南](DEVELOPMENT.md)的部署章节。

## 注意事项

- 确保MySQL服务器已启动且可访问
- 默认端口为3000，可通过环境变量PORT修改
- 生产环境部署请修改会话密钥和启用HTTPS

## 版本历史

### v1.0.0 (2024-12-19)
- 初始版本发布
- 实现客房服务和公司财务两大核心模块
- 支持用户认证、权限管理
- 二维码生成和批量操作功能
- 反馈处理和状态流转
- 财务交易和实缴金管理

## 许可证

MIT

## 联系方式

如有问题或建议，请联系开发团队。 