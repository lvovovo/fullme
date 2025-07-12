# 🧪 微信公众号功能测试指南

## 项目概述

本项目实现了满房宝商家版微信公众号的反馈通知功能，包括：
- 分门店权限管理系统
- 多模板消息推送
- 状态变更和交互功能
- 管理员审核流程

## 🚀 快速开始

### 1. 环境准备

```bash
# 1. 安装依赖
npm install

# 2. 初始化数据库
npm run init-db
npm run init-wechat

# 3. 启动服务器
npm run dev
```

### 2. 自动化测试

```bash
# 运行完整测试套件
npm test

# 运行快速验证
node scripts/quick-validation.js

# 测试特定组件
node scripts/debug-apply-page.js
```

## 🎯 功能测试清单

### A. 权限申请流程测试

#### A1. 访问权限申请页面
```
URL: http://localhost:3000/wechat/apply?openid=test_user_001
期望: 显示权限申请表单，包含门店选择、姓名、手机等字段
```

#### A2. 提交权限申请
```bash
# 使用curl测试API
curl -X POST http://localhost:3000/wechat/apply \
  -H "Content-Type: application/json" \
  -d '{
    "openid": "test_user_001",
    "storeId": 1,
    "realName": "测试用户",
    "phone": "13800138000",
    "reason": "需要接收客房服务反馈"
  }'

期望: 返回 {"success": true, "message": "申请提交成功"}
```

#### A3. 管理员审核页面
```
URL: http://localhost:3000/wechat/admin/permissions?openid=admin_openid
期望: 显示待审核申请列表
```

### B. 反馈详情页测试

#### B1. 创建测试反馈
首先在系统中创建一个测试反馈记录，然后访问：

```
URL: http://localhost:3000/wechat/feedback/1?openid=test_user_001
期望: 显示反馈详情、操作按钮、处理日志
```

#### B2. 状态变更测试
```
URL: http://localhost:3000/wechat/status/1?openid=test_user_001
期望: 显示可执行的状态变更操作
```

### C. 权限验证测试

#### C1. 无权限用户
```
URL: http://localhost:3000/wechat/apply?openid=no_permission_user
期望: 正常显示申请页面
```

#### C2. 无效openid
```
URL: http://localhost:3000/wechat/apply
期望: 显示"无效的访问链接"错误页面
```

### D. API功能测试

#### D1. 接单功能
```bash
curl -X POST http://localhost:3000/wechat/feedback/1/take \
  -H "Content-Type: application/json" \
  -d '{
    "openid": "test_user_001",
    "name": "测试处理员"
  }'
```

#### D2. 完成功能
```bash
curl -X POST http://localhost:3000/wechat/feedback/1/complete \
  -H "Content-Type: application/json" \
  -d '{
    "openid": "test_user_001",
    "remarks": "问题已解决"
  }'
```

## 🛠️ 手动测试步骤

### 1. 准备测试数据

在浏览器中访问系统管理后台，创建测试数据：

1. **创建门店**: 访问 http://localhost:3000/guest-service/stores
2. **创建房间**: 访问 http://localhost:3000/guest-service/rooms  
3. **创建反馈**: 通过房间二维码或直接创建

### 2. 模拟微信用户测试

使用不同的openid模拟不同用户：

- `admin_001` - 超级管理员
- `staff_001` - 普通员工
- `new_user_001` - 新用户（无权限）

### 3. 测试场景

#### 场景1: 新用户申请权限
1. 访问: `/wechat/apply?openid=new_user_001`
2. 填写申请表单
3. 提交申请
4. 管理员审核: `/wechat/admin/permissions?openid=admin_001`
5. 批准申请
6. 验证用户获得权限

#### 场景2: 处理反馈流程
1. 创建反馈记录
2. 员工查看详情: `/wechat/feedback/1?openid=staff_001`
3. 员工接单处理
4. 员工标记完成
5. 验证状态变更和通知

#### 场景3: 权限控制验证
1. 不同门店员工访问其他门店反馈
2. 验证权限拒绝
3. 无权限用户申请权限

## 📱 微信环境模拟

### 1. 使用微信开发者工具

如果有微信公众号，可以：
1. 配置服务器URL为 `http://your-domain.com/wechat`
2. 设置Token和AppID
3. 使用微信开发者工具测试

### 2. 浏览器模拟

在浏览器中直接访问各个页面，模拟微信内置浏览器：

- 设置User-Agent为微信浏览器
- 直接通过URL传递openid参数

## 🔧 配置测试环境

### 1. 环境变量配置

创建 `.env` 文件：

```env
# 微信公众号配置
WECHAT_APP_ID=your_app_id
WECHAT_TOKEN=your_token
WECHAT_APP_SECRET=your_app_secret

# 管理员OpenID列表（逗号分隔）
WECHAT_ADMIN_OPENIDS=admin_001,admin_002

# 模板消息ID
WECHAT_TEMPLATE_NEW_FEEDBACK=template_id_1
WECHAT_TEMPLATE_PROGRESS_UPDATE=template_id_2  
WECHAT_TEMPLATE_COMPLETION=template_id_3
```

### 2. 数据库测试数据

运行以下脚本插入测试数据：

```bash
# 创建测试权限申请
node -e "
const wechatPermissionService = require('./services/wechatPermissionService');
wechatPermissionService.handlePermissionApplication({
  openid: 'test_user_001',
  storeId: 1,
  realName: '测试用户',
  phone: '13800138000',
  reason: '测试申请'
}).then(console.log);
"
```

## 📊 测试结果验证

### 1. 功能检查清单

- [ ] 权限申请页面正常显示
- [ ] 权限申请提交成功
- [ ] 管理员审核页面正常
- [ ] 反馈详情页面显示正确
- [ ] 状态变更功能正常
- [ ] 权限控制有效
- [ ] API响应正确
- [ ] 错误处理得当

### 2. 性能测试

```bash
# 并发测试
npm install -g artillery
artillery quick --count 10 --num 5 http://localhost:3000/wechat/apply?openid=test
```

### 3. 数据验证

检查数据库中的数据是否正确创建和更新：

```bash
node scripts/check-database.js
```

## 🚨 常见问题解决

### 1. 500错误
- 检查数据库是否正确初始化
- 确认所有表都存在
- 查看服务器日志错误信息

### 2. 权限问题
- 确认openid参数正确传递
- 检查权限申请是否被批准
- 验证门店ID匹配

### 3. 页面显示异常
- 检查CSS和JS文件是否正确加载
- 确认视图模板文件存在
- 验证传递给模板的数据

## 🎉 测试完成确认

当所有测试通过时，系统应该：

1. ✅ 自动化测试成功率 > 85%
2. ✅ 所有核心功能正常工作
3. ✅ 权限控制有效
4. ✅ 错误处理得当
5. ✅ 界面响应正常

**恭喜！微信公众号功能测试完成！🚀** 