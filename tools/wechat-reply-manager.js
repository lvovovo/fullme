/**
 * 微信自动回复管理工具
 * 
 * 功能：
 * 1. 查看当前自动回复配置
 * 2. 测试关键词匹配
 * 3. 添加新的回复规则
 * 4. 修改现有规则
 */

const fs = require('fs');
const path = require('path');

class WechatReplyManager {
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
   * 显示当前配置
   */
  showConfig() {
    const config = this.loadConfig();
    if (!config) return;

    console.log('\n📋 当前自动回复配置：\n');
    
    console.log('🔤 文本消息规则：');
    config.textRules.forEach((rule, index) => {
      console.log(`${index + 1}. ${rule.name} (优先级: ${rule.priority})`);
      console.log(`   关键词: ${rule.keywords.join(', ')}`);
      console.log(`   匹配方式: ${rule.matchType === 'exact' ? '完全匹配' : '包含匹配'}`);
      console.log(`   回复内容: ${rule.reply.substring(0, 50)}${rule.reply.length > 50 ? '...' : ''}`);
      console.log('');
    });

    console.log('🎉 事件消息回复：');
    console.log(`关注: ${config.eventReplies.subscribe.substring(0, 50)}...`);
    console.log(`取消关注: ${config.eventReplies.unsubscribe || '无回复'}`);
    console.log(`默认事件: ${config.eventReplies.default.substring(0, 50)}...`);
    console.log('');

    console.log('💬 默认回复：');
    console.log(config.defaultReply.substring(0, 100) + '...');
  }

  /**
   * 测试关键词匹配
   */
  testKeyword(testText) {
    const config = this.loadConfig();
    if (!config) return;

    console.log(`\n🔍 测试文本: "${testText}"\n`);
    
    const lowerContent = testText.toLowerCase().trim();
    const sortedRules = config.textRules.sort((a, b) => a.priority - b.priority);
    
    let matched = false;
    for (const rule of sortedRules) {
      for (const keyword of rule.keywords) {
        let isMatch = false;
        if (rule.matchType === 'exact') {
          isMatch = lowerContent === keyword.toLowerCase();
        } else {
          isMatch = lowerContent.includes(keyword.toLowerCase());
        }
        
        if (isMatch) {
          console.log(`✅ 匹配规则: ${rule.name}`);
          console.log(`   触发关键词: ${keyword}`);
          console.log(`   回复内容:`);
          console.log(`   ${rule.reply}`);
          matched = true;
          return;
        }
      }
    }
    
    if (!matched) {
      console.log('❌ 未匹配到任何规则，将使用默认回复：');
      console.log(config.defaultReply);
    }
  }

  /**
   * 添加新规则
   */
  addRule(name, keywords, reply, priority = 10, matchType = 'includes') {
    const config = this.loadConfig();
    if (!config) return;

    const newRule = {
      name,
      keywords: Array.isArray(keywords) ? keywords : [keywords],
      reply,
      priority,
      matchType
    };

    config.textRules.push(newRule);
    this.saveConfig(config);
    console.log(`✅ 已添加新规则: ${name}`);
  }

  /**
   * 修改现有规则
   */
  updateRule(ruleName, updates) {
    const config = this.loadConfig();
    if (!config) return;

    const ruleIndex = config.textRules.findIndex(rule => rule.name === ruleName);
    if (ruleIndex === -1) {
      console.log(`❌ 未找到规则: ${ruleName}`);
      return;
    }

    Object.assign(config.textRules[ruleIndex], updates);
    this.saveConfig(config);
    console.log(`✅ 已更新规则: ${ruleName}`);
  }

  /**
   * 删除规则
   */
  deleteRule(ruleName) {
    const config = this.loadConfig();
    if (!config) return;

    const ruleIndex = config.textRules.findIndex(rule => rule.name === ruleName);
    if (ruleIndex === -1) {
      console.log(`❌ 未找到规则: ${ruleName}`);
      return;
    }

    config.textRules.splice(ruleIndex, 1);
    this.saveConfig(config);
    console.log(`✅ 已删除规则: ${ruleName}`);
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
      console.log('✅ 配置已保存');
    } catch (error) {
      console.error('保存配置失败:', error);
    }
  }
}

// 命令行工具
if (require.main === module) {
  const manager = new WechatReplyManager();
  const args = process.argv.slice(2);
  const command = args[0];

  switch (command) {
    case 'show':
      manager.showConfig();
      break;
    case 'test':
      if (args[1]) {
        manager.testKeyword(args[1]);
      } else {
        console.log('请提供测试文本: node wechat-reply-manager.js test "测试文本"');
      }
      break;
    case 'add':
      if (args.length >= 4) {
        const [, name, keywords, reply, priority, matchType] = args;
        manager.addRule(name, keywords.split(','), reply, parseInt(priority) || 10, matchType || 'includes');
      } else {
        console.log('用法: node wechat-reply-manager.js add "规则名" "关键词1,关键词2" "回复内容" [优先级] [匹配类型]');
      }
      break;
    default:
      console.log(`
📋 微信自动回复管理工具

用法:
  node wechat-reply-manager.js show                    # 显示当前配置
  node wechat-reply-manager.js test "测试文本"          # 测试关键词匹配
  node wechat-reply-manager.js add "规则名" "关键词" "回复内容" [优先级] [匹配类型]

示例:
  node wechat-reply-manager.js show
  node wechat-reply-manager.js test "我要反馈问题"
  node wechat-reply-manager.js add "WiFi问题" "wifi,网络,上网" "WiFi密码是12345678" 6
      `);
  }
}

module.exports = WechatReplyManager;
