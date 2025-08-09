# 月度任务管理系统增强功能开发文档

## 项目概述

### 功能目标
1. **批量补设功能**: 为过往月份智能批量设置任务额
2. **RP数值计算**: 增加RevPAR每日每房收入指标计算和展示
3. **智能算法**: 考虑淡旺季、房间量变化等因素的智能推荐

### 核心价值
- 解决历史月份任务额缺失问题
- 提供科学的任务额设定参考
- 增强数据分析和决策支持能力

---

## 数据库设计

### 1. 现有表结构调整

#### luopan_monthly_targets 表增强
```sql
-- 新增字段
ALTER TABLE luopan_monthly_targets ADD COLUMN rp_value DECIMAL(10,2) DEFAULT 0 COMMENT 'RP值(任务额/天数/房间量)';
ALTER TABLE luopan_monthly_targets ADD COLUMN confidence_score DECIMAL(5,2) DEFAULT 0 COMMENT '置信度评分(0-100)';
ALTER TABLE luopan_monthly_targets ADD COLUMN calculation_method VARCHAR(50) DEFAULT 'manual' COMMENT '计算方法(manual/seasonal/historical/mixed)';
ALTER TABLE luopan_monthly_targets ADD COLUMN base_month VARCHAR(7) NULL COMMENT '基准月份(YYYY-MM)';
ALTER TABLE luopan_monthly_targets ADD COLUMN seasonal_factor DECIMAL(5,3) DEFAULT 1.000 COMMENT '季节性系数';
ALTER TABLE luopan_monthly_targets ADD COLUMN room_adjustment DECIMAL(5,3) DEFAULT 1.000 COMMENT '房间量调整系数';
```

### 2. 新增配置表

#### luopan_seasonal_factors 表 (淡旺季系数配置)
```sql
CREATE TABLE luopan_seasonal_factors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  region VARCHAR(50) DEFAULT 'default' COMMENT '地区标识',
  month INTEGER NOT NULL COMMENT '月份(1-12)',
  factor DECIMAL(5,3) NOT NULL DEFAULT 1.000 COMMENT '季节性系数',
  description VARCHAR(200) NULL COMMENT '描述',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 初始化默认季节性系数
INSERT INTO luopan_seasonal_factors (month, factor, description) VALUES
(1, 1.30, '春节旺季'),
(2, 1.20, '春节延续'),
(3, 0.70, '淡季'),
(4, 0.80, '淡季'),
(5, 0.90, '回暖期'),
(6, 1.00, '平季'),
(7, 1.10, '暑期旺季'),
(8, 1.10, '暑期旺季'),
(9, 1.00, '平季'),
(10, 1.00, '平季'),
(11, 1.10, '年末商务旺季'),
(12, 1.20, '年末节庆');
```

#### luopan_rp_benchmarks 表 (RP基准值管理)
```sql
CREATE TABLE luopan_rp_benchmarks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  hotel_category VARCHAR(50) DEFAULT 'standard' COMMENT '酒店类别',
  min_rp DECIMAL(10,2) NOT NULL DEFAULT 100.00 COMMENT 'RP最小值',
  max_rp DECIMAL(10,2) NOT NULL DEFAULT 400.00 COMMENT 'RP最大值',
  optimal_rp DECIMAL(10,2) NOT NULL DEFAULT 250.00 COMMENT 'RP最优值',
  description VARCHAR(200) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 初始化默认基准值
INSERT INTO luopan_rp_benchmarks (hotel_category, min_rp, max_rp, optimal_rp, description) VALUES
('standard', 150.00, 350.00, 250.00, '标准酒店RP基准'),
('premium', 200.00, 450.00, 325.00, '高档酒店RP基准'),
('budget', 100.00, 250.00, 175.00, '经济型酒店RP基准');
```

### 3. 操作日志表

