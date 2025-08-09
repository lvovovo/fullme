/**
 * 历史数据同步服务
 * 负责从罗盘系统同步历史经营数据
 */

const LuopanAPIService = require('./LuopanAPIService');
const LuopanHotel = require('../models/LuopanHotel');
const LuopanRoomStats = require('../models/LuopanRoomStats');
const LuopanRevenueStats = require('../models/LuopanRevenueStats');
const { query } = require('../config/database');

class HistoricalDataSyncService {
    constructor() {
        this.apiService = new LuopanAPIService();
        this.isRunning = false;
        this.currentTask = null;
        this.progress = {
            total: 0,
            completed: 0,
            failed: 0,
            currentHotel: '',
            currentDate: '',
            status: 'idle' // idle, running, completed, error
        };
        
        console.log('📊 HistoricalDataSyncService初始化完成');
    }

    /**
     * 自动同步前两天的数据（仪表板增强功能）
     * @returns {Object} 同步结果
     */
    async syncLastTwoDays() {
        const today = new Date();
        const dates = [];
        
        // 获取前两天的日期
        for (let i = 1; i <= 2; i++) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            dates.push(date.toISOString().split('T')[0]);
        }
        
        console.log(`🔄 开始同步前两天数据: ${dates.join(', ')}`);
        
