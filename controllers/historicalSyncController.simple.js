/**
 * 简化版历史数据同步控制器 - 用于调试
 */

class HistoricalSyncController {
    /**
     * 显示历史数据同步页面 - 简化版
     */
    static async showSyncPage(req, res) {
        try {
            console.log('=== 超简化版控制器开始 ===');
            console.log('用户会话:', req.session.userId);
            console.log('用户信息:', res.locals.user);
            
            // 不渲染模板，直接返回HTML
            res.status(200).send(`
                <html>
                <head><title>历史数据同步测试</title></head>
                <body>
                    <h1>历史数据同步页面</h1>
                    <p>用户ID: ${req.session.userId}</p>
                    <p>用户名: ${res.locals.user ? res.locals.user.username : 'N/A'}</p>
                    <p>时间: ${new Date().toISOString()}</p>
                    <a href="/dashboard">返回仪表板</a>
                </body>
                </html>
            `);
            
            console.log('=== 超简化版控制器成功 ===');
        } catch (error) {
            console.error('=== 超简化版控制器错误 ===');
            console.error('错误消息:', error.message);
            console.error('错误堆栈:', error.stack);
            console.error('========================');
            
            res.status(500).send('控制器错误: ' + error.message);
        }
    }
}

module.exports = HistoricalSyncController;