#### luopan_batch_operations 表 (批量操作记录)
```sql
CREATE TABLE luopan_batch_operations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  operation_type VARCHAR(50) NOT NULL COMMENT '操作类型(batch_backfill/batch_update)',
  operation_params TEXT NULL COMMENT '操作参数JSON',
  total_count INTEGER DEFAULT 0 COMMENT '总数量',
  success_count INTEGER DEFAULT 0 COMMENT '成功数量',
  failed_count INTEGER DEFAULT 0 COMMENT '失败数量',
  operation_status VARCHAR(20) DEFAULT 'pending' COMMENT '状态(pending/processing/completed/failed)',
  error_details TEXT NULL COMMENT '错误详情',
  created_by VARCHAR(100) NULL COMMENT '操作人',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP NULL
);
```

---

## API接口设计

### 1. 批量补设相关接口

#### POST /api/luopan/monthly-targets/batch-backfill
**功能**: 批量补设历史月份任务额
```javascript
// 请求参数
{
  baseMonth: "2024-12",           // 基准月份
  targetMonths: ["2024-01", "2024-02", ...], // 目标月份数组
  strategy: {
    method: "seasonal",           // 计算方法: seasonal/historical/mixed
    challengeFactor: 1.1,         // 挑战系数 1.0-1.5
    useHistoricalData: true,      // 是否参考历史收入
    seasonalAdjustment: true      // 是否启用季节调整
  },
  filters: {
    hotelIds: ["cng001", "cng002"], // 限定酒店范围(可选)
    minRp: 150,                   // RP最小值过滤
    maxRp: 400                    // RP最大值过滤
  }
}

// 响应结果
{
  success: true,
  operationId: "batch_001",
  summary: {
    totalTargets: 120,
    successCount: 115,
    failedCount: 5,
    averageRp: 245.5
  },
  results: [
    {
      hotelId: "cng001",
      month: "2024-01", 
      targetAmount: 58000,
      rpValue: 187.1,
      confidence: 85,
      method: "seasonal",
      warnings: []
    }
  ],
  warnings: [
    {
      hotelId: "cng002",
      month: "2024-03",
      issue: "RP value too low",
      rpValue: 95.2,
      suggestion: "Consider increasing target amount"
    }
  ]
}
```

#### GET /api/luopan/monthly-targets/backfill-preview
**功能**: 预览批量补设结果
```javascript
// 查询参数同 batch-backfill
// 返回预览数据，不实际保存
```

#### POST /api/luopan/monthly-targets/batch-update-rp
**功能**: 批量更新现有任务额的RP值
```javascript
// 重新计算所有已设置任务额的RP值
{
  months: ["2024-01", "2024-02"], // 指定月份，不填则全部
  forceUpdate: true               // 强制更新已有RP值
}
```

### 2. RP计算相关接口

#### GET /api/luopan/rp/calculate
**功能**: RP值计算
```javascript
// 查询参数
{
  targetAmount: 50000,  // 任务额
  month: "2024-03",     // 月份
  hotelId: "cng001"     // 酒店ID
}

// 响应结果
{
  rpValue: 179.21,
  daysInMonth: 31,
  totalRooms: 90,
  isOptimal: true,
  benchmark: {
    min: 150,
    max: 350,
    optimal: 250
  },
  analysis: {
    status: "good",        // good/warning/danger
    message: "RP值在合理范围内"
  }
}
```

#### GET /api/luopan/rp/analysis
**功能**: RP分析报告
```javascript
// 查询参数
{
  months: ["2024-01", "2024-02"],
  hotelIds: ["cng001", "cng002"]
}

// 响应结果
{
  summary: {
    averageRp: 245.6,
    minRp: 156.7,
    maxRp: 389.2,
    optimalCount: 45,     // RP值在最优范围内的数量
    warningCount: 8,      // 需要注意的数量
    dangerCount: 2        // 异常的数量
  },
  distribution: {
    "150-200": 15,
    "200-250": 28,
    "250-300": 32,
    "300-350": 18,
    "350+": 7
  },
  trends: [
    { month: "2024-01", avgRp: 234.5 },
    { month: "2024-02", avgRp: 256.8 }
  ]
}
```

