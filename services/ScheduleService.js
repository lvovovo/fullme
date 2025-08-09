/**
 * 罗盘酒店管理系统 - 定时任务调度服务
 * 负责每天9点自动同步各门店昨天数据，并累计月营收
 */

const cron = require('node-cron');
const DataSyncService = require('./DataSyncService');
const DashboardDataService = require('./DashboardDataService');
const LuopanAPIService = require('./LuopanAPIService');
const { getDatabase } = require('../config/database');

class ScheduleService {
    constructor() {
        this.dataSyncService = new DataSyncService();
        this.dashboardDataService = new DashboardDataService();
        this.apiService = new LuopanAPIService();
        this.scheduledJobs = new Map();
        this.isRunning = false;
    }

    /**
     * 启动所有定时任务
     */
    start() {
        if (this.isRunning) {
            console.log('⚠️ 定时任务已在运行中');
            return;
        }

        console.log('🕒 启动定时任务调度器...');
        
        // 每天上午9点执行昨天数据同步
        const dailySyncJob = cron.schedule('0 9 * * *', async () => {
            console.log('⏰ 定时任务触发 - 同步昨天数据');
            await this.syncYesterdayData();
        }, {
            scheduled: false,
            timezone: 'Asia/Shanghai'
        });

        this.scheduledJobs.set('dailySync', dailySyncJob);
        dailySyncJob.start();

        // 每月1号上午10点更新月营收统计
        const monthlyRevenueJob = cron.schedule('0 10 1 * *', async () => {
            console.log('⏰ 定时任务触发 - 更新月营收统计');
            await this.updateMonthlyRevenue();
        }, {
            scheduled: false,
            timezone: 'Asia/Shanghai'
        });

        this.scheduledJobs.set('monthlyRevenue', monthlyRevenueJob);
        monthlyRevenueJob.start();

        // 每天上午9:30推送每日经营报告
        const dailyReportJob = cron.schedule('30 9 * * *', async () => {
            console.log('⏰ 定时任务触发 - 推送每日经营报告');
            await this.sendDailyReport();
        }, {
            scheduled: false,
            timezone: 'Asia/Shanghai'
        });

        this.scheduledJobs.set('dailyReport', dailyReportJob);
        dailyReportJob.start();

        this.isRunning = true;
        console.log('✅ 定时任务调度器启动成功');
        console.log('📅 每日同步: 09:00 (同步昨天数据)');
        console.log('📅 月度统计: 每月1号 10:00 (更新月营收)');
        console.log('📅 每日报告: 09:30 (推送昨天经营数据)');
    }

    /**
     * 停止所有定时任务
     */
    stop() {
        console.log('🛑 停止定时任务调度器...');
        
        for (const [name, job] of this.scheduledJobs) {
            job.stop();
            console.log(`🛑 已停止任务: ${name}`);
        }
        
        this.scheduledJobs.clear();
        this.isRunning = false;
        console.log('✅ 定时任务调度器已停止');
    }

    /**
     * 同步昨天的数据
     */
    async syncYesterdayData() {
        const taskName = 'dailySync';
        
        try {
            console.log('🚀 开始同步昨天数据...');
            
            // 计算昨天的日期
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            const dateStr = yesterday.toISOString().split('T')[0]; // YYYY-MM-DD格式
            
            console.log(`📅 同步日期: ${dateStr}`);
            
            // 直接执行数据同步，但不依赖DataSyncService的日志功能
            const result = await this.dataSyncService.syncDataByDate(dateStr);
            
            if (result.success) {
                console.log('✅ 昨天数据同步完成');
                console.log(`📊 同步统计: 总计${result.summary.totalHotels}个酒店, 成功${result.summary.successCount}个`);
                
                // 同步完成后立即更新月营收统计
                await this.updateMonthlyRevenue(yesterday.getFullYear(), yesterday.getMonth() + 1);
                
                // 记录成功日志
                await this.logScheduleTask('dailySync', 'success', {
                    date: dateStr,
                    summary: result.summary
                });
                
            } else {
                console.error('❌ 昨天数据同步失败:', result.error);
                await this.logScheduleTask('dailySync', 'error', {
                    date: dateStr,
                    error: result.error
                });
            }
            
        } catch (error) {
            console.error('❌ 同步昨天数据时发生错误:', error.message);
            
            // 尝试直接调用API同步，绕过DataSyncService的日志问题
            try {
                const yesterday = new Date();
                yesterday.setDate(yesterday.getDate() - 1);
                const dateStr = yesterday.toISOString().split('T')[0];
                
                console.log('🔄 尝试直接API同步...');
                
                // 获取所有酒店列表
                const hotels = await this.dataSyncService.apiService.getSubHotelList();
                
                const validHotels = hotels.filter(hotel => 
                    !this.dataSyncService.excludedHotels.includes(hotel.hotel_id)
                );
                
                let successCount = 0;
                let errorCount = 0;
                
                // 直接同步数据到数据库，跳过sync_logs表
                for (const hotel of validHotels) {
                    try {
                        const [roomStats, revenue] = await Promise.all([
                            this.dataSyncService.apiService.getHotelDailyRoomRent(hotel.hotel_id, dateStr),
                            this.dataSyncService.apiService.getHotelDailyRevenue(hotel.hotel_id, dateStr)
                        ]);
                        
                        if (roomStats && typeof roomStats === 'object') {
                            await this.dataSyncService.saveRoomStatsToDatabase({
                                hotelId: hotel.hotel_id,
                                date: dateStr,
                                totalRooms: roomStats.total_room || 0,
                                rentRooms: roomStats.rent_room || 0,
                                occupancyRate: roomStats.rent_ratio || 0,
                                rawApiData: JSON.stringify(roomStats)
                            });
                        }
                        
                        if (revenue && typeof revenue === 'object') {
                            await this.dataSyncService.saveRevenueStatsToDatabase({
                                hotelId: hotel.hotel_id,
                                date: dateStr,
                                totalRevenue: revenue.total_revenue || 0,
                                rawApiData: JSON.stringify(revenue)
                            });
                        }
                        
                        successCount++;
                    } catch (hotelError) {
                        console.error(`❌ 酒店${hotel.hotel_id}同步失败:`, hotelError.message);
                        errorCount++;
                    }
                }
                
                console.log(`✅ 直接API同步完成: ${successCount}成功, ${errorCount}失败`);
                
                // 同步完成后立即更新月营收统计
                await this.updateMonthlyRevenue(yesterday.getFullYear(), yesterday.getMonth() + 1);
                
                await this.logScheduleTask('dailySync', 'success', {
                    date: dateStr,
                    successCount,
                    errorCount,
                    method: 'direct_api_sync'
                });
                
            } catch (directSyncError) {
                console.error('❌ 直接API同步也失败:', directSyncError.message);
                await this.logScheduleTask('dailySync', 'error', {
                    error: directSyncError.message,
                    method: 'direct_api_sync'
                });
            }
        }
    }

