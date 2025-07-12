const express = require('express');
const session = require('express-session');
const flash = require('connect-flash');
const path = require('path');
const fs = require('fs');
const { ensureDbInitialized } = require('./models/db');

// 创建Express应用
const app = express();
const PORT = process.env.PORT || 3000;

// 确保数据库初始化
ensureDbInitialized();

// 配置视图引擎
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// 中间件
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// 会话管理
app.use(session({
  secret: 'fumi-system-secret',
  resave: false,
  saveUninitialized: true,
  cookie: { maxAge: 24 * 60 * 60 * 1000 } // 24小时
}));

// Flash消息
app.use(flash());

// 全局变量
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.success_msg = req.flash('success_msg');
  res.locals.error_msg = req.flash('error_msg');
  next();
});

// 路由
app.use('/', require('./routes/index'));
app.use('/auth', require('./routes/auth'));
app.use('/dashboard', require('./routes/dashboard'));
app.use('/guest-service', require('./routes/guest-service'));
app.use('/public', require('./routes/public'));

// 404处理
app.use((req, res) => {
  res.status(404).render('error', {
    title: '页面未找到',
    message: '您请求的页面不存在',
    error: { status: 404 }
  });
});

// 错误处理
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).render('error', {
    title: '服务器错误',
    message: err.message,
    error: app.get('env') === 'development' ? err : {}
  });
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`富米内部系统已启动: http://localhost:${PORT}`);
});

module.exports = app; 