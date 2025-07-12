const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

// 数据库配置
const dbConfig = {
  host: 'dbconn.sealoshzh.site',
  port: 35597,
  user: 'root',
  password: 'm7twqlnd',
  multipleStatements: true // 允许多语句查询
};

async function initializeDatabase() {
  console.log('开始数据库初始化...');
  let connection;

  try {
    // 创建连接
    console.log('连接到MySQL服务器...');
    connection = await mysql.createConnection(dbConfig);
    console.log('连接成功！');

    // 创建数据库
    console.log('创建数据库...');
    await connection.query('CREATE DATABASE IF NOT EXISTS `fumi-db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;');
    await connection.query('USE `fumi-db`;');
    console.log('数据库创建/选择成功！');

    // 读取SQL文件
    console.log('读取初始化SQL文件...');
    const sqlPath = path.join(__dirname, 'init.sql');
    let sql = fs.readFileSync(sqlPath, 'utf8');
    
    // 修改admin密码的SQL（使用正确的bcryptjs加密）
    const adminPassword = '123456';
    const hashedPassword = bcrypt.hashSync(adminPassword, 10);
    sql = sql.replace(/\$2[a-z]\$10\$.+?(?=')/g, hashedPassword);
    
    // 执行SQL
    console.log('执行SQL脚本...');
    await connection.query(sql);
    console.log('SQL脚本执行成功！');

    // 添加额外的索引优化（如果需要）
    try {
      console.log('添加性能优化索引...');
      const optimizeSqlPath = path.join(__dirname, 'optimize_indexes.sql');
      if (fs.existsSync(optimizeSqlPath)) {
        const optimizeSql = fs.readFileSync(optimizeSqlPath, 'utf8');
        await connection.query(optimizeSql);
        console.log('索引优化完成！');
      } else {
        console.log('索引优化文件不存在，跳过此步骤');
      }
    } catch (optimizeError) {
      console.warn('索引优化过程中出现警告（不影响基本功能）:', optimizeError.message);
    }

    console.log('数据库初始化完成！');
    console.log('管理员账户: admin');
    console.log('管理员密码: 123456');

  } catch (error) {
    console.error('数据库初始化失败:', error);
    process.exit(1);
  } finally {
    if (connection) {
      console.log('关闭数据库连接...');
      await connection.end();
      console.log('连接已关闭');
    }
  }
}

// 执行初始化
initializeDatabase(); 