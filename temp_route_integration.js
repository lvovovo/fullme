
// 微信用户管理路由集成脚本
// 需要在 app.js 中添加以下代码

// 在其他路由之前添加
const wechatUsersRouter = require('./routes/wechat-users');
app.use('/', wechatUsersRouter);

// 确保静态文件服务正常
app.use('/js', express.static(path.join(__dirname, 'public/js')));
app.use('/css', express.static(path.join(__dirname, 'public/css')));

console.log('微信用户管理路由已集成');
