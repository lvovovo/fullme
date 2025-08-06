/**
 * 首页数据服务
 * 负责获取和格式化首页展示数据，供企业微信推送使用
 */

const { query } = require('../config/database');

class DashboardDataService {
    constructor() {
        this.excludedHotels = ['cngdzqfmxc', 'cngdzqfmfj']; // 不存在的门店
        console.log('📊 DashboardDataService初始化完成');
    }

    /**
     * 获取指定日期的首页数据
     */
    async getDashboardData(date = null) {
        try {
            // 如果没有指定日期，使用昨天的数据
            if (!date) {
                const yesterday = new Date();
                yesterday.setDate(yesterday.getDate() - 1);
                date = yesterday.toISOString().split('T')[0];
            }

            console.log(`📅 获取首页数据: ${date}`);

            // 并行获取各项数据
            const [
                hotelPerformance,
                monthlyTargets,
                totalStats
            ] = await Promise.all([
                this.getHotelPerformanceData(date),
                this.getMonthlyTargetsData(date),
                this.getTotalStatsData(date)
            ]);

            // 组装完整的首页数据
            const dashboardData = {
                date: date,
                updateTime: new Date().toISOString(),
                totalStats: totalStats,
                hotelPerformance: hotelPerformance,
                monthlyTargets: monthlyTargets,
                summary: this.generateSummary(hotelPerformance, totalStats)
            };

            return {
                success: true,
                data: dashboardData
            };

        } catch (error) {
            console.error('❌ 获取首页数据失败:', error.message);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * 获取酒店业绩数据
     */
    async getHotelPerformanceData(date) {
        try {
            // 获取当日数据
            const sql = `
                SELECT 
                    rs.hotel_id,
                    h.hotel_name,
                    rs.total_rooms,
                    rs.rent_rooms,
                    rs.occupancy_rate,
                    rv.total_revenue,
                    rv.room_fee_revenue,
                    (rs.occupancy_rate * 100) as occupancy_percentage
                FROM luopan_room_stats rs
                LEFT JOIN luopan_revenue_stats rv ON rs.hotel_id = rv.hotel_id AND rs.date = rv.date
                LEFT JOIN luopan_hotels h ON rs.hotel_id = h.hotel_id
                WHERE rs.date = ?
                AND rs.hotel_id NOT IN (${this.excludedHotels.map(() => '?').join(',')})
                ORDER BY rs.occupancy_rate DESC
            `;

            const params = [date, ...this.excludedHotels];
            const rows = await query(sql, params);

            // 计算月度数据的日期范围
            const currentDate = new Date(date);
            const year = currentDate.getFullYear();
            const month = currentDate.getMonth() + 1;
            const monthStart = `${year}-${month.toString().padStart(2, '0')}-01`;
            
            // 获取每个酒店的月度统计数据
            const monthlyStatsPromises = rows.map(async (row) => {
                const hotelId = row.hotel_id;
                
                // 获取月度累计收入
                const monthlyRevenueSql = `
                    SELECT SUM(total_revenue) as monthly_revenue,
                           SUM(room_fee_revenue) as monthly_room_revenue,
                           COUNT(*) as days_count
                    FROM luopan_revenue_stats 
                    WHERE hotel_id = ? 
                    AND date >= ? AND date <= ?
                `;
                
                // 获取月度平均入住率
                const monthlyOccupancySql = `
                    SELECT AVG(occupancy_rate) as monthly_avg_occupancy
                    FROM luopan_room_stats 
                    WHERE hotel_id = ? 
                    AND date >= ? AND date <= ?
                `;
                
                const [monthlyRevenue, monthlyOccupancy] = await Promise.all([
                    query(monthlyRevenueSql, [hotelId, monthStart, date]),
                    query(monthlyOccupancySql, [hotelId, monthStart, date])
                ]);
                
                const revenueData = monthlyRevenue[0] || {};
                const occupancyData = monthlyOccupancy[0] || {};
                
                return {
                    hotel_id: hotelId,
                    monthly_revenue: parseFloat(revenueData.monthly_revenue) || 0,
                    monthly_room_revenue: parseFloat(revenueData.monthly_room_revenue) || 0,
                    monthly_avg_occupancy: parseFloat(occupancyData.monthly_avg_occupancy) || 0,
                    days_count: parseInt(revenueData.days_count) || 0
                };
            });
            
            const monthlyStats = await Promise.all(monthlyStatsPromises);
            
            // 数据预处理，增加RevPAR计算和月度数据
            const processedData = rows.map(row => {
                const totalRooms = parseInt(row.total_rooms) || 0;
                const totalRevenue = parseFloat(row.total_revenue) || 0;
                const roomFeeRevenue = parseFloat(row.room_fee_revenue) || 0;
                
                // 查找对应的月度统计数据
                const monthlyData = monthlyStats.find(m => m.hotel_id === row.hotel_id) || {};
                const monthlyRevenue = monthlyData.monthly_revenue || 0;
                const monthlyRoomRevenue = monthlyData.monthly_room_revenue || 0;
                const monthlyAvgOccupancy = monthlyData.monthly_avg_occupancy || 0;
                
                return {
                    hotelId: row.hotel_id,
                    name: this.getStandardHotelName(row.hotel_id),
                    hotelName: this.getStandardHotelName(row.hotel_id),
                    totalRooms: totalRooms,
                    rentRooms: parseInt(row.rent_rooms) || 0,
                    occupancyRate: parseFloat(row.occupancy_rate) || 0,
                    revenue: totalRevenue,
                    roomFeeRevenue: roomFeeRevenue,
                    occupancyPercentage: parseFloat(row.occupancy_percentage) || 0,
                    // 当日RevPAR计算：每房收益 = 总收入 / 总房间数
                    revPAR: totalRooms > 0 ? totalRevenue / totalRooms : 0,
                    // 房费RevPAR：房费收入 / 总房间数
                    roomRevPAR: totalRooms > 0 ? roomFeeRevenue / totalRooms : 0,
                    // 月度统计数据
                    monthlyStats: {
                        monthlyTotalRevenue: monthlyRevenue,
                        monthlyRoomRevenue: monthlyRoomRevenue,
                        monthlyOccupancyRate: monthlyAvgOccupancy,
                        // 月度RevPAR：月累计收入 / (总房间数 * 天数)
                        monthlyRevPAR: (totalRooms > 0 && monthlyData.days_count > 0) 
                            ? monthlyRevenue / (totalRooms * monthlyData.days_count) : 0,
                        daysCount: monthlyData.days_count || 0
                    }
                };
            });
            
            console.log(`✅ 获取到${processedData.length}个酒店的业绩数据`);
            return processedData;
            
        } catch (error) {
            console.error('❌ 获取酒店业绩数据失败:', error.message);
            throw error;
        }
    }

    /**
     * 获取月度目标数据
     */
    async getMonthlyTargetsData(date) {
        try {
            // 根据日期计算月份
            const dateObj = new Date(date);
            const year = dateObj.getFullYear();
            const month = dateObj.getMonth() + 1;
            const monthKey = `${year}-${String(month).padStart(2, '0')}`;

            const sql = `
                SELECT 
                    mt.hotel_id,
                    mt.target_amount as target_revenue,
                    COALESCE(mrs.total_revenue, 0) as current_revenue,
                    CASE 
                        WHEN mt.target_amount > 0 
                        THEN (COALESCE(mrs.total_revenue, 0) / mt.target_amount * 100)
                        ELSE 0 
                    END as completion_rate
                FROM luopan_monthly_targets mt
                LEFT JOIN luopan_monthly_revenue_stats mrs ON mt.hotel_id = mrs.hotel_id 
                    AND mrs.year = ? AND mrs.month = ?
                WHERE mt.month = ?
                AND mt.hotel_id NOT IN (${this.excludedHotels.map(() => '?').join(',')})
                ORDER BY completion_rate DESC
            `;

            const monthString = `${year}-${month.toString().padStart(2, '0')}`;
            const params = [year, month, monthString, ...this.excludedHotels];
            
            try {
                const rows = await query(sql, params);
                
                const processedData = rows.map(row => ({
                    hotelId: row.hotel_id,
                    name: this.getStandardHotelName(row.hotel_id),
                    targetRevenue: parseFloat(row.target_revenue) || 0,
                    currentRevenue: parseFloat(row.current_revenue) || 0,
                    completionRate: parseFloat(row.completion_rate) || 0
                }));
                
                console.log(`✅ 获取到${processedData.length}个酒店的月度任务数据`);
                return {
                    month: monthKey,
                    data: processedData
                };
            } catch (err) {
                console.log(`⚠️ 月度任务表可能不存在，返回空数据: ${err.message}`);
                return {
                    month: monthKey,
                    data: []
                };
            }
        } catch (error) {
            console.error('❌ 获取月度目标数据失败:', error.message);
            return {
                month: null,
                data: []
            };
        }
    }

    /**
     * 获取总计统计数据
     */
    async getTotalStatsData(date) {
        try {
            const sql = `
                SELECT 
                    COUNT(DISTINCT rs.hotel_id) as total_hotels,
                    SUM(rs.total_rooms) as total_rooms,
                    SUM(rs.rent_rooms) as total_rent_rooms,
                    AVG(rs.occupancy_rate) as avg_occupancy_rate,
                    SUM(COALESCE(rv.total_revenue, 0)) as total_revenue
                FROM luopan_room_stats rs
                LEFT JOIN luopan_revenue_stats rv ON rs.hotel_id = rv.hotel_id AND rs.date = rv.date
                WHERE rs.date = ? 
                AND rs.hotel_id NOT IN (${this.excludedHotels.map(() => '?').join(',')})
            `;

            const params = [date, ...this.excludedHotels];
            const rows = await query(sql, params);
            const row = rows[0];

            const totalStats = {
                hotelCount: parseInt(row.total_hotels) || 0,
                totalRooms: parseInt(row.total_rooms) || 0,
                totalRentRooms: parseInt(row.total_rent_rooms) || 0,
                avgOccupancyRate: parseFloat(row.avg_occupancy_rate) || 0,
                totalRevenue: parseFloat(row.total_revenue) || 0,
                overallOccupancyRate: row.total_rooms > 0 ? (row.total_rent_rooms / row.total_rooms * 100) : 0
            };

            console.log(`✅ 获取总计统计数据: ${totalStats.hotelCount}家酒店`);
            return totalStats;

        } catch (error) {
            console.error('❌ 获取总计统计数据失败:', error.message);
            throw error;
        }
    }

    /**
     * 生成数据摘要（参考原罗盘系统）
     */
    generateSummary(hotelPerformance, totalStats) {
        // 找出表现最好的3家酒店
        const topHotels = hotelPerformance
            .sort((a, b) => b.occupancyRate - a.occupancyRate)
            .slice(0, 3);

        // 找出需要关注的酒店（入住率低于60%）
        const poorHotels = hotelPerformance
            .filter(hotel => hotel.occupancyRate < 60)
            .sort((a, b) => a.occupancyRate - b.occupancyRate)
            .slice(0, 3);

        // 计算各等级酒店数量
        const excellent = hotelPerformance.filter(h => h.occupancyRate >= 80).length;
        const good = hotelPerformance.filter(h => h.occupancyRate >= 60 && h.occupancyRate < 80).length;
        const needAttention = hotelPerformance.filter(h => h.occupancyRate < 60).length;

        // 汇总统计
        const aggregated = {
            totalRooms: totalStats.totalRooms,
            totalRentRooms: totalStats.totalRentRooms,
            avgOccupancyRate: totalStats.avgOccupancyRate,
            totalRevenue: totalStats.totalRevenue,
            totalRoomFeeRevenue: hotelPerformance.reduce((sum, hotel) => sum + (hotel.roomFeeRevenue || 0), 0)
        };

        return {
            totalHotels: totalStats.hotelCount,
            topHotels,
            poorHotels,
            performance: {
                excellent,
                good,
                needAttention
            },
            aggregated,
            // 整体状态评估
            overallStatus: totalStats.avgOccupancyRate >= 80 ? 'excellent' : 
                          totalStats.avgOccupancyRate >= 60 ? 'good' : 'needAttention'
        };
    }

    /**
     * 计算任务差 - 核心算法：(收入进度 - 时间进度) * 100%
     */
    calculateTaskDifference(currentRevenue, targetRevenue, currentDate) {
        if (!targetRevenue || targetRevenue <= 0) {
            return null;
        }

        const date = new Date(currentDate);
        const currentMonth = date.getMonth() + 1;
        const currentYear = date.getFullYear();
        const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
        const daysPassed = date.getDate();

        // 时间进度：已过天数 / 当月总天数
        const timeProgress = daysPassed / daysInMonth;
        
        // 收入进度：当前月收入 / 月任务额
        const revenueProgress = currentRevenue / targetRevenue;
        
        // 任务差：(收入进度 - 时间进度) * 100%
        const taskDifference = (revenueProgress - timeProgress) * 100;

        return taskDifference;
    }

    /**
     * 获取业绩汇总数据 - 专门为业务页面提供，支持自动同步
     */
    async getPerformanceSummary(date) {
        try {
            console.log(`📊 获取业绩汇总数据: ${date}`);

            // 🔥 新增：自动同步检查
            await this.ensureDataAvailable(date);

            // 获取基础数据
            const dashboardResult = await this.getDashboardData(date);
            if (!dashboardResult.success) {
                throw new Error(dashboardResult.error);
            }

            const dashboardData = dashboardResult.data;
            
            // 获取月度任务额数据
            const dateObj = new Date(date);
            const month = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}`;
            const dayOfMonth = dateObj.getDate();
            const daysInMonth = new Date(dateObj.getFullYear(), dateObj.getMonth() + 1, 0).getDate();
            const dateProgress = dayOfMonth / daysInMonth; // 日期进度比例
            
            const MonthlyTarget = require('../models/MonthlyTarget');
            let monthlyTargets = [];
            let targetMap = {};
            
            try {
                monthlyTargets = await MonthlyTarget.findByMonth(month);
                // 创建任务额映射
                monthlyTargets.forEach(target => {
                    targetMap[target.hotel_id] = target.target_amount;
                });
            } catch (error) {
                console.log('获取月度任务额失败，使用默认值:', error.message);
            }

            // 转换为业务页面需要的格式，添加完整空值保护
            const hotels = dashboardData.hotelPerformance.map(hotel => {
                // 确保所有数据都有默认值
                const safeHotel = hotel || {};
                const safeMonthlyStats = safeHotel.monthlyStats || {};
                
                // 获取该酒店的月度任务额
                const monthlyTarget = targetMap[safeHotel.hotelId] || 0;
                const monthlyRevenue = parseFloat(safeMonthlyStats.monthlyTotalRevenue) || parseFloat(safeHotel.monthlyRevenue) || 0;
                
                // 计算任务差
                // 任务差 = 实际完成率 - 时间进度
                // 实际完成率 = 当月营收 / 月度任务额
                // 时间进度 = 当前日期 / 月总天数
                let taskDifference = 0;
                let completionRate = 0;
                let expectedProgress = dateProgress * 100; // 期望进度百分比
                
                if (monthlyTarget > 0) {
                    completionRate = (monthlyRevenue / monthlyTarget) * 100;
                    // 任务差 = 实际完成率 - 期望进度
                    taskDifference = completionRate - expectedProgress;
                }
                
                return {
                    hotelId: safeHotel.hotelId || '',
                    hotelName: safeHotel.hotelName || safeHotel.name || '未知酒店',
                    monthlyTarget: monthlyTarget, // 月度任务额
                    taskDifference: taskDifference, // 任务差
                    completionRate: completionRate, // 完成率
                    expectedProgress: expectedProgress, // 期望进度
                    roomStats: {
                        totalRooms: parseInt(safeHotel.totalRooms) || 0,
                        rentRooms: parseInt(safeHotel.rentRooms) || 0,
                        occupancyRate: parseFloat(safeHotel.occupancyRate) || 0
                    },
                    revenue: {
                        totalRevenue: parseFloat(safeHotel.revenue) || parseFloat(safeHotel.todayRevenue) || 0,
                        roomFeeRevenue: parseFloat(safeHotel.roomFeeRevenue) || (parseFloat(safeHotel.revenue) || parseFloat(safeHotel.todayRevenue) || 0) * 0.8
                    },
                    monthlyStats: {
                        monthlyTotalRevenue: parseFloat(safeMonthlyStats.monthlyTotalRevenue) || parseFloat(safeHotel.monthlyRevenue) || 0,
                        monthlyOccupancyRate: parseFloat(safeMonthlyStats.monthlyOccupancyRate) || parseFloat(safeHotel.monthlyOccupancyRate) || 0,
                        totalDays: parseInt(safeMonthlyStats.daysCount) || parseInt(safeHotel.monthlyDays) || 1,
                        dataSource: 'database_aggregation'
                    },
                    detailedRevenue: {
                        hourlyRoomData: {} // 可以扩展钟点房数据
                    }
                };
            });

            // 计算汇总数据，确保所有计算都有安全的默认值
            const summary = {
                totalHotels: hotels.length,
                aggregated: {
                    totalRooms: hotels.reduce((sum, h) => sum + (parseInt(h.roomStats?.totalRooms) || 0), 0),
                    totalRentRooms: hotels.reduce((sum, h) => sum + (parseInt(h.roomStats?.rentRooms) || 0), 0),
                    avgOccupancyRate: hotels.length > 0 ? 
                        hotels.reduce((sum, h) => sum + (parseFloat(h.roomStats?.occupancyRate) || 0), 0) / hotels.length : 0,
                    totalRevenue: hotels.reduce((sum, h) => sum + (parseFloat(h.revenue?.totalRevenue) || 0), 0),
                    totalRoomFeeRevenue: hotels.reduce((sum, h) => sum + (parseFloat(h.revenue?.roomFeeRevenue) || 0), 0)
                }
            };

            return {
                success: true,
                data: {
                    hotels: hotels,
                    summary: summary,
                    date: date,
                    updateTime: new Date().toISOString()
                }
            };

        } catch (error) {
            console.error('获取业绩汇总数据失败:', error);
            return {
                success: false,
                error: error.message,
                data: {
                    hotels: [],
                    summary: {
                        totalHotels: 0,
                        aggregated: {
                            totalRooms: 0,
                            totalRentRooms: 0,
                            avgOccupancyRate: 0,
                            totalRevenue: 0,
                            totalRoomFeeRevenue: 0
                        }
                    }
                }
            };
        }
    }

    /**
     * 🔥 新增：确保指定日期的数据可用，如果不存在则自动同步
     */
    async ensureDataAvailable(date) {
        try {
            console.log(`🔍 检查日期 ${date} 的数据完整性...`);
            
            // 检查是否有任何数据
            const sql = `
                SELECT COUNT(*) as count 
                FROM luopan_room_stats 
                WHERE date = ? 
                AND hotel_id NOT IN (${this.excludedHotels.map(() => '?').join(',')})
            `;
            
            const params = [date, ...this.excludedHotels];
            const rows = await query(sql, params);
            const dataCount = rows[0]?.count || 0;
            
            console.log(`📊 日期 ${date} 现有数据条目数: ${dataCount}`);
            
            // 如果数据少于6条（通常应该有8个有效酒店），认为数据不完整，需要同步
            if (dataCount < 6) {
                console.log(`⚠️ 数据不完整，开始自动同步 ${date} 的数据...`);
                
                // 导入必要的同步服务
                const DataSyncService = require('./DataSyncService');
                const syncService = new DataSyncService();
                
                // 开始同步
                const syncResult = await syncService.syncDataByDate(date);
                
                if (syncResult.success) {
                    console.log(`✅ 自动同步完成，成功同步 ${syncResult.successCount} 个酒店的数据`);
                } else {
                    console.log(`⚠️ 自动同步部分失败: ${syncResult.message}`);
                    // 即使部分失败，也继续执行，因为可能有部分数据可用
                }
                
                // 同步完成后，再次检查数据
                const newRows = await query(sql, params);
                const newDataCount = newRows[0]?.count || 0;
                console.log(`📊 同步后数据条目数: ${newDataCount}`);
                
            } else {
                console.log(`✅ 数据完整，无需同步`);
            }
            
        } catch (error) {
            console.error(`❌ 检查数据可用性失败: ${error.message}`);
            // 不抛出错误，让后续流程继续执行
            console.log(`⚠️ 数据检查失败，但继续执行数据获取...`);
        }
    }

    /**
     * 格式化企业微信推送数据
     */
    formatForWechatPush(dashboardData) {
        const { date, totalStats, summary, hotelPerformance } = dashboardData;
        
        return {
            date: date,
            totalHotels: totalStats.hotelCount,
            totalRevenue: totalStats.totalRevenue,
            avgOccupancy: totalStats.avgOccupancyRate,
            topHotels: summary.topHotels,
            poorHotels: summary.poorHotels,
            allHotels: hotelPerformance, // 添加所有酒店数据
            performanceStats: summary.performance,
            overallStatus: summary.overallStatus
        };
    }

    /**
     * 获取标准化酒店名称
     */
    getStandardHotelName(hotelId) {
        const nameMap = {
            'cngdzhhywb': '珠海拱北海印店',
            'cngdfsfmgj': '港珠澳未来城',
            'cngdzhfmjw': '鹏瑞.珠澳湾',
            'cngdzhbthf': '华发商都店',
            'cngdzhashz': '中山.悦珑湾店',
            'cngdzhfmwk': '鹏瑞.高层店',
            'cngdzhfmay': '肇庆星岛湖景酒店',
            'cngdzqfmxh': '肇庆星湖一方店'
        };

        return nameMap[hotelId] || hotelId;
    }
}

module.exports = DashboardDataService;