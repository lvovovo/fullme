# 首页仪表板增强开发指南

## 📋 项目概览

本文档详细说明了首页仪表板增强功能的开发方案，确保与现有技术栈、编码风格和功能模块保持统一。

## 🏗️ 现有技术架构分析

### 当前技术栈
- **后端**: Node.js + Express.js
- **前端**: EJS模板 + Bootstrap 5 + JavaScript
- **数据库**: SQLite (默认) / MySQL
- **样式**: Font Awesome图标 + 自定义CSS
- **数据同步**: 罗盘API集成服务

### 现有仪表板结构
```
views/dashboard.ejs               # 主仪表板模板
controllers/dashboardController.js   # 仪表板控制器
routes/dashboard.js              # 路由配置
services/
├── LuopanAPIService.js         # 罗盘API集成
├── DataGapService.js           # 数据缺失检测
└── HistoricalDataSyncService.js # 历史数据同步
models/
├── LuopanHotel.js             # 罗盘酒店数据模型
├── LuopanRoomStats.js         # 房间统计模型
└── LuopanRevenueStats.js      # 收入统计模型
```

### 现有功能组件
1. **统计卡片**: 门店数、房间数、反馈数、入住率
2. **门店概览**: 罗盘数据集成展示（包含月度数据）
3. **反馈时间线**: 最近反馈展示
4. **快速操作**: 管理入口链接
5. **数据同步**: 智能同步和手动同步功能

## 🎯 增强功能规划

### 1. 全局搜索功能

#### 1.1 搜索范围设计
```javascript
// 搜索涵盖的数据表和字段
const SEARCH_CONFIGS = {
  companies: {
    table: 'companies',
    fields: ['name', 'legal_person', 'description'],
    displayName: '公司信息'
  },
  feedback: {
    table: 'feedback',
    fields: ['content', 'room_number'],
    joins: ['stores ON feedback.store_id = stores.id'],
    displayName: '客户反馈'
  },
  stores: {
    table: 'stores', 
    fields: ['name', 'address', 'contact'],
    displayName: '门店信息'
  },
  luopanHotels: {
    table: 'luopan_hotels',
    fields: ['hotel_name', 'hotel_id'],
    displayName: '酒店数据'
  },
  wechatPermissions: {
    table: 'wechat_permissions',
    fields: ['real_name', 'phone'],
    displayName: '微信权限'
  }
  // 图片搜索通过文件名和路径实现
};
```

#### 1.2 后端API实现
```javascript
// controllers/searchController.js (新建文件)
const globalSearch = async (req, res) => {
  try {
    const { q: query, type, limit = 10, offset = 0 } = req.query;
    
    if (!query || query.trim().length < 2) {
      return res.json({
        success: false,
        message: '搜索关键词至少需要2个字符'
      });
    }

    const searchService = require('../services/GlobalSearchService');
    const results = await searchService.search(query, {
      type,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      success: true,
      data: results
    });
  } catch (error) {
    console.error('全局搜索失败:', error);
    res.status(500).json({
      success: false,
      message: '搜索服务异常'
    });
  }
};
```

#### 1.3 前端搜索栏设计
```html
<!-- 在dashboard.ejs头部添加 -->
<div class="search-container mb-4">
  <div class="input-group search-input-group">
    <span class="input-group-text">
      <i class="fas fa-search"></i>
    </span>
    <input type="text" id="globalSearch" class="form-control" 
           placeholder="搜索门店、反馈、公司等信息..." 
           autocomplete="off">
    <button class="btn btn-outline-secondary dropdown-toggle" 
            type="button" data-bs-toggle="dropdown">
      全部类型
    </button>
    <ul class="dropdown-menu dropdown-menu-end">
      <li><a class="dropdown-item" data-type="">全部类型</a></li>
      <li><a class="dropdown-item" data-type="companies">公司信息</a></li>
      <li><a class="dropdown-item" data-type="feedback">客户反馈</a></li>
      <li><a class="dropdown-item" data-type="stores">门店信息</a></li>
      <li><a class="dropdown-item" data-type="hotels">酒店数据</a></li>
    </ul>
  </div>
  
  <!-- 搜索结果下拉框 -->
  <div id="searchResults" class="search-results-dropdown" style="display: none;">
    <div class="search-results-content">
      <!-- 动态生成搜索结果 -->
    </div>
  </div>
</div>
```

