# 富米内部系统 - Sealos部署指南

## 部署概述

本指南将帮助您将富米内部系统部署到Sealos云操作系统。Sealos是一个以Kubernetes为内核的云操作系统，提供了简单易用的应用部署体验。

## 前期准备

### 1. 环境要求
- Sealos账户和访问权限
- Docker环境（用于构建镜像）
- kubectl工具（可选，用于调试）

### 2. 项目准备
确保项目包含以下文件：
- `Dockerfile` - 容器镜像构建文件
- `sealos-deployment.yaml` - Sealos部署配置
- `sealos-service.yaml` - 服务暴露配置
- `sql/init-mysql.sql` - MySQL数据库初始化脚本

## 部署步骤

### 步骤1: 构建Docker镜像

首先需要构建应用的Docker镜像：

```bash
# 确保在项目根目录
cd /path/to/fumi-system

# 构建Docker镜像
docker build -t fumi-system:v1.0.0 .

# 如果您有Docker Hub或其他容器仓库账户，请推送镜像
docker tag fumi-system:v1.0.0 your-username/fumi-system:v1.0.0
docker push your-username/fumi-system:v1.0.0
```

### 步骤2: 配置环境变量

编辑 `sealos-deployment.yaml` 文件，修改以下配置：

1. **更新镜像地址**：
   ```yaml
   image: your-username/fumi-system:v1.0.0
   ```

2. **配置数据库密码**：
   在 `mysql-secret` 部分设置强密码：
   ```yaml
   stringData:
     username: "root"
     password: "your_strong_mysql_password"
   ```

3. **配置会话密钥**：
   在 `app-secret` 部分设置随机密钥：
   ```yaml
   stringData:
     session-secret: "your_random_session_key_here"
   ```

### 步骤3: 配置域名

编辑 `sealos-service.yaml` 文件，替换域名配置：

```yaml
# 将以下域名替换为您的实际域名
your-app-domain.cloud.sealos.io
```

### 步骤4: 部署MySQL数据库

在Sealos中首先部署MySQL数据库：

1. 登录Sealos控制台
2. 选择"数据库"服务
3. 创建MySQL 8.0实例：
   - 数据库名：`fumi_system`
   - 用户名：`root`
   - 密码：与步骤2中设置的密码一致
   - 规格：根据需要选择

4. 等待数据库部署完成，记录连接信息

### 步骤5: 初始化数据库

使用以下方式之一初始化数据库：

**方式一：通过Sealos数据库管理界面**
1. 进入数据库管理界面
2. 连接到创建的MySQL实例
3. 导入 `sql/init-mysql.sql` 文件

**方式二：通过命令行**
```bash
# 获取数据库连接信息
kubectl get secret mysql-secret -n fumi-system -o yaml

# 连接数据库并导入
mysql -h <database-host> -u root -p fumi_system < sql/init-mysql.sql
```

### 步骤6: 部署应用

1. **创建命名空间**：
   ```bash
   kubectl apply -f sealos-service.yaml
   ```

2. **部署应用**：
   ```bash
   kubectl apply -f sealos-deployment.yaml
   ```

3. **创建服务和Ingress**：
   ```bash
   kubectl apply -f sealos-service.yaml
   ```

### 步骤7: 验证部署

1. **检查Pod状态**：
   ```bash
   kubectl get pods -n fumi-system
   ```

2. **检查服务状态**：
   ```bash
   kubectl get svc -n fumi-system
   ```

3. **检查Ingress状态**：
   ```bash
   kubectl get ingress -n fumi-system
   ```

4. **访问应用**：
   在浏览器中访问配置的域名，应该能看到登录页面

## 本地测试

在部署到Sealos之前，建议先在本地测试生产环境配置：

```bash
# 使用docker-compose测试完整的生产环境
docker-compose up

# 访问 http://localhost:3000 进行测试
# 默认登录：admin / 123456
```

## 故障排除

### 常见问题

1. **Pod启动失败**
   ```bash
   # 查看Pod日志
   kubectl logs -f deployment/fumi-system -n fumi-system
   
   # 查看Pod详情
   kubectl describe pod <pod-name> -n fumi-system
   ```

2. **数据库连接失败**
   - 检查数据库服务是否正常运行
   - 验证数据库连接配置和密码
   - 确认网络策略允许连接

3. **域名访问问题**
   - 检查Ingress配置
   - 验证SSL证书状态
   - 确认DNS解析正确

4. **文件上传问题**
   - 检查PVC挂载状态
   - 验证存储权限

### 日志查看

```bash
# 应用日志
kubectl logs -f deployment/fumi-system -n fumi-system

# 数据库日志
kubectl logs -f deployment/mysql -n fumi-system

# Ingress日志
kubectl logs -f deployment/nginx-ingress-controller -n ingress-nginx
```

## 运维管理

### 应用更新

1. **构建新镜像**：
   ```bash
   docker build -t your-username/fumi-system:v1.0.1 .
   docker push your-username/fumi-system:v1.0.1
   ```

2. **更新部署**：
   ```bash
   kubectl set image deployment/fumi-system fumi-system=your-username/fumi-system:v1.0.1 -n fumi-system
   ```

### 数据备份

定期备份数据库：
```bash
# 导出数据库
kubectl exec -it mysql-pod -n fumi-system -- mysqldump -u root -p fumi_system > backup.sql

# 备份上传文件
kubectl cp fumi-system-pod:/app/public/uploads ./uploads-backup -n fumi-system
```

### 扩容缩容

```bash
# 扩容到3个副本
kubectl scale deployment fumi-system --replicas=3 -n fumi-system

# 缩容到1个副本
kubectl scale deployment fumi-system --replicas=1 -n fumi-system
```

## 监控和告警

建议配置以下监控：

1. **应用健康状态**: `/health` 端点
2. **数据库连接状态**: 数据库监控
3. **资源使用情况**: CPU、内存、存储
4. **访问日志**: Nginx访问日志

## 安全建议

1. **定期更新密码**: 数据库密码、会话密钥
2. **配置网络策略**: 限制不必要的网络访问
3. **启用HTTPS**: 确保SSL证书有效
4. **定期备份**: 数据库和上传文件
5. **监控访问日志**: 发现异常访问

## 支持联系

如果在部署过程中遇到问题，请提供以下信息：

- Sealos版本信息
- 错误日志和截图
- 部署配置文件
- 问题复现步骤

技术支持: support@fumi.com 