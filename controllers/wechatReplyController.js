const fs = require('fs');
const path = require('path');

class WechatReplyController {
  constructor() {
    this.configPath = path.join(__dirname, '../config/wechat-auto-reply.js');
  }

  /**
   * 加载配置
   */
  loadConfig() {
    try {
      // 清除require缓存以获取最新配置
      delete require.cache[require.resolve('../config/wechat-auto-reply')];
      return require('../config/wechat-auto-reply');
    } catch (error) {
      console.error('加载配置失败:', error);
      return null;
    }
  }

  /**
   * 保存配置
   */
  saveConfig(config) {
    try {
      const configContent = `/**
 * 微信公众号自动回复配置
 * 
 * 使用说明：
 * 1. keywords: 触发关键词数组，支持多个关键词
 * 2. reply: 回复内容，支持换行符 \\n
 * 3. priority: 优先级，数字越小优先级越高
 * 4. matchType: 匹配类型 - 'includes'(包含) 或 'exact'(完全匹配)
 */

const autoReplyConfig = ${JSON.stringify(config, null, 2)};

module.exports = autoReplyConfig;`;

      fs.writeFileSync(this.configPath, configContent, 'utf8');
      return true;
    } catch (error) {
      console.error('保存配置失败:', error);
      return false;
    }
  }

  /**
   * 显示管理页面
   */
  async showManagePage(req, res) {
    try {
      const config = this.loadConfig();
      if (!config) {
        return res.status(500).render('error', { 
          message: '加载配置失败',
          error: { status: 500 }
        });
      }

      res.render('wechat/reply-manager', {
        title: '微信自动回复管理',
        config: config,
        success: req.query.success,
        error: req.query.error
      });
    } catch (error) {
      console.error('显示管理页面失败:', error);
      res.status(500).render('error', { 
        message: '页面加载失败',
        error: { status: 500 }
      });
    }
  }

  /**
   * 获取配置API
   */
  async getConfig(req, res) {
    try {
      const config = this.loadConfig();
      if (!config) {
        return res.status(500).json({ success: false, message: '加载配置失败' });
      }
      res.json({ success: true, data: config });
    } catch (error) {
      console.error('获取配置失败:', error);
      res.status(500).json({ success: false, message: '获取配置失败' });
    }
  }

  /**
   * 添加规则
   */
  async addRule(req, res) {
    try {
      const { name, keywords, reply, priority, matchType } = req.body;
      
      if (!name || !keywords || !reply) {
        return res.status(400).json({ 
          success: false, 
          message: '规则名称、关键词和回复内容不能为空' 
        });
      }

      const config = this.loadConfig();
      if (!config) {
        return res.status(500).json({ success: false, message: '加载配置失败' });
      }

      // 检查规则名是否已存在
      if (config.textRules.some(rule => rule.name === name)) {
        return res.status(400).json({ 
          success: false, 
          message: '规则名称已存在' 
        });
      }

      const newRule = {
        name,
        keywords: Array.isArray(keywords) ? keywords : keywords.split(',').map(k => k.trim()),
        reply,
        priority: parseInt(priority) || 10,
        matchType: matchType || 'includes'
      };

      config.textRules.push(newRule);
      
      if (this.saveConfig(config)) {
        res.json({ success: true, message: '规则添加成功' });
      } else {
        res.status(500).json({ success: false, message: '保存配置失败' });
      }
    } catch (error) {
      console.error('添加规则失败:', error);
      res.status(500).json({ success: false, message: '添加规则失败' });
    }
  }

  /**
   * 更新规则
   */
  async updateRule(req, res) {
    try {
      const { id } = req.params;
      const { name, keywords, reply, priority, matchType } = req.body;
      
      const config = this.loadConfig();
      if (!config) {
        return res.status(500).json({ success: false, message: '加载配置失败' });
      }

      const ruleIndex = parseInt(id);
      if (ruleIndex < 0 || ruleIndex >= config.textRules.length) {
        return res.status(404).json({ success: false, message: '规则不存在' });
      }

      // 检查新名称是否与其他规则冲突
      if (name && config.textRules.some((rule, index) => rule.name === name && index !== ruleIndex)) {
        return res.status(400).json({ 
          success: false, 
          message: '规则名称已存在' 
        });
      }

      const updates = {};
      if (name) updates.name = name;
      if (keywords) updates.keywords = Array.isArray(keywords) ? keywords : keywords.split(',').map(k => k.trim());
      if (reply) updates.reply = reply;
      if (priority !== undefined) updates.priority = parseInt(priority);
      if (matchType) updates.matchType = matchType;

      Object.assign(config.textRules[ruleIndex], updates);
      
      if (this.saveConfig(config)) {
        res.json({ success: true, message: '规则更新成功' });
      } else {
        res.status(500).json({ success: false, message: '保存配置失败' });
      }
    } catch (error) {
      console.error('更新规则失败:', error);
      res.status(500).json({ success: false, message: '更新规则失败' });
    }
  }

