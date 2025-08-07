#!/usr/bin/env node

const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { CallToolRequestSchema, ListToolsRequestSchema } = require('@modelcontextprotocol/sdk/types.js');
const si = require('systeminformation');
const fs = require('fs-extra');
const path = require('path');
const { Tail } = require('tail');
const winston = require('winston');
const moment = require('moment');

// 创建MCP服务器
const server = new Server(
  {
    name: "feedback-monitoring-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// 创建日志记录器
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ 
      filename: path.join(__dirname, 'monitoring.log') 
    })
  ]
});

// 系统信息获取
async function getSystemInfo() {
  try {
    const [cpu, mem, disk, network, os] = await Promise.all([
      si.cpu(),
      si.mem(),
      si.diskLayout(),
      si.networkStats(),
      si.osInfo()
    ]);
    
    return {
      cpu: {
        manufacturer: cpu.manufacturer,
        brand: cpu.brand,
        cores: cpu.cores,
        physicalCores: cpu.physicalCores,
        speed: cpu.speed
      },
      memory: {
        total: mem.total,
        free: mem.free,
        used: mem.used,
        usage_percentage: ((mem.used / mem.total) * 100).toFixed(2)
      },
      disk: disk.map(d => ({
        device: d.device,
        type: d.type,
        size: d.size,
        used: d.used,
        usage_percentage: d.used ? ((d.used / d.size) * 100).toFixed(2) : 0
      })),
      network: network.map(n => ({
        iface: n.iface,
        rx_bytes: n.rx_bytes,
        tx_bytes: n.tx_bytes,
        rx_sec: n.rx_sec,
        tx_sec: n.tx_sec
      })),
      os: {
        platform: os.platform,
        arch: os.arch,
        release: os.release,
        hostname: os.hostname,
        uptime: os.uptime
      }
    };
  } catch (error) {
    throw new Error(`获取系统信息失败: ${error.message}`);
  }
}

// 获取进程信息
async function getProcessInfo(processName = null) {
  try {
    const processes = await si.processes();
    
    if (processName) {
      const filtered = processes.list.filter(p => 
        p.name.toLowerCase().includes(processName.toLowerCase())
      );
      return { processes: filtered, total: filtered.length };
    }
    
    // 返回前10个CPU占用最高的进程
    const topProcesses = processes.list
      .sort((a, b) => b.cpu - a.cpu)
      .slice(0, 10);
      
    return {
      processes: topProcesses,
      total: processes.all,
      running: processes.running,
      blocked: processes.blocked
    };
  } catch (error) {
    throw new Error(`获取进程信息失败: ${error.message}`);
  }
}

// 分析日志文件
async function analyzeLogFile(logPath, options = {}) {
  try {
    if (!await fs.pathExists(logPath)) {
      throw new Error(`日志文件不存在: ${logPath}`);
    }
    
    const stats = await fs.stat(logPath);
    const content = await fs.readFile(logPath, 'utf-8');
    const lines = content.split('\n').filter(line => line.trim());
    
    const analysis = {
      file_info: {
        path: logPath,
        size: stats.size,
        modified: stats.mtime,
        total_lines: lines.length
      },
      patterns: {},
      errors: [],
      warnings: [],
      recent_entries: []
    };
    
    // 分析日志模式
    const errorPatterns = ['error', 'exception', 'failed', 'timeout'];
    const warningPatterns = ['warning', 'warn', 'deprecated'];
    
    lines.forEach((line, index) => {
      const lowerLine = line.toLowerCase();
      
      // 检查错误
      errorPatterns.forEach(pattern => {
        if (lowerLine.includes(pattern)) {
          analysis.errors.push({
            line_number: index + 1,
            content: line.substring(0, 200)
          });
        }
      });
      
      // 检查警告
      warningPatterns.forEach(pattern => {
        if (lowerLine.includes(pattern)) {
          analysis.warnings.push({
            line_number: index + 1,
            content: line.substring(0, 200)
          });
        }
      });
    });
    
    // 获取最近的日志条目
    const recentCount = options.recent_count || 20;
    analysis.recent_entries = lines.slice(-recentCount);
    
    // 统计信息
    analysis.summary = {
      error_count: analysis.errors.length,
      warning_count: analysis.warnings.length,
      error_rate: (analysis.errors.length / lines.length * 100).toFixed(2) + '%'
    };
    
    return analysis;
  } catch (error) {
    throw new Error(`日志分析失败: ${error.message}`);
  }
}

