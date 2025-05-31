// 智能模板格式测试器
require('dotenv').config();
const wechatService = require('./services/wechatService');

// 常见的模板字段名称组合
const templateFormats = [
  // 格式1: thing系列
  {
    name: 'thing系列',
    data: {
      thing1: { value: '客房反馈', color: '#173177' },
      thing2: { value: '101号房间', color: '#173177' },
      time3: { value: '2025-05-31 17:00', color: '#173177' },
      thing4: { value: '客人未留联系方式', color: '#173177' },
      thing5: { value: '富米酒店总店', color: '#173177' }
    }
  },
  // 格式2: keyword系列  
  {
    name: 'keyword系列',
    data: {
      first: { value: '您收到了新的客房反馈！', color: '#173177' },
      keyword1: { value: '客房反馈', color: '#173177' },
      keyword2: { value: '101号房间', color: '#173177' },
      keyword3: { value: '2025-05-31 17:00', color: '#173177' },
      keyword4: { value: '客人未留联系方式', color: '#173177' },
      keyword5: { value: '富米酒店总店', color: '#173177' },
      remark: { value: '测试反馈内容', color: '#666666' }
    }
  },
  // 格式3: 混合格式
  {
    name: '混合格式',
    data: {
      thing1: { value: '客房反馈', color: '#173177' },
      character_string2: { value: '101号房间', color: '#173177' },
      time3: { value: '2025-05-31 17:00', color: '#173177' },
      thing4: { value: '客人未留联系方式', color: '#173177' },
      thing5: { value: '富米酒店总店', color: '#173177' }
    }
  },
  // 格式4: 简化格式
  {
    name: '简化格式',
    data: {
      thing1: { value: '客房反馈', color: '#173177' },
      thing2: { value: '101号房间', color: '#173177' },
      time3: { value: '2025-05-31 17:00', color: '#173177' }
    }
  }
];

async function testTemplateFormats() {
  console.log('🔍 开始智能模板格式测试...');
  console.log('='.repeat(60));
  
  try {
    // 先获取access token
    const token = await wechatService.getAccessToken();
    console.log('✅ Access Token获取成功');
    
    for (let i = 0; i < templateFormats.length; i++) {
      const format = templateFormats[i];
      console.log(`\n📝 测试格式 ${i + 1}: ${format.name}`);
      console.log('字段:', Object.keys(format.data).join(', '));
      
      try {
        const result = await wechatService.sendTemplateMessage(
          process.env.WECHAT_ADMIN_OPENIDS,
          process.env.WECHAT_TEMPLATE_FEEDBACK,
          format.data,
          'http://localhost:3000'
        );
        
        if (result.success) {
          console.log('🎉 成功！找到正确格式：', format.name);
          console.log('正确的字段组合：', Object.keys(format.data));
          console.log('='.repeat(60));
          console.log('📱 请检查您的微信是否收到消息！');
          return format;
        } else {
          console.log('❌ 失败:', result.error);
        }
      } catch (error) {
        console.log('❌ 错误:', error.message);
      }
      
      // 等待1秒再测试下一个格式
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    console.log('\n❌ 所有格式都失败了，需要查看具体的模板字段名称');
    
  } catch (error) {
    console.error('💥 测试过程中出现错误:', error.message);
  }
}

testTemplateFormats(); 