const LuopanHotel = require('../models/LuopanHotel');
const LuopanRoomStats = require('../models/LuopanRoomStats');
const LuopanRevenueStats = require('../models/LuopanRevenueStats');
const MonthlyTarget = require('../models/MonthlyTarget');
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
      
      const targets = await MonthlyTarget.findByMonth(month);
      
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

  // 保存单个月度任务额
  static async saveMonthlyTarget(req, res) {
    try {
      const { hotel_id, month, target_amount, notes } = req.body;
      
      if (!hotel_id || !month || target_amount === undefined) {
        return res.status(400).json({
          success: false,
          error: '缺少必要参数'
        });
      }

      const result = await MonthlyTarget.upsert({
        hotel_id,
        month,
        target_amount,
        notes,
        created_by: req.user?.username || 'admin'
      });

      res.json({
        success: true,
        data: result
      });

    } catch (error) {
      console.error('保存月度任务额失败:', error);
      res.status(500).json({
        success: false,
        error: error.message || '保存失败'
      });
    }
  }

  // 批量保存月度任务额
  static async batchSaveMonthlyTargets(req, res) {
    try {
      const { targets } = req.body;
      
      if (!targets || !Array.isArray(targets)) {
        return res.status(400).json({
          success: false,
          error: '参数格式错误'
        });
      }

      const results = await MonthlyTarget.batchUpsert(targets.map(t => ({
        ...t,
        created_by: req.user?.username || 'admin'
      })));

      const successCount = results.filter(r => r.success).length;
      
      res.json({
        success: true,
        data: results,
        summary: {
          total: results.length,
          success: successCount,
          failed: results.length - successCount
        }
      });

    } catch (error) {
      console.error('批量保存月度任务额失败:', error);
      res.status(500).json({
        success: false,
        error: error.message || '批量保存失败'
      });
    }
  }

  // 获取历史数据
  static async getHistoricalData(req, res) {
    try {
      const { month } = req.params;
      
      if (!month || !/^\d{4}-\d{2}$/.test(month)) {
        return res.status(400).json({
          success: false,
          error: '无效的月份格式'
        });
      }

      const data = await MonthlyTarget.getHistoricalData(month);
      
      res.json({
        success: true,
        data: data
      });

    } catch (error) {
      console.error('获取历史数据失败:', error);
      res.status(500).json({
        success: false,
        error: error.message || '获取历史数据失败'
      });
    }
  }

  // 获取任务完成情况
  static async getPerformanceData(req, res) {
    try {
      const { month } = req.params;
      
      if (!month || !/^\d{4}-\d{2}$/.test(month)) {
        return res.status(400).json({
          success: false,
          error: '无效的月份格式'
        });
      }

      const data = await MonthlyTarget.getPerformance(month);
      
      res.json({
        success: true,
        data: data
      });

    } catch (error) {
      console.error('获取任务完成情况失败:', error);
      res.status(500).json({
        success: false,
        error: error.message || '获取完成情况失败'
      });
    }
  }

  // 根据系数生成新月任务额
  static async generateByCoefficient(req, res) {
    try {
      const { fromMonth, toMonth, coefficient } = req.body;
      
      if (!fromMonth || !toMonth || !coefficient) {
        return res.status(400).json({
          success: false,
          error: '缺少必要参数'
        });
      }

      if (coefficient <= 0 || coefficient > 2) {
        return res.status(400).json({
          success: false,
          error: '系数必须在0-2之间'
        });
      }

      const results = await MonthlyTarget.generateByCoefficient(fromMonth, toMonth, coefficient);
      
      res.json({
        success: true,
        data: results
      });

    } catch (error) {
      console.error('根据系数生成任务额失败:', error);
      res.status(500).json({
        success: false,
        error: error.message || '生成失败'
      });
    }
  }
}

module.exports = BusinessController;