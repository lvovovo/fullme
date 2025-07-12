const { query } = require('../config/database');
const bcrypt = require('bcryptjs');

class User {
  // 根据用户名查找用户
  static async findByUsername(username) {
    try {
      const sql = 'SELECT * FROM users WHERE username = ?';
      const users = await query(sql, [username]);
      return users.length > 0 ? users[0] : null;
    } catch (error) {
      console.error('查找用户失败:', error);
      throw error;
    }
  }

  // 根据ID查找用户
  static async findById(id) {
    try {
      const sql = 'SELECT * FROM users WHERE id = ?';
      const users = await query(sql, [id]);
      return users.length > 0 ? users[0] : null;
    } catch (error) {
      console.error('查找用户失败:', error);
      throw error;
    }
  }

  // 验证用户密码
  static async validatePassword(plainPassword, hashedPassword) {
    return bcrypt.compare(plainPassword, hashedPassword);
  }

  // 创建新用户
  static async create(userData) {
    try {
      const { username, password, email, role = 'staff' } = userData;
      
      // 检查用户名是否已存在
      const existingUser = await this.findByUsername(username);
      if (existingUser) {
        throw new Error('用户名已存在');
      }

      // 加密密码
      const hashedPassword = await bcrypt.hash(password, 10);

      const sql = `
        INSERT INTO users (username, password, email, role, created_at, updated_at)
        VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `;
      
      const result = await query(sql, [username, hashedPassword, email, role]);
      return result.insertId;
    } catch (error) {
      console.error('创建用户失败:', error);
      throw error;
    }
  }

  // 更新用户密码
  static async updatePassword(userId, newPassword) {
    try {
      // 加密新密码
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      const sql = `
        UPDATE users 
        SET password = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `;
      
      await query(sql, [hashedPassword, userId]);
      return true;
    } catch (error) {
      console.error('更新密码失败:', error);
      throw error;
    }
  }

  // 更新用户信息
  static async update(userId, userData) {
    try {
      const { username, email, role } = userData;
      
      // 如果更新用户名，检查是否已存在
      if (username) {
        const existingUser = await this.findByUsername(username);
        if (existingUser && existingUser.id !== parseInt(userId)) {
          throw new Error('用户名已存在');
        }
      }

      const sql = `
        UPDATE users 
        SET username = COALESCE(?, username),
            email = COALESCE(?, email),
            role = COALESCE(?, role),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `;
      
      await query(sql, [username, email, role, userId]);
      return true;
    } catch (error) {
      console.error('更新用户失败:', error);
      throw error;
    }
  }

  // 删除用户
  static async delete(userId) {
    try {
      const sql = 'DELETE FROM users WHERE id = ?';
      await query(sql, [userId]);
      return true;
    } catch (error) {
      console.error('删除用户失败:', error);
      throw error;
    }
  }

  // 获取所有用户
  static async getAll() {
    try {
      const sql = `
        SELECT id, username, email, role, created_at, updated_at
        FROM users
        ORDER BY created_at DESC
      `;
      return await query(sql);
    } catch (error) {
      console.error('获取用户列表失败:', error);
      throw error;
    }
  }
}

module.exports = User; 