    /**
     * 更新月营收统计
     */
    async updateMonthlyRevenue(year = null, month = null) {
        const taskName = 'monthlyRevenue';
        
        try {
            console.log('📊 开始更新月营收统计...');
            
            // 如果没有指定年月，使用上个月
            if (!year || !month) {
                const now = new Date();
                if (now.getMonth() === 0) {
                    year = now.getFullYear() - 1;
                    month = 12;
                } else {
                    year = now.getFullYear();
                    month = now.getMonth();
                }
            }
            
            console.log(`📅 统计月份: ${year}年${month}月`);
            
            // 获取该月所有营收数据
            const monthlyData = await this.getMonthlyRevenueData(year, month);
            
            // 计算每个酒店的月营收
            const hotelRevenues = new Map();
            let totalMonthlyRevenue = 0;
            
            for (const record of monthlyData) {
                const hotelId = record.hotel_id;
                const revenue = parseFloat(record.total_revenue) || 0;
                
                if (!hotelRevenues.has(hotelId)) {
                    hotelRevenues.set(hotelId, {
                        hotelId,
                        hotelName: record.hotel_name || hotelId,
                        totalRevenue: 0,
                        dayCount: 0
                    });
                }
                
                const hotelData = hotelRevenues.get(hotelId);
                hotelData.totalRevenue += revenue;
                hotelData.dayCount += 1;
                totalMonthlyRevenue += revenue;
            }
            
            // 保存月营收统计到数据库
            for (const [hotelId, data] of hotelRevenues) {
                await this.saveMonthlyRevenue({
                    hotelId: data.hotelId,
                    year,
                    month,
                    totalRevenue: data.totalRevenue,
                    dayCount: data.dayCount,
                    averageDailyRevenue: data.totalRevenue / data.dayCount
                });
            }
            
            console.log('✅ 月营收统计更新完成');
            console.log(`💰 总营收: ¥${totalMonthlyRevenue.toFixed(2)}`);
            console.log(`🏨 涉及酒店: ${hotelRevenues.size}个`);
            
            // 记录成功日志
            await this.logScheduleTask('monthlyRevenue', 'success', {
                year,
                month,
                totalRevenue: totalMonthlyRevenue,
                hotelCount: hotelRevenues.size
            });
            
        } catch (error) {
            console.error('❌ 更新月营收统计时发生错误:', error.message);
            
            await this.logScheduleTask('monthlyRevenue', 'error', {
                year,
                month,
                error: error.message
            });
        }
    }

