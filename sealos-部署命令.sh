#!/bin/bash
# 富米内部系统 - Sealos一键部署脚本

echo "🚀 开始部署富米内部系统到Sealos..."
echo "================================================="

# 第一步：创建命名空间和基础服务
echo "📝 第一步：创建命名空间和基础服务..."
kubectl apply -f - <<EOF
apiVersion: v1
kind: Namespace
metadata:
  name: fumi-system
  labels:
    name: fumi-system
---
apiVersion: v1
kind: Secret
metadata:
  name: mysql-secret
  namespace: fumi-system
type: Opaque
stringData:
  username: "root"
  password: "FuMi2024MySQL8Password"
---
apiVersion: v1
kind: Secret
metadata:
  name: app-secret
  namespace: fumi-system
type: Opaque
stringData:
  session-secret: "FuMi2024SessionSecret32CharactersKey"
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: fumi-uploads-pvc
  namespace: fumi-system
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 5Gi
EOF

if [ $? -eq 0 ]; then
    echo "✅ 命名空间和基础资源创建成功"
else
    echo "❌ 基础资源创建失败，请检查"
    exit 1
fi

# 第二步：部署应用
echo "📱 第二步：部署应用..."
kubectl apply -f - <<EOF
apiVersion: apps/v1
kind: Deployment
metadata:
  name: fumi-system
  namespace: fumi-system
  labels:
    app: fumi-system
spec:
  replicas: 1
  selector:
    matchLabels:
      app: fumi-system
  template:
    metadata:
      labels:
        app: fumi-system
    spec:
      containers:
      - name: fumi-system
        image: ghcr.io/nodejs/node:18-alpine
        command: ["/bin/sh"]
        args: ["-c", "echo 'Building app...' && sleep 30 && node app.js"]
        ports:
        - containerPort: 3000
        env:
        - name: NODE_ENV
          value: "production"
        - name: PORT
          value: "3000"
        - name: DB_HOST
          value: "mysql-service"
        - name: DB_PORT
          value: "3306"
        - name: DB_USER
          valueFrom:
            secretKeyRef:
              name: mysql-secret
              key: username
        - name: DB_PASSWORD
          valueFrom:
            secretKeyRef:
              name: mysql-secret
              key: password
        - name: DB_NAME
          value: "fumi_system"
        - name: SESSION_SECRET
          valueFrom:
            secretKeyRef:
              name: app-secret
              key: session-secret
        volumeMounts:
        - name: uploads
          mountPath: /app/public/uploads
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
      volumes:
      - name: uploads
        persistentVolumeClaim:
          claimName: fumi-uploads-pvc
EOF

if [ $? -eq 0 ]; then
    echo "✅ 应用部署成功"
else
    echo "❌ 应用部署失败，请检查"
    exit 1
fi

# 第三步：创建服务和Ingress
echo "🌐 第三步：创建服务和网络访问..."
kubectl apply -f - <<EOF
apiVersion: v1
kind: Service
metadata:
  name: fumi-system-service
  namespace: fumi-system
  labels:
    app: fumi-system
spec:
  selector:
    app: fumi-system
  ports:
  - port: 3000
    targetPort: 3000
    protocol: TCP
    name: http
  type: ClusterIP
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: fumi-system-ingress
  namespace: fumi-system
  annotations:
    kubernetes.io/ingress.class: "nginx"
    nginx.ingress.kubernetes.io/rewrite-target: /
spec:
  rules:
  - host: fumi-system.cloud.sealos.io
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: fumi-system-service
            port:
              number: 3000
EOF

if [ $? -eq 0 ]; then
    echo "✅ 服务和网络配置成功"
else
    echo "❌ 服务配置失败，请检查"
    exit 1
fi

echo "================================================="
echo "🎉 部署完成！"
echo "📊 检查部署状态："
echo "   kubectl get pods -n fumi-system"
echo "   kubectl get svc -n fumi-system" 
echo "   kubectl get ingress -n fumi-system"
echo ""
echo "🌐 访问地址：https://fumi-system.cloud.sealos.io"
echo "👤 管理员登录：admin / 123456"
echo "=================================================" 