### 2. 门店概览增强

#### 2.1 罗盘实时数据优化
```javascript
// 在dashboardController.js中增强现有功能
const enhancedStoreOverview = async (targetDate) => {
  // 复用现有的luopanHotels查询逻辑
  const luopanHotels = await LuopanHotel.findAll();
  
  // 获取实时数据（增强版）
  const realTimeStats = await Promise.all(
    luopanHotels.map(async (hotel) => {
      const [roomStats, revenueStats, monthlyTarget] = await Promise.all([
        LuopanRoomStats.findByDate(targetDate, hotel.hotel_id),
        LuopanRevenueStats.findByDate(targetDate, hotel.hotel_id),
        MonthlyTarget.findByHotelAndMonth(hotel.hotel_id, targetDate)
      ]);
      
      return {
        ...hotel,
        realTimeData: {
          occupancyRate: roomStats.occupancy_rate || 0,
          totalRevenue: revenueStats.total_revenue || 0,
          availableRooms: roomStats.available_rooms || 0,
          monthlyTarget: monthlyTarget ? monthlyTarget.target_amount : 0,
          monthlyProgress: calculateMonthlyProgress(revenueStats, monthlyTarget)
        }
      };
    })
  );
  
  return realTimeStats;
};
```

#### 2.2 月度任务完成情况
```javascript
// models/MonthlyTarget.js (增强现有模型或新建)
class MonthlyTarget {
  static async findByHotelAndMonth(hotelId, date) {
    const yearMonth = date.substring(0, 7); // YYYY-MM
    const { query } = require('../config/database');
    
    const sql = `
      SELECT * FROM monthly_targets 
      WHERE hotel_id = ? AND target_month = ?
    `;
    
    const results = await query(sql, [hotelId, yearMonth]);
    return results[0] || null;
  }
  
  static async createOrUpdate(hotelId, targetMonth, targetAmount) {
    const { query } = require('../config/database');
    
    const sql = `
      INSERT OR REPLACE INTO monthly_targets 
      (hotel_id, target_month, target_amount, updated_at)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    `;
    
    return await query(sql, [hotelId, targetMonth, targetAmount]);
  }
}
```

### 3. 历史数据同步功能

#### 3.1 默认前两天同步逻辑
```javascript
// services/HistoricalSyncService.js (增强现有服务)
class HistoricalSyncService {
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
    
    const results = await Promise.all(
      dates.map(date => this.syncSingleDate(date))
    );
    
    return {
      success: true,
      syncDates: dates,
      results: results
    };
  }
  
  async syncSingleDate(date) {
    // 复用现有的DataGapService逻辑
    const DataGapService = require('./DataGapService');
    const dataGapService = new DataGapService();
    
    return await dataGapService.syncDateData(date, false);
  }
}
```

#### 3.2 前端同步界面
```html
<!-- 在dashboard.ejs中添加同步模块 -->
<div class="col-lg-12 mb-4">
  <div class="card">
    <div class="card-header">
      <h5 class="mb-0">
        <i class="fas fa-sync-alt me-2"></i>
        历史数据同步
      </h5>
    </div>
    <div class="card-body">
      <div class="row">
        <div class="col-md-8">
          <p class="text-muted mb-2">自动同步前两天的数据，确保信息完整性</p>
          <div class="progress mb-2">
            <div id="syncProgress" class="progress-bar" style="width: 0%"></div>
          </div>
          <small id="syncStatus" class="text-muted">就绪</small>
        </div>
        <div class="col-md-4 text-end">
          <button id="autoSyncBtn" class="btn btn-primary me-2" onclick="startAutoSync()">
            <i class="fas fa-play"></i> 开始同步
          </button>
          <button id="customSyncBtn" class="btn btn-outline-secondary" onclick="showCustomSync()">
            <i class="fas fa-cog"></i> 自定义
          </button>
        </div>
      </div>
    </div>
  </div>
</div>
```