// 检查应用程序健康状况
async function checkApplicationHealth() {
  try {
    const health = {
      timestamp: moment().format('YYYY-MM-DD HH:mm:ss'),
      status: 'healthy',
      checks: {}
    };
    
    // 检查数据库文件
    const dbPath = path.join(__dirname, '../../data/fumi.db');
    health.checks.database = {
      exists: await fs.pathExists(dbPath),
      readable: false,
      size: 0
    };
    
    if (health.checks.database.exists) {
      try {
        const stats = await fs.stat(dbPath);
        health.checks.database.readable = true;
        health.checks.database.size = stats.size;
      } catch (e) {
        health.checks.database.readable = false;
      }
    }
    
    // 检查上传目录
    const uploadsPath = path.join(__dirname, '../../public/uploads');
    health.checks.uploads_directory = {
      exists: await fs.pathExists(uploadsPath),
      writable: false
    };
    
    if (health.checks.uploads_directory.exists) {
      try {
        await fs.access(uploadsPath, fs.constants.W_OK);
        health.checks.uploads_directory.writable = true;
      } catch (e) {
        health.checks.uploads_directory.writable = false;
      }
    }
    
    // 检查配置文件
    const configPath = path.join(__dirname, '../../config');
    health.checks.configuration = {
      exists: await fs.pathExists(configPath),
      files: []
    };
    
    if (health.checks.configuration.exists) {
      const configFiles = await fs.readdir(configPath);
      health.checks.configuration.files = configFiles;
    }
    
    // 检查日志目录
    const logsPath = path.join(__dirname, '../../logs');
    health.checks.logs = {
      directory_exists: await fs.pathExists(logsPath),
      log_files: []
    };
    
    if (health.checks.logs.directory_exists) {
      try {
        const logFiles = await fs.readdir(logsPath);
        health.checks.logs.log_files = logFiles;
      } catch (e) {
        health.checks.logs.log_files = [];
      }
    }
    
    // 总体健康状态评估
    const criticalIssues = [];
    if (!health.checks.database.exists || !health.checks.database.readable) {
      criticalIssues.push('数据库不可用');
    }
    if (!health.checks.uploads_directory.exists || !health.checks.uploads_directory.writable) {
      criticalIssues.push('上传目录不可用');
    }
    
    if (criticalIssues.length > 0) {
      health.status = 'unhealthy';
      health.issues = criticalIssues;
    } else if (!health.checks.logs.directory_exists) {
      health.status = 'warning';
      health.issues = ['日志目录不存在'];
    }
    
    return health;
  } catch (error) {
    throw new Error(`健康检查失败: ${error.message}`);
  }
}

// 获取性能指标
async function getPerformanceMetrics() {
  try {
    const [currentLoad, mem, disk] = await Promise.all([
      si.currentLoad(),
      si.mem(),
      si.fsSize()
    ]);
    
    return {
      timestamp: moment().format('YYYY-MM-DD HH:mm:ss'),
      cpu: {
        usage_percentage: currentLoad.currentLoadUser.toFixed(2),
        system_percentage: currentLoad.currentLoadSystem.toFixed(2),
        idle_percentage: currentLoad.currentLoadIdle.toFixed(2)
      },
      memory: {
        total_gb: (mem.total / 1024 / 1024 / 1024).toFixed(2),
        used_gb: (mem.used / 1024 / 1024 / 1024).toFixed(2),
        free_gb: (mem.free / 1024 / 1024 / 1024).toFixed(2),
        usage_percentage: ((mem.used / mem.total) * 100).toFixed(2)
      },
      disk: disk.map(d => ({
        filesystem: d.fs,
        mount: d.mount,
        total_gb: (d.size / 1024 / 1024 / 1024).toFixed(2),
        used_gb: (d.used / 1024 / 1024 / 1024).toFixed(2),
        available_gb: (d.available / 1024 / 1024 / 1024).toFixed(2),
        usage_percentage: d.use.toFixed(2)
      }))
    };
  } catch (error) {
    throw new Error(`获取性能指标失败: ${error.message}`);
  }
}

