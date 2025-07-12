# 版本历史记录

## v2.1.2 - 财务管理法人字段增强版 (2025-01-10)

### 🎯 **主要功能**
- ✅ 为公司管理模块添加法人代表字段
- ✅ 增强搜索功能支持法人名称搜索
- ✅ 更新批量导入功能支持法人字段
- ✅ 完善数据验证和用户体验

### 📁 **核心文件变更**
- `database/migrate-add-legal-person.js` - 数据库迁移脚本
- `database/update-sample-legal-persons.js` - 示例数据更新脚本
- `models/Company.js` - 模型层支持法人字段
- `controllers/financeController.js` - 控制器层支持法人字段
- `views/finance/companies.ejs` - 前端界面支持法人字段

### 🔧 **技术改进**
- 数据库添加legal_person字段和索引
- 搜索功能支持公司名称和法人名称
- 批量导入CSV模板包含法人字段
- 表单验证确保法人字段必填
- 完整的错误处理和用户提示

### ✅ **测试通过的功能**
- 数据库迁移成功，14家公司已设置法人信息
- 公司列表正确显示法人代表列
- 添加公司功能支持法人字段（必填）
- 编辑公司功能支持法人字段（必填）
- 搜索功能支持按法人名称搜索
- CSV模板下载包含法人字段

### 📊 **数据库变更**
```sql
-- 添加法人字段
ALTER TABLE companies ADD COLUMN legal_person TEXT;
-- 创建索引
CREATE INDEX idx_companies_legal_person ON companies(legal_person);
```

### 📝 **使用方法**
1. 访问：http://localhost:8001/finance/companies
2. 查看公司列表，包含法人代表信息
3. 添加公司时必须填写法人代表
4. 搜索支持公司名称或法人代表
5. 批量导入CSV必须包含legal_person字段

### 🔄 **回滚方法**
如需回滚到此版本：
1. 运行 `node database/migrate-add-legal-person.js`
2. 运行 `node database/update-sample-legal-persons.js`
3. 重启服务器

---

## v2.1.1 - 添加管理员功能重构版 (2025-01-09)

### 🎯 **主要功能**
- ✅ 将添加管理员功能从二维码扫描改为直接输入OpenID
- ✅ 重构了添加管理员页面UI
- ✅ 实现了直接添加管理员API
- ✅ 修复了数据库表结构问题

### 📁 **核心文件变更**
- `views/admin/add-manager.ejs` - 完全重构页面，移除二维码相关功能
- `controllers/adminController.js` - 新增 `directAddManager` 方法
- `routes/admin.js` - 新增 `/admin/add-manager/direct-add` 路由
- `models/WechatPermission.js` - 修复create方法，移除nickname字段
- `fix-wechat-table.js` - 数据库表结构修复脚本

### 🔧 **技术改进**
- 移除了QRCode.js依赖
- 简化了JavaScript逻辑
- 优化了数据库表结构
- 改进了错误处理和用户提示

### ✅ **测试通过的功能**
- 直接添加管理员：许勋翔 (opN8Q5wPFuAQeuqaPfykeMxhiGCo)
- 直接添加管理员：罗威 (opN8Q5_BzQt-7Muy-jtsUjpd-JSc)
- 重复添加检查正常工作
- API错误处理正常

### 🐛 **已知问题**
- ✅ 管理员列表页面中文乱码问题已修复

### 📝 **使用方法**
1. 访问：http://localhost:8001/admin/add-manager
2. 选择管理范围
3. 输入微信OpenID
4. 输入真实姓名
5. 点击添加

### 🔄 **回滚方法**
如需回滚到此版本：
1. 运行 `node rollback-v2.1.1.js`
2. 重启服务器

---

## v2.1.0 - 基础版本
- 原始的二维码扫描添加管理员功能
- 完整的微信集成功能
- 基础的管理员权限系统
