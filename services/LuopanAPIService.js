const axios = require('axios');
const FormData = require('form-data');

/**
 * 罗盘酒店管理系统API服务
 * 核心原则：完全信任API数据，直接使用所有统计接口
 */
class LuopanAPIService {
    constructor() {
        // 基于API诊断结果：不同接口在不同服务器上
        this.hotelListBaseUrl = 'http://x.hotelwebs.cn:8900';  // 酒店列表API
        this.statsBaseUrl = 'http://x.hotelwebs.cn:8880/pms-web';  // 统计API
        this.authConfig = {
            sobCode: process.env.SOB_CODE,
            password: process.env.SOB_PASSWORD,
            hotelgroupId: process.env.HOTELGROUP_ID
        };

        // 严格禁止模拟数据 - 只使用真实API

        console.log('🔧 LuopanAPIService初始化完成');
        console.log(`📡 酒店列表API: ${this.hotelListBaseUrl}`);
        console.log(`📡 统计API: ${this.statsBaseUrl}`);
    }

    /**
     * 构建认证参数
     */
    buildAuthParams(additionalParams = {}) {
        return {
            'sob.sob_code': this.authConfig.sobCode,
            'sob.password': this.authConfig.password,
            'sob.hotelgroup_id': this.authConfig.hotelgroupId,
            '_t': Date.now(), // 添加时间戳参数避免缓存
            ...additionalParams
        };
    }