### 3. 辅助功能接口

#### GET /api/luopan/seasonal-factors
**功能**: 获取季节性系数配置
```javascript
{
  region: "default"  // 地区，可选
}
```

#### PUT /api/luopan/seasonal-factors
**功能**: 更新季节性系数
```javascript
{
  factors: [
    { month: 1, factor: 1.35 },
    { month: 2, factor: 1.25 }
  ]
}
```

#### GET /api/luopan/missing-targets
**功能**: 获取缺失任务额的月份列表
```javascript
// 响应结果
{
  missingMonths: ["2024-01", "2024-02", ...],
  missingCount: 132,  // 总缺失数量 (11个月 × 12个酒店)
  hotelStats: {
    "cng001": {
      hotelName: "酒店A",
      missingMonths: ["2024-01", "2024-02"],
      missingCount: 11
    }
  }
}
```

---

## 前端界面设计

### 1. 批量补设向导页面

#### 路由: `/luopan/monthly-targets/batch-backfill`

#### 页面结构
```html
<!-- 步骤指示器 -->
<div class="steps-indicator">
  <div class="step active">1. 选择范围</div>
  <div class="step">2. 配置策略</div>
  <div class="step">3. 预览结果</div>
  <div class="step">4. 确认提交</div>
</div>

<!-- 步骤1: 选择补设范围 -->
<div id="step1" class="step-content">
  <h3>选择需要补设的月份</h3>
  
  <!-- 缺失情况总览 -->
  <div class="missing-summary">
    <div class="alert alert-info">
      <i class="fas fa-info-circle"></i>
      检测到 <strong>132</strong> 个任务额缺失，涉及 <strong>11</strong> 个月份和 <strong>12</strong> 家酒店
    </div>
  </div>
  
  <!-- 月份选择 -->
  <div class="month-selector">
    <div class="form-check">
      <input type="checkbox" id="selectAll" class="form-check-input">
      <label for="selectAll" class="form-check-label">全选缺失月份</label>
    </div>
    
    <div class="months-grid">
      <div class="month-item" data-month="2024-01">
        <input type="checkbox" class="form-check-input">
        <label>2024年1月</label>
        <small class="text-muted">12家酒店缺失</small>
      </div>
      <!-- ... 其他月份 ... -->
    </div>
  </div>
  
  <!-- 基准月份选择 -->
  <div class="base-month-selector">
    <h4>选择基准月份</h4>
    <select class="form-select">
      <option value="2024-12" selected>2024年12月 (已设置任务额)</option>
      <option value="2023-12">2023年12月 (历史同期)</option>
    </select>
  </div>
</div>

<!-- 步骤2: 配置计算策略 -->
<div id="step2" class="step-content" style="display:none">
  <h3>配置计算策略</h3>
  
  <!-- 计算方法选择 -->
  <div class="method-selector">
    <div class="form-check">
      <input type="radio" name="method" value="seasonal" id="method1" checked>
      <label for="method1" class="form-check-label">
        <strong>基于季节性系数</strong>
        <small class="d-block text-muted">使用淡旺季系数调整基准月任务额</small>
      </label>
    </div>
    <div class="form-check">
      <input type="radio" name="method" value="historical" id="method2">
      <label for="method2" class="form-check-label">
        <strong>基于历史收入</strong>
        <small class="d-block text-muted">参考实际收入数据推算任务额</small>
      </label>
    </div>
    <div class="form-check">
      <input type="radio" name="method" value="mixed" id="method3">
      <label for="method3" class="form-check-label">
        <strong>混合算法</strong>
        <small class="d-block text-muted">结合季节性和历史数据的智能推荐</small>
      </label>
    </div>
  </div>
  
  <!-- 参数调整 -->
  <div class="parameters-panel">
    <div class="row">
      <div class="col-md-6">
        <label class="form-label">挑战系数</label>
        <input type="range" class="form-range" id="challengeFactor" min="1.0" max="1.5" step="0.1" value="1.1">
        <div class="range-labels">
          <small>1.0 (保守)</small>
          <small class="float-end">1.5 (激进)</small>
        </div>
        <div class="text-center">
          <strong id="challengeFactorValue">1.1</strong>
        </div>
      </div>
      
      <div class="col-md-6">
        <label class="form-label">RP合理范围</label>
        <div class="input-group">
          <input type="number" class="form-control" placeholder="最小值" value="150">
          <span class="input-group-text">-</span>
          <input type="number" class="form-control" placeholder="最大值" value="350">
        </div>
      </div>
    </div>
  </div>
  
  <!-- 高级选项 -->
  <div class="advanced-options">
    <div class="form-check form-switch">
      <input type="checkbox" class="form-check-input" id="roomAdjustment" checked>
      <label for="roomAdjustment" class="form-check-label">启用房间量变化调整</label>
    </div>
    <div class="form-check form-switch">
      <input type="checkbox" class="form-check-input" id="historicalValidation">
      <label for="historicalValidation" class="form-check-label">使用历史收入验证</label>
    </div>
  </div>
</div>

<!-- 步骤3: 预览结果 -->
<div id="step3" class="step-content" style="display:none">
  <h3>预览计算结果</h3>
  
  <!-- 概要统计 -->
  <div class="preview-summary">
    <div class="row">
      <div class="col-md-3">
        <div class="stat-card">
          <h4>120</h4>
          <p>待设置任务数</p>
        </div>
      </div>
      <div class="col-md-3">
        <div class="stat-card">
          <h4>245.6</h4>
          <p>平均RP值</p>
        </div>
      </div>
      <div class="col-md-3">
        <div class="stat-card warning">
          <h4>8</h4>
          <p>需要注意</p>
        </div>
      </div>
      <div class="col-md-3">
        <div class="stat-card danger">
          <h4>2</h4>
          <p>异常项目</p>
        </div>
      </div>
    </div>
  </div>
  
  <!-- 详细结果表格 -->
  <div class="results-table">
    <table class="table table-hover">
      <thead>
        <tr>
          <th>酒店</th>
          <th>月份</th>
          <th>任务额</th>
          <th>RP值</th>
          <th>置信度</th>
          <th>状态</th>
          <th>操作</th>
        </tr>
      </thead>
      <tbody id="previewResults">
        <!-- 动态加载结果数据 -->
      </tbody>
    </table>
  </div>
  
  <!-- 异常项目提醒 -->
  <div id="warningsList" class="warnings-panel">
    <!-- 动态显示警告信息 -->
  </div>
</div>

<!-- 步骤4: 确认提交 -->
<div id="step4" class="step-content" style="display:none">
  <h3>确认并提交</h3>
  
  <div class="confirmation-panel">
    <div class="alert alert-warning">
      <h5><i class="fas fa-exclamation-triangle"></i> 确认操作</h5>
      <p>您即将为 <strong id="confirmTotalCount">120</strong> 个月份-酒店组合批量设置任务额。</p>
      <p>此操作将会：</p>
      <ul>
        <li>创建新的任务额记录</li>
        <li>计算并保存RP值</li>
        <li>记录操作日志</li>
        <li>可以在后续单独调整</li>
      </ul>
    </div>
    
    <div class="form-check">
      <input type="checkbox" class="form-check-input" id="confirmOperation" required>
      <label for="confirmOperation" class="form-check-label">
        我确认理解此操作的影响，并同意继续执行
      </label>
    </div>
  </div>
</div>

<!-- 操作按钮 -->
<div class="wizard-controls">
  <button type="button" class="btn btn-secondary" id="prevStep">上一步</button>
  <button type="button" class="btn btn-primary" id="nextStep">下一步</button>
  <button type="button" class="btn btn-success" id="submitBatch" style="display:none">
    <i class="fas fa-magic"></i> 执行批量设置
  </button>
</div>
```

