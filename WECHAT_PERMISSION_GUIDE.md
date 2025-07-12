# 📱 微信公众号权限申请系统使用指南
没有命令不能随意git保存版本
AppID:wx87977770524c8d03
AppSecret:8197cb9a017a5b0d0991c61b4ddca599
服务器地址(URL)

https://fumi-service-2025.loca.lt/wechat

令牌(Token)
zhhyzs582

消息加解密密钥 (EncodingAESKey)
C0IvbOaNK22lshQ1vOpxXnbeJZdCP00W1KEjDc4ziog

消息加解密方式
明文模式

ip白名单：在IP白名单内的IP来源，获取access_token接口才可调用成功，116.7.218.145

模板id：ifyRATy7cfxAPOv2_OpgjLNe_iVowhFVY7Zfz7CLsc0
openid：opN8Q5_BzQt-7Muy-jtsUjpd-JSc
## 🎯 系统概述

本系统实现了基于微信公众号的分门店权限管理功能，用户通过关注公众号并进行网页授权后，可以申请指定门店的反馈通知权限。

## 🔄 正确的使用流程

### 👤 用户端流程

1. **关注公众号**
   - 用户扫码或搜索关注满房宝商家版微信公众号
   - 公众号自动获取用户的基本信息（OpenID、昵称、头像等）

2. **申请权限**
   - 通过公众号菜单点击"客房服务 → 申请权限"
   - 系统自动跳转到微信网页授权页面
   - 用户确认授权后，进入权限申请表单页面
   - 填写真实姓名、联系电话、申请门店、申请原因等信息
   - 提交申请

3. **等待审核**
   - 管理员收到权限申请通知
   - 审核通过后，用户获得指定门店的反馈通知权限

4. **接收通知**
   - 当该门店有新的反馈时，用户会收到微信消息推送
   - 可以通过消息中的链接直接查看和处理反馈

### 🛠️ 管理员流程

1. **审核权限申请**
   - 访问管理后台查看待审核申请
   - 核实申请人身份和门店关联性
   - 批准或拒绝申请

2. **权限管理**
   - 查看各门店的授权用户列表
   - 撤销用户权限（如需要）
   - 管理权限申请记录

## 🔧 技术实现要点

### 1. 微信网页授权流程

```
用户点击申请 → 微信授权页面 → 授权回调 → 获取用户信息 → 显示申请表单
```

**关键URL结构：**
- 申请入口：`/wechat/apply` （自动跳转到微信授权）
- 授权回调：`/wechat/auth/callback`
- 申请表单：`/wechat/apply/form`

### 2. 数据库结构

**wechat_permissions表**（权限记录）：
- `openid` - 微信用户唯一标识
- `nickname` - 微信昵称
- `avatar_url` - 微信头像URL
- `gender`, `city`, `province`, `country` - 微信用户信息
- `store_id` - 门店ID
- `real_name` - 真实姓名
- `phone` - 联系电话
- `reason` - 申请原因
- `status` - 状态（pending/approved/rejected）

**permission_requests表**（申请记录）：
- 记录每次权限申请的历史
- 用于审核流程管理

### 3. 权限验证机制

```javascript
// 检查用户是否有权限接收指定门店的通知
const hasPermission = await WechatPermission.hasPermission(openid, storeId);

// 获取有权限接收通知的用户列表
const receivers = await WechatPermission.getNotificationReceivers(storeId);
```

## 📋 公众号菜单配置

建议的菜单结构：

```
├── 客房服务
│   ├── 申请权限 (网页链接: /wechat/apply)
│   └── 配置指南 (网页链接: /wechat/openid)
├── 我的权限 (网页链接: /wechat/my-permissions)
└── 关于
    ├── 获取OpenID (点击事件: GET_OPENID)
    └── 联系客服 (点击事件: CONTACT_SERVICE)
```

**设置命令：**
```bash
node scripts/setup-wechat-menu.js
```

