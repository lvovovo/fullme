const { db } = require('./db');
const bcrypt = require('bcryptjs');

/**
 * 用户模型
 */
const User = {
  /**
   * 根据ID获取用户
   * @param {number} id - 用户ID
   * @returns {Promise<Object|null>} - 用户对象或null的Promise
   */
  getById: (id) => {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM users WHERE id = ?', [id], (err, row) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(row || null);
      });
    });
  },

  /**
   * 根据用户名获取用户 - 同步版本，为了兼容现有控制器
   * @param {string} username - 用户名
   * @returns {Object|null} - 用户对象或null
   */
  getByUsername: (username) => {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM users WHERE username = ?', [username], (err, row) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(row || null);
      });
    });
  },

  /**
   * 获取所有用户
   * @returns {Promise<Array>} - 用户数组的Promise
   */
  getAll: () => {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM users ORDER BY id DESC', (err, rows) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(rows || []);
      });
    });
  },

  /**
   * 创建新用户
   * @param {Object} userData - 用户数据
   * @returns {Promise<Object>} - 创建结果的Promise
   */
  create: (userData) => {
    const { username, password, name, role } = userData;
    const hashedPassword = bcrypt.hashSync(password, 10);
    
    return new Promise((resolve, reject) => {
      db.run(`
        INSERT INTO users (username, password, name, role)
        VALUES (?, ?, ?, ?)
      `, [username, hashedPassword, name, role], function(err) {
        if (err) {
          resolve({ success: false, error: err.message });
          return;
        }
        resolve({ success: true, id: this.lastID });
      });
    });
  },

  /**
   * 更新用户信息
   * @param {number} id - 用户ID
   * @param {Object} userData - 用户数据
   * @returns {Promise<Object>} - 更新结果的Promise
   */
  update: (id, userData) => {
    const { name, role } = userData;
    
    return new Promise((resolve, reject) => {
      db.run(`
        UPDATE users SET name = ?, role = ? WHERE id = ?
      `, [name, role, id], function(err) {
        if (err) {
          resolve({ success: false, error: err.message });
          return;
        }
        resolve({ success: true, changes: this.changes });
      });
    });
  },

  /**
   * 更改用户密码
   * @param {number} id - 用户ID
   * @param {string} newPassword - 新密码
   * @returns {Promise<Object>} - 更新结果的Promise
   */
  changePassword: (id, newPassword) => {
    const hashedPassword = bcrypt.hashSync(newPassword, 10);
    
    return new Promise((resolve, reject) => {
      db.run(`
        UPDATE users SET password = ? WHERE id = ?
      `, [hashedPassword, id], function(err) {
        if (err) {
          resolve({ success: false, error: err.message });
          return;
        }
        resolve({ success: true, changes: this.changes });
      });
    });
  },

  /**
   * 删除用户
   * @param {number} id - 用户ID
   * @returns {Promise<Object>} - 删除结果的Promise
   */
  delete: (id) => {
    return new Promise((resolve, reject) => {
      db.run('DELETE FROM users WHERE id = ?', [id], function(err) {
        if (err) {
          resolve({ success: false, error: err.message });
          return;
        }
        resolve({ success: true, changes: this.changes });
      });
    });
  },

  /**
   * 验证用户密码
   * @param {string} providedPassword - 提供的密码
   * @param {string} storedPassword - 存储的密码哈希
   * @returns {boolean} - 验证结果
   */
  verifyPassword: (providedPassword, storedPassword) => {
    return bcrypt.compareSync(providedPassword, storedPassword);
  }
};

module.exports = User; 