### 2. RP分析仪表板

#### 增强现有月度任务页面: `/luopan/monthly-targets`

#### 新增RP分析区域
```html
<!-- RP分析面板 -->
<div class="rp-analysis-panel">
  <div class="card">
    <div class="card-header">
      <h5><i class="fas fa-chart-line me-2"></i>RP分析</h5>
      <div class="card-tools">
        <button class="btn btn-sm btn-outline-primary" data-bs-toggle="modal" data-bs-target="#rpAnalysisModal">
          详细分析
        </button>
      </div>
    </div>
    <div class="card-body">
      <!-- RP概览统计 -->
      <div class="rp-overview">
        <div class="row">
          <div class="col-md-3">
            <div class="rp-stat">
              <h4 class="text-primary">245.6</h4>
              <small>平均RP值</small>
            </div>
          </div>
          <div class="col-md-3">
            <div class="rp-stat">
              <h4 class="text-success">38</h4>
              <small>最优范围</small>
            </div>
          </div>
          <div class="col-md-3">
            <div class="rp-stat">
              <h4 class="text-warning">8</h4>
              <small>需要关注</small>
            </div>
          </div>
          <div class="col-md-3">
            <div class="rp-stat">
              <h4 class="text-danger">2</h4>
              <small>异常值</small>
            </div>
          </div>
        </div>
      </div>
      
      <!-- RP分布图 -->
      <div class="rp-distribution">
        <canvas id="rpDistributionChart" width="400" height="200"></canvas>
      </div>
    </div>
  </div>
</div>

<!-- 任务额列表表格增强 -->
<div class="targets-table-enhanced">
  <table class="table table-hover">
    <thead>
      <tr>
        <th>酒店</th>
        <th>任务额</th>
        <th>RP值</th> <!-- 新增列 -->
        <th>RP状态</th> <!-- 新增列 -->
        <th>房间数</th>
        <th>操作</th>
      </tr>
    </thead>
    <tbody>
      <!-- 每行数据显示RP值和状态 -->
      <tr>
        <td>酒店A</td>
        <td>¥58,000</td>
        <td>
          <span class="rp-value">187.1</span>
          <small class="text-muted d-block">理想: 200-300</small>
        </td>
        <td>
          <span class="badge bg-success">
            <i class="fas fa-check"></i> 良好
          </span>
        </td>
        <td>90间</td>
        <td>
          <button class="btn btn-sm btn-outline-primary" onclick="adjustTarget(this)">
            <i class="fas fa-edit"></i>
          </button>
        </td>
      </tr>
    </tbody>
  </table>
</div>
```