    /**
     * GET请求封装
     */
    async get(endpoint, params = {}) {
        let url = '';
        let authParams = {};
        
        try {
            authParams = this.buildAuthParams(params);
            // 根据接口类型选择正确的服务器
            const baseUrl = endpoint.includes('/gateway/get_sub_hotel_list')
                ? this.hotelListBaseUrl
                : this.statsBaseUrl;
            url = `${baseUrl}${endpoint}`;

            console.log(`📤 API请求: ${endpoint}`);
            console.log(`🔍 请求URL: ${url}`);
            console.log(`🔍 请求参数:`, authParams);

            const response = await axios.get(url, {
                params: authParams,
                timeout: 30000,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                    'Accept': 'application/json, text/plain, */*',
                    'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8'
                }
            });

            console.log(`✅ API响应成功: ${response.status}`);
            console.log(`📊 响应数据类型: ${typeof response.data}`);
            console.log(`📊 响应数据长度: ${JSON.stringify(response.data).length}`);

            // 检查数据结构
            if (response.data && typeof response.data === 'object') {
                if (Array.isArray(response.data)) {
                    console.log(`📊 数组长度: ${response.data.length}`);
                    if (response.data.length > 0) {
                        console.log(`📊 第一个元素:`, JSON.stringify(response.data[0], null, 2));
                    }
                } else {
                    console.log(`📊 对象字段: ${Object.keys(response.data).join(', ')}`);
                    console.log(`📊 完整数据:`, JSON.stringify(response.data, null, 2));
                }
            } else {
                console.log(`📊 原始数据:`, response.data);
            }

            // 直接返回API数据
            return response.data;

        } catch (error) {
            console.error(`❌ API请求失败 ${endpoint}:`, error.message);
            console.error(`🔍 请求URL: ${url}`);
            console.error(`🔍 请求参数:`, authParams);

            // 不使用备用数据，直接报告错误

            // 返回一个包含错误信息的对象，而不是抛出异常
            return {
                error: true,
                message: error.message,
                endpoint: endpoint,
                url: url
            };
        }
    }



    /**
     * POST请求封装
     */
    async post(endpoint, data = {}) {
        try {
            const formData = new FormData();
            const authParams = this.buildAuthParams(data);

            // 添加所有参数到FormData
            Object.entries(authParams).forEach(([key, value]) => {
                if (value !== undefined && value !== null) {
                    formData.append(key, value);
                }
            });

            console.log(`📤 API POST请求: ${endpoint}`);

            // 根据接口类型选择正确的服务器
            const baseUrl = endpoint.includes('/gateway/get_sub_hotel_list')
                ? this.hotelListBaseUrl
                : this.statsBaseUrl;
            const url = `${baseUrl}${endpoint}`;

            const response = await axios.post(url, formData, {
                headers: formData.getHeaders(),
                timeout: 30000
            });

            // 直接返回API数据，不进行任何验证
            return response.data;

        } catch (error) {
            console.error(`❌ API POST请求失败 ${endpoint}:`, error.message);
            throw new Error(`API调用失败: ${error.message}`);
        }
    }

    /**
     * 获取分店列表
     */
    async getSubHotelList() {
        console.log('🏨 获取分店列表...');

        try {
            const data = await this.get('/gateway/get_sub_hotel_list');
            console.log('📋 API返回数据结构:', typeof data);

            // 检查数据格式并处理 - 更全面的格式支持
            if (Array.isArray(data)) {
                console.log(`✅ 获取到 ${data.length} 个分店 (直接数组格式)`);
                return data;
            } else if (data && data.hotels && Array.isArray(data.hotels)) {
                console.log(`✅ 获取到 ${data.hotels.length} 个分店 (hotels字段)`);
                return data.hotels;
            } else if (data && data.data && Array.isArray(data.data)) {
                console.log(`✅ 获取到 ${data.data.length} 个分店 (data字段)`);
                return data.data;
            } else if (data && data.result && Array.isArray(data.result)) {
                console.log(`✅ 获取到 ${data.result.length} 个分店 (result字段)`);
                return data.result;
            } else if (data && typeof data === 'object') {
                // 尝试找到任何数组字段
                const arrayFields = Object.keys(data).filter(key => Array.isArray(data[key]));
                if (arrayFields.length > 0) {
                    const arrayField = arrayFields[0];
                    console.log(`✅ 获取到 ${data[arrayField].length} 个分店 (${arrayField}字段)`);
                    return data[arrayField];
                } else {
                    console.log('❌ API返回对象但无数组字段:', Object.keys(data));
                    console.log('📊 完整数据:', JSON.stringify(data, null, 2));
                    throw new Error('API返回数据中没有找到酒店列表数组');
                }
            } else {
                console.log('❌ API返回格式错误:', typeof data, data);
                throw new Error('API返回数据格式不正确');
            }
        } catch (error) {
            console.error('❌ 获取分店列表失败:', error.message);
            throw error; // 不使用模拟数据，直接抛出错误
        }
    }

    /**
     * 获取酒店详细信息
     */
    async getHotelDetail(hotelId) {
        console.log(`🏨 获取酒店详情: ${hotelId}`);
        const data = await this.get('/gateway/get_hotel_detail', { hotel_id: hotelId });
        console.log(`✅ 获取酒店详情成功: ${data?.hotel?.name || hotelId}`);
        return data;
    }

    /**
     * 获取房间信息
     */
    async getRoomInfos(hotelId, roomNo = null) {
        console.log(`🏠 获取房间信息: ${hotelId}${roomNo ? ` - ${roomNo}` : ''}`);
        const params = { hotel_id: hotelId };
        if (roomNo) params.room_no = roomNo;

        const data = await this.get('/gateway/get_room_infos', params);

        // 🔍 检查API返回的数据结构
        if (data && typeof data === 'object') {
            // 如果返回的是对象，可能包含rooms数组
            if (Array.isArray(data.rooms)) {
                console.log(`✅ 获取到 ${data.rooms.length} 个房间信息 (从data.rooms)`);
                return data.rooms;
            } else if (Array.isArray(data.room_infos)) {
                console.log(`✅ 获取到 ${data.room_infos.length} 个房间信息 (从data.room_infos)`);
                return data.room_infos;
            } else if (Array.isArray(data)) {
                console.log(`✅ 获取到 ${data.length} 个房间信息 (直接数组)`);
                return data;
            } else {
                // 打印数据结构以便调试
                console.log(`🔍 房间信息API返回数据结构:`, Object.keys(data));
                console.log(`🔍 数据类型: ${typeof data}, 是否为数组: ${Array.isArray(data)}`);

                // 尝试查找可能的房间数据字段
                for (const key of Object.keys(data)) {
                    if (Array.isArray(data[key]) && data[key].length > 0) {
                        console.log(`🔍 发现可能的房间数据字段: ${key}, 长度: ${data[key].length}`);
                        // 检查第一个元素是否像房间数据
                        const firstItem = data[key][0];
                        if (firstItem && (firstItem.room_no || firstItem.room_id || firstItem.status)) {
                            console.log(`✅ 使用字段 ${key} 作为房间数据, 获取到 ${data[key].length} 个房间信息`);
                            return data[key];
                        }
                    }
                }
            }
        }

        console.log(`❌ 未找到有效的房间信息数据`);
        return [];
    }

    /**
     * 统计当日房间出租情况 - 完全可信的API接口
     * 入住率可以超过100%，这是正常的业务逻辑
     */
    async getHotelDailyRoomRent(hotelId, queryDate) {
        console.log(`📊 获取房间出租统计: ${hotelId} - ${queryDate}`);

        try {
            // 修正API路径：基于诊断结果，统计接口在备用服务器上使用/gateway前缀
            const data = await this.get('/gateway/stat_hotel_daily_room_rent', {
                hotel_id: hotelId,
                query_date: queryDate
            });

            console.log(`✅ 房间出租统计: 出租${data?.rent_room || 0}间, 入住率${data?.rent_ratio || 0}%`);
            // 完全信任API数据，不进行任何验证
            return data;
        } catch (error) {
            console.error(`❌ 房间出租统计API失败: ${error.message}`);
            throw error; // 不使用模拟数据，直接抛出错误
        }
    }

    /**
     * 统计当日收入情况 - 完全可信的API接口
     */
    async getHotelDailyRevenue(hotelId, queryDate) {
        console.log(`💰 获取收入统计: ${hotelId} - ${queryDate}`);

        try {
            // 修正API路径：基于诊断结果，统计接口在备用服务器上使用/gateway前缀
            const data = await this.get('/gateway/stat_hotel_daily_revenue', {
                hotel_id: hotelId,
                query_date: queryDate
            });

            console.log(`✅ 收入统计: ¥${data?.total_revenue || 0}`);
            // 完全信任API数据，不进行任何验证
            return data;
        } catch (error) {
            console.error(`❌ 收入统计API失败: ${error.message}`);
            throw error; // 不使用模拟数据，直接抛出错误
        }
    }

    /**
     * 获取收款账单列表
     */
    async getPaymentBills(hotelId, startDate, endDate) {
        console.log(`💳 获取收款账单: ${hotelId} ${startDate} - ${endDate}`);
        const data = await this.post('/gateway/get_payment_bills', {
            hotel_id: hotelId,
            start_date: startDate,
            end_date: endDate
        });

        console.log(`✅ 获取到 ${data?.length || 0} 条账单记录`);
        return data;
    }

    /**
     * 获取月度统计数据 - 通过日期范围查询账单数据
     * @param {string} hotelId - 酒店ID
     * @param {number} year - 年份
     * @param {number} month - 月份
     * @param {string} endDate - 结束日期 (可选，默认为月末)
     */
    async getHotelMonthlyStats(hotelId, year, month, endDate = null) {
        console.log(`📅 获取月度统计: ${hotelId} - ${year}-${month.toString().padStart(2, '0')}`);

        try {
            // 计算月份的开始日期
            const startDate = `${year}-${month.toString().padStart(2, '0')}-01`;

            // 如果没有指定结束日期，使用月末日期
            const finalEndDate = endDate || new Date(year, month, 0).toISOString().split('T')[0];

            console.log(`📊 查询日期范围: ${startDate} 到 ${finalEndDate}`);

            // 获取月度账单数据
            const monthlyBills = await this.getPaymentBills(hotelId, startDate, finalEndDate);

            // 获取月度每日数据进行汇总
            const dailyStats = [];
            const currentDate = new Date(startDate);
            const endDateObj = new Date(finalEndDate);

            while (currentDate <= endDateObj) {
                const dateStr = currentDate.toISOString().split('T')[0];
                try {
                    const [roomRent, revenue] = await Promise.all([
                        this.getHotelDailyRoomRent(hotelId, dateStr),
                        this.getHotelDailyRevenue(hotelId, dateStr)
                    ]);

                    if (roomRent && revenue) {
                        dailyStats.push({
                            date: dateStr,
                            totalRooms: roomRent.total_room || 0,
                            rentRooms: roomRent.rent_room || 0,
                            occupancyRate: roomRent.rent_ratio || 0,
                            avgRoomRate: roomRent.avg_room_rate || 0,
                            totalRevenue: revenue.total_revenue || 0
                        });
                    }
                } catch (error) {
                    console.warn(`⚠️ 获取 ${dateStr} 数据失败:`, error.message);
                }

                currentDate.setDate(currentDate.getDate() + 1);
            }

            // 计算月度汇总数据
            const monthlyStats = this.calculateMonthlyStats(dailyStats);
            monthlyStats.bills = monthlyBills;

            console.log(`✅ 月度统计完成: ${dailyStats.length}天数据, 月入住率${monthlyStats.monthlyOccupancyRate}%`);

            return monthlyStats;

        } catch (error) {
            console.error(`❌ 获取月度统计失败: ${error.message}`);
            throw error;
        }
    }

    /**
     * 计算月度统计数据 - 基于日度数据汇总
     */
    calculateMonthlyStats(dailyStats) {
        if (!dailyStats || dailyStats.length === 0) {
            return {
                totalDays: 0,
                monthlyOccupancyRate: 0,
                monthlyTotalRevenue: 0,
                monthlyAvgDailyRevenue: 0,
                monthlyAvgRoomPrice: 0,
                dataSource: 'api_monthly_aggregation'
            };
        }

        const totalDays = dailyStats.length;
        const totalRevenue = dailyStats.reduce((sum, day) => sum + day.totalRevenue, 0);
        const totalRentRooms = dailyStats.reduce((sum, day) => sum + day.rentRooms, 0);
        const avgOccupancyRate = dailyStats.reduce((sum, day) => sum + day.occupancyRate, 0) / totalDays;

        return {
            totalDays: totalDays,
            monthlyOccupancyRate: avgOccupancyRate,
            monthlyTotalRevenue: totalRevenue,
            monthlyAvgDailyRevenue: totalRevenue / totalDays,
            monthlyAvgRoomPrice: totalRentRooms > 0 ? totalRevenue / totalRentRooms : 0,
            dataSource: 'api_monthly_aggregation'
        };
    }
}

module.exports = LuopanAPIService;