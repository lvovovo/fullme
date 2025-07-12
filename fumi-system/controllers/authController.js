const User = require('../models/user');

/**
 * 处理用户登录
 * @param {Object} req - 请求对象
 * @param {Object} res - 响应对象
 */
exports.login = async (req, res) => {
  // 渲染登录页面
  if (req.method === 'GET') {
    return res.render('auth/login', {
      title: '登录',
      error: req.flash('error')
    });
  }

  // 处理登录请求
  const { username, password } = req.body;

  // 验证输入
  if (!username || !password) {
    req.flash('error', '请输入用户名和密码');
    return res.redirect('/auth/login');
  }

  try {
    // 查找用户
    const user = await User.getByUsername(username);
    if (!user) {
      req.flash('error', '用户不存在');
      return res.redirect('/auth/login');
    }

    // 验证密码
    if (!User.verifyPassword(password, user.password)) {
      req.flash('error', '密码错误');
      return res.redirect('/auth/login');
    }

    // 登录成功，保存用户信息到会话
    req.session.user = {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role
    };

    // 重定向到主页
    res.redirect('/');
  } catch (err) {
    console.error('登录错误:', err);
    req.flash('error', '登录过程中发生错误');
    return res.redirect('/auth/login');
  }
};

/**
 * 处理用户注销
 * @param {Object} req - 请求对象
 * @param {Object} res - 响应对象
 */
exports.logout = (req, res) => {
  // 清除会话
  req.session.destroy(err => {
    if (err) {
      console.error('注销错误:', err);
    }
    res.redirect('/auth/login');
  });
};

/**
 * 处理修改密码
 * @param {Object} req - 请求对象
 * @param {Object} res - 响应对象
 */
exports.changePassword = async (req, res) => {
  // 渲染修改密码页面
  if (req.method === 'GET') {
    return res.render('auth/change-password', {
      title: '修改密码',
      user: req.session.user
    });
  }

  // 处理修改密码请求
  const { currentPassword, newPassword, confirmPassword } = req.body;
  const userId = req.session.user.id;

  // 验证输入
  if (!currentPassword || !newPassword || !confirmPassword) {
    req.flash('error_msg', '所有字段都是必填的');
    return res.redirect('/auth/change-password');
  }

  if (newPassword !== confirmPassword) {
    req.flash('error_msg', '新密码和确认密码不匹配');
    return res.redirect('/auth/change-password');
  }

  try {
    // 获取用户
    const user = await User.getById(userId);
    if (!user) {
      req.flash('error_msg', '用户不存在');
      return res.redirect('/auth/change-password');
    }

    // 验证当前密码
    if (!User.verifyPassword(currentPassword, user.password)) {
      req.flash('error_msg', '当前密码错误');
      return res.redirect('/auth/change-password');
    }

    // 更新密码
    const result = await User.changePassword(userId, newPassword);
    if (result.success) {
      req.flash('success_msg', '密码已成功更改');
      return res.redirect('/');
    } else {
      req.flash('error_msg', '更改密码时出错');
      return res.redirect('/auth/change-password');
    }
  } catch (err) {
    console.error('修改密码错误:', err);
    req.flash('error_msg', '修改密码过程中发生错误');
    return res.redirect('/auth/change-password');
  }
};

/**
 * 检查用户是否已认证
 * @param {Object} req - 请求对象
 * @param {Object} res - 响应对象
 * @param {Function} next - 下一个中间件函数
 */
exports.isAuthenticated = (req, res, next) => {
  if (req.session.user) {
    return next();
  }
  res.redirect('/auth/login');
};

/**
 * 检查用户是否有管理员权限
 * @param {Object} req - 请求对象
 * @param {Object} res - 响应对象
 * @param {Function} next - 下一个中间件函数
 */
exports.isAdmin = (req, res, next) => {
  if (req.session.user && req.session.user.role === 'admin') {
    return next();
  }
  res.status(403).render('error', {
    title: '访问被拒绝',
    message: '您没有权限访问此页面',
    error: { status: 403 }
  });
}; 