# 富米内部系统数据库连接问题分析报告

## 🔍 问题诊断结果

### 环境信息
- **服务器**: dbconn.sealoshzh.site
- **目标端口**: 35597 (MySQL)
- **网络代理**: istio-envoy (Kubernetes服务网格)
- **DNS解析**: 正常 (5个IP地址)
- **基础网络**: 正常 (ping成功)

### 连接测试结果
| 端口类型 | 端口号 | 状态 | 响应时间 | 说明 |
|---------|--------|------|----------|------|
| MySQL | 35597 | ❌ 超时 | 10s+ | 完全无响应 |
| MySQL旧端口 | 34622 | ❌ ECONNREFUSED | 30ms | 服务器拒绝连接 |
| HTTP | 80 | ✅ 开放 | 16ms | istio-envoy响应 |
| HTTPS | 443 | ✅ 开放 | 17ms | SSL连接问题 |
| 其他端口 | 多个 | ❌ 超时/拒绝 | - | 网络策略限制 |

## 🎯 根本原因分析

### 1. 网络架构问题
您的环境运行在**Kubernetes + Istio服务网格**中，具有严格的网络策略：
- **出站流量控制**: 只允许HTTP/HTTPS (80/443端口)
- **MySQL端口阻止**: 35597端口被网络策略拦截
- **服务网格路由**: 所有流量通过istio-envoy代理

### 2. 端口变更影响
- **旧端口34622**: 返回ECONNREFUSED，说明服务已停止或迁移
- **新端口35597**: 完全超时，说明被防火墙/网络策略阻止

### 3. 容器网络限制
```bash
# 您的环境特征
DNS服务器: 10.96.0.10 (Kubernetes集群DNS)
网络接口: eth0@if71810 (容器网络接口)
网络代理: istio-envoy (服务网格)
```

## 🛠️ 解决方案

### 方案1: 联系管理员开放网络策略 (推荐)
```bash
# 需要管理员配置的网络策略
apiVersion: networking.istio.io/v1beta1
kind: ServiceEntry
metadata:
  name: mysql-external
spec:
  hosts:
  - dbconn.sealoshzh.site
  ports:
  - number: 35597
    name: mysql
    protocol: TCP
  location: MESH_EXTERNAL
```

### 方案2: 使用本地数据库开发
```bash
# 安装本地MySQL (如果权限允许)
docker run --name mysql-dev -e MYSQL_ROOT_PASSWORD=root -p 3306:3306 -d mysql:8.0

# 或使用SQLite (轻量级)
npm install sqlite3 better-sqlite3
```

### 方案3: HTTP数据库代理
如果管理员可以部署，使用HTTP API代理MySQL：
```javascript
// 通过HTTP API访问数据库
const response = await fetch(`http://${host}/api/query`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ sql: 'SELECT * FROM users' })
});
```

### 方案4: VPN隧道 (如果允许)
```bash
# 通过VPN绕过网络限制
# 需要管理员提供VPN配置
```

## 🚀 立即可行的解决方案

### 临时解决方案: 使用SQLite
我可以立即为您配置SQLite作为开发数据库：

```javascript
// config/database-sqlite.js
const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '../data/fumi.db'));

// 创建表结构
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    email TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  
  CREATE TABLE IF NOT EXISTS hotels (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    address TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

module.exports = { db };
```

### 生产环境配置
一旦网络问题解决，可以无缝切换回MySQL：

```javascript
// 环境变量控制数据库类型
const dbType = process.env.DB_TYPE || 'sqlite';
const dbConfig = dbType === 'mysql' ? 
  require('./database-mysql') : 
  require('./database-sqlite');
```

## 📞 下一步行动

1. **立即**: 我帮您配置SQLite进行开发
2. **短期**: 联系Kubernetes/Istio管理员开放MySQL端口
3. **长期**: 考虑将数据库服务部署到集群内部

您希望我先帮您配置哪种解决方案？ 