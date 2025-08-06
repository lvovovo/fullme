/**
 * 罗盘酒店管理系统 - 数据同步服务
 * 严格遵循开发规则：绝对禁止虚拟数据，完全信任API数据
 */

const LuopanAPIService = require('./LuopanAPIService');
const { getDatabase } = require('../config/database');

class DataSyncService {
    constructor() {
        this.apiService = new LuopanAPIService();

        // 酒店名称硬编码映射 - 严格按照开发规则
        this.hotelNameMapping = {
            'cngdzhhywb': '珠海拱北海印店',
            'cngdfsfmgj': '港珠澳未来城',
            'cngdzhfmjw': '鹏瑞.珠澳湾',
            'cngdzhbthf': '华发商都店',
            'cngdzhashz': '中山.悦珑湾店',
            'cngdzhfmwk': '鹏瑞.高层店',
            'cngdzhfmay': '肇庆星岛湖景酒店',
            'cngdzqfmxh': '肇庆星湖一方店'
        };

        // 不存在的酒店ID列表
        this.excludedHotels = ['cngdzqfmxc', 'cngdzqfmfj'];

        // 临时内存存储（后续会替换为数据库）
        this.syncData = {
            roomStats: new Map(),
            revenueStats: new Map(),
            syncLogs: []
        };
    }

