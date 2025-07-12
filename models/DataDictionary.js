const { query } = require('../config/database');

class DataDictionary {
  
  /**
   * 根据分类获取所有配置项
   * @param {string} category - 分类名称
   * @returns {Promise<Array>} 配置项列表
   */
  static async getByCategory(category) {
    try {
      const items = await query(`
        SELECT id, category, code, label, description, sort_order, is_active
        FROM data_dictionary 
        WHERE category = ? AND is_active = 1 
        ORDER BY sort_order ASC, id ASC
      `, [category]);
      
      return items;
    } catch (error) {
      console.error('获取数据字典配置失败:', error);
      throw error;
    }
  }
  
  /**
   * 获取所有分类
   * @returns {Promise<Array>} 分类列表
   */
  static async getCategories() {
    try {
      const categories = await query(`
        SELECT DISTINCT category, COUNT(*) as item_count
        FROM data_dictionary 
        WHERE is_active = 1 
        GROUP BY category 
        ORDER BY category
      `);
      
      return categories;
    } catch (error) {
      console.error('获取数据字典分类失败:', error);
      throw error;
    }
  }
  
  /**
   * 根据分类和代码获取标签
   * @param {string} category - 分类名称
   * @param {string} code - 代码
   * @returns {Promise<string>} 标签
   */
  static async getLabel(category, code) {
    try {
      const item = await query(`
        SELECT label 
        FROM data_dictionary 
        WHERE category = ? AND code = ? AND is_active = 1
      `, [category, code]);
      
      return item.length > 0 ? item[0].label : code;
    } catch (error) {
      console.error('获取数据字典标签失败:', error);
      return code; // 失败时返回原始代码
    }
  }
  
  /**
   * 获取房间状态选项
   * @returns {Promise<Array>} 房间状态列表
   */
  static async getRoomStatuses() {
    return await this.getByCategory('room_status');
  }
  
  /**
   * 获取反馈状态选项
   * @returns {Promise<Array>} 反馈状态列表
   */
  static async getFeedbackStatuses() {
    return await this.getByCategory('feedback_status');
  }
  
  /**
   * 获取任务状态选项
   * @returns {Promise<Array>} 任务状态列表
   */
  static async getTaskStatuses() {
    return await this.getByCategory('task_status');
  }
  
  /**
   * 获取权限状态选项
   * @returns {Promise<Array>} 权限状态列表
   */
  static async getPermissionStatuses() {
    return await this.getByCategory('permission_status');
  }
  
  /**
   * 获取用户角色选项
   * @returns {Promise<Array>} 用户角色列表
   */
  static async getUserRoles() {
    return await this.getByCategory('user_role');
  }
  
  /**
   * 获取优先级选项
   * @returns {Promise<Array>} 优先级列表
   */
  static async getPriorities() {
    return await this.getByCategory('priority');
  }
  
  /**
   * 添加新的配置项
   * @param {Object} item - 配置项数据
   * @returns {Promise<Object>} 创建结果
   */
  static async create(item) {
    try {
      const { category, code, label, description, sort_order } = item;
      
      const result = await query(`
        INSERT INTO data_dictionary 
        (category, code, label, description, sort_order, created_at, updated_at) 
        VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `, [category, code, label, description || '', sort_order || 0]);
      
      return {
        success: true,
        id: result.lastID,
        message: '配置项创建成功'
      };
    } catch (error) {
      console.error('创建数据字典配置失败:', error);
      return {
        success: false,
        message: error.message.includes('UNIQUE') ? '配置项已存在' : '创建失败'
      };
    }
  }
  
  /**
   * 更新配置项
   * @param {number} id - 配置项ID
   * @param {Object} item - 更新数据
   * @returns {Promise<Object>} 更新结果
   */
  static async update(id, item) {
    try {
      const { category, code, label, description, sort_order, is_active } = item;
      
      const result = await query(`
        UPDATE data_dictionary 
        SET category = ?, code = ?, label = ?, description = ?, 
            sort_order = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [category, code, label, description || '', sort_order || 0, is_active ? 1 : 0, id]);
      
      return {
        success: result.changes > 0,
        message: result.changes > 0 ? '配置项更新成功' : '配置项不存在'
      };
    } catch (error) {
      console.error('更新数据字典配置失败:', error);
      return {
        success: false,
        message: error.message.includes('UNIQUE') ? '配置项已存在' : '更新失败'
      };
    }
  }
  
  /**
   * 删除配置项（软删除）
   * @param {number} id - 配置项ID
   * @returns {Promise<Object>} 删除结果
   */
  static async delete(id) {
    try {
      const result = await query(`
        UPDATE data_dictionary 
        SET is_active = 0, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [id]);
      
      return {
        success: result.changes > 0,
        message: result.changes > 0 ? '配置项删除成功' : '配置项不存在'
      };
    } catch (error) {
      console.error('删除数据字典配置失败:', error);
      return {
        success: false,
        message: '删除失败'
      };
    }
  }
  
  /**
   * 根据ID获取配置项
   * @param {number} id - 配置项ID
   * @returns {Promise<Object|null>} 配置项数据
   */
  static async findById(id) {
    try {
      const items = await query(`
        SELECT * FROM data_dictionary WHERE id = ?
      `, [id]);
      
      return items.length > 0 ? items[0] : null;
    } catch (error) {
      console.error('获取数据字典配置失败:', error);
      return null;
    }
  }
  
  /**
   * 批量获取多个分类的配置（用于前端渲染）
   * @param {Array} categories - 分类列表
   * @returns {Promise<Object>} 按分类组织的配置数据
   */
  static async getBatchByCategories(categories) {
    try {
      const result = {};
      
      for (const category of categories) {
        result[category] = await this.getByCategory(category);
      }
      
      return result;
    } catch (error) {
      console.error('批量获取数据字典配置失败:', error);
      return {};
    }
  }
  
  /**
   * 创建键值对映射（用于快速查找）
   * @param {string} category - 分类名称
   * @returns {Promise<Object>} 代码到标签的映射
   */
  static async getCodeLabelMap(category) {
    try {
      const items = await this.getByCategory(category);
      const map = {};
      
      items.forEach(item => {
        map[item.code] = item.label;
      });
      
      return map;
    } catch (error) {
      console.error('获取数据字典映射失败:', error);
      return {};
    }
  }
}

module.exports = DataDictionary; 