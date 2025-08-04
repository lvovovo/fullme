const LuopanHotel = require('../models/LuopanHotel');
const LuopanRoomStats = require('../models/LuopanRoomStats');
const LuopanRevenueStats = require('../models/LuopanRevenueStats');
const DashboardDataService = require('../services/DashboardDataService');

class BusinessController {
  // 显示经营数据任务完成情况页面
  static async showPerformance(req, res) {
    try {
      res.render('business/performance', {
        title: '经营数据任务完成情况 - 富米内部系统',
        currentPage: 'business-performance',
        user: res.locals.user,
        isAuthenticated: res.locals.isAuthenticated
      });
    } catch (error) {
      console.error('显示经营数据页面失败:', error);
      res.status(500).render('error', {
        title: '错误 - 富米内部系统',
        message: '显示经营数据页面失败',
        error: process.env.NODE_ENV === 'development' ? error : {}
      });
    }
  }

  // 获取业绩汇总数据API (复制原有逻辑)
  static async getPerformanceSummary(req, res) {
    try {
      const { date } = req.query;
      
      if (!date) {
        return res.status(400).json({
          success: false,
          error: '缺少日期参数'
        });
      }

      console.log(`📊 获取业绩汇总数据: ${date}`);

      // 使用DashboardDataService获取完整数据
      const dashboardService = new DashboardDataService();
      const result = await dashboardService.getPerformanceSummary(date);

      if (!result.success) {
        throw new Error(result.error);
      }

      res.json({
        success: true,
        data: result.data
      });

    } catch (error) {
      console.error('获取业绩汇总数据失败:', error);
      res.status(500).json({
        success: false,
        error: error.message || '获取业绩汇总数据失败'
      });
    }
  }

  // 获取月度任务额数据API
  static async getMonthlyTargets(req, res) {
    try {
      const { month } = req.params; // 格式: YYYY-MM
      
      if (!month || !/^\d{4}-\d{2}$/.test(month)) {
        return res.status(400).json({
          success: false,
          error: '无效的月份格式，应为 YYYY-MM'
        });
      }

      console.log(`📊 获取月度任务额: ${month}`);

      // 查询该月份的任务额设定
      const { query } = require('../config/database');
      const sql = `
        SELECT hotel_id, target_amount, month
        FROM luopan_monthly_targets 
        WHERE month = ?
        ORDER BY hotel_id
      `;
      
      const targets = await query(sql, [month]);
      
      res.json({
        success: true,
        data: targets,
        month: month
      });

    } catch (error) {
      console.error('获取月度任务额失败:', error);
      res.status(500).json({
        success: false,
        error: error.message || '获取月度任务额失败'
      });
    }
  }
}

module.exports = BusinessController;