    /**
     * 获取指定月份的营收数据
     */
    async getMonthlyRevenueData(year, month) {
        const db = await getDatabase();
        
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT 
                    rs.hotel_id,
                    lh.hotel_name,
                    rs.date,
                    rs.total_revenue
                FROM revenue_stats rs
                LEFT JOIN luopan_hotels lh ON rs.hotel_id = lh.hotel_id
                WHERE strftime('%Y', rs.date) = ? 
                AND strftime('%m', rs.date) = ?
                ORDER BY rs.hotel_id, rs.date
            `;
            
            const monthStr = month.toString().padStart(2, '0');
            
            db.all(sql, [year.toString(), monthStr], (err, rows) => {
                if (err) {
                    console.error('❌ 获取月营收数据失败:', err.message);
                    reject(err);
                } else {
                    resolve(rows || []);
                }
            });
        });
    }

    /**
     * 保存月营收统计到数据库
     */
    async saveMonthlyRevenue(data) {
        const db = await getDatabase();
        
        return new Promise((resolve, reject) => {
            const sql = `
                INSERT OR REPLACE INTO monthly_revenue_stats
                (hotel_id, year, month, total_revenue, day_count, average_daily_revenue, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
            `;
            
            db.run(sql, [
                data.hotelId,
                data.year,
                data.month,
                data.totalRevenue,
                data.dayCount,
                data.averageDailyRevenue
            ], function(err) {
                if (err) {
                    console.error('❌ 保存月营收统计失败:', err.message);
                    reject(err);
                } else {
                    console.log(`✅ 月营收统计已保存: ${data.hotelId} - ${data.year}年${data.month}月`);
                    resolve(this.lastID);
                }
            });
        });
    }

    /**
     * 记录定时任务执行日志
     */
    async logScheduleTask(taskName, status, details = {}) {
        const db = await getDatabase();
        
        return new Promise((resolve, reject) => {
            const sql = `
                INSERT INTO schedule_logs
                (task_name, status, details, executed_at)
                VALUES (?, ?, ?, datetime('now'))
            `;
            
            db.run(sql, [
                taskName,
                status,
                JSON.stringify(details)
            ], function(err) {
                if (err) {
                    console.error('❌ 保存定时任务日志失败:', err.message);
                    reject(err);
                } else {
                    resolve(this.lastID);
                }
            });
        });
    }

    /**
     * 发送每日经营报告
     */
    async sendDailyReport() {
        const taskName = 'dailyReport';
        
        try {
            console.log('📊 开始推送每日经营报告...');
            
            // 获取昨天的数据
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            const dateStr = yesterday.toISOString().split('T')[0];
            
            console.log(`📅 报告日期: ${dateStr}`);
            
            // 获取首页数据
            const dashboardResult = await this.dashboardDataService.getDashboardData(dateStr);
            
            if (dashboardResult.success) {
                // 格式化为企业微信推送数据
                const reportData = this.dashboardDataService.formatForWechatPush(dashboardResult.data);
                
                console.log('✅ 每日经营报告数据准备完成');
                console.log(`📊 报告数据: ${reportData.totalHotels}家酒店, 总营收¥${reportData.totalRevenue.toLocaleString()}, 平均入住率${reportData.avgOccupancy.toFixed(1)}%`);
                
                // 记录成功日志
                await this.logScheduleTask('dailyReport', 'success', {
                    date: dateStr,
                    totalHotels: reportData.totalHotels,
                    totalRevenue: reportData.totalRevenue,
                    avgOccupancy: reportData.avgOccupancy
                });
                
            } else {
                console.error('❌ 获取首页数据失败:', dashboardResult.error);
                await this.logScheduleTask('dailyReport', 'error', {
                    date: dateStr,
                    error: dashboardResult.error
                });
            }
            
        } catch (error) {
            console.error('❌ 推送每日经营报告时发生错误:', error.message);
            
            await this.logScheduleTask('dailyReport', 'error', {
                error: error.message
            });
        }
    }

    /**
     * 手动触发昨天数据同步（用于测试）
     */
    async manualSyncYesterday() {
        console.log('🔧 手动触发昨天数据同步...');
        await this.syncYesterdayData();
    }

    /**
     * 手动触发月营收更新（用于测试）
     */
    async manualUpdateMonthlyRevenue(year, month) {
        console.log('🔧 手动触发月营收更新...');
        await this.updateMonthlyRevenue(year, month);
    }

    /**
     * 手动触发每日报告推送（用于测试）
     */
    async manualSendDailyReport() {
        console.log('🔧 手动触发每日报告推送...');
        await this.sendDailyReport();
    }

    /**
     * 获取定时任务状态
     */
    getStatus() {
        return {
            isRunning: this.isRunning,
            activeJobs: Array.from(this.scheduledJobs.keys()),
            startTime: this.startTime,
            timezone: 'Asia/Shanghai'
        };
    }

    /**
     * 获取定时任务执行历史
     */
    async getTaskHistory(taskName = null, limit = 10) {
        const db = await getDatabase();
        
        return new Promise((resolve, reject) => {
            let sql = `
                SELECT * FROM schedule_logs
                ${taskName ? 'WHERE task_name = ?' : ''}
                ORDER BY executed_at DESC
                LIMIT ?
            `;
            
            const params = taskName ? [taskName, limit] : [limit];
            
            db.all(sql, params, (err, rows) => {
                if (err) {
                    console.error('❌ 获取定时任务历史失败:', err.message);
                    reject(err);
                } else {
                    const history = rows.map(row => ({
                        id: row.id,
                        taskName: row.task_name,
                        status: row.status,
                        details: row.details ? JSON.parse(row.details) : {},
                        executedAt: row.executed_at
                    }));
                    resolve(history);
                }
            });
        });
    }
}

module.exports = ScheduleService;