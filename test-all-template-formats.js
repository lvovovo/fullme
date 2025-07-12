#!/usr/bin/env node

const wechatService = require('./services/wechatService');

async function testAllTemplateFormats() {
  console.log('🧪 测试所有可能的模板格式...');
  
  const formats = [
    {
      name: '格式1: 使用thing字段',
      data: {
        thing1: { value: '珠海鹏瑞店-101' },
        thing2: { value: '房间设施维修' },  
        thing3: { value: '待处理' },
        character_string4: { value: '13800138000' },
        time5: { value: new Date().toLocaleString('zh-CN') }
      }
    },
    {
      name: '格式2: 使用character_string字段',
      data: {
        character_string1: { value: '13800138000' },
        thing2: { value: '房间设施维修' },
        thing3: { value: '珠海鹏瑞店-101' },
        time4: { value: new Date().toLocaleString('zh-CN') }
      }
    },
    {
      name: '格式3: 完整字段',
      data: {
        character_string1: { value: '13800138000' },
        thing5: { value: '珠海鹏瑞店-101' },
        thing2: { value: '房间设施维修' },
        thing6: { value: '待接单' },
        thing3: { value: '工单处理' }
      }
    },
    {
      name: '格式4: 数字顺序',
      data: {
        thing1: { value: '工单通知' },
        thing2: { value: '房间维修请求' },
        thing3: { value: '珠海鹏瑞店-101' },
        thing4: { value: '13800138000' },
        thing5: { value: '待处理' }
      }
    },
    {
      name: '格式5: 简化版本',
      data: {
        thing1: { value: '新工单' },
        thing2: { value: '设施维修' },
        thing3: { value: '101房间' }
      }
    }
  ];

  for (const format of formats) {
    console.log(`\n📱 测试 ${format.name}...`);
    console.log('数据:', JSON.stringify(format.data, null, 2));
    
    try {
      const result = await wechatService.sendTemplateMessage(
        'opN8Q5wPFuAQeuqaPfykeMxhiGCo',
        'XXouyrYizQG3L57gJYM44xx257tkhIIYCZo59M87f2o',
        format.data,
        'http://8.138.197.23:3000'
      );
      
      if (result.success) {
        console.log(`✅ ${format.name} 发送成功! 消息ID: ${result.msgid}`);
        console.log('🎉 找到正确的模板格式！');
        break;
      } else {
        console.log(`❌ ${format.name} 失败:`, result.error);
      }
    } catch (error) {
      console.log(`❌ ${format.name} 异常:`, error.message);
    }
    
    // 等待1秒避免API限制
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
}

if (require.main === module) {
  testAllTemplateFormats();
}

module.exports = testAllTemplateFormats; 