// 列出所有工具
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "get_system_info",
        description: "获取系统信息（CPU、内存、磁盘等）",
        inputSchema: {
          type: "object",
          properties: {}
        }
      },
      {
        name: "get_process_info",
        description: "获取进程信息",
        inputSchema: {
          type: "object",
          properties: {
            process_name: {
              type: "string",
              description: "进程名称过滤（可选）"
            }
          }
        }
      },
      {
        name: "analyze_log_file",
        description: "分析日志文件",
        inputSchema: {
          type: "object",
          properties: {
            log_path: {
              type: "string",
              description: "日志文件路径"
            },
            recent_count: {
              type: "number",
              description: "显示最近条目数量（默认20）"
            }
          },
          required: ["log_path"]
        }
      },
      {
        name: "check_app_health",
        description: "检查应用程序健康状况",
        inputSchema: {
          type: "object",
          properties: {}
        }
      },
      {
        name: "get_performance_metrics",
        description: "获取实时性能指标",
        inputSchema: {
          type: "object",
          properties: {}
        }
      },
      {
        name: "monitor_feedback_system",
        description: "专门监控反馈系统状态",
        inputSchema: {
          type: "object",
          properties: {}
        }
      },
      {
        name: "generate_monitoring_report",
        description: "生成监控报告",
        inputSchema: {
          type: "object",
          properties: {
            report_type: {
              type: "string",
              description: "报告类型（daily, weekly, system）"
            }
          }
        }
      }
    ]
  };
});

// 处理工具调用
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  try {
    switch (name) {
      case "get_system_info":
        const systemInfo = await getSystemInfo();
        return {
          content: [
            {
              type: "text",
              text: `系统信息:\n${JSON.stringify(systemInfo, null, 2)}`
            }
          ]
        };

      case "get_process_info":
        const processInfo = await getProcessInfo(args.process_name);
        return {
          content: [
            {
              type: "text",
              text: `进程信息:\n${JSON.stringify(processInfo, null, 2)}`
            }
          ]
        };

      case "analyze_log_file":
        const logAnalysis = await analyzeLogFile(args.log_path, {
          recent_count: args.recent_count
        });
        return {
          content: [
            {
              type: "text",
              text: `日志分析结果:\n${JSON.stringify(logAnalysis, null, 2)}`
            }
          ]
        };

      case "check_app_health":
        const healthCheck = await checkApplicationHealth();
        return {
          content: [
            {
              type: "text",
              text: `应用健康检查:\n${JSON.stringify(healthCheck, null, 2)}`
            }
          ]
        };

      case "get_performance_metrics":
        const performance = await getPerformanceMetrics();
        return {
          content: [
            {
              type: "text",
              text: `性能指标:\n${JSON.stringify(performance, null, 2)}`
            }
          ]
        };

      case "monitor_feedback_system":
        const [health, performance2, nodeProcess] = await Promise.all([
          checkApplicationHealth(),
          getPerformanceMetrics(),
          getProcessInfo('node')
        ]);
        
        const monitoringResult = {
          timestamp: moment().format('YYYY-MM-DD HH:mm:ss'),
          application_health: health,
          system_performance: performance2,
          node_processes: nodeProcess
        };
        
        return {
          content: [
            {
              type: "text",
              text: `反馈系统监控结果:\n${JSON.stringify(monitoringResult, null, 2)}`
            }
          ]
        };

      case "generate_monitoring_report":
        const reportType = args.report_type || 'system';
        
        const reportData = {
          report_type: reportType,
          generated_at: moment().format('YYYY-MM-DD HH:mm:ss'),
          system_info: await getSystemInfo(),
          performance_metrics: await getPerformanceMetrics(),
          health_check: await checkApplicationHealth()
        };
        
        // 记录报告生成
        logger.info(`生成监控报告: ${reportType}`, reportData);
        
        return {
          content: [
            {
              type: "text",
              text: `监控报告 (${reportType}):\n${JSON.stringify(reportData, null, 2)}`
            }
          ]
        };

      default:
        throw new Error(`未知的工具: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: "text",
          text: `错误: ${error.message}`
        }
      ],
      isError: true
    };
  }
});

// 启动服务器
async function main() {
  console.log('正在启动系统监控MCP服务器...');
  
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.log('系统监控MCP服务器已启动并准备接受连接');
}

main().catch(console.error);