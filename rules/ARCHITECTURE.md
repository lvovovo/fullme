# 富米内部系统 - 系统架构文档

## 系统概述

富米内部系统是一个集成化的企业内部管理平台，包含两个核心功能模块：

1. **客房服务模块**：用于管理酒店门店、房间和客户反馈
2. **公司财务模块**：用于管理公司信息、股东结构和交易记录

系统采用MVC架构设计，使用Node.js、Express和MySQL技术栈开发。

## 技术架构

### 后端架构
- **Web框架**: Express.js
- **数据库**: MySQL
- **数据库驱动**: mysql2 (Promise版本)
- **会话管理**: express-session
- **模板引擎**: EJS
- **身份验证**: 基于会话的自定义认证系统
- **文件处理**: multer (用于CSV和图片上传)

### 前端架构
- **视图引擎**: EJS模板
- **CSS框架**: Bootstrap 5
- **JS库**: 原生JavaScript + 少量辅助库
- **图标**: Bootstrap Icons
- **二维码**: qrcode.js
- **响应式设计**: 支持桌面端和移动端

### 安全架构
- **密码加密**: bcryptjs
- **会话保护**: httpOnly Cookie + sameSite策略
- **XSS防护**: 内容安全策略头部
- **CSRF防护**: sameSite Cookie策略
- **SQL注入防护**: 参数化查询

## 数据库设计

### 表结构设计

#### users 表 - 用户账户
```sql
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  email VARCHAR(100),
  role ENUM('admin', 'manager', 'staff') NOT NULL DEFAULT 'staff',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

#### stores 表 - 门店信息
```sql
CREATE TABLE stores (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  address VARCHAR(255),
  contact VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

#### rooms 表 - 房间信息
```sql
CREATE TABLE rooms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  store_id INT NOT NULL,
  room_number VARCHAR(20) NOT NULL,
  qr_code_data TEXT,
  status ENUM('available', 'occupied', 'maintenance') DEFAULT 'available',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
  UNIQUE KEY store_room (store_id, room_number)
);
```

#### feedback 表 - 客户反馈
```sql
CREATE TABLE feedback (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_id INT NOT NULL,
  store_id INT NOT NULL,
  content TEXT NOT NULL,
  contact VARCHAR(50),
  image_path VARCHAR(255),
  status ENUM('received', 'processing', 'completed') DEFAULT 'received',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
);
```

#### companies 表 - 公司信息
```sql
CREATE TABLE companies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  registered_capital DECIMAL(15,2) DEFAULT 0.00,
  balance DECIMAL(15,2) DEFAULT 0.00,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

#### shareholders 表 - 股东信息
```sql
CREATE TABLE shareholders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  percentage DECIMAL(5,2) NOT NULL,
  paid_capital DECIMAL(15,2) DEFAULT 0.00,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
);
```

#### transactions 表 - 交易记录
```sql
CREATE TABLE transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  transaction_type ENUM('intercompany', 'payable', 'capital') NOT NULL,
  from_id INT,
  to_id INT,
  shareholder_id INT,
  amount DECIMAL(15,2) NOT NULL,
  description TEXT,
  transaction_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (from_id) REFERENCES companies(id) ON DELETE SET NULL,
  FOREIGN KEY (to_id) REFERENCES companies(id) ON DELETE SET NULL,
  FOREIGN KEY (shareholder_id) REFERENCES shareholders(id) ON DELETE SET NULL
);
```

### 索引优化
```sql
-- 门店查询优化
CREATE INDEX idx_store_name ON stores(name);

-- 房间查询优化
CREATE INDEX idx_room_status ON rooms(status);
CREATE INDEX idx_room_store_status ON rooms(store_id, status);

-- 反馈查询优化
CREATE INDEX idx_feedback_status ON feedback(status);
CREATE INDEX idx_feedback_store ON feedback(store_id);
CREATE INDEX idx_feedback_created_at ON feedback(created_at);

-- 公司查询优化
CREATE INDEX idx_company_name ON companies(name);

-- 交易记录查询优化
CREATE INDEX idx_transaction_date ON transactions(transaction_date);
CREATE INDEX idx_transaction_type ON transactions(transaction_type);
```

## 功能模块设计

### 客房服务模块

#### 门店管理
- 添加门店: `/guest-service/stores/add`
- 查看门店列表: `/guest-service/stores`
- 编辑门店: `/guest-service/stores/:id/edit`
- 删除门店: `/guest-service/stores/:id/delete`

#### 房间管理
- 添加房间: `/guest-service/rooms/add`
- 查看房间列表: `/guest-service/rooms`
- 生成房间二维码: `/guest-service/rooms/:id/qrcode`
- 批量添加房间: `/guest-service/rooms/batch`

#### 反馈处理
- 提交反馈(客人页面): `/public/feedback/:qrcode`
- 查看反馈列表: `/guest-service/feedback`
- 更新反馈状态: `/guest-service/feedback/:id/status`

### 财务管理模块

#### 公司管理
- 添加公司: `/finance/companies/add`
- 查看公司列表: `/finance/companies`
- 编辑公司: `/finance/companies/:id/edit`
- 删除公司: `/finance/companies/:id/delete`
- 批量导入公司: `/finance/companies/import`

#### 股东管理
- 添加股东: `/finance/shareholders/add`
- 查看股东列表: `/finance/shareholders`
- 编辑股东: `/finance/shareholders/:id/edit`
- 删除股东: `/finance/shareholders/:id/delete`

#### 交易管理
- 添加交易: `/finance/transactions/add`
- 查看交易列表: `/finance/transactions`
- 删除交易: `/finance/transactions/:id/delete`
- 批量导入交易: `/finance/transactions/import`

## 控制器设计

### 客房服务控制器 (`guestServiceController.js`)

```javascript
// 主要方法:
// - getStores: 获取门店列表
// - addStore: 添加新门店
// - getRooms: 获取房间列表
// - addRoom: 添加新房间
// - generateQRCode: 生成房间二维码
// - getFeedback: 获取反馈列表
// - updateFeedbackStatus: 更新反馈状态
```

### 财务控制器 (`financeController.js`)

```javascript
// 主要方法:
// - getCompanies: 获取公司列表
// - addCompany: 添加新公司
// - getShareholders: 获取股东列表
// - addShareholder: 添加新股东
// - getTransactions: 获取交易列表
// - addTransaction: 添加新交易
// - importCompaniesCSV: 批量导入公司
// - importTransactionsCSV: 批量导入交易
```

## 中间件设计

### 认证中间件 (`auth.js`)

```javascript
// isAuthenticated: 检查用户是否已登录
// isAdmin: 检查用户是否为管理员
// hasPermission: 检查用户是否有特定权限
```

### 错误处理中间件 (`errorHandler.js`)

```javascript
// 捕获并处理应用错误
// 记录错误日志
// 返回适当的错误页面
```

## 系统流程

### 客房反馈流程
1. 客人扫描房间二维码访问反馈页面
2. 客人填写反馈内容并提交
3. 系统记录反馈并标记为"待处理"
4. 工作人员登录系统查看反馈
5. 工作人员处理反馈并更新状态
6. 系统记录处理结果

### 财务交易流程
1. 财务人员登录系统
2. 选择交易类型（往来款/应付款/实缴金）
3. 填写交易信息并提交
4. 系统自动更新相关公司和股东的财务数据
5. 财务人员可查看交易历史和财务报表 