---

## 核心算法实现

### 1. RP计算函数
```javascript
/**
 * 计算RP值 (Revenue per Available Room per Day)
 * RP = 任务额 / 当月天数 / 房间量
 */
function calculateRP(targetAmount, month, totalRooms) {
  const [year, monthNum] = month.split('-').map(Number);
  const daysInMonth = new Date(year, monthNum, 0).getDate();
  
  if (!targetAmount || !totalRooms || totalRooms === 0) {
    return 0;
  }
  
  const rpValue = targetAmount / daysInMonth / totalRooms;
  return Math.round(rpValue * 100) / 100; // 保留2位小数
}

/**
 * RP状态评估
 */
function evaluateRPStatus(rpValue, benchmarks = null) {
  const defaultBenchmarks = {
    min: 150,
    max: 350,
    optimal_min: 200,
    optimal_max: 300
  };
  
  const bench = benchmarks || defaultBenchmarks;
  
  if (rpValue < bench.min) {
    return { status: 'danger', message: 'RP值过低，建议提高任务额', color: 'danger' };
  } else if (rpValue > bench.max) {
    return { status: 'danger', message: 'RP值过高，任务可能过于激进', color: 'danger' };
  } else if (rpValue >= bench.optimal_min && rpValue <= bench.optimal_max) {
    return { status: 'optimal', message: 'RP值在最优范围内', color: 'success' };
  } else {
    return { status: 'warning', message: 'RP值可以进一步优化', color: 'warning' };
  }
}
```