## 🔧 实现细节

### 数据库修改
```sql
-- 添加月度目标表
CREATE TABLE IF NOT EXISTS monthly_targets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  hotel_id VARCHAR(50) NOT NULL,
  target_month VARCHAR(7) NOT NULL, -- YYYY-MM格式
  target_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(hotel_id, target_month)
);

-- 添加搜索记录表（可选）
CREATE TABLE IF NOT EXISTS search_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  search_query VARCHAR(255),
  result_count INTEGER DEFAULT 0,
  search_time DATETIME DEFAULT CURRENT_TIMESTAMP,
  user_ip VARCHAR(45)
);
```

### 新增文件列表
```
controllers/searchController.js      # 搜索控制器
services/GlobalSearchService.js     # 全局搜索服务
routes/search.js                    # 搜索路由
views/components/search-bar.ejs     # 搜索栏组件
public/js/search.js                 # 搜索前端逻辑
public/css/search.css               # 搜索样式
```

### 路由配置
```javascript
// 在app.js中添加搜索路由
app.use('/search', require('./routes/search'));
```

## 🎨 样式统一

### CSS类名约定
```css
/* 搜索相关样式 */
.search-container { }
.search-input-group { }
.search-results-dropdown { }
.search-result-item { }

/* 仪表板增强样式 */
.dashboard-enhanced { }
.stats-card-enhanced { }
.sync-progress-container { }
.monthly-target-display { }
```

### 图标使用规范
- 搜索: `fas fa-search`
- 数据同步: `fas fa-sync-alt`
- 月度目标: `fas fa-target`
- 实时数据: `fas fa-tachometer-alt`

## ⚠️ 开发注意事项

### 1. 兼容性保证
- **不修改现有路由**: 所有新功能通过新路由实现
- **不破坏现有功能**: 仅在现有基础上增强
- **保持数据结构**: 新字段使用ALTER TABLE添加

### 2. 性能考虑
- **搜索防抖**: 用户输入间隔500ms后再发起请求
- **结果缓存**: 相同搜索词缓存结果5分钟
- **分页加载**: 搜索结果支持滚动加载

### 3. 错误处理
- **搜索失败**: 显示友好错误信息，不影响页面正常功能
- **数据同步失败**: 提供重试机制，记录错误日志
- **网络异常**: 自动降级到本地数据显示

### 4. 安全考虑
- **搜索关键词**: 过滤特殊字符，防止SQL注入
- **权限检查**: 搜索结果根据用户权限过滤
- **日志记录**: 记录搜索行为，便于审计

## 🧪 测试计划

### 单元测试
- 搜索服务功能测试
- 数据同步逻辑测试
- 月度目标计算测试

### 集成测试
- 搜索API端到端测试
- 仪表板数据流测试
- 同步功能完整性测试

### 性能测试
- 搜索响应时间测试
- 大数据量同步测试
- 并发访问压力测试

## 📈 后续扩展计划

1. **高级搜索**: 支持按日期范围、状态等条件过滤
2. **搜索分析**: 提供搜索热词和使用统计
3. **智能推荐**: 基于搜索历史推荐相关内容
4. **导出功能**: 搜索结果支持Excel导出
5. **实时通知**: WebSocket推送数据更新通知

---

*此文档确保所有开发工作遵循现有代码规范和架构模式，实现功能增强的同时保持系统稳定性和可维护性。*