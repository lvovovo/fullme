# 富米内部系统 - 客房服务MVP

这是一个酒店客房服务管理系统的最小可行产品(MVP)，专注于客房反馈管理功能。

## 🚀 功能特性

### 核心功能
- **用户认证系统** - 安全的登录/注销机制
- **门店管理** - 添加、编辑、删除酒店门店
- **房间管理** - 管理各门店的房间信息
- **二维码生成** - 为每个房间生成独特的反馈二维码
- **客房反馈** - 客人通过扫码提交反馈（支持图片上传）
- **反馈管理** - 查看、处理客人反馈
- **统计仪表板** - 显示系统概览和统计数据

### 系统特点
- 🎨 现代化UI设计，响应式布局
- 📱 移动端友好的反馈页面
- 📊 实时数据统计
- 🔒 安全的会话管理
- 📸 图片上传支持
- 🏪 多门店支持

## 🛠 技术栈

### 后端
- **Node.js** - 运行时环境
- **Express.js** - Web框架
- **SQLite** - 本地数据库（轻量级）
- **bcryptjs** - 密码加密
- **multer** - 文件上传处理
- **qrcode** - 二维码生成

### 前端
- **EJS** - 模板引擎
- **Bootstrap 5** - UI框架
- **Font Awesome** - 图标库
- **SweetAlert2** - 弹窗组件
- **jQuery** - JavaScript库

## 📦 安装和运行

### 环境要求
- Node.js >= 14.0.0
- npm >= 6.0.0

### 安装步骤

1. **克隆项目**
   ```bash
   git clone <repository-url>
   cd feedback_new
   ```

2. **安装依赖**
   ```bash
   npm install
   ```

3. **初始化数据库**
   ```bash
   npm run init-db
   ```

4. **启动应用**
   ```bash
   npm start
   ```

5. **访问系统**
   - 打开浏览器访问: http://localhost:3000
   - 默认管理员账户:
     - 用户名: `admin`
     - 密码: `123456`

## 📁 项目结构

```
feedback_new/
├── config/              # 配置文件
│   └── database.js     # 数据库配置
├── controllers/         # 控制器
│   ├── authController.js
│   ├── dashboardController.js
│   └── guestServiceController.js
├── middleware/          # 中间件
│   └── auth.js
├── models/             # 数据模型
│   ├── User.js
│   ├── Store.js
│   ├── Room.js
│   └── Feedback.js
├── routes/             # 路由定义
│   ├── index.js
│   ├── auth.js
│   ├── dashboard.js
│   ├── guest-service.js
│   └── public.js
├── views/              # 视图模板
│   ├── partials/       # 公共模板片段
│   ├── guest-service/  # 客房服务页面
│   ├── public/         # 公共访问页面
│   ├── login.ejs
│   ├── dashboard.ejs
│   └── error.ejs
├── public/             # 静态资源
│   ├── css/
│   ├── js/
│   ├── images/
│   └── uploads/        # 上传文件存储
├── sql/                # SQL脚本
│   └── init-sqlite.js  # 数据库初始化
├── data/               # 数据文件
│   └── fumi.db         # SQLite数据库文件
├── rules/              # 项目规范文档
├── app.js              # 应用入口文件
├── package.json        # 项目配置
└── README.md          # 项目说明
```

## 🔧 配置说明

### 环境变量
```bash
# 服务器配置
PORT=3000
NODE_ENV=development

# 数据库配置
DB_TYPE=sqlite  # 或 mysql
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=password
DB_NAME=fumi-db

# 会话密钥
SESSION_SECRET=your-secret-key
```

### 数据库选择
系统支持两种数据库类型：
- **SQLite** (默认) - 适合开发和小规模部署
- **MySQL** - 适合生产环境

通过设置 `DB_TYPE` 环境变量来切换数据库类型。

## 📋 使用指南

### 管理员操作

1. **登录系统**
   - 使用默认管理员账户登录

2. **管理门店**
   - 在"门店管理"页面添加、编辑门店信息

3. **管理房间**
   - 在"房间管理"页面为每个门店添加房间
   - 生成房间二维码用于客人反馈

4. **查看反馈**
   - 在"反馈管理"页面查看和处理客人反馈
   - 可按状态、门店等条件筛选

### 客人操作

1. **扫描二维码**
   - 使用微信或其他扫码工具扫描房间二维码

2. **提交反馈**
   - 在反馈页面填写问题描述
   - 可选择上传相关图片
   - 提供联系方式（可选）

## 🔧 开发相关

### NPM 脚本
```bash
npm start        # 启动应用（生产模式）
npm run dev      # 启动应用（开发模式，使用nodemon）
npm run init-db  # 初始化数据库
```

### 数据库表结构

#### 用户表 (users)
- id, username, password, email, role, created_at, updated_at

#### 门店表 (stores)
- id, name, address, contact, created_at, updated_at

#### 房间表 (rooms)
- id, store_id, room_number, qr_code_data, status, created_at, updated_at

#### 反馈表 (feedback)
- id, room_id, store_id, content, contact, image_path, status, created_at, updated_at

## 🔒 安全考虑

- 密码使用bcrypt加密存储
- 会话管理防止未授权访问
- 文件上传类型和大小限制
- SQL注入防护
- XSS防护

## 🚧 待优化功能

- [ ] 邮件通知系统
- [ ] 短信通知功能
- [ ] 数据导出功能
- [ ] 高级统计报表
- [ ] 多语言支持
- [ ] API接口文档
- [ ] 单元测试覆盖
- [ ] Docker容器化部署

## 📞 支持与联系

如有问题或建议，请通过以下方式联系：
- 创建GitHub Issue
- 发送邮件至开发团队

## 📄 许可证

MIT License

---

**富米科技** © 2024 