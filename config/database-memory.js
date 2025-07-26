// 内存数据库替代方案
const fs = require('fs');
const path = require('path');

class MemoryDatabase {
  constructor() {
    this.dataFile = path.join(__dirname, '../data/memory_db.json');
    this.data = this.loadData();
  }

  loadData() {
    try {
      if (fs.existsSync(this.dataFile)) {
        return JSON.parse(fs.readFileSync(this.dataFile, 'utf8'));
      }
    } catch (error) {
      console.error('加载数据文件失败:', error);
    }
    
    // 返回默认数据结构
    return {
      stores: [
        { id: 1, name: '珠海横琴门店', address: '珠海横琴新区', created_at: new Date().toISOString() },
        { id: 2, name: '珠海海景分店', address: '珠海海景区', created_at: new Date().toISOString() }
      ],
      rooms: [],
      feedback_logs: [],
      users: [{
        id: 1,
        username: 'admin',
        password: '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
        email: 'admin@fumi.com',
        created_at: new Date().toISOString()
      }],
      wechat_permissions: []
    };
  }

  saveData() {
    try {
      const dir = path.dirname(this.dataFile);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(this.dataFile, JSON.stringify(this.data, null, 2));
      return true;
    } catch (error) {
      console.error('保存数据文件失败:', error);
      return false;
    }
  }

  // 查询接口
  async query(sql, params = []) {
    const sqlUpper = sql.trim().toUpperCase();
    
    if (sqlUpper.startsWith('SELECT')) {
      return this.handleSelect(sql, params);
    } else if (sqlUpper.startsWith('INSERT')) {
      return this.handleInsert(sql, params);
    } else if (sqlUpper.startsWith('UPDATE')) {
      return this.handleUpdate(sql, params);
    } else if (sqlUpper.startsWith('DELETE')) {
      return this.handleDelete(sql, params);
    }
    
    return [];
  }

  handleSelect(sql, params) {
    const sqlUpper = sql.toUpperCase();
    
    if (sqlUpper.includes('FROM STORES')) {
      return this.data.stores;
    } else if (sqlUpper.includes('FROM ROOMS')) {
      if (sqlUpper.includes('INNER JOIN STORES')) {
        // JOIN查询，返回带store_name的rooms
        return this.data.rooms.map(room => {
          const store = this.data.stores.find(s => s.id === room.store_id);
          return {
            ...room,
            store_name: store ? store.name : '未知门店'
          };
        });
      }
      return this.data.rooms;
    } else if (sqlUpper.includes('FROM FEEDBACK_LOGS')) {
      return this.data.feedback_logs;
    } else if (sqlUpper.includes('FROM USERS')) {
      return this.data.users;
    } else if (sqlUpper.includes('FROM WECHAT_PERMISSIONS')) {
      return this.data.wechat_permissions;
    }
    
    return [];
  }

  handleInsert(sql, params) {
    const sqlUpper = sql.toUpperCase();
    
    if (sqlUpper.includes('INTO STORES')) {
      const newId = Math.max(...this.data.stores.map(s => s.id || 0), 0) + 1;
      const newStore = {
        id: newId,
        name: params[0] || '',
        address: params[1] || '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      this.data.stores.push(newStore);
      this.saveData();
      return { insertId: newId, affectedRows: 1 };
      
    } else if (sqlUpper.includes('INTO ROOMS')) {
      const newId = Math.max(...this.data.rooms.map(r => r.id || 0), 0) + 1;
      const newRoom = {
        id: newId,
        store_id: parseInt(params[0]) || 1,
        room_number: params[1] || '',
        status: params[2] || 'available',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      this.data.rooms.push(newRoom);
      this.saveData();
      return { insertId: newId, affectedRows: 1 };
    }
    
    return { insertId: 0, affectedRows: 0 };
  }

  handleUpdate(sql, params) {
    // 简化的UPDATE处理
    this.saveData();
    return { affectedRows: 1 };
  }

  handleDelete(sql, params) {
    // 简化的DELETE处理
    this.saveData();
    return { affectedRows: 1 };
  }
}

// 创建全局实例
const memoryDb = new MemoryDatabase();

module.exports = {
  query: (sql, params) => memoryDb.query(sql, params),
  db: memoryDb,
  DB_TYPE: 'memory'
};