const User = require('../models/User');

// 检查用户是否已登录
const isAuthenticated = (req, res, next) => {
  if (req.session && req.session.userId) {
    return next();
  } else {
    const accept = req.headers.accept || '';
    if (req.xhr || accept.indexOf('json') > -1) {
      // AJAX请求返回JSON
      return res.status(401).json({ 
        success: false, 
        message: '请先登录' 
      });
    } else {
      // 普通请求重定向到登录页
      return res.redirect('/auth/login');
    }
  }
};

// 如果已登录则重定向（用于登录页面）
const redirectIfAuthenticated = (req, res, next) => {
  if (req.session && req.session.userId) {
    return res.redirect('/dashboard');
  } else {
    return next();
  }
};

// 检查用户是否为管理员
const isAdmin = async (req, res, next) => {
  try {
    if (!req.session || !req.session.userId) {
      return res.status(401).json({ 
        success: false, 
        message: '请先登录' 
      });
    }

    const user = await User.findById(req.session.userId);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: '权限不足' 
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('权限验证失败:', error);
    res.status(500).json({ 
      success: false, 
      message: '权限验证失败' 
    });
  }
};

// 检查用户是否为员工（包括管理员）
const isStaff = async (req, res, next) => {
  try {
    if (!req.session || !req.session.userId) {
      return res.status(401).json({ 
        success: false, 
        message: '请先登录' 
      });
    }

    const user = await User.findById(req.session.userId);
    if (!user || !['admin', 'staff'].includes(user.role)) {
      return res.status(403).json({ 
        success: false, 
        message: '权限不足' 
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('权限验证失败:', error);
    res.status(500).json({ 
      success: false, 
      message: '权限验证失败' 
    });
  }
};

// 检查用户是否有特定权限
const hasPermission = (requiredRole) => {
  return async (req, res, next) => {
    try {
      if (!req.session || !req.session.userId) {
        return res.status(401).json({ 
          success: false, 
          message: '请先登录' 
        });
      }

      const user = await User.findById(req.session.userId);
      if (!user) {
        return res.status(401).json({ 
          success: false, 
          message: '用户不存在' 
        });
      }

      // 权限等级：admin > manager > staff
      const roleHierarchy = {
        'staff': 1,
        'manager': 2,
        'admin': 3
      };

      const userLevel = roleHierarchy[user.role] || 0;
      const requiredLevel = roleHierarchy[requiredRole] || 0;

      if (userLevel < requiredLevel) {
        return res.status(403).json({ 
          success: false, 
          message: '权限不足' 
        });
      }

      req.user = user;
      next();
    } catch (error) {
      console.error('权限检查失败:', error);
      return res.status(500).json({ 
        success: false, 
        message: '服务器错误' 
      });
    }
  };
};

// 添加用户信息到请求对象（用于模板渲染）
const addUserToLocals = async (req, res, next) => {
  try {
    if (req.session && req.session.userId) {
      const user = await User.findById(req.session.userId);
      if (user) {
        res.locals.user = {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role
        };
      }
    }
    next();
  } catch (error) {
    console.error('获取用户信息失败:', error);
    next(); // 即使失败也继续执行
  }
};

module.exports = {
  isAuthenticated,
  redirectIfAuthenticated,
  isAdmin,
  isStaff,
  hasPermission,
  addUserToLocals
}; 