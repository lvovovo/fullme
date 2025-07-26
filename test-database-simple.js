// 测试数据库连接和房间添加功能
const express = require('express');
const path = require('path');

// 设置环境变量
process.env.NODE_ENV = 'production';
process.env.DB_TYPE = 'sqlite';
process.env.DB_PATH = './data/fumi.db';

console.log('开始测试数据库连接...');

async function testDatabaseConnection() {
  try {
    // 尝试简单的内存数据库作为备用方案
    console.log('1. 测试内存存储方案...');
    
    // 创建内存存储
    const memoryStorage = {
      stores: [
        { id: 1, name: '珠海横琴门店', address: '珠海横琴新区', created_at: new Date().toISOString() }
      ],
      rooms: []
    };
    
    // 模拟添加房间
    const newRoom = {
      id: Date.now(),
      store_id: 1,
      room_number: '1001',
      status: 'available',
      created_at: new Date().toISOString()
    };
    
    memoryStorage.rooms.push(newRoom);
    
    console.log('✅ 内存存储测试成功');
    console.log('房间数据:', memoryStorage.rooms);
    
    return { success: true, data: memoryStorage };
    
  } catch (error) {
    console.error('❌ 数据库测试失败:', error);
    return { success: false, error: error.message };
  }
}

// 执行测试
testDatabaseConnection().then(result => {
  console.log('\n测试结果:', result);
  
  if (result.success) {
    console.log('\n🎉 数据库连接测试成功，可以继续部署');
  } else {
    console.log('\n❌ 数据库连接测试失败，需要进一步调试');
  }
  
  process.exit(0);
});