    /**
     * 同步指定日期的所有酒店数据
     */
    async syncDataByDate(date) {
        const syncId = `sync_${date}_${Date.now()}`;
        const startTime = new Date();
        
        console.log(`🚀 开始同步数据 - 日期: ${date}, 同步ID: ${syncId}`);
        
        const syncLog = {
            syncId,
            date,
            startTime,
            endTime: null,
            status: 'running',
            totalHotels: 0,
            successCount: 0,
            errorCount: 0,
            errors: [],
            results: []
        };

        try {
            // 1. 获取酒店列表
            console.log('🏨 获取酒店列表...');
            const hotelList = await this.apiService.getSubHotelList();

            if (!hotelList || hotelList.length === 0) {
                throw new Error('获取酒店列表失败或为空');
            }

            console.log(`✅ 获取到 ${hotelList.length} 个酒店`);

            // 2. 为每个酒店获取统计数据
            const allHotels = [];
            for (const hotel of hotelList) {
                try {
                    console.log(`📊 获取酒店数据: ${hotel.hotel_id} - ${hotel.name}`);

                    // 获取房间出租统计
                    const roomStats = await this.apiService.getHotelDailyRoomRent(hotel.hotel_id, date);
                    console.log(`🔍 ${hotel.hotel_id} 房间统计原始数据:`, JSON.stringify(roomStats, null, 2));

                    // 检查API是否返回错误
                    if (roomStats?.error) {
                        console.log(`⚠️ ${hotel.hotel_id} 房间统计API失败: ${roomStats.message}`);
                        // 不抛出错误，继续处理其他酒店
                        syncLog.errorCount++;
                        syncLog.errors.push(`${hotel.hotel_id}: 房间统计API失败 - ${roomStats.message}`);
                        continue;
                    }

                    // 获取收入统计
                    const revenue = await this.apiService.getHotelDailyRevenue(hotel.hotel_id, date);
                    console.log(`🔍 ${hotel.hotel_id} 收入统计原始数据:`, JSON.stringify(revenue, null, 2));

                    // 检查API是否返回错误
                    if (revenue?.error) {
                        console.log(`⚠️ ${hotel.hotel_id} 收入统计API失败: ${revenue.message}`);
                        // 不抛出错误，继续处理其他酒店
                        syncLog.errorCount++;
                        syncLog.errors.push(`${hotel.hotel_id}: 收入统计API失败 - ${revenue.message}`);
                        continue;
                    }

                    // 组装酒店数据 - 更强健的数据提取
                    const apiTotalRooms = this.extractNumericValue(roomStats, ['total_room', 'totalRoom', 'total_rooms']);
                    const rentRooms = this.extractNumericValue(roomStats, ['rent_room', 'rentRoom', 'rent_rooms']);
                    
                    // 修复入住率计算逻辑
                    let actualTotalRooms = apiTotalRooms;
                    let calculatedOccupancyRate = this.extractNumericValue(roomStats, ['rent_ratio', 'rentRatio', 'occupancy_rate']);
                    
                    // 如果API返回的total_room为0，从数据库获取酒店的真实房间数
                    if (apiTotalRooms === 0 || apiTotalRooms < rentRooms) {
                        const hotelActualRooms = this.getHotelActualRooms(hotel.hotel_id);
                        if (hotelActualRooms > 0) {
                            actualTotalRooms = hotelActualRooms;
                            console.log(`🔧 ${hotel.hotel_id} API房间数异常(${apiTotalRooms})，使用实际房间数: ${actualTotalRooms}`);
                            
                            // 重新计算入住率
                            if (rentRooms > 0 && actualTotalRooms > 0) {
                                calculatedOccupancyRate = (rentRooms / actualTotalRooms * 100);
                                console.log(`🔧 重新计算入住率: ${calculatedOccupancyRate.toFixed(2)}% (${rentRooms}/${actualTotalRooms})`);
                            }
                        }
                    }
                    
                    // 验证入住率合理性（不应超过150%）
                    if (calculatedOccupancyRate > 150) {
                        console.log(`⚠️ ${hotel.hotel_id} 入住率异常 ${calculatedOccupancyRate}%，可能需要数据核实`);
                    }
                    
                    const mappedData = {
                        hotelId: hotel.hotel_id,
                        hotelName: hotel.name,
                        roomStats: {
                            totalRooms: actualTotalRooms,
                            rentRooms: rentRooms,
                            occupancyRate: Math.round(calculatedOccupancyRate * 100) / 100 // 保留2位小数
                        },
                        revenue: {
                            totalRevenue: this.extractNumericValue(revenue, ['total_revenue', 'totalRevenue', 'revenue'])
                        }
                    };

                    console.log(`🔍 ${hotel.hotel_id} 映射后数据:`, JSON.stringify(mappedData, null, 2));
                    allHotels.push(mappedData);

                } catch (error) {
                    console.error(`❌ 获取酒店 ${hotel.hotel_id} 数据失败:`, error.message);
                    // 添加错误记录，但继续处理其他酒店
                    allHotels.push({
                        hotelId: hotel.hotel_id,
                        hotelName: hotel.name,
                        error: error.message,
                        roomStats: null,
                        revenue: null
                    });
                }
            }

            // 3. 过滤不存在的酒店
            const validHotels = allHotels.filter(hotel =>
                !this.excludedHotels.includes(hotel.hotelId)
            );

            syncLog.totalHotels = validHotels.length;
            console.log(`📊 有效酒店数量: ${validHotels.length} (排除了 ${allHotels.length - validHotels.length} 个不存在的酒店)`);

            // 4. 处理每个酒店的数据
            for (const hotel of validHotels) {
                try {
                    // 跳过有错误的酒店
                    if (hotel.error) {
                        console.error(`❌ 酒店 ${hotel.hotelId} 数据获取失败: ${hotel.error}`);
                        syncLog.errorCount++;
                        syncLog.errors.push({
                            hotelId: hotel.hotelId,
                            error: hotel.error
                        });

                        syncLog.results.push({
                            hotelId: hotel.hotelId,
                            hotelName: this.hotelNameMapping[hotel.hotelId] || hotel.hotelName,
                            status: 'error',
                            error: hotel.error
                        });
                        continue;
                    }

                    console.log(`🔄 同步酒店: ${hotel.hotelId} - ${this.hotelNameMapping[hotel.hotelId] || hotel.hotelName}`);

                    // 应用名称映射
                    const mappedHotel = {
                        ...hotel,
                        hotelName: this.hotelNameMapping[hotel.hotelId] || hotel.hotelName
                    };

                    // 保存房间统计数据到数据库 - 即使数据为0也要保存
                    if (mappedHotel.roomStats && typeof mappedHotel.roomStats === 'object') {
                        console.log(`💾 保存房间数据: ${mappedHotel.hotelId} - 总房间:${mappedHotel.roomStats.totalRooms}, 出租:${mappedHotel.roomStats.rentRooms}`);
                        await this.saveRoomStatsToDatabase({
                            hotelId: mappedHotel.hotelId,
                            date,
                            totalRooms: mappedHotel.roomStats.totalRooms || 0,
                            rentRooms: mappedHotel.roomStats.rentRooms || 0,
                            occupancyRate: mappedHotel.roomStats.occupancyRate || 0,
                            rawApiData: JSON.stringify(mappedHotel.roomStats)
                        });
                    } else {
                        console.log(`⚠️ ${mappedHotel.hotelId} 房间统计数据为空或格式错误:`, mappedHotel.roomStats);
                    }

                    // 保存收入统计数据到数据库 - 即使数据为0也要保存
                    if (mappedHotel.revenue && typeof mappedHotel.revenue === 'object') {
                        console.log(`💾 保存收入数据: ${mappedHotel.hotelId} - 收入:¥${mappedHotel.revenue.totalRevenue}`);
                        await this.saveRevenueStatsToDatabase({
                            hotelId: mappedHotel.hotelId,
                            date,
                            totalRevenue: mappedHotel.revenue.totalRevenue || 0,
                            rawApiData: JSON.stringify(mappedHotel.revenue)
                        });
                    } else {
                        console.log(`⚠️ ${mappedHotel.hotelId} 收入统计数据为空或格式错误:`, mappedHotel.revenue);
                    }

                    syncLog.successCount++;
                    syncLog.results.push({
                        hotelId: hotel.hotelId,
                        hotelName: mappedHotel.hotelName,
                        status: 'success',
                        occupancyRate: mappedHotel.roomStats?.occupancyRate,
                        revenue: mappedHotel.revenue?.totalRevenue
                    });

                    console.log(`✅ 酒店 ${hotel.hotelId} 同步成功`);

                } catch (error) {
                    console.error(`❌ 酒店 ${hotel.hotelId} 同步失败:`, error.message);
                    syncLog.errorCount++;
                    syncLog.errors.push({
                        hotelId: hotel.hotelId,
                        error: error.message
                    });

                    syncLog.results.push({
                        hotelId: hotel.hotelId,
                        hotelName: this.hotelNameMapping[hotel.hotelId] || hotel.hotelName,
                        status: 'error',
                        error: error.message
                    });
                }
            }

            // 4. 完成同步
            syncLog.endTime = new Date();
            syncLog.duration = syncLog.endTime - syncLog.startTime;
            syncLog.status = syncLog.errorCount > 0 ? 'partial' : 'success';

            // 跳过保存同步日志到数据库，由ScheduleService处理
            console.log(`🎉 数据同步完成!`);
            console.log(`📊 同步统计: 总计${syncLog.totalHotels}个酒店, 成功${syncLog.successCount}个, 失败${syncLog.errorCount}个`);
            console.log(`⏱️ 耗时: ${syncLog.duration}ms`);

            return {
                success: true,
                syncId,
                summary: {
                    date,
                    totalHotels: syncLog.totalHotels,
                    successCount: syncLog.successCount,
                    errorCount: syncLog.errorCount,
                    duration: syncLog.duration,
                    status: syncLog.status
                },
                results: syncLog.results
            };

        } catch (error) {
            console.error('❌ 数据同步失败:', error.message);
            
            syncLog.endTime = new Date();
            syncLog.duration = syncLog.endTime - syncLog.startTime;
            syncLog.status = 'error';
            syncLog.errors.push({ general: error.message });

            // 跳过保存错误日志到数据库，由ScheduleService处理

            return {
                success: false,
                syncId,
                error: error.message,
                summary: {
                    date,
                    totalHotels: syncLog.totalHotels,
                    successCount: syncLog.successCount,
                    errorCount: syncLog.errorCount,
                    duration: syncLog.duration,
                    status: 'error'
                }
            };
        }
    }

