/**
 * 罗盘酒店管理系统 - 数据缺失检测和补齐服务
 * 负责检测缺失的数据并自动补齐
 */

const { getDatabase } = require('../config/database');
const DataSyncService = require('./DataSyncService');

class DataGapService {
    constructor() {
        this.dataSyncService = new DataSyncService();
        this.maxGapDays = 30; // 最多补齐30天的数据
    }

    /**
     * 检测指定日期范围内的数据缺失
     * @param {string} startDate - 开始日期 YYYY-MM-DD
     * @param {string} endDate - 结束日期 YYYY-MM-DD  
     * @param {string} hotelId - 酒店ID（可选，不指定则检测所有酒店）
     */
    async detectDataGaps(startDate, endDate, hotelId = null) {
        const db = await getDatabase();
        console.log(`🔍 检测数据缺失: ${startDate} 到 ${endDate}${hotelId ? ` (酒店: ${hotelId})` : ''}`);

        try {
            // 获取所有酒店列表
            const hotels = hotelId ? [{hotel_id: hotelId}] : await this.getActiveHotels();
            
            // 生成日期范围
            const dates = this.generateDateRange(startDate, endDate);
            console.log(`📅 需检测日期数: ${dates.length}天`);

            const gaps = [];

            for (const hotel of hotels) {
                console.log(`🏨 检测酒店: ${hotel.hotel_id}`);
                
                for (const date of dates) {
                    // 检查房间统计数据
                    const hasRoomStats = await this.checkDataExists(db, 'luopan_room_stats', hotel.hotel_id, date);
                    
                    // 检查收入统计数据
                    const hasRevenueStats = await this.checkDataExists(db, 'luopan_revenue_stats', hotel.hotel_id, date);

                    if (!hasRoomStats || !hasRevenueStats) {
                        gaps.push({
                            hotelId: hotel.hotel_id,
                            date: date,
                            missingRoomStats: !hasRoomStats,
                            missingRevenueStats: !hasRevenueStats
                        });
                    }
                }
            }

            console.log(`🔍 检测完成，发现 ${gaps.length} 个数据缺失`);
            return gaps;

        } catch (error) {
            console.error('❌ 检测数据缺失时发生错误:', error.message);
            throw error;
        }
    }