### 2. 智能批量补设算法
```javascript
/**
 * 智能批量补设核心算法
 */
class SmartBackfillAlgorithm {
  constructor(options = {}) {
    this.options = {
      challengeFactor: options.challengeFactor || 1.1,
      useHistoricalData: options.useHistoricalData || false,
      seasonalAdjustment: options.seasonalAdjustment || true,
      roomAdjustment: options.roomAdjustment || true,
      rpRange: options.rpRange || { min: 150, max: 350 }
    };
  }
  
  /**
   * 执行批量补设
   */
  async executeBatchBackfill(baseMonth, targetMonths, hotelIds = null) {
    const results = [];
    const warnings = [];
    
    try {
      // 1. 获取基准月份数据
      const baseTargets = await MonthlyTarget.findByMonth(baseMonth);
      
      if (!baseTargets || baseTargets.length === 0) {
        throw new Error(`基准月份 ${baseMonth} 没有任务额数据`);
      }
      
      // 2. 获取季节性系数
      const seasonalFactors = await this.getSeasonalFactors();
      
      // 3. 为每个酒店和月份计算任务额
      for (const baseTarget of baseTargets) {
        // 过滤指定酒店
        if (hotelIds && !hotelIds.includes(baseTarget.hotel_id)) {
          continue;
        }
        
        for (const targetMonth of targetMonths) {
          try {
            const result = await this.calculateSingleTarget(
              baseTarget, targetMonth, seasonalFactors
            );
            
            // 验证RP值
            const validation = this.validateRP(result);
            if (validation.warnings.length > 0) {
              warnings.push(...validation.warnings);
            }
            
            results.push(result);
            
          } catch (error) {
            console.error(`计算失败 ${baseTarget.hotel_id} ${targetMonth}:`, error);
            warnings.push({
              hotelId: baseTarget.hotel_id,
              month: targetMonth,
              error: error.message
            });
          }
        }
      }
      
      return {
        success: true,
        results,
        warnings,
        summary: this.generateSummary(results, warnings)
      };
      
    } catch (error) {
      console.error('批量补设执行失败:', error);
      throw error;
    }
  }
  
  /**
   * 计算单个任务额
   */
  async calculateSingleTarget(baseTarget, targetMonth, seasonalFactors) {
    const [targetYear, targetMonthNum] = targetMonth.split('-').map(Number);
    
    // 1. 基础任务额
    let targetAmount = baseTarget.target_amount;
    
    // 2. 应用季节性系数
    if (this.options.seasonalAdjustment) {
      const seasonalFactor = seasonalFactors[targetMonthNum] || 1.0;
      targetAmount *= seasonalFactor;
    }
    
    // 3. 房间量调整
    if (this.options.roomAdjustment) {
      const roomAdjustment = await this.getRoomAdjustment(
        baseTarget.hotel_id, targetMonth, baseTarget.month
      );
      targetAmount *= roomAdjustment;
    }
    
    // 4. 应用挑战系数
    targetAmount *= this.options.challengeFactor;
    
    // 5. 历史数据验证调整
    if (this.options.useHistoricalData) {
      targetAmount = await this.adjustByHistoricalData(
        targetAmount, baseTarget.hotel_id, targetMonth
      );
    }
    
    // 6. 计算RP值
    const totalRooms = await this.getTotalRooms(baseTarget.hotel_id, targetMonth);
    const rpValue = calculateRP(targetAmount, targetMonth, totalRooms);
    
    // 7. RP值合理性调整
    const adjustedAmount = this.adjustByRP(targetAmount, rpValue, targetMonth, totalRooms);
    const finalRP = calculateRP(adjustedAmount, targetMonth, totalRooms);
    
    return {
      hotelId: baseTarget.hotel_id,
      hotelName: baseTarget.hotel_name,
      month: targetMonth,
      targetAmount: Math.round(adjustedAmount),
      rpValue: finalRP,
      baseAmount: baseTarget.target_amount,
      seasonalFactor: seasonalFactors[targetMonthNum] || 1.0,
      roomAdjustment: await this.getRoomAdjustment(baseTarget.hotel_id, targetMonth, baseTarget.month),
      confidence: this.calculateConfidence(baseTarget, targetMonth),
      method: this.getMethodDescription()
    };
  }
  
  /**
   * 根据RP值调整任务额
   */
  adjustByRP(targetAmount, rpValue, month, totalRooms) {
    const { min, max } = this.options.rpRange;
    
    if (rpValue < min) {
      // RP过低，提高任务额
      const [year, monthNum] = month.split('-').map(Number);
      const daysInMonth = new Date(year, monthNum, 0).getDate();
      return min * daysInMonth * totalRooms;
    } else if (rpValue > max) {
      // RP过高，降低任务额
      const [year, monthNum] = month.split('-').map(Number);
      const daysInMonth = new Date(year, monthNum, 0).getDate();
      return max * daysInMonth * totalRooms;
    }
    
    return targetAmount;
  }
  
  /**
   * 获取房间量调整系数
   */
  async getRoomAdjustment(hotelId, targetMonth, baseMonth) {
    try {
      // 获取目标月份和基准月份的房间量
      const targetRooms = await this.getTotalRooms(hotelId, targetMonth);
      const baseRooms = await this.getTotalRooms(hotelId, baseMonth);
      
      if (!baseRooms || baseRooms === 0) {
        return 1.0; // 无法获取基准房间量，不调整
      }
      
      return targetRooms / baseRooms;
    } catch (error) {
      console.error('获取房间量调整系数失败:', error);
      return 1.0;
    }
  }
  
  /**
   * 获取指定月份的总房间数
   */
  async getTotalRooms(hotelId, month) {
    try {
      // 优先从room_stats表获取实际数据
      const { query } = require('../config/database');
      const [year, monthNum] = month.split('-').map(Number);
      const startDate = `${month}-01`;
      
      const roomStats = await query(`
        SELECT AVG(total_rooms) as avg_rooms
        FROM luopan_room_stats 
        WHERE hotel_id = ? AND date LIKE ?
      `, [hotelId, `${month}%`]);
      
      if (roomStats && roomStats[0] && roomStats[0].avg_rooms > 0) {
        return Math.round(roomStats[0].avg_rooms);
      }
      
      // 备用方案：从hotels表获取
      const hotelData = await query(`
        SELECT total_rooms FROM luopan_hotels WHERE hotel_id = ?
      `, [hotelId]);
      
      return hotelData && hotelData[0] ? hotelData[0].total_rooms : 100; // 默认值
      
    } catch (error) {
      console.error('获取总房间数失败:', error);
      return 100; // 默认值
    }
  }
  
  /**
   * 计算置信度分数
   */
  calculateConfidence(baseTarget, targetMonth) {
    let confidence = 70; // 基础置信度
    
    // 基准月份越近，置信度越高
    const monthsDiff = this.getMonthsDifference(baseTarget.month, targetMonth);
    if (monthsDiff <= 1) confidence += 20;
    else if (monthsDiff <= 3) confidence += 10;
    else if (monthsDiff > 6) confidence -= 10;
    
    // 有历史数据支持，提高置信度
    if (this.options.useHistoricalData) confidence += 10;
    
    // 季节性调整，提高置信度
    if (this.options.seasonalAdjustment) confidence += 10;
    
    return Math.min(100, Math.max(0, confidence));
  }
  
  /**
   * 生成操作摘要
   */
  generateSummary(results, warnings) {
    const totalTargets = results.length;
    const avgRP = results.reduce((sum, r) => sum + r.rpValue, 0) / totalTargets;
    
    return {
      totalTargets,
      successCount: results.length,
      failedCount: warnings.filter(w => w.error).length,
      averageRp: Math.round(avgRP * 100) / 100,
      rpDistribution: this.calculateRPDistribution(results),
      warningCount: warnings.length
    };
  }
}
```

