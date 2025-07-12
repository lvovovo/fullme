/**
 * 数据库初始化脚本
 * 使用方法: node scripts/init-db.js
 */

const { initDb } = require('../models/db');

console.log('开始初始化数据库...');
initDb();
console.log('数据库初始化完成！'); 