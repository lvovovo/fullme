#!/bin/bash

echo "🚀 部署微信权限修复到阿里云"

# 1. 创建部署包
echo "📦 创建部署包..."
tar -czf wechat_fix_deploy.tar.gz \
    data/fumi.db \
    .env \
    controllers/wechatController.js \
    services/wechatService.js \
    routes/wechat.js \
    views/wechat/feedback-detail.ejs

echo "✅ 部署包已创建: wechat_fix_deploy.tar.gz"

echo ""
echo "🔧 阿里云服务器部署步骤:"
echo "================================"
echo "1. 上传文件:"
echo "   scp wechat_fix_deploy.tar.gz root@8.138.197.23:/var/www/"
echo ""
echo "2. 登录服务器:"  
echo "   ssh root@8.138.197.23"
echo ""
echo "3. 在服务器执行:"
echo "   cd /var/www/feedback_new"
echo "   # 备份当前数据库"
echo "   cp data/fumi.db data/fumi.db.backup.\$(date +%Y%m%d_%H%M%S)"
echo "   # 解压修复包"
echo "   tar -xzf ../wechat_fix_deploy.tar.gz"
echo "   # 重启应用"
echo "   pm2 restart all"
echo ""
echo "4. 测试微信推送:"
echo "   node -e \"require('dotenv').config(); const ws=require('./services/wechatService'); ws.sendNewFeedbackNotification({id:999,storeId:3,storeName:'珠海商都店',roomNumber:'888',content:'测试推送',contact:'13800138000',status:'received'}).then(r=>console.log('结果:',r))\""

echo ""
echo "🎯 测试方法:"
echo "================================"
echo "1. 在阿里云服务器访问: http://8.138.197.23:3000"
echo "2. 扫描房间二维码提交反馈"  
echo "3. 检查管理员微信是否收到推送消息"
echo "4. 点击消息进入详情页面"
echo "5. 测试接单和完成按钮功能"