---

## 测试策略

### 1. 单元测试
```javascript
// 测试RP计算函数
describe('RP Calculation', () => {
  test('should calculate RP correctly', () => {
    const rp = calculateRP(50000, '2024-03', 90);
    expect(rp).toBeCloseTo(179.21, 2);
  });
  
  test('should handle edge cases', () => {
    expect(calculateRP(0, '2024-03', 90)).toBe(0);
    expect(calculateRP(50000, '2024-03', 0)).toBe(0);
  });
});

// 测试批量补设算法
describe('SmartBackfillAlgorithm', () => {
  let algorithm;
  
  beforeEach(() => {
    algorithm = new SmartBackfillAlgorithm({
      challengeFactor: 1.1,
      seasonalAdjustment: true
    });
  });
  
  test('should calculate single target correctly', async () => {
    const baseTarget = {
      hotel_id: 'cng001',
      hotel_name: '测试酒店',
      target_amount: 50000,
      month: '2024-12'
    };
    
    const result = await algorithm.calculateSingleTarget(
      baseTarget, '2024-01', { 1: 1.3 }
    );
    
    expect(result.targetAmount).toBeGreaterThan(baseTarget.target_amount);
    expect(result.rpValue).toBeGreaterThan(0);
  });
});
```

### 2. 集成测试
```javascript
// 测试API接口
describe('Batch Backfill API', () => {
  test('POST /api/luopan/monthly-targets/batch-backfill', async () => {
    const response = await request(app)
      .post('/api/luopan/monthly-targets/batch-backfill')
      .send({
        baseMonth: '2024-12',
        targetMonths: ['2024-01', '2024-02'],
        strategy: {
          method: 'seasonal',
          challengeFactor: 1.1
        }
      });
    
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.results).toBeInstanceOf(Array);
  });
});
```