## 🚀 部署配置

### 1. 环境变量配置

在 `.env` 文件中配置：

```env
# 微信公众号配置
WECHAT_APPID=你的公众号AppID
WECHAT_SECRET=你的公众号Secret
WECHAT_TOKEN=你的Token
WECHAT_ENCODING_AES_KEY=你的EncodingAESKey

# 网页授权域名
WECHAT_BASE_URL=https://your-domain.com

# 超级管理员OpenID（多个用逗号分隔）
WECHAT_ADMIN_OPENIDS=admin_openid_1,admin_openid_2
```

### 2. 微信公众号配置

**网页授权域名设置：**
1. 登录微信公众平台
2. 进入"接口权限" → "网页授权"
3. 添加你的域名（如：`your-domain.com`）

**菜单配置：**
1. 进入"自定义菜单"功能
2. 按照上述菜单结构创建菜单
3. 或运行 `node scripts/setup-wechat-menu.js` 自动配置

## 🧪 测试验证

### 快速测试
```bash
# 测试微信授权流程
node scripts/test-wechat-auth.js

# 检查数据库表结构
node scripts/check-table-structure.js

# 重建数据库表（如需要）
node scripts/recreate-wechat-tables.js
```

### 手动测试流程

1. **在微信环境中测试**
   - 关注你的公众号
   - 点击菜单"申请权限"
   - 完成整个申请流程

2. **验证数据存储**
   ```bash
   node scripts/check-database.js
   ```

3. **测试权限验证**
   - 创建测试反馈
   - 验证有权限用户收到通知
   - 验证无权限用户不收到通知

## ⚠️ 常见问题

### 1. 授权URL中appid为空
**原因：** 环境变量 `WECHAT_APPID` 未配置
**解决：** 在 `.env` 文件中正确配置微信公众号AppID

### 2. "无法获取用户信息"
**原因：** 
- 用户未关注公众号
- 网页授权域名未配置
- 授权scope设置错误

**解决：**
- 确保用户已关注公众号
- 在微信公众平台配置正确的网页授权域名
- 检查授权URL中的scope参数

### 3. 数据库表字段错误
**原因：** 数据库表结构不完整
**解决：** 运行 `node scripts/recreate-wechat-tables.js` 重建表

### 4. 权限申请失败
**原因：** 
- 数据库连接问题
- 门店ID不存在
- 用户信息获取失败

**解决：**
- 检查数据库连接配置
- 验证门店数据的完整性
- 检查微信用户信息获取流程

## 🎯 与之前版本的区别

### ❌ 之前的错误理解：
- 通过URL传递OpenID（`/wechat/apply?openid=xxx`）
- 手动输入OpenID进行测试
- 简单的权限开关模式

### ✅ 正确的微信公众号场景：
- 用户关注公众号 → 网页授权 → 获取用户信息 → 申请权限
- 完整的微信用户信息存储（昵称、头像、地理位置等）
- 基于真实身份的权限申请和审核流程
- 分门店的精细化权限管理

## 📊 系统优势

1. **用户体验优化**
   - 无需手动输入OpenID
   - 自动获取微信用户信息
   - 流畅的申请流程

2. **安全性提升**
   - 基于微信授权的身份验证
   - 真实用户信息验证
   - 完整的审核流程

3. **管理便捷性**
   - 可视化的用户信息展示
   - 完整的申请历史记录
   - 灵活的权限管理

4. **扩展性良好**
   - 支持多门店权限管理
   - 可扩展的用户信息存储
   - 完善的日志记录

<!-- ## 🚀 后续扩展计划

1. **消息推送优化**
   - 根据用户偏好定制消息内容
   - 支持消息模板个性化

2. **权限管理增强**
   - 权限有效期管理
   - 批量权限操作

3. **统计分析功能**
   - 权限申请统计
   - 用户活跃度分析

4. **移动端管理界面**
   - 小程序管理端
   - 手机端权限审核  -->