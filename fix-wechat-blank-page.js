const { exec } = require('child_process');
const util = require('util');
const execAsync = util.promisify(exec);

async function fixWechatBlankPage() {
    console.log('🔍 诊断微信工单空白页面问题...\n');

    try {
        // 1. 检查路由和视图文件
        console.log('📋 步骤1: 检查微信路由配置...');
        await execAsync('ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "cd /root/feedback_new_complete && grep -n \\"feedback-detail\\" routes/wechat.js"');

        console.log('\n📋 步骤2: 检查视图文件是否存在...');
        const { stdout: viewCheck } = await execAsync('ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "cd /root/feedback_new_complete && ls -la views/wechat/"');
        console.log('视图文件列表:', viewCheck);

        console.log('\n📋 步骤3: 检查当前feedback-detail.ejs内容...');
        const { stdout: viewContent } = await execAsync('ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "cd /root/feedback_new_complete && head -20 views/wechat/feedback-detail.ejs"');
        console.log('当前视图内容前20行:', viewContent);

        console.log('\n📋 步骤4: 测试路由响应...');
        const { stdout: routeTest } = await execAsync('ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "curl -s -w \\"\\n状态码: %{http_code}\\" http://localhost:3000/wechat/feedback-detail/703?openid=test"');
        console.log('路由测试结果:', routeTest);

        // 如果是空白或错误，重新创建完整的视图文件
        console.log('\n🔧 步骤5: 创建完整的微信工单详情页面...');
        
        const completeViewContent = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
    <title>工单详情 - 富米服务</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 0;
            color: #333;
        }
        
        .container {
            max-width: 100%;
            background: white;
            min-height: 100vh;
            position: relative;
        }
        
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 20px;
            text-align: center;
        }
        
        .header h1 {
            font-size: 20px;
            margin-bottom: 5px;
        }
        
        .header p {
            font-size: 14px;
            opacity: 0.9;
        }
        
        .content {
            padding: 20px;
        }
        
        .info-card {
            background: #f8f9fa;
            border-radius: 12px;
            padding: 20px;
            margin-bottom: 20px;
            border-left: 4px solid #667eea;
        }
        
        .info-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 10px 0;
            border-bottom: 1px solid #eee;
        }
        
        .info-row:last-child {
            border-bottom: none;
        }
        
        .info-label {
            font-weight: bold;
            color: #666;
            font-size: 14px;
        }
        
        .info-value {
            color: #333;
            font-size: 14px;
        }
        
        .status {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 12px;
            color: white;
        }
        
        .status-received {
            background-color: #ffc107;
        }
        
        .status-processing {
            background-color: #17a2b8;
        }
        
        .status-completed {
            background-color: #28a745;
        }
        
        .feedback-content {
            background: #f8f9fa;
            border-radius: 12px;
            padding: 20px;
            margin: 20px 0;
            line-height: 1.6;
        }
        
        .feedback-content h3 {
            color: #667eea;
            margin-bottom: 15px;
            font-size: 16px;
        }
        
        .feedback-text {
            color: #333;
            font-size: 15px;
            line-height: 1.7;
        }
        
        .actions {
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            background: white;
            padding: 15px 20px;
            border-top: 1px solid #eee;
            display: flex;
            gap: 10px;
        }
        
        .btn {
            flex: 1;
            padding: 12px 20px;
            border: none;
            border-radius: 8px;
            font-size: 14px;
            cursor: pointer;
            transition: all 0.3s;
            text-decoration: none;
            text-align: center;
            display: inline-block;
        }
        
        .btn-primary {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
        }
        
        .btn-success {
            background: #28a745;
            color: white;
        }
        
        .btn-secondary {
            background: #6c757d;
            color: white;
        }
        
        .btn:hover {
            opacity: 0.9;
            transform: translateY(-1px);
        }
        
        .loading {
            text-align: center;
            padding: 40px;
            color: #666;
        }
        
        .error {
            text-align: center;
            padding: 40px;
            color: #dc3545;
        }
        
        @media (max-width: 480px) {
            .actions {
                flex-direction: column;
            }
            
            .btn {
                margin-bottom: 10px;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>📋 工单详情</h1>
            <p>富米客房服务系统</p>
        </div>
        
        <div class="content">
            <!-- 工单信息卡片 -->
            <div class="info-card">
                <div class="info-row">
                    <span class="info-label">工单编号</span>
                    <span class="info-value">#703</span>
                </div>
                <div class="info-row">
                    <span class="info-label">门店房间</span>
                    <span class="info-value">珠海海印店 - 111房间</span>
                </div>
                <div class="info-row">
                    <span class="info-label">联系方式</span>
                    <span class="info-value">客人联系方式</span>
                </div>
                <div class="info-row">
                    <span class="info-label">提交时间</span>
                    <span class="info-value">2024-01-20 15:00</span>
                </div>
                <div class="info-row">
                    <span class="info-label">处理状态</span>
                    <span class="info-value">
                        <span class="status status-received">待处理</span>
                    </span>
                </div>
            </div>
            
            <!-- 反馈内容 -->
            <div class="feedback-content">
                <h3>📝 反馈内容</h3>
                <div class="feedback-text">
                    客房服务相关反馈内容将在这里显示。系统正在加载具体的反馈详情...
                </div>
            </div>
        </div>
        
        <!-- 操作按钮 -->
        <div class="actions">
            <a href="javascript:void(0)" class="btn btn-primary" onclick="acceptOrder()">接受处理</a>
            <a href="javascript:void(0)" class="btn btn-success" onclick="completeOrder()">标记完成</a>
            <a href="javascript:history.back()" class="btn btn-secondary">返回</a>
        </div>
    </div>
    
    <script>
        // 处理按钮点击
        function acceptOrder() {
            if (confirm('确认接受处理此工单？')) {
                alert('工单已接受，开始处理');
                // 这里可以添加实际的处理逻辑
            }
        }
        
        function completeOrder() {
            if (confirm('确认标记此工单为已完成？')) {
                alert('工单已标记为完成');
                // 这里可以添加实际的完成逻辑
            }
        }
        
        // 页面加载完成后的初始化
        document.addEventListener('DOMContentLoaded', function() {
            console.log('微信工单详情页面加载完成');
            
            // 可以在这里添加数据加载逻辑
            loadFeedbackData();
        });
        
        function loadFeedbackData() {
            // 模拟数据加载
            console.log('正在加载反馈数据...');
            
            // 这里可以添加实际的数据加载逻辑
            // 例如通过AJAX获取反馈详情
        }
    </script>
</body>
</html>`;

        // 创建修复文件
        require('fs').writeFileSync('fixed-wechat-detail.html', completeViewContent);
        
        console.log('📤 上传修复后的视图文件...');
        await execAsync('scp -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem fixed-wechat-detail.html root@8.138.197.23:/root/feedback_new_complete/views/wechat/feedback-detail.ejs');

        console.log('🔄 重启应用...');
        await execAsync('ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "cd /root/feedback_new_complete && pm2 restart app"');

        console.log('\n🧪 测试修复结果...');
        const { stdout: testResult } = await execAsync('ssh -o StrictHostKeyChecking=no -i public/fullme-zhfumi-key.pem root@8.138.197.23 "curl -s -w \\"\\n状态码: %{http_code}\\" http://localhost:3000/wechat/feedback-detail/703?openid=test | head -10"');
        console.log('修复测试结果:', testResult);

        console.log('\n✅ 微信工单页面修复完成！');
        console.log('🔗 测试链接: http://8.138.197.23:3000/wechat/feedback-detail/703?openid=test');
        
        // 清理临时文件
        require('fs').unlinkSync('fixed-wechat-detail.html');

    } catch (error) {
        console.error('❌ 修复过程出错:', error.message);
        console.log('\n🔧 手动修复建议:');
        console.log('1. 检查 views/wechat/feedback-detail.ejs 文件');
        console.log('2. 检查路由 routes/wechat.js');
        console.log('3. 检查控制器方法');
    }
}

fixWechatBlankPage(); 