### 3. 性能测试
- 批量处理100+任务额的响应时间 < 5秒
- RP计算函数执行时间 < 1ms
- 内存使用优化，避免大量数据的内存泄漏

---

## 部署清单

### 数据库迁移脚本
1. `sql/enhance-monthly-targets.sql` - 表结构调整
2. `sql/insert-default-configs.sql` - 默认配置数据

### 新增文件清单
1. `models/SeasonalFactor.js` - 季节性系数模型
2. `models/RPBenchmark.js` - RP基准管理模型  
3. `services/SmartBackfillService.js` - 智能补设服务
4. `controllers/api/monthlyTargetsApi.js` - API控制器
5. `views/luopan/batch-backfill-wizard.ejs` - 批量补设向导页面
6. `public/js/monthly-targets-enhanced.js` - 前端交互脚本
7. `public/css/monthly-targets-enhanced.css` - 增强样式

### 配置更新
1. `routes/api.js` - 新增API路由
2. `routes/luopan.js` - 新增页面路由

---

## 版本发布计划

### v1.0 (MVP版本)
- [x] 基础RP计算和显示
- [x] 简单批量补设功能
- [x] 基本的异常检测

### v1.1 (增强版本)  
- [ ] 智能算法优化
- [ ] 高级RP分析报告
- [ ] 操作历史和回滚

### v1.2 (完整版本)
- [ ] 机器学习优化建议
- [ ] 自定义季节性系数
- [ ] 完整的数据导入导出

---

## 风险评估

### 技术风险
- **数据一致性**: 批量操作可能导致数据不一致
- **性能影响**: 大量计算可能影响系统响应
- **算法准确性**: 季节性系数可能不适合所有酒店

### 业务风险  
- **任务额设置错误**: 可能导致不合理的业务目标
- **用户接受度**: 复杂的界面可能影响用户体验

### 缓解措施
- 完整的单元测试和集成测试
- 分批处理和进度反馈
- 详细的操作日志和回滚功能
- 用户培训和操作指南

---

这份开发文档详细描述了月度任务管理系统增强功能的完整实现方案，包括数据库设计、API接口、前端界面、核心算法、测试策略等各个方面。接下来我们可以按照这个文档逐步实施开发工作。