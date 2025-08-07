#!/usr/bin/env node

const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { CallToolRequestSchema, ListToolsRequestSchema } = require('@modelcontextprotocol/sdk/types.js');
const axios = require('axios');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// 创建MCP服务器
const server = new Server(
  {
    name: "feedback-wechat-api-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// 微信配置
let wechatConfig = null;

// 加载微信配置
function loadWechatConfig() {
  try {
    const configPath = path.join(__dirname, '../../config/wechat.js');
    if (fs.existsSync(configPath)) {
      // 读取配置文件内容
      delete require.cache[require.resolve(configPath)];
      wechatConfig = require(configPath);
      console.log('微信配置加载成功');
      return true;
    } else {
      console.error('微信配置文件不存在:', configPath);
      return false;
    }
  } catch (error) {
    console.error('加载微信配置失败:', error.message);
    return false;
  }
}

// 获取访问令牌
async function getAccessToken() {
  try {
    const response = await axios.get('https://api.weixin.qq.com/cgi-bin/token', {
      params: {
        grant_type: 'client_credential',
        appid: wechatConfig.appId,
        secret: wechatConfig.appSecret
      }
    });
    
    if (response.data.access_token) {
      return response.data.access_token;
    } else {
      throw new Error('获取访问令牌失败: ' + JSON.stringify(response.data));
    }
  } catch (error) {
    throw new Error('获取访问令牌失败: ' + error.message);
  }
}

// 发送模板消息
async function sendTemplateMessage(openid, templateId, data, url = null) {
  try {
    const accessToken = await getAccessToken();
    
    const messageData = {
      touser: openid,
      template_id: templateId,
      url: url,
      data: data
    };
    
    const response = await axios.post(
      `https://api.weixin.qq.com/cgi-bin/message/template/send?access_token=${accessToken}`,
      messageData
    );
    
    return response.data;
  } catch (error) {
    throw new Error('发送模板消息失败: ' + error.message);
  }
}

// 获取用户信息
async function getUserInfo(openid) {
  try {
    const accessToken = await getAccessToken();
    
    const response = await axios.get('https://api.weixin.qq.com/cgi-bin/user/info', {
      params: {
        access_token: accessToken,
        openid: openid,
        lang: 'zh_CN'
      }
    });
    
    return response.data;
  } catch (error) {
    throw new Error('获取用户信息失败: ' + error.message);
  }
}

// 创建二维码
async function createQRCode(sceneStr, expireSeconds = 2592000) {
  try {
    const accessToken = await getAccessToken();
    
    const qrData = {
      expire_seconds: expireSeconds,
      action_name: "QR_STR_SCENE",
      action_info: {
        scene: {
          scene_str: sceneStr
        }
      }
    };
    
    const response = await axios.post(
      `https://api.weixin.qq.com/cgi-bin/qrcode/create?access_token=${accessToken}`,
      qrData
    );
    
    return response.data;
  } catch (error) {
    throw new Error('创建二维码失败: ' + error.message);
  }
}

// 发送客服消息
async function sendCustomMessage(openid, messageType, content) {
  try {
    const accessToken = await getAccessToken();
    
    const messageData = {
      touser: openid,
      msgtype: messageType
    };
    
    // 根据消息类型设置内容
    switch (messageType) {
      case 'text':
        messageData.text = { content: content };
        break;
      case 'image':
        messageData.image = { media_id: content };
        break;
      // 可以扩展更多消息类型
    }
    
    const response = await axios.post(
      `https://api.weixin.qq.com/cgi-bin/message/custom/send?access_token=${accessToken}`,
      messageData
    );
    
    return response.data;
  } catch (error) {
    throw new Error('发送客服消息失败: ' + error.message);
  }
}

// 列出所有工具
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "send_template_message",
        description: "发送微信模板消息",
        inputSchema: {
          type: "object",
          properties: {
            openid: {
              type: "string",
              description: "用户的openid"
            },
            template_id: {
              type: "string", 
              description: "模板ID"
            },
            data: {
              type: "object",
              description: "模板数据"
            },
            url: {
              type: "string",
              description: "点击模板消息跳转的URL（可选）"
            }
          },
          required: ["openid", "template_id", "data"]
        }
      },
      {
        name: "get_user_info",
        description: "获取微信用户信息",
        inputSchema: {
          type: "object",
          properties: {
            openid: {
              type: "string",
              description: "用户的openid"
            }
          },
          required: ["openid"]
        }
      },
      {
        name: "create_qr_code",
        description: "创建微信二维码",
        inputSchema: {
          type: "object",
          properties: {
            scene_str: {
              type: "string",
              description: "场景字符串"
            },
            expire_seconds: {
              type: "number",
              description: "过期时间（秒），默认30天"
            }
          },
          required: ["scene_str"]
        }
      },
      {
        name: "send_custom_message",
        description: "发送客服消息",
        inputSchema: {
          type: "object",
          properties: {
            openid: {
              type: "string",
              description: "用户的openid"
            },
            message_type: {
              type: "string",
              description: "消息类型（text, image等）"
            },
            content: {
              type: "string",
              description: "消息内容"
            }
          },
          required: ["openid", "message_type", "content"]
        }
      },
      {
        name: "get_access_token",
        description: "获取微信访问令牌",
        inputSchema: {
          type: "object",
          properties: {}
        }
      },
      {
        name: "send_feedback_notification",
        description: "发送反馈通知（预设模板）",
        inputSchema: {
          type: "object",
          properties: {
            openid: {
              type: "string",
              description: "用户的openid"
            },
            feedback_data: {
              type: "object",
              description: "反馈数据",
              properties: {
                store_name: { type: "string" },
                room_number: { type: "string" },
                content: { type: "string" },
                contact: { type: "string" }
              }
            }
          },
          required: ["openid", "feedback_data"]
        }
      }
    ]
  };
});

