#!/bin/bash
echo "🚀 启动富米内部系统 + Localtunnel"
echo "====================================="

echo "📡 启动本地服务器..."
npm start &
SERVER_PID=$!

echo "⏳ 等待服务器启动..."
sleep 5

echo "🌍 创建公网隧道..."
lt --port 3000 --subdomain fumi-service-2025 &
LT_PID=$!

echo ""
echo "✅ 启动完成！"
echo "📱 微信配置URL: https://fumi-service-2025.loca.lt/wechat"
echo "🌐 系统访问地址: https://fumi-service-2025.loca.lt"
echo ""
echo "⚠️  请在微信公众号后台设置以上URL，这样就不用再担心IP变化了！"
echo ""
echo "按 Ctrl+C 停止服务"

# 等待中断信号
trap "kill $SERVER_PID $LT_PID; exit" INT
wait