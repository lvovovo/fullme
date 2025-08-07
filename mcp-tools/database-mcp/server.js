#!/usr/bin/env node

const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { CallToolRequestSchema, ListToolsRequestSchema } = require('@modelcontextprotocol/sdk/types.js');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

// 创建MCP服务器
const server = new Server(
  {
    name: "feedback-database-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// 数据库连接
let db = null;

// 初始化数据库连接
function initDatabase() {
  const dbPath = path.join(__dirname, '../../data/fumi.db');
  
  if (!fs.existsSync(dbPath)) {
    console.error('数据库文件不存在:', dbPath);
    return false;
  }
  
  db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
      console.error('数据库连接失败:', err.message);
      return false;
    }
    console.log('已连接到SQLite数据库');
  });
  
  return true;
}

// 执行SQL查询的Promise封装
function queryDatabase(sql, params = []) {
  return new Promise((resolve, reject) => {
    if (!db) {
      reject(new Error('数据库未连接'));
      return;
    }
    
    db.all(sql, params, (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
}

// 获取表结构信息
function getTableInfo(tableName) {
  return new Promise((resolve, reject) => {
    db.all(`PRAGMA table_info(${tableName})`, (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
}

// 列出所有工具
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "query_database",
        description: "执行SQL查询并返回结果",
        inputSchema: {
          type: "object",
          properties: {
            sql: {
              type: "string",
              description: "要执行的SQL查询语句"
            },
            params: {
              type: "array",
              description: "SQL查询的参数（可选）",
              items: { type: "string" }
            }
          },
          required: ["sql"]
        }
      },
      {
        name: "get_feedback_stats",
        description: "获取反馈统计信息",
        inputSchema: {
          type: "object",
          properties: {
            days: {
              type: "number",
              description: "统计的天数（默认30天）"
            }
          }
        }
      },
      {
        name: "get_store_performance",
        description: "获取门店绩效数据",
        inputSchema: {
          type: "object",
          properties: {
            store_id: {
              type: "string",
              description: "门店ID（可选，不提供则返回所有门店）"
            }
          }
        }
      },
      {
        name: "get_table_structure",
        description: "获取数据库表结构",
        inputSchema: {
          type: "object",
          properties: {
            table_name: {
              type: "string",
              description: "表名"
            }
          },
          required: ["table_name"]
        }
      },
      {
        name: "list_tables",
        description: "列出数据库中的所有表",
        inputSchema: {
          type: "object",
          properties: {}
        }
      },
      {
        name: "get_wechat_permissions",
        description: "获取微信权限用户列表",
        inputSchema: {
          type: "object",
          properties: {
            status: {
              type: "string",
              description: "权限状态过滤（pending/approved/rejected）"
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
      case "query_database":
        const result = await queryDatabase(args.sql, args.params || []);
        return {
          content: [
            {
              type: "text",
              text: `查询结果:\n${JSON.stringify(result, null, 2)}`
            }
          ]
        };

      case "get_feedback_stats":
        const days = args.days || 30;
        const feedbackStats = await queryDatabase(`
          SELECT 
            COUNT(*) as total_feedback,
            COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count,
            COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as in_progress_count,
            COUNT(CASE WHEN status = 'resolved' THEN 1 END) as resolved_count,
            AVG(CASE WHEN status = 'resolved' THEN 1.0 ELSE 0.0 END) * 100 as resolution_rate
          FROM feedback 
          WHERE created_at >= datetime('now', '-${days} days')
        `);
        return {
          content: [
            {
              type: "text",
              text: `反馈统计（最近${days}天）:\n${JSON.stringify(feedbackStats, null, 2)}`
            }
          ]
        };

      case "get_store_performance":
        let storeQuery = `
          SELECT 
            s.name as store_name,
            COUNT(f.id) as feedback_count,
            AVG(CASE WHEN f.status = 'resolved' THEN 1.0 ELSE 0.0 END) * 100 as resolution_rate
          FROM stores s
          LEFT JOIN rooms r ON s.id = r.store_id
          LEFT JOIN feedback f ON r.id = f.room_id
        `;
        
        if (args.store_id) {
          storeQuery += ` WHERE s.id = ?`;
        }
        
        storeQuery += ` GROUP BY s.id, s.name ORDER BY feedback_count DESC`;
        
        const storePerformance = await queryDatabase(storeQuery, args.store_id ? [args.store_id] : []);
        return {
          content: [
            {
              type: "text",
              text: `门店绩效数据:\n${JSON.stringify(storePerformance, null, 2)}`
            }
          ]
        };

      case "get_table_structure":
        const tableInfo = await getTableInfo(args.table_name);
        return {
          content: [
            {
              type: "text",
              text: `表 "${args.table_name}" 结构:\n${JSON.stringify(tableInfo, null, 2)}`
            }
          ]
        };

      case "list_tables":
        const tables = await queryDatabase(`
          SELECT name FROM sqlite_master 
          WHERE type='table' AND name NOT LIKE 'sqlite_%'
          ORDER BY name
        `);
        return {
          content: [
            {
              type: "text",
              text: `数据库表列表:\n${JSON.stringify(tables, null, 2)}`
            }
          ]
        };

      case "get_wechat_permissions":
        let wechatQuery = `
          SELECT openid, real_name, phone, store_id, status, created_at, approved_at
          FROM wechat_permissions
        `;
        
        if (args.status) {
          wechatQuery += ` WHERE status = ?`;
        }
        
        wechatQuery += ` ORDER BY created_at DESC`;
        
        const wechatPermissions = await queryDatabase(wechatQuery, args.status ? [args.status] : []);
        return {
          content: [
            {
              type: "text",
              text: `微信权限用户:\n${JSON.stringify(wechatPermissions, null, 2)}`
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
  console.log('正在启动反馈系统数据库MCP服务器...');
  
  // 初始化数据库连接
  if (!initDatabase()) {
    process.exit(1);
  }
  
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.log('数据库MCP服务器已启动并准备接受连接');
}

// 优雅关闭
process.on('SIGINT', () => {
  if (db) {
    db.close((err) => {
      if (err) {
        console.error('关闭数据库连接时出错:', err.message);
      }
      console.log('数据库连接已关闭');
    });
  }
  process.exit(0);
});

main().catch(console.error);