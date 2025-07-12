# 富米内部系统 - 客房服务MVP

一个简单的酒店客房服务管理系统，用于门店管理、房间管理和客户反馈收集与处理。

## 功能特点

- 门店管理：添加、编辑、查看和删除门店
- 房间管理：添加、编辑、查看和删除房间
- 反馈管理：收集、查看和处理客户反馈
- 二维码生成：为每个房间生成唯一的反馈收集二维码
- 权限控制：基于角色的访问控制
- 移动友好：响应式设计，适配各种设备

## 技术栈

- Node.js 和 Express：服务器和路由
- SQLite：本地数据库存储
- EJS：模板引擎
- Bootstrap 5：前端界面框架
- QRCode：二维码生成

## 快速开始

### 安装依赖

```bash
npm install
```

### 初始化数据库

```bash
npm run init-db
```

### 启动应用

```bash
npm start
```

或者开发模式（自动重启）：

```bash
npm run dev
```

访问 http://localhost:3000 打开应用。

### 默认账号

- 用户名：admin
- 密码：123456

## 项目结构

```
fumi-system/
├── controllers/         # 控制器
├── data/                # 数据库文件
├── models/              # 数据模型
├── public/              # 静态资源
│   ├── css/             # CSS样式
│   ├── js/              # JavaScript脚本
│   └── qrcodes/         # 生成的二维码
├── routes/              # 路由
├── scripts/             # 脚本工具
├── views/               # 视图模板
│   ├── auth/            # 认证相关页面
│   ├── dashboard/       # 仪表盘页面
│   ├── guest-service/   # 客房服务页面
│   ├── layouts/         # 布局模板
│   └── public/          # 公共页面
├── app.js               # 应用入口
├── package.json         # 依赖管理
└── README.md            # 项目说明
```

## 许可证

MIT 