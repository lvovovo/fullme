/**
 * 历史数据同步控制器
 * 处理历史数据同步相关的HTTP请求
 */

const HistoricalDataSyncService = require('../services/HistoricalDataSyncService');
const LuopanHotel = require('../models/LuopanHotel');

// 创建单例服务实例
const syncService = new HistoricalDataSyncService();

class HistoricalSyncController {
    
    /**
     * 显示历史数据同步页面
     */
    static async showSyncPage(req, res) {
        try {
            // 获取基础数据
            const [hotels, statistics, syncHistory] = await Promise.all([
                LuopanHotel.findAll(),
                syncService.getDataStatistics(),
                syncService.getSyncHistory(10)
            ]);

            const progress = syncService.getProgress();

            res.render('luopan/historical-sync', {
                title: '历史数据同步 - 罗盘系统',
                currentPage: 'historical-sync',
                hotels: hotels,
                statistics: statistics,
                syncHistory: syncHistory,
                progress: progress,
                user: res.locals.user,
                isAuthenticated: res.locals.isAuthenticated
            });
        } catch (error) {
            console.error('显示历史数据同步页面失败:', error);
            res.status(500).render('error', {
                title: '页面加载失败',
                message: '无法加载历史数据同步页面',
                error: error.message
            });
        }
    }

    /**
     * 开始历史数据同步
     */
    static async startSync(req, res) {
        try {
            const { startDate, endDate, hotelIds } = req.body;

            // 参数验证
            if (!startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: '请提供开始日期和结束日期'
                });
            }

            // 日期格式验证
            const startDateObj = new Date(startDate);
            const endDateObj = new Date(endDate);
            
            if (isNaN(startDateObj.getTime()) || isNaN(endDateObj.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: '日期格式不正确'
                });
            }

            if (startDateObj > endDateObj) {
                return res.status(400).json({
                    success: false,
                    message: '开始日期不能晚于结束日期'
                });
            }

            // 检查日期范围是否合理（最多同步365天的数据）
            const daysDiff = Math.ceil((endDateObj - startDateObj) / (1000 * 60 * 60 * 24));
            if (daysDiff > 365) {
                return res.status(400).json({
                    success: false,
                    message: '单次同步最多支持365天的数据，请缩小日期范围'
                });
            }

            // 解析酒店ID列表
            const selectedHotelIds = Array.isArray(hotelIds) ? hotelIds : 
                                   (hotelIds ? hotelIds.split(',').filter(id => id.trim()) : []);

            console.log(`开始历史数据同步: ${startDate} 到 ${endDate}, 酒店: ${selectedHotelIds.length > 0 ? selectedHotelIds.join(',') : '全部'}`);

            // 异步启动同步任务
            syncService.startSync(startDate, endDate, selectedHotelIds)
                .then(result => {
                    console.log('历史数据同步完成:', result);
                })
                .catch(error => {
                    console.error('历史数据同步失败:', error);
                });

            res.json({
                success: true,
                message: '历史数据同步任务已启动',
                progress: syncService.getProgress()
            });

        } catch (error) {
            console.error('启动历史数据同步失败:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }

    /**
     * 停止历史数据同步
     */
    static async stopSync(req, res) {
        try {
            const stopped = syncService.stopSync();

            res.json({
                success: true,
                message: stopped ? '同步任务已停止' : '没有正在运行的同步任务',
                progress: syncService.getProgress()
            });
        } catch (error) {
            console.error('停止历史数据同步失败:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }

    /**
     * 获取同步进度
     */
    static async getProgress(req, res) {
        try {
            const progress = syncService.getProgress();
            res.json({
                success: true,
                progress: progress
            });
        } catch (error) {
            console.error('获取同步进度失败:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }

    /**
     * 获取同步历史记录
     */
    static async getSyncHistory(req, res) {
        try {
            const limit = parseInt(req.query.limit) || 50;
            const history = await syncService.getSyncHistory(limit);

            res.json({
                success: true,
                data: history
            });
        } catch (error) {
            console.error('获取同步历史失败:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }

    /**
     * 获取数据统计信息
     */
    static async getStatistics(req, res) {
        try {
            const statistics = await syncService.getDataStatistics();

            res.json({
                success: true,
                data: statistics
            });
        } catch (error) {
            console.error('获取数据统计失败:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }

    /**
     * 清理历史数据
     */
    static async cleanupData(req, res) {
        try {
            const { beforeDate } = req.body;

            if (!beforeDate) {
                return res.status(400).json({
                    success: false,
                    message: '请提供清理截止日期'
                });
            }

            // 日期格式验证
            const beforeDateObj = new Date(beforeDate);
            if (isNaN(beforeDateObj.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: '日期格式不正确'
                });
            }

            // 防止清理太近的数据
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            
            if (beforeDateObj > thirtyDaysAgo) {
                return res.status(400).json({
                    success: false,
                    message: '为了数据安全，只能清理30天前的数据'
                });
            }

            const result = await syncService.cleanupData(beforeDate);

            res.json({
                success: true,
                message: `成功清理 ${result.deletedRecords} 条历史数据`,
                data: result
            });

        } catch (error) {
            console.error('清理历史数据失败:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }

    /**
     * 获取同步日志
     */
    static async getSyncLogs(req, res) {
        try {
            const progress = syncService.getProgress();
            const logs = progress.logs || [];

            // 根据查询参数过滤日志
            const level = req.query.level;
            const filteredLogs = level ? 
                logs.filter(log => log.level === level) : 
                logs;

            res.json({
                success: true,
                data: {
                    logs: filteredLogs.slice(-200), // 只返回最近200条
                    totalCount: filteredLogs.length
                }
            });
        } catch (error) {
            console.error('获取同步日志失败:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }

    /**
     * 测试单个酒店数据同步
     */
    static async testHotelSync(req, res) {
        try {
            const { hotelId, date } = req.body;

            if (!hotelId || !date) {
                return res.status(400).json({
                    success: false,
                    message: '请提供酒店ID和日期'
                });
            }

            // 创建测试用的服务实例
            const testService = new HistoricalDataSyncService();
            
            await testService.syncHotelDayData(hotelId, date);

            res.json({
                success: true,
                message: `酒店 ${hotelId} 在 ${date} 的数据同步测试完成`
            });

        } catch (error) {
            console.error('测试酒店数据同步失败:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
}

module.exports = HistoricalSyncController;