  /**
   * 删除规则
   */
  async deleteRule(req, res) {
    try {
      const { id } = req.params;
      
      const config = this.loadConfig();
      if (!config) {
        return res.status(500).json({ success: false, message: '加载配置失败' });
      }

      const ruleIndex = parseInt(id);
      if (ruleIndex < 0 || ruleIndex >= config.textRules.length) {
        return res.status(404).json({ success: false, message: '规则不存在' });
      }

      config.textRules.splice(ruleIndex, 1);
      
      if (this.saveConfig(config)) {
        res.json({ success: true, message: '规则删除成功' });
      } else {
        res.status(500).json({ success: false, message: '保存配置失败' });
      }
    } catch (error) {
      console.error('删除规则失败:', error);
      res.status(500).json({ success: false, message: '删除规则失败' });
    }
  }

  /**
   * 测试关键词
   */
  async testKeyword(req, res) {
    try {
      const { text } = req.body;
      
      if (!text) {
        return res.status(400).json({ 
          success: false, 
          message: '测试文本不能为空' 
        });
      }

      const config = this.loadConfig();
      if (!config) {
        return res.status(500).json({ success: false, message: '加载配置失败' });
      }

      const lowerContent = text.toLowerCase().trim();
      const sortedRules = config.textRules.sort((a, b) => a.priority - b.priority);
      
      for (const [index, rule] of sortedRules.entries()) {
        for (const keyword of rule.keywords) {
          let isMatch = false;
          if (rule.matchType === 'exact') {
            isMatch = lowerContent === keyword.toLowerCase();
          } else {
            isMatch = lowerContent.includes(keyword.toLowerCase());
          }
          
          if (isMatch) {
            return res.json({
              success: true,
              matched: true,
              rule: {
                ...rule,
                index: config.textRules.indexOf(rule)
              },
              matchedKeyword: keyword
            });
          }
        }
      }
      
      res.json({
        success: true,
        matched: false,
        defaultReply: config.defaultReply
      });
    } catch (error) {
      console.error('测试关键词失败:', error);
      res.status(500).json({ success: false, message: '测试失败' });
    }
  }

  /**
   * 更新事件回复
   */
  async updateEventReply(req, res) {
    try {
      const { subscribe, unsubscribe, defaultEvent } = req.body;
      
      const config = this.loadConfig();
      if (!config) {
        return res.status(500).json({ success: false, message: '加载配置失败' });
      }

      if (subscribe !== undefined) config.eventReplies.subscribe = subscribe;
      if (unsubscribe !== undefined) config.eventReplies.unsubscribe = unsubscribe;
      if (defaultEvent !== undefined) config.eventReplies.default = defaultEvent;
      
      if (this.saveConfig(config)) {
        res.json({ success: true, message: '事件回复更新成功' });
      } else {
        res.status(500).json({ success: false, message: '保存配置失败' });
      }
    } catch (error) {
      console.error('更新事件回复失败:', error);
      res.status(500).json({ success: false, message: '更新事件回复失败' });
    }
  }

  /**
   * 更新默认回复
   */
  async updateDefaultReply(req, res) {
    try {
      const { defaultReply } = req.body;
      
      if (!defaultReply) {
        return res.status(400).json({ 
          success: false, 
          message: '默认回复内容不能为空' 
        });
      }

      const config = this.loadConfig();
      if (!config) {
        return res.status(500).json({ success: false, message: '加载配置失败' });
      }

      config.defaultReply = defaultReply;
      
      if (this.saveConfig(config)) {
        res.json({ success: true, message: '默认回复更新成功' });
      } else {
        res.status(500).json({ success: false, message: '保存配置失败' });
      }
    } catch (error) {
      console.error('更新默认回复失败:', error);
      res.status(500).json({ success: false, message: '更新默认回复失败' });
    }
  }
}

module.exports = new WechatReplyController();
