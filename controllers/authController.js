const User = require('../models/User');

// 显示登录页面
const showLogin = (req, res) => {
  res.render('login', { 
    title: '登录 - 富米内部系统',
    error: null 
  });
};

// 处理登录
const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    // 验证输入
    if (!username || !password) {
      return res.render('login', {
        title: '登录 - 富米内部系统',
        error: '请填写用户名和密码'
      });
    }

    // 查找用户
    const user = await User.findByUsername(username);
    if (!user) {
      return res.render('login', {
        title: '登录 - 富米内部系统',
        error: '用户名或密码错误'
      });
    }

    // 验证密码
    const isValidPassword = await User.validatePassword(password, user.password);
    if (!isValidPassword) {
      return res.render('login', {
        title: '登录 - 富米内部系统',
        error: '用户名或密码错误'
      });
    }

    // 设置会话
    req.session.userId = user.id;
    req.session.username = user.username;
    req.session.role = user.role;

    console.log(`用户 ${user.username} 登录成功`);

    // 重定向到仪表板
    res.redirect('/dashboard');

  } catch (error) {
    console.error('登录失败:', error);
    res.render('login', {
      title: '登录 - 富米内部系统',
      error: '登录失败，请稍后重试'
    });
  }
};

// 注销
const logout = (req, res) => {
  if (req.session) {
    const username = req.session.username;
    req.session.destroy((err) => {
      if (err) {
        console.error('注销失败:', err);
        return res.status(500).json({ 
          success: false, 
          message: '注销失败' 
        });
      }
      
      console.log(`用户 ${username} 注销成功`);
      res.redirect('/auth/login');
    });
  } else {
    res.redirect('/auth/login');
  }
};

// 检查登录状态（API）
const checkAuth = async (req, res) => {
  try {
    if (!req.session || !req.session.userId) {
      return res.json({ 
        authenticated: false 
      });
    }

    const user = await User.findById(req.session.userId);
    if (!user) {
      return res.json({ 
        authenticated: false 
      });
    }

    res.json({
      authenticated: true,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    console.error('检查认证状态失败:', error);
    res.status(500).json({ 
      success: false, 
      message: '服务器错误' 
    });
  }
};

// 更改密码
const changePassword = async (req, res) => {
  try {
    if (!req.session || !req.session.userId) {
      return res.status(401).json({ 
        success: false, 
        message: '请先登录' 
      });
    }

    const { currentPassword, newPassword, confirmPassword } = req.body;

    // 验证输入
    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({ 
        success: false, 
        message: '请填写所有字段' 
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ 
        success: false, 
        message: '新密码确认不匹配' 
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ 
        success: false, 
        message: '新密码至少需要6个字符' 
      });
    }

    // 验证当前密码
    const user = await User.findById(req.session.userId);
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: '用户不存在' 
      });
    }

    const isValidPassword = await User.validatePassword(currentPassword, user.password);
    if (!isValidPassword) {
      return res.status(400).json({ 
        success: false, 
        message: '当前密码错误' 
      });
    }

    // 更新密码
    await User.updatePassword(user.id, newPassword);

    console.log(`用户 ${user.username} 更改密码成功`);

    res.json({ 
      success: true, 
      message: '密码更改成功' 
    });

  } catch (error) {
    console.error('更改密码失败:', error);
    res.status(500).json({ 
      success: false, 
      message: '更改密码失败' 
    });
  }
};

module.exports = {
  showLogin,
  login,
  logout,
  checkAuth,
  changePassword
}; 