        try {
            this.progress.status = 'running';
            this.progress.total = dates.length;
            this.progress.completed = 0;
            this.progress.failed = 0;
            
            const results = [];
            
            for (const date of dates) {
                this.progress.currentDate = date;
                console.log(`📅 同步日期: ${date}`);
                
                try {
                    const result = await this.syncSingleDate(date);
                    results.push({
                        date,
                        success: true,
                        ...result
                    });
                    this.progress.completed++;
                } catch (error) {
                    console.error(`❌ 同步日期 ${date} 失败:`, error);
                    results.push({
                        date,
                        success: false,
                        error: error.message
                    });
                    this.progress.failed++;
                }
            }
            
            this.progress.status = 'completed';
            
            return {
                success: true,
                message: `前两天数据同步完成`,
                syncDates: dates,
                results: results,
                summary: {
                    total: dates.length,
                    succeeded: results.filter(r => r.success).length,
                    failed: results.filter(r => !r.success).length
                }
            };
            
        } catch (error) {
            this.progress.status = 'error';
            console.error('❌ 前两天数据同步失败:', error);
            throw error;
        }
    }

    /**
     * 同步单个日期的所有酒店数据
     * @param {string} date - 日期 (YYYY-MM-DD)
     * @returns {Object} 同步结果
     */
    async syncSingleDate(date) {
        try {
            // 获取所有活跃酒店
            const hotels = await LuopanHotel.findAll();
            const activeHotels = hotels.filter(hotel => 
                hotel.status === 'active' && hotel.hotel_id.startsWith('cng')
            );
            
            let syncedHotels = 0;
            let failedHotels = 0;
            let skippedHotels = 0;
            const hotelResults = [];
            
            for (const hotel of activeHotels) {
                this.progress.currentHotel = hotel.hotel_name;
                
                try {
                    // 检查是否已存在该日期的数据
                    const [existingRoomStats, existingRevenueStats] = await Promise.all([
                        LuopanRoomStats.findByDate(date, hotel.hotel_id),
                        LuopanRevenueStats.findByDate(date, hotel.hotel_id)
                    ]);
                    
                    // 如果数据已存在，跳过
                    if (existingRoomStats.length > 0 && existingRevenueStats.length > 0) {
                        console.log(`⏭️ 跳过 ${hotel.hotel_name} (${date}) - 数据已存在`);
                        skippedHotels++;
                        hotelResults.push({
                            hotelId: hotel.hotel_id,
                            hotelName: hotel.hotel_name,
                            status: 'skipped',
                            reason: '数据已存在'
                        });
                        continue;
                    }
                    
                    // 调用罗盘API获取数据
                    const [roomData, revenueData] = await Promise.all([
                        this.apiService.getHotelDailyRoomRent(hotel.hotel_id, date),
                        this.apiService.getHotelDailyRevenue(hotel.hotel_id, date)
                    ]);
                    
                    // 保存房间统计数据
                    if (roomData && !roomData.error && !existingRoomStats.length) {
                        await LuopanRoomStats.create({
                            hotel_id: hotel.hotel_id,
                            date: date,
                            total_rooms: roomData.total_room || 0,
                            rent_rooms: roomData.rent_room || 0,
                            hourly_rooms: roomData.hourly_room || 0,
                            occupancy_rate: roomData.rent_ratio || 0
                        });
                        console.log(`✅ 保存房间统计: ${hotel.hotel_name} ${date} - 总房间${roomData.total_room}，出租${roomData.rent_room}，入住率${roomData.rent_ratio}%`);
                    }
                    
                    // 保存收入统计数据
                    if (revenueData && !revenueData.error && !existingRevenueStats.length) {
                        await LuopanRevenueStats.create({
                            hotel_id: hotel.hotel_id,
                            date: date,
                            total_revenue: revenueData.total_revenue || 0,
                            room_fee_revenue: revenueData.room_fee_revenue || 0,
                            extra_revenue: revenueData.extra_revenue || 0,
                            hourly_room_revenue: revenueData.hourly_room_revenue || 0
                        });
                        console.log(`✅ 保存收入统计: ${hotel.hotel_name} ${date} - 总收入¥${revenueData.total_revenue}`);
                    }
                    
                    syncedHotels++;
                    hotelResults.push({
                        hotelId: hotel.hotel_id,
                        hotelName: hotel.hotel_name,
                        status: 'success'
                    });
                    
                    console.log(`✅ ${hotel.hotel_name} (${date}) 同步成功`);
                    
                } catch (hotelError) {
                    failedHotels++;
                    hotelResults.push({
                        hotelId: hotel.hotel_id,
                        hotelName: hotel.hotel_name,
                        status: 'failed',
                        error: hotelError.message
                    });
                    
                    console.error(`❌ ${hotel.hotel_name} (${date}) 同步失败:`, hotelError.message);
                }
                
                // 添加延迟避免API限制
                await new Promise(resolve => setTimeout(resolve, 100));
            }
            
            return {
                date,
                totalHotels: activeHotels.length,
                syncedHotels,
                failedHotels,
                skippedHotels,
                hotelResults
            };
            
        } catch (error) {
            console.error(`❌ 同步日期 ${date} 时发生错误:`, error);
            throw error;
        }
    }

    /**
     * 获取当前同步进度
     */
    getProgress() {
        return {
            ...this.progress,
            percentage: this.progress.total > 0 ? 
                Math.round((this.progress.completed / this.progress.total) * 100) : 0
        };
    }

    /**
     * 开始历史数据同步
     * @param {string} startDate - 开始日期 (YYYY-MM-DD)
     * @param {string} endDate - 结束日期 (YYYY-MM-DD)
     * @param {Array} hotelIds - 要同步的酒店ID列表，为空则同步所有酒店
     */
    async startSync(startDate, endDate, hotelIds = []) {
        if (this.isRunning) {
            throw new Error('同步任务已在运行中，请等待当前任务完成');
        }

        try {
            this.isRunning = true;
            this.progress = {
                total: 0,
                completed: 0,
                failed: 0,
                currentHotel: '',
                currentDate: '',
                status: 'running',
                startTime: new Date().toISOString(),
                logs: []
            };

            this.addLog('info', `开始历史数据同步: ${startDate} 到 ${endDate}`);

            // 获取要同步的酒店列表
            const hotels = await this.getHotelsToSync(hotelIds);
            this.addLog('info', `找到 ${hotels.length} 个酒店需要同步`);

            // 计算总任务数
            const dateRange = this.getDateRange(startDate, endDate);
            this.progress.total = hotels.length * dateRange.length;
            this.addLog('info', `总任务数: ${this.progress.total} (${hotels.length}个酒店 × ${dateRange.length}天)`);

            // 开始同步每个酒店的每一天数据
            for (const hotel of hotels) {
                if (!this.isRunning) break; // 检查是否被停止

                this.progress.currentHotel = hotel.hotel_name || hotel.hotel_id;
                this.addLog('info', `开始同步酒店: ${this.progress.currentHotel}`);

                for (const date of dateRange) {
                    if (!this.isRunning) break; // 检查是否被停止

                    this.progress.currentDate = date;
                    
                    try {
                        await this.syncHotelDayData(hotel.hotel_id, date);
                        this.progress.completed++;
                        this.addLog('success', `✅ ${hotel.hotel_name || hotel.hotel_id} ${date} 同步成功`);
                    } catch (error) {
                        this.progress.failed++;
                        this.addLog('error', `❌ ${hotel.hotel_name || hotel.hotel_id} ${date} 同步失败: ${error.message}`);
                    }

                    // 短暂延迟避免API限流
                    await this.sleep(200);
                }
            }

            this.progress.status = 'completed';
            this.progress.endTime = new Date().toISOString();
            this.addLog('info', `历史数据同步完成! 成功: ${this.progress.completed}, 失败: ${this.progress.failed}`);

            return {
                success: true,
                progress: this.getProgress()
            };

        } catch (error) {
            this.progress.status = 'error';
            this.progress.error = error.message;
            this.addLog('error', `同步任务失败: ${error.message}`);
            throw error;
        } finally {
            this.isRunning = false;
        }
    }

    /**
     * 停止同步任务
     */
    stopSync() {
        if (this.isRunning) {
            this.isRunning = false;
            this.progress.status = 'stopped';
            this.addLog('warning', '同步任务已被手动停止');
            return true;
        }
        return false;
    }

    /**
     * 同步单个酒店某一天的数据
     */
    async syncHotelDayData(hotelId, date) {
        try {
            // 并行获取房间统计和收入统计
            const [roomData, revenueData] = await Promise.all([
                this.apiService.getHotelDailyRoomRent(hotelId, date),
                this.apiService.getHotelDailyRevenue(hotelId, date)
            ]);

            // 保存房间统计数据
            if (roomData && !roomData.error) {
                await this.saveRoomStats(hotelId, date, roomData);
            }

            // 保存收入统计数据
            if (revenueData && !revenueData.error) {
                await this.saveRevenueStats(hotelId, date, revenueData);
            }

        } catch (error) {
            console.error(`同步 ${hotelId} ${date} 数据失败:`, error);
            throw error;
        }
    }

    /**
     * 保存房间统计数据
     */
    async saveRoomStats(hotelId, date, roomData) {
        try {
            const statsData = {
                hotel_id: hotelId,
                date: date,
                total_rooms: roomData.total_room || 0,
                rent_rooms: roomData.rent_room || 0,
                hourly_rooms: roomData.hourly_room || 0,
                occupancy_rate: roomData.rent_ratio || 0,
                raw_api_data: JSON.stringify(roomData)
            };

            // 使用 INSERT OR REPLACE 避免重复数据
            const sql = `
                INSERT OR REPLACE INTO luopan_room_stats 
                (hotel_id, date, total_rooms, rent_rooms, hourly_rooms, occupancy_rate, raw_api_data, sync_time)
                VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
            `;

            await query(sql, [
                statsData.hotel_id,
                statsData.date,
                statsData.total_rooms,
                statsData.rent_rooms,
                statsData.hourly_rooms,
                statsData.occupancy_rate,
                statsData.raw_api_data
            ]);

        } catch (error) {
            console.error('保存房间统计数据失败:', error);
            throw error;
        }
    }

    /**
     * 保存收入统计数据
     */
    async saveRevenueStats(hotelId, date, revenueData) {
        try {
            const statsData = {
                hotel_id: hotelId,
                date: date,
                total_revenue: revenueData.total_revenue || 0,
                room_fee_revenue: revenueData.room_fee_revenue || 0,
                extra_revenue: revenueData.extra_revenue || 0,
                hourly_room_revenue: revenueData.hourly_room_revenue || 0,
                raw_api_data: JSON.stringify(revenueData)
            };

            // 使用 INSERT OR REPLACE 避免重复数据
            const sql = `
                INSERT OR REPLACE INTO luopan_revenue_stats 
                (hotel_id, date, total_revenue, room_fee_revenue, extra_revenue, hourly_room_revenue, raw_api_data, sync_time)
                VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
            `;

            await query(sql, [
                statsData.hotel_id,
                statsData.date,
                statsData.total_revenue,
                statsData.room_fee_revenue,
                statsData.extra_revenue,
                statsData.hourly_room_revenue,
                statsData.raw_api_data
            ]);

        } catch (error) {
            console.error('保存收入统计数据失败:', error);
            throw error;
        }
    }

    /**
     * 获取要同步的酒店列表
     */
    async getHotelsToSync(hotelIds = []) {
        try {
            if (hotelIds.length > 0) {
                // 同步指定的酒店
                const hotels = [];
                for (const hotelId of hotelIds) {
                    const hotelData = await LuopanHotel.findByHotelId(hotelId);
                    if (hotelData) {
                        hotels.push(hotelData);
                    }
                }
                return hotels;
            } else {
                // 同步所有活跃酒店
                return await LuopanHotel.findAll();
            }
        } catch (error) {
            console.error('获取酒店列表失败:', error);
            throw error;
        }
    }

    /**
     * 生成日期范围数组
     */
    getDateRange(startDate, endDate) {
        const dates = [];
        const currentDate = new Date(startDate);
        const endDateObj = new Date(endDate);

        while (currentDate <= endDateObj) {
            dates.push(currentDate.toISOString().split('T')[0]);
            currentDate.setDate(currentDate.getDate() + 1);
        }

        return dates;
    }

    /**
     * 添加日志
     */
    addLog(level, message) {
        const logEntry = {
            time: new Date().toISOString(),
            level: level, // info, success, warning, error
            message: message
        };

        if (!this.progress.logs) {
            this.progress.logs = [];
        }

        this.progress.logs.push(logEntry);
        
        // 只保留最近1000条日志
        if (this.progress.logs.length > 1000) {
            this.progress.logs = this.progress.logs.slice(-1000);
        }

        // 同时输出到控制台
        const timestamp = new Date().toLocaleTimeString();
        switch (level) {
            case 'error':
                console.error(`[${timestamp}] ❌ ${message}`);
                break;
            case 'warning':
                console.warn(`[${timestamp}] ⚠️ ${message}`);
                break;
            case 'success':
                console.log(`[${timestamp}] ✅ ${message}`);
                break;
            default:
                console.log(`[${timestamp}] ℹ️ ${message}`);
        }
    }

    /**
     * 延迟函数
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * 获取同步历史记录
     */
    async getSyncHistory(limit = 20) {
        try {
            const sql = `
                SELECT 
                    'room_stats' as data_type,
                    hotel_id,
                    date,
                    sync_time,
                    'room' as category
                FROM luopan_room_stats
                UNION ALL
                SELECT 
                    'revenue_stats' as data_type,
                    hotel_id,
                    date,
                    sync_time,
                    'revenue' as category
                FROM luopan_revenue_stats
                ORDER BY sync_time DESC
                LIMIT ?
            `;

            const rows = await query(sql, [limit]);
            return rows;
        } catch (error) {
            console.error('获取同步历史失败:', error);
            throw error;
        }
    }

    /**
     * 获取数据统计信息
     */
    async getDataStatistics() {
        try {
            const [roomStatsCount, revenueStatsCount, dateRange, hotelCount] = await Promise.all([
                // 房间统计数据量
                query('SELECT COUNT(*) as count FROM luopan_room_stats'),
                // 收入统计数据量
                query('SELECT COUNT(*) as count FROM luopan_revenue_stats'),
                // 数据日期范围
                query(`
                    SELECT 
                        MIN(date) as min_date, 
                        MAX(date) as max_date 
                    FROM (
                        SELECT date FROM luopan_room_stats
                        UNION
                        SELECT date FROM luopan_revenue_stats
                    )
                `),
                // 酒店数量
                query('SELECT COUNT(*) as count FROM luopan_hotels WHERE status = "active"')
            ]);

            return {
                roomStatsCount: roomStatsCount[0]?.count || 0,
                revenueStatsCount: revenueStatsCount[0]?.count || 0,
                dateRange: {
                    minDate: dateRange[0]?.min_date || null,
                    maxDate: dateRange[0]?.max_date || null
                },
                activeHotelCount: hotelCount[0]?.count || 0
            };
        } catch (error) {
            console.error('获取数据统计失败:', error);
            throw error;
        }
    }

    /**
     * 清理历史数据
     */
    async cleanupData(beforeDate) {
        try {
            const [roomResult, revenueResult] = await Promise.all([
                query('DELETE FROM luopan_room_stats WHERE date < ?', [beforeDate]),
                query('DELETE FROM luopan_revenue_stats WHERE date < ?', [beforeDate])
            ]);

            const totalDeleted = (roomResult.changes || 0) + (revenueResult.changes || 0);
            this.addLog('info', `清理 ${beforeDate} 之前的历史数据，共删除 ${totalDeleted} 条记录`);

            return {
                success: true,
                deletedRecords: totalDeleted,
                roomStatsDeleted: roomResult.changes || 0,
                revenueStatsDeleted: revenueResult.changes || 0
            };
        } catch (error) {
            console.error('清理历史数据失败:', error);
            throw error;
        }
    }
}

module.exports = HistoricalDataSyncService;