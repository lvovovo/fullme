#!/bin/bash

echo "🚀 开始上传完整的 financeController.js 文件..."

# 查找项目目录
PROJECT_DIR="/opt/feedback_new"
cd "$PROJECT_DIR"

echo "✅ 项目目录: $PROJECT_DIR"

# 创建备份
echo "📋 创建备份..."
BACKUP_DIR="/tmp/backup-complete-$(date +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR"
cp controllers/financeController.js "$BACKUP_DIR/"
echo "✅ 备份完成: $BACKUP_DIR"

# 接收完整文件内容并写入
echo "📤 接收完整文件内容..."
cat > controllers/financeController.js << 'COMPLETE_FILE_EOF'