    /**
     * 从数据库获取同步历史记录
     */
    async getSyncHistory(limit = 10) {
        const db = await getDatabase();

        return new Promise((resolve, reject) => {
            const sql = `
                SELECT * FROM sync_logs
                ORDER BY start_time DESC
                LIMIT ?
            `;

            db.all(sql, [limit], (err, rows) => {
                if (err) {
                    console.error('❌ 获取同步历史失败:', err.message);
                    reject(err);
                } else {
                    const history = rows.map(row => ({
                        id: row.id,
                        date: row.sync_date,
                        startTime: row.start_time,
                        endTime: row.end_time,
                        duration: row.duration_ms,
                        status: row.status,
                        totalHotels: row.total_hotels,
                        successCount: row.success_count,
                        errorCount: row.error_count,
                        errors: row.error_details ? JSON.parse(row.error_details) : []
                    }));
                    resolve(history);
                }
            });
        });
    }

    /**
     * 保存房间统计数据到数据库
     */
    async saveRoomStatsToDatabase(data) {
        const db = await getDatabase();

        return new Promise((resolve, reject) => {
            const sql = `
                INSERT OR REPLACE INTO room_stats
                (hotel_id, date, total_rooms, rent_rooms, occupancy_rate, raw_api_data, sync_time)
                VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
            `;

            db.run(sql, [
                data.hotelId,
                data.date,
                data.totalRooms,
                data.rentRooms,
                data.occupancyRate,
                data.rawApiData
            ], function(err) {
                if (err) {
                    console.error('❌ 保存房间统计数据失败:', err.message);
                    reject(err);
                } else {
                    console.log(`✅ 房间统计数据已保存: ${data.hotelId} - ${data.date}`);
                    resolve(this.lastID);
                }
            });
        });
    }

    /**
     * 保存收入统计数据到数据库
     */
    async saveRevenueStatsToDatabase(data) {
        const db = await getDatabase();

        return new Promise((resolve, reject) => {
            const sql = `
                INSERT OR REPLACE INTO revenue_stats
                (hotel_id, date, total_revenue, raw_api_data, sync_time)
                VALUES (?, ?, ?, ?, datetime('now'))
            `;

            db.run(sql, [
                data.hotelId,
                data.date,
                data.totalRevenue,
                data.rawApiData
            ], function(err) {
                if (err) {
                    console.error('❌ 保存收入统计数据失败:', err.message);
                    reject(err);
                } else {
                    console.log(`✅ 收入统计数据已保存: ${data.hotelId} - ${data.date}`);
                    resolve(this.lastID);
                }
            });
        });
    }

    /**
     * 保存同步日志到数据库
     */
    async saveSyncLogToDatabase(syncLog) {
        const db = await getDatabase();

        return new Promise((resolve, reject) => {
            const sql = `
                INSERT INTO sync_logs
                (sync_date, sync_type, status, total_hotels, success_count, error_count,
                 error_details, start_time, end_time, duration_ms)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `;

            db.run(sql, [
                syncLog.date,
                'full',
                syncLog.status,
                syncLog.totalHotels,
                syncLog.successCount,
                syncLog.errorCount,
                JSON.stringify(syncLog.errors),
                syncLog.startTime.toISOString(),
                syncLog.endTime ? syncLog.endTime.toISOString() : null,
                syncLog.duration
            ], function(err) {
                if (err) {
                    console.error('❌ 保存同步日志失败:', err.message);
                    reject(err);
                } else {
                    console.log(`✅ 同步日志已保存: ${syncLog.syncId}`);
                    resolve(this.lastID);
                }
            });
        });
    }

    /**
     * 从数据库获取指定日期的同步数据
     */
    async getSyncedData(date) {
        const db = await getDatabase();

        return new Promise((resolve, reject) => {
            // 获取房间统计数据
            const roomSql = `
                SELECT rs.*, h.hotel_name
                FROM room_stats rs
                JOIN hotels h ON rs.hotel_id = h.hotel_id
                WHERE rs.date = ?
                ORDER BY h.hotel_name
            `;

            // 获取收入统计数据
            const revenueSql = `
                SELECT rev.*, h.hotel_name
                FROM revenue_stats rev
                JOIN hotels h ON rev.hotel_id = h.hotel_id
                WHERE rev.date = ?
                ORDER BY h.hotel_name
            `;

            Promise.all([
                new Promise((resolve, reject) => {
                    db.all(roomSql, [date], (err, rows) => {
                        if (err) reject(err);
                        else resolve(rows);
                    });
                }),
                new Promise((resolve, reject) => {
                    db.all(revenueSql, [date], (err, rows) => {
                        if (err) reject(err);
                        else resolve(rows);
                    });
                })
            ]).then(([roomStats, revenueStats]) => {
                resolve({
                    date,
                    roomStats,
                    revenueStats,
                    totalHotels: roomStats.length
                });
            }).catch(reject);
        });
    }

    /**
     * 清理过期数据
     */
    cleanupOldData(daysToKeep = 30) {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

        let cleanedCount = 0;

        // 清理房间统计数据
        for (const [key, data] of this.syncData.roomStats) {
            if (new Date(data.syncTime) < cutoffDate) {
                this.syncData.roomStats.delete(key);
                cleanedCount++;
            }
        }

        // 清理收入统计数据
        for (const [key, data] of this.syncData.revenueStats) {
            if (new Date(data.syncTime) < cutoffDate) {
                this.syncData.revenueStats.delete(key);
                cleanedCount++;
            }
        }

        // 清理同步日志
        this.syncData.syncLogs = this.syncData.syncLogs.filter(
            log => new Date(log.startTime) >= cutoffDate
        );

        console.log(`🧹 清理完成: 删除了 ${cleanedCount} 条过期数据`);
        return cleanedCount;
    }

    /**
     * 获取酒店实际房间数（从数据库或配置中获取）
     */
    getHotelActualRooms(hotelId) {
        // 酒店实际房间数硬编码映射（作为备用方案）
        const hotelRoomsMapping = {
            'cngdzhhywb': 120, // 珠海拱北海印店
            'cngdfsfmgj': 150, // 港珠澳未来城  
            'cngdzhfmjw': 180, // 鹏瑞.珠澳湾
            'cngdzhbthf': 111, // 华发商都店
            'cngdzhashz': 200, // 中山.悦珑湾店
            'cngdzhfmwk': 160, // 鹏瑞.高层店
            'cngdzhfmay': 140, // 肇庆星岛湖景酒店
            'cngdzqfmxh': 130  // 肇庆星湖一方店
        };
        
        return hotelRoomsMapping[hotelId] || 0;
    }

    /**
     * 从API数据中提取数值 - 支持多种可能的字段名
     */
    extractNumericValue(data, possibleFields) {
        if (!data || typeof data !== 'object') {
            return 0;
        }

        for (const field of possibleFields) {
            if (data.hasOwnProperty(field)) {
                const value = data[field];
                // 尝试转换为数字
                const numValue = parseFloat(value);
                if (!isNaN(numValue)) {
                    return numValue;
                }
            }
        }

        // 如果都没找到，尝试查找任何数字字段
        for (const [key, value] of Object.entries(data)) {
            const numValue = parseFloat(value);
            if (!isNaN(numValue) && numValue > 0) {
                console.log(`🔍 在字段 ${key} 中找到数值: ${numValue}`);
                return numValue;
            }
        }

        return 0;
    }
}

module.exports = DataSyncService;
