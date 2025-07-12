#!/bin/bash

echo "🚀 开始快速修复股东导入功能..."

# 查找项目目录
PROJECT_DIR=""
for dir in /root/feedback_new /home/feedback_new /var/www/feedback_new /opt/feedback_new; do
    if [[ -f "$dir/app.js" ]]; then
        PROJECT_DIR="$dir"
        break
    fi
done

if [[ -z "$PROJECT_DIR" ]]; then
    echo "❌ 未找到项目目录，尝试查找..."
    PROJECT_DIR=$(find /root -name "app.js" -type f 2>/dev/null | head -1 | xargs dirname)
    if [[ -z "$PROJECT_DIR" ]]; then
        echo "❌ 无法找到项目目录"
        exit 1
    fi
fi

echo "✅ 找到项目目录: $PROJECT_DIR"
cd "$PROJECT_DIR"

# 备份现有文件
echo "📋 创建备份..."
BACKUP_DIR="/tmp/backup-$(date +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR"
cp controllers/financeController.js "$BACKUP_DIR/" 2>/dev/null || true

# 修复关键代码 - 使用sed直接替换
echo "🔧 修复字段映射..."

# 修复 share_percentage -> percentage
sed -i 's/share_percentage:/percentage:/g' controllers/financeController.js

# 修复 paid_amount -> paid_capital  
sed -i 's/paid_amount:/paid_capital:/g' controllers/financeController.js

# 添加百分号处理逻辑
echo "🔧 添加百分号处理..."

# 在 shareholder1_share 处理中添加百分号处理
sed -i '/case.*shareholder1_share/,/break/ {
    /shareholders\[0\]\.share = / {
        i\                  // 处理百分号并验证数据合理性
        i\                  let shareValue = value ? value.toString().replace("%", "").trim() : "0";
        i\                  let parsedShare = parseFloat(shareValue);
        i\                  if (parsedShare > 100) {
        i\                    console.warn(`股东1持股比例异常: ${parsedShare}%，已调整为100%`);
        i\                    parsedShare = 100;
        i\                  }
        s/shareholders\[0\]\.share = .*/shareholders[0].share = parsedShare;/
    }
}' controllers/financeController.js

# 在 shareholder2_share 处理中添加百分号处理
sed -i '/case.*shareholder2_share/,/break/ {
    /shareholders\[1\]\.share = / {
        i\                  // 处理百分号并验证数据合理性
        i\                  let shareValue = value ? value.toString().replace("%", "").trim() : "0";
        i\                  let parsedShare = parseFloat(shareValue);
        i\                  if (parsedShare > 100) {
        i\                    console.warn(`股东2持股比例异常: ${parsedShare}%，已调整为100%`);
        i\                    parsedShare = 100;
        i\                  }
        s/shareholders\[1\]\.share = .*/shareholders[1].share = parsedShare;/
    }
}' controllers/financeController.js

echo "✅ 代码修复完成"

# 重启服务
echo "🔄 重启服务..."
pkill -f 'node.*app.js' || true
sleep 3

# 启动服务
nohup node app.js > app.log 2>&1 &
sleep 5

# 检查服务状态
if pgrep -f 'node.*app.js' > /dev/null; then
    echo "✅ 服务启动成功"
    echo "PID: $(pgrep -f 'node.*app.js')"
    echo "🌐 访问地址: http://8.138.197.23:3000/finance/companies"
    echo "🔐 登录信息: admin / 123456"
else
    echo "❌ 服务启动失败"
    echo "查看日志:"
    tail -20 app.log
    exit 1
fi

echo "🎉 股东导入功能修复完成！"
echo "请测试批量导入功能以验证修复效果。"
