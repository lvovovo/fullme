// 加载环境变量
require('dotenv').config();

const express = require('express');
const session = require('express-session');
const FileStore = require('session-file-store')(session);
const path = require('path');
const multer = require('multer');
const methodOverride = require('method-override');

// 数据库连接检测和备用方案
let databaseModule;
try {
  databaseModule = require('./config/database');
  console.log('使用标准数据库配置');
} catch (error) {
  console.error('标准数据库配置失败，使用内存数据库:', error.message);
  databaseModule = require('./config/database-memory');
}

// 环境变量配置
const PORT = process.env.PORT || 3002;
const NODE_ENV = process.env.NODE_ENV || 'development';
const SESSION_SECRET = process.env.SESSION_SECRET || 'fumi-guest-service-secret-key-2024';

// 引入路由
const indexRouter = require('./routes/index');
const authRouter = require('./routes/auth');
const dashboardRouter = require('./routes/dashboard');
const guestServiceRouter = require('./routes/guest-service');
const financeRouter = require('./routes/finance');
const businessRouter = require('./routes/business');
const publicRouter = require('./routes/public');
const wechatRouter = require('./routes/wechat');
const wechatReplyRouter = require('./routes/wechat-reply');
const adminRouter = require('./routes/admin');
const wechatUsersRouter = require('./routes/wechat-users');
const luopanRouter = require('./routes/luopan');
const apiRouter = require('./routes/api');
const historicalSyncRouter = require('./routes/historical-sync');
const searchRouter = require('./routes/search');

// 引入定时任务服务
const ScheduleService = require('./services/ScheduleService');

// 创建Express应用
const app = express();

// 视图引擎设置
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

// 中间件配置
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(methodOverride('_method'));

// 微信消息需要原始XML处理
app.use('/wechat', express.raw({ type: 'text/xml' }));

// Session配置 - 使用文件存储
app.use(session({
  store: new FileStore({
    path: './sessions',
    ttl: 86400, // 24小时
    reapInterval: 3600, // 1小时清理一次过期session
    retries: 0, // 不重试，避免创建备份文件
    encoding: 'utf8',
    logFn: function() {} // 禁用日志避免干扰
  }),
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  rolling: true, // 每次请求都重新设置过期时间
  name: 'fumi.sid', // 自定义session名称
  cookie: {
    secure: false, // HTTP环境设为false
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000, // 24小时
    sameSite: 'lax' // 防止CSRF攻击
  }
}));

// 全局中间件：将用户信息添加到res.locals
app.use((req, res, next) => {
  try {
    res.locals.user = req.session.userId ? {
      id: req.session.userId,
      username: req.session.username,
      role: req.session.role
    } : null;
    res.locals.isAuthenticated = !!req.session.userId;
  } catch (error) {
    console.error('Session error:', error);
    // 如果session有问题，清除它
    req.session.destroy((err) => {
      if (err) console.error('Failed to destroy session:', err);
    });
    res.locals.user = null;
    res.locals.isAuthenticated = false;
  }
  next();
});

// 请求日志中间件（开发环境）
if (NODE_ENV === 'development') {
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
  });
}

// 路由配置
app.use('/', indexRouter);
app.use('/auth', authRouter);
app.use('/dashboard', dashboardRouter);
app.use('/guest-service', guestServiceRouter);
app.use('/finance', financeRouter);
app.use('/business', businessRouter);
app.use('/luopan', luopanRouter);
app.use('/api', apiRouter);
app.use('/historical-sync', historicalSyncRouter);
app.use('/search', searchRouter);
app.use('/public', publicRouter);
app.use('/wechat', wechatRouter);
app.use('/wechat-reply', wechatReplyRouter);
app.use('/admin', adminRouter);
app.use('/', wechatUsersRouter);

// 静态文件服务（放在路由之后，避免与动态路由冲突）
app.use(express.static(path.join(__dirname, 'public')));

// 404 错误处理
app.use((req, res, next) => {
  res.status(404).render('error', {
    title: '页面未找到 - 富米内部系统',
    message: '抱歉，您访问的页面不存在',
    error: {}
  });
});

// 全局错误处理
app.use((err, req, res, next) => {
  console.error('系统错误:', err);

  // 文件上传错误处理
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: '文件大小超过限制（最大5MB）'
      });
    }
  }

  // 默认错误处理
  const status = err.status || 500;
  const message = NODE_ENV === 'production' ? '系统内部错误' : err.message;

  if (req.xhr || (req.headers.accept && req.headers.accept.indexOf('json') > -1)) {
    // AJAX请求返回JSON
    res.status(status).json({
      success: false,
      message: message
    });
  } else {
    // 普通请求渲染错误页面
    res.status(status).render('error', {
      title: '系统错误 - 富米内部系统',
      message: message,
      error: NODE_ENV === 'development' ? err : {}
    });
  }
});

// 全局定时任务服务实例
let globalScheduleService = null;

// 优雅关闭处理
const gracefulShutdown = (signal) => {
  console.log(`收到${signal}信号，正在优雅关闭...`);
  
  if (globalScheduleService) {
    console.log('正在停止定时任务服务...');
    globalScheduleService.stop();
    console.log('✅ 定时任务服务已停止');
  }
  
  console.log('👋 服务器已关闭，再见！');
  process.exit(0);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// 启动服务器
const ACTUAL_PORT = PORT;  // 使用环境变量配置的端口
app.listen(ACTUAL_PORT, () => {
  console.log('='.repeat(50));
  console.log('富米内部系统 - 客房服务MVP');
  console.log('='.repeat(50));
  console.log(`服务器运行在: http://localhost:${ACTUAL_PORT}`);
  console.log(`环境模式: ${NODE_ENV}`);
  console.log(`数据库类型: ${process.env.DB_TYPE || 'sqlite'}`);
  console.log('='.repeat(50));
  console.log('默认管理员账户:');
  console.log('用户名: admin');
  console.log('密码: 123456');
  console.log('='.repeat(50));

  // 启动定时任务服务
  try {
    globalScheduleService = new ScheduleService();
    globalScheduleService.start();
    console.log('✅ 定时任务服务已启动');
    
    // 注册全局定时任务服务实例，供其他模块使用
    global.scheduleService = globalScheduleService;
    
  } catch (error) {
    console.error('❌ 启动定时任务服务失败:', error.message);
    console.log('⚠️ 服务器将继续运行，但定时任务功能不可用');
  }
});

module.exports = app; 