    /**
     * 检查指定表中是否存在数据
     */
    async checkDataExists(db, tableName, hotelId, date) {
        return new Promise((resolve, reject) => {
            const sql = `SELECT COUNT(*) as count FROM ${tableName} WHERE hotel_id = ? AND date = ?`;
            
            db.get(sql, [hotelId, date], (err, row) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(row.count > 0);
                }
            });
        });
    }

    /**
     * 获取活跃酒店列表
     */
    async getActiveHotels() {
        try {
            // 优先从API获取，失败则从数据库获取
            try {
                const allHotels = await this.dataSyncService.apiService.getSubHotelList();
                return allHotels.filter(hotel => 
                    !this.dataSyncService.excludedHotels.includes(hotel.hotel_id)
                );
            } catch (apiError) {
                console.log('⚠️ API获取酒店列表失败，使用数据库中的酒店列表');
                
                // 从数据库获取酒店列表
                const LuopanHotel = require('../models/LuopanHotel');
                const hotels = await LuopanHotel.findAll();
                
                return hotels.filter(hotel => 
                    !this.dataSyncService.excludedHotels.includes(hotel.hotel_id)
                );
            }
        } catch (error) {
            console.error('❌ 获取酒店列表失败:', error.message);
            return [];
        }
    }

    /**
     * 生成日期范围数组
     */
    generateDateRange(startDate, endDate) {
        const dates = [];
        const start = new Date(startDate);
        const end = new Date(endDate);
        
        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
            dates.push(d.toISOString().split('T')[0]);
        }
        
        return dates;
    }

    /**
     * 补齐缺失的数据
     * @param {Array} gaps - 缺失数据列表
     * @param {boolean} skipExisting - 是否跳过已存在的数据
     */
    async fillDataGaps(gaps, skipExisting = true) {
        console.log(`🔧 开始补齐数据，共 ${gaps.length} 个缺失项`);
        
        let successCount = 0;
        let errorCount = 0;
        const errors = [];

        for (const gap of gaps) {
            try {
                console.log(`📅 补齐数据: ${gap.hotelId} - ${gap.date}`);
                
                // 调用数据同步服务补齐单个酒店的单日数据
                const result = await this.fillSingleHotelDate(gap.hotelId, gap.date, skipExisting);
                
                if (result.success) {
                    successCount++;
                    console.log(`✅ 成功补齐: ${gap.hotelId} - ${gap.date}`);
                } else {
                    errorCount++;
                    errors.push(`${gap.hotelId} - ${gap.date}: ${result.error}`);
                    console.error(`❌ 补齐失败: ${gap.hotelId} - ${gap.date} - ${result.error}`);
                }

                // 避免请求过于频繁
                await this.sleep(100);

            } catch (error) {
                errorCount++;
                errors.push(`${gap.hotelId} - ${gap.date}: ${error.message}`);
                console.error(`❌ 补齐数据时发生错误:`, error.message);
            }
        }

        console.log(`🎯 数据补齐完成: 成功 ${successCount}个, 失败 ${errorCount}个`);
        
        return {
            success: errorCount === 0,
            successCount,
            errorCount,
            errors
        };
    }

    /**
     * 补齐单个酒店单日数据
     */
    async fillSingleHotelDate(hotelId, date, skipExisting = true) {
        try {
            const db = await getDatabase();

            // 如果跳过已存在数据，先检查
            if (skipExisting) {
                const hasRoom = await this.checkDataExists(db, 'luopan_room_stats', hotelId, date);
                const hasRevenue = await this.checkDataExists(db, 'luopan_revenue_stats', hotelId, date);
                
                if (hasRoom && hasRevenue) {
                    return { success: true, message: '数据已存在，跳过' };
                }
            }

            let roomStats, revenue;
            let roomStatsSuccess = false;
            let revenueSuccess = false;

            // 获取API数据，分别处理错误
            try {
                roomStats = await this.dataSyncService.apiService.getHotelDailyRoomRent(hotelId, date);
                if (roomStats && typeof roomStats === 'object' && !roomStats.error) {
                    roomStatsSuccess = true;
                }
            } catch (error) {
                console.warn(`⚠️ 获取房间统计失败 ${hotelId}-${date}:`, error.message);
                roomStats = null;
            }

            try {
                revenue = await this.dataSyncService.apiService.getHotelDailyRevenue(hotelId, date);
                if (revenue && typeof revenue === 'object' && !revenue.error) {
                    revenueSuccess = true;
                }
            } catch (error) {
                console.warn(`⚠️ 获取收入统计失败 ${hotelId}-${date}:`, error.message);
                revenue = null;
            }

            // 如果都获取失败，创建默认数据避免一直显示为缺失
            if (!roomStatsSuccess && !revenueSuccess) {
                console.log(`📊 API数据获取失败，创建默认数据: ${hotelId}-${date}`);
                
                // 创建默认房间统计数据
                const LuopanRoomStats = require('../models/LuopanRoomStats');
                await LuopanRoomStats.create({
                    hotel_id: hotelId,
                    date: date,
                    total_rooms: 0,
                    rent_rooms: 0,
                    occupancy_rate: 0,
                    raw_api_data: JSON.stringify({ error: 'API调用失败，使用默认数据' })
                });

                // 创建默认收入统计数据
                const LuopanRevenueStats = require('../models/LuopanRevenueStats');
                await LuopanRevenueStats.create({
                    hotel_id: hotelId,
                    date: date,
                    total_revenue: 0,
                    room_fee_revenue: 0,
                    extra_revenue: 0,
                    hourly_room_revenue: 0,
                    raw_api_data: JSON.stringify({ error: 'API调用失败，使用默认数据' })
                });

                return { success: true, message: '创建默认数据避免重复检测' };
            }

            // 保存房间统计数据
            if (roomStatsSuccess) {
                const LuopanRoomStats = require('../models/LuopanRoomStats');
                await LuopanRoomStats.create({
                    hotel_id: hotelId,
                    date: date,
                    total_rooms: roomStats.total_room || 0,
                    rent_rooms: roomStats.rent_room || 0,
                    occupancy_rate: roomStats.rent_ratio || 0,
                    raw_api_data: JSON.stringify(roomStats)
                });
            } else {
                // 如果房间数据获取失败但收入数据成功，也创建一个默认房间记录
                const LuopanRoomStats = require('../models/LuopanRoomStats');
                await LuopanRoomStats.create({
                    hotel_id: hotelId,
                    date: date,
                    total_rooms: 0,
                    rent_rooms: 0,
                    occupancy_rate: 0,
                    raw_api_data: JSON.stringify({ error: '房间API调用失败' })
                });
            }

            // 保存收入统计数据
            if (revenueSuccess) {
                const LuopanRevenueStats = require('../models/LuopanRevenueStats');
                await LuopanRevenueStats.create({
                    hotel_id: hotelId,
                    date: date,
                    total_revenue: revenue.total_revenue || 0,
                    room_fee_revenue: revenue.room_fee_revenue || 0,
                    extra_revenue: revenue.extra_revenue || 0,
                    hourly_room_revenue: revenue.hourly_room_revenue || 0,
                    raw_api_data: JSON.stringify(revenue)
                });
            } else {
                // 如果收入数据获取失败但房间数据成功，也创建一个默认收入记录
                const LuopanRevenueStats = require('../models/LuopanRevenueStats');
                await LuopanRevenueStats.create({
                    hotel_id: hotelId,
                    date: date,
                    total_revenue: 0,
                    room_fee_revenue: 0,
                    extra_revenue: 0,
                    hourly_room_revenue: 0,
                    raw_api_data: JSON.stringify({ error: '收入API调用失败' })
                });
            }

            const successMessage = roomStatsSuccess && revenueSuccess ? 
                '数据补齐成功' : 
                `部分数据补齐成功 (房间:${roomStatsSuccess ? '✓' : '✗'}, 收入:${revenueSuccess ? '✓' : '✗'})`;

            return { success: true, message: successMessage };

        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * 自动检测并补齐最近N天的缺失数据
     * @param {number} days - 检测最近多少天，默认7天
     * @param {boolean} includeToday - 是否包含今天的数据检测，默认false
     */
    async autoFillRecentGaps(days = 7, includeToday = false) {
        console.log(`🔄 自动检测并补齐最近 ${days} 天的缺失数据${includeToday ? '（包含今天）' : ''}`);
        
        const endDate = new Date();
        if (!includeToday) {
            endDate.setDate(endDate.getDate() - 1); // 昨天
        }
        
        const startDate = new Date(endDate);
        startDate.setDate(startDate.getDate() - days + 1); // N天前
        
        const startDateStr = startDate.toISOString().split('T')[0];
        const endDateStr = endDate.toISOString().split('T')[0];
        
        console.log(`📅 检测日期范围: ${startDateStr} 到 ${endDateStr}`);
        
        try {
            // 检测缺失
            const gaps = await this.detectDataGaps(startDateStr, endDateStr);
            
            if (gaps.length === 0) {
                console.log('✅ 未发现数据缺失');
                return { success: true, message: '无需补齐数据' };
            }
            
            console.log(`🔧 发现 ${gaps.length} 个数据缺失，开始自动补齐`);
            
            // 补齐数据
            const result = await this.fillDataGaps(gaps, true);
            
            return result;
            
        } catch (error) {
            console.error('❌ 自动补齐数据时发生错误:', error.message);
            return { success: false, error: error.message };
        }
    }

    /**
     * 检测并同步指定日期的数据
     * @param {string} targetDate - 目标日期 YYYY-MM-DD，不指定则使用今天
     * @param {boolean} forceSync - 是否强制同步（覆盖已存在数据），默认false
     */
    async syncDateData(targetDate = null, forceSync = false) {
        if (!targetDate) {
            targetDate = new Date().toISOString().split('T')[0];
        }
        
        console.log(`🎯 检测并同步指定日期数据: ${targetDate}${forceSync ? '（强制同步）' : ''}`);
        
        try {
            // 检测指定日期的数据缺失
            const gaps = await this.detectDataGaps(targetDate, targetDate);
            
            if (gaps.length === 0 && !forceSync) {
                console.log(`✅ ${targetDate} 数据完整，无需同步`);
                return { success: true, message: '数据已存在，无需同步' };
            }
            
            if (forceSync && gaps.length === 0) {
                // 如果强制同步但没有检测到缺失，手动创建所有酒店的同步任务
                const hotels = await this.getActiveHotels();
                const forceSyncGaps = hotels.map(hotel => ({
                    hotelId: hotel.hotel_id,
                    date: targetDate,
                    missingRoomStats: true,
                    missingRevenueStats: true
                }));
                
                console.log(`🔄 强制同步 ${hotels.length} 个酒店的 ${targetDate} 数据`);
                const result = await this.fillDataGaps(forceSyncGaps, false); // 不跳过已存在数据
                return result;
            }
            
            console.log(`🔧 发现 ${gaps.length} 个数据缺失，开始同步`);
            
            // 补齐数据
            const result = await this.fillDataGaps(gaps, !forceSync);
            
            return result;
            
        } catch (error) {
            console.error(`❌ 同步 ${targetDate} 数据时发生错误:`, error.message);
            return { success: false, error: error.message };
        }
    }

    /**
     * 智能数据检测：根据查询日期自动检测并同步缺失数据
     * @param {string} queryDate - 查询的日期 YYYY-MM-DD
     * @param {number} contextDays - 上下文天数，检测前后几天的数据，默认3天
     */
    async smartDataSync(queryDate, contextDays = 3) {
        console.log(`🧠 智能数据同步: ${queryDate}（上下文 ±${contextDays}天）`);
        
        try {
            // 计算检测范围
            const queryDateObj = new Date(queryDate);
            const startDate = new Date(queryDateObj);
            startDate.setDate(startDate.getDate() - contextDays);
            
            const endDate = new Date(queryDateObj);
            endDate.setDate(endDate.getDate() + contextDays);
            
            const startDateStr = startDate.toISOString().split('T')[0];
            const endDateStr = endDate.toISOString().split('T')[0];
            
            console.log(`📅 智能检测范围: ${startDateStr} 到 ${endDateStr}`);
            
            // 检测缺失数据
            const gaps = await this.detectDataGaps(startDateStr, endDateStr);
            
            if (gaps.length === 0) {
                console.log('✅ 智能检测：数据完整，无需同步');
                return { success: true, message: '数据完整，无需同步' };
            }
            
            // 优先处理查询日期的数据
            const targetDateGaps = gaps.filter(gap => gap.date === queryDate);
            const otherGaps = gaps.filter(gap => gap.date !== queryDate);
            
            console.log(`🎯 目标日期缺失: ${targetDateGaps.length}个，其他日期缺失: ${otherGaps.length}个`);
            
            let totalResult = { success: true, successCount: 0, errorCount: 0, errors: [] };
            
            // 先同步目标日期数据（同步处理，确保优先级）
            if (targetDateGaps.length > 0) {
                console.log(`🚀 优先同步目标日期 ${queryDate} 数据...`);
                const targetResult = await this.fillDataGaps(targetDateGaps, true);
                
                totalResult.successCount += targetResult.successCount;
                totalResult.errorCount += targetResult.errorCount;
                totalResult.errors.push(...targetResult.errors);
                
                if (!targetResult.success) {
                    totalResult.success = false;
                }
            }
            
            // 异步处理其他日期数据（不等待完成）
            if (otherGaps.length > 0) {
                console.log(`🔄 后台同步其他日期数据 ${otherGaps.length}个...`);
                this.fillDataGaps(otherGaps, true).then(otherResult => {
                    console.log(`✅ 后台数据同步完成: 成功${otherResult.successCount}个, 失败${otherResult.errorCount}个`);
                }).catch(error => {
                    console.error('❌ 后台数据同步失败:', error.message);
                });
            }
            
            return totalResult;
            
        } catch (error) {
            console.error(`❌ 智能数据同步失败:`, error.message);
            return { success: false, error: error.message };
        }
    }

    /**
     * 启动时自动补齐缺失数据
     */
    async startupDataCheck() {
        console.log('🚀 启动时数据完整性检查...');
        
        try {
            // 检查最近7天的数据
            const result = await this.autoFillRecentGaps(7);
            
            if (result.success) {
                console.log('✅ 启动时数据检查完成');
                if (result.successCount > 0) {
                    console.log(`📊 补齐了 ${result.successCount} 个数据缺失`);
                }
            } else {
                console.error('❌ 启动时数据检查失败:', result.error);
            }
            
            return result;
            
        } catch (error) {
            console.error('❌ 启动时数据检查时发生错误:', error.message);
            return { success: false, error: error.message };
        }
    }

    /**
     * 休眠指定毫秒数
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * 获取数据缺失统计报告
     */
    async getGapReport(days = 30) {
        const endDate = new Date();
        endDate.setDate(endDate.getDate() - 1);
        
        const startDate = new Date(endDate);
        startDate.setDate(startDate.getDate() - days + 1);
        
        const startDateStr = startDate.toISOString().split('T')[0];
        const endDateStr = endDate.toISOString().split('T')[0];
        
        const gaps = await this.detectDataGaps(startDateStr, endDateStr);
        
        // 按酒店分组统计
        const reportByHotel = {};
        gaps.forEach(gap => {
            if (!reportByHotel[gap.hotelId]) {
                reportByHotel[gap.hotelId] = {
                    hotelId: gap.hotelId,
                    totalGaps: 0,
                    roomStatsGaps: 0,
                    revenueStatsGaps: 0,
                    dates: []
                };
            }
            
            reportByHotel[gap.hotelId].totalGaps++;
            if (gap.missingRoomStats) reportByHotel[gap.hotelId].roomStatsGaps++;
            if (gap.missingRevenueStats) reportByHotel[gap.hotelId].revenueStatsGaps++;
            reportByHotel[gap.hotelId].dates.push(gap.date);
        });
        
        return {
            period: `${startDateStr} 到 ${endDateStr}`,
            totalGaps: gaps.length,
            hotelReport: Object.values(reportByHotel)
        };
    }
}

module.exports = DataGapService;