// 处理工具调用
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  try {
    switch (name) {
      case "send_template_message":
        const templateResult = await sendTemplateMessage(
          args.openid, 
          args.template_id, 
          args.data, 
          args.url
        );
        return {
          content: [
            {
              type: "text",
              text: `模板消息发送结果:\n${JSON.stringify(templateResult, null, 2)}`
            }
          ]
        };

      case "get_user_info":
        const userInfo = await getUserInfo(args.openid);
        return {
          content: [
            {
              type: "text",
              text: `用户信息:\n${JSON.stringify(userInfo, null, 2)}`
            }
          ]
        };

      case "create_qr_code":
        const qrResult = await createQRCode(args.scene_str, args.expire_seconds);
        return {
          content: [
            {
              type: "text",
              text: `二维码创建结果:\n${JSON.stringify(qrResult, null, 2)}`
            }
          ]
        };

      case "send_custom_message":
        const customResult = await sendCustomMessage(
          args.openid, 
          args.message_type, 
          args.content
        );
        return {
          content: [
            {
              type: "text",
              text: `客服消息发送结果:\n${JSON.stringify(customResult, null, 2)}`
            }
          ]
        };

      case "get_access_token":
        const accessToken = await getAccessToken();
        return {
          content: [
            {
              type: "text",
              text: `访问令牌: ${accessToken}`
            }
          ]
        };

      case "send_feedback_notification":
        // 使用预设的反馈通知模板
        const feedbackData = args.feedback_data;
        const templateData = {
          character_string1: {
            value: `${feedbackData.store_name}-${feedbackData.room_number}`,
            color: "#173177"
          },
          thing5: {
            value: feedbackData.content.substring(0, 20),
            color: "#666666"
          },
          thing2: {
            value: feedbackData.contact,
            color: "#173177"
          },
          thing6: {
            value: "待接单",
            color: "#FF8C00"
          }
        };
        
        // 假设使用默认的反馈模板ID
        const feedbackResult = await sendTemplateMessage(
          args.openid,
          wechatConfig.templateId || 'default_template_id',
          templateData
        );
        
        return {
          content: [
            {
              type: "text",
              text: `反馈通知发送结果:\n${JSON.stringify(feedbackResult, null, 2)}`
            }
          ]
        };

      default:
        throw new Error(`未知的工具: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: "text",
          text: `错误: ${error.message}`
        }
      ],
      isError: true
    };
  }
});

// 启动服务器
async function main() {
  console.log('正在启动微信API MCP服务器...');
  
  // 加载微信配置
  if (!loadWechatConfig()) {
    console.log('警告: 微信配置未加载，部分功能可能不可用');
  }
  
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.log('微信API MCP服务器已启动并准备接受连接');
}

main().catch(console.error);