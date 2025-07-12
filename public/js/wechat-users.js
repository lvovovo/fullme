/**
 * 微信用户管理前端JavaScript
 */

// 全局变量
let currentPage = 1;
let currentUsers = [];
let stores = [];

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    loadStores();
    loadUsers();
    loadStatistics();
    
    // 绑定事件监听器
    bindEventListeners();
});

/**
 * 绑定事件监听器
 */
function bindEventListeners() {
    // 搜索框
    document.getElementById('searchInput').addEventListener('input', debounce(filterUsers, 300));
    
    // 筛选器
    document.getElementById('statusFilter').addEventListener('change', filterUsers);
    document.getElementById('roleFilter').addEventListener('change', filterUsers);
    
    // 全选复选框
    document.getElementById('selectAll').addEventListener('change', function() {
        const checkboxes = document.querySelectorAll('tbody input[type="checkbox"]');
        checkboxes.forEach(cb => cb.checked = this.checked);
    });
}

/**
 * 防抖函数
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * 加载门店列表
 */
async function loadStores() {
    try {
        const response = await fetch('/api/stores');
        if (response.ok) {
            stores = await response.json();
        }
    } catch (error) {
        console.error('加载门店列表失败:', error);
    }
}

/**
 * 加载用户列表
 */
async function loadUsers(page = 1) {
    try {
        showLoading(true);
        
        const params = new URLSearchParams({
            page: page,
            limit: 20
        });
        
        const statusFilter = document.getElementById('statusFilter').value;
        const roleFilter = document.getElementById('roleFilter').value;
        
        if (statusFilter) params.append('status', statusFilter);
        if (roleFilter) params.append('role', roleFilter);
        
        const response = await fetch(`/api/wechat-users?${params}`);
        
        if (!response.ok) {
            throw new Error('加载用户列表失败');
        }
        
        const data = await response.json();
        
        if (data.success) {
            currentUsers = data.data.users;
            currentPage = page;
            renderUserTable(currentUsers);
            renderPagination(data.data.pagination);
        } else {
            throw new Error(data.message);
        }
    } catch (error) {
        console.error('加载用户列表失败:', error);
        showAlert('加载用户列表失败: ' + error.message, 'danger');
    } finally {
        showLoading(false);
    }
}

/**
 * 加载统计信息
 */
async function loadStatistics() {
    try {
        const response = await fetch('/api/wechat-users/statistics');
        
        if (!response.ok) {
            throw new Error('加载统计信息失败');
        }
        
        const data = await response.json();
        
        if (data.success) {
            const stats = data.data;
            document.getElementById('totalUsers').textContent = stats.total_users || 0;
            document.getElementById('activeUsers').textContent = stats.active_users || 0;
            document.getElementById('adminUsers').textContent = (stats.super_admins || 0) + (stats.admins || 0);
            document.getElementById('notificationEnabled').textContent = stats.notification_enabled || 0;
        }
    } catch (error) {
        console.error('加载统计信息失败:', error);
    }
}

/**
 * 渲染用户表格
 */
function renderUserTable(users) {
    const tbody = document.getElementById('userTableBody');
    
    if (users.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="text-center text-muted py-4">
                    <i class="bi bi-inbox" style="font-size: 2rem;"></i>
                    <div>暂无用户数据</div>
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = users.map(user => `
        <tr>
            <td>
                <input type="checkbox" class="form-check-input" value="${user.id}">
            </td>
            <td>
                <div class="d-flex align-items-center">
                    ${user.avatar_url ? 
                        `<img src="${user.avatar_url}" class="user-avatar me-2" alt="头像">` : 
                        `<div class="user-avatar me-2 bg-secondary d-flex align-items-center justify-content-center text-white">
                            <i class="bi bi-person"></i>
                        </div>`
                    }
                    <div>
                        <div class="fw-bold">${user.real_name}</div>
                        <small class="text-muted">${user.phone}</small>
                        ${user.nickname ? `<br><small class="text-muted">${user.nickname}</small>` : ''}
                    </div>
                </div>
            </td>
            <td>
                <span class="badge role-badge ${getRoleBadgeClass(user.role)}">
                    ${getRoleText(user.role)}
                </span>
            </td>
            <td>
                <span class="badge status-badge ${getStatusBadgeClass(user.status)}">
                    ${getStatusText(user.status)}
                </span>
            </td>
            <td>
                <div class="small">
                    ${renderStorePermissions(user.store_permissions)}
                </div>
            </td>
            <td>
                <div class="d-flex align-items-center">
                    <span class="notification-indicator ${user.receive_notifications ? 'notification-on' : 'notification-off'} me-2"></span>
                    <small>${user.receive_notifications ? '启用' : '禁用'}</small>
                </div>
                <div class="small text-muted">
                    ${user.notification_types.join(', ')}
                </div>
            </td>
            <td>
                <small class="text-muted">
                    ${user.last_login_at ? formatDate(user.last_login_at) : '从未登录'}
                </small>
            </td>
            <td class="table-actions">
                <div class="btn-group btn-group-sm">
                    <button type="button" class="btn btn-outline-primary" onclick="editUser(${user.id})" title="编辑">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button type="button" class="btn btn-outline-info" onclick="viewUserDetails(${user.id})" title="详情">
                        <i class="bi bi-eye"></i>
                    </button>
                    <button type="button" class="btn btn-outline-danger" onclick="deleteUser(${user.id})" title="删除">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

/**
 * 渲染门店权限
 */
function renderStorePermissions(permissions) {
    if (!permissions || permissions.length === 0) {
        return '<span class="text-muted">无权限</span>';
    }
    
    return permissions.map(perm => {
        const store = stores.find(s => s.id === perm.store_id);
        const storeName = store ? store.name : `门店${perm.store_id}`;
        return `<span class="badge bg-light text-dark me-1">${storeName}</span>`;
    }).join('');
}

/**
 * 获取角色徽章样式
 */
function getRoleBadgeClass(role) {
    const classes = {
        'super_admin': 'bg-danger',
        'admin': 'bg-warning text-dark',
        'user': 'bg-secondary'
    };
    return classes[role] || 'bg-secondary';
}

/**
 * 获取角色文本
 */
function getRoleText(role) {
    const texts = {
        'super_admin': '超级管理员',
        'admin': '管理员',
        'user': '普通用户'
    };
    return texts[role] || role;
}

/**
 * 获取状态徽章样式
 */
function getStatusBadgeClass(status) {
    const classes = {
        'active': 'bg-success',
        'inactive': 'bg-warning text-dark',
        'banned': 'bg-danger'
    };
    return classes[status] || 'bg-secondary';
}

/**
 * 获取状态文本
 */
function getStatusText(status) {
    const texts = {
        'active': '活跃',
        'inactive': '非活跃',
        'banned': '已禁用'
    };
    return texts[status] || status;
}

/**
 * 格式化日期
 */
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN');
}

/**
 * 渲染分页
 */
function renderPagination(pagination) {
    const paginationEl = document.getElementById('pagination');
    const totalPages = Math.ceil(pagination.total / pagination.limit);
    
    if (totalPages <= 1) {
        paginationEl.innerHTML = '';
        return;
    }
    
    let html = '';
    
    // 上一页
    html += `
        <li class="page-item ${pagination.page <= 1 ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="loadUsers(${pagination.page - 1})">上一页</a>
        </li>
    `;
    
    // 页码
    for (let i = 1; i <= totalPages; i++) {
        if (i === pagination.page || 
            i === 1 || 
            i === totalPages || 
            (i >= pagination.page - 2 && i <= pagination.page + 2)) {
            html += `
                <li class="page-item ${i === pagination.page ? 'active' : ''}">
                    <a class="page-link" href="#" onclick="loadUsers(${i})">${i}</a>
                </li>
            `;
        } else if (i === pagination.page - 3 || i === pagination.page + 3) {
            html += '<li class="page-item disabled"><span class="page-link">...</span></li>';
        }
    }
    
    // 下一页
    html += `
        <li class="page-item ${pagination.page >= totalPages ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="loadUsers(${pagination.page + 1})">下一页</a>
        </li>
    `;
    
    paginationEl.innerHTML = html;
}

/**
 * 筛选用户
 */
function filterUsers() {
    loadUsers(1);
}

/**
 * 刷新数据
 */
function refreshData() {
    loadUsers(currentPage);
    loadStatistics();
}

/**
 * 显示加载状态
 */
function showLoading(show) {
    const tbody = document.getElementById('userTableBody');
    if (show) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="text-center py-4">
                    <div class="spinner-border text-primary" role="status">
                        <span class="visually-hidden">加载中...</span>
                    </div>
                    <div class="mt-2">加载中...</div>
                </td>
            </tr>
        `;
    }
}

/**
 * 显示提示消息
 */
function showAlert(message, type = 'info') {
    const alertHtml = `
        <div class="alert alert-${type} alert-dismissible fade show" role="alert">
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `;
    
    const container = document.querySelector('main');
    container.insertAdjacentHTML('afterbegin', alertHtml);
    
    // 3秒后自动关闭
    setTimeout(() => {
        const alert = container.querySelector('.alert');
        if (alert) {
            const bsAlert = new bootstrap.Alert(alert);
            bsAlert.close();
        }
    }, 3000);
}

/**
 * 显示添加用户模态框
 */
function showAddUserModal() {
    document.getElementById('userModalTitle').textContent = '添加用户';
    document.getElementById('userForm').reset();
    document.getElementById('userId').value = '';
    
    // 清空门店权限
    document.getElementById('storePermissions').innerHTML = '';
    
    const modal = new bootstrap.Modal(document.getElementById('userModal'));
    modal.show();
}

/**
 * 编辑用户
 */
async function editUser(userId) {
    try {
        const response = await fetch(`/api/wechat-users/${userId}`);
        
        if (!response.ok) {
            throw new Error('获取用户信息失败');
        }
        
        const data = await response.json();
        
        if (data.success) {
            const user = data.data;
            
            // 填充表单
            document.getElementById('userModalTitle').textContent = '编辑用户';
            document.getElementById('userId').value = user.id;
            document.getElementById('openid').value = user.openid;
            document.getElementById('nickname').value = user.nickname || '';
            document.getElementById('realName').value = user.real_name;
            document.getElementById('phone').value = user.phone;
            document.getElementById('email').value = user.email || '';
            document.getElementById('role').value = user.role;
            document.getElementById('status').value = user.status;
            document.getElementById('receiveNotifications').checked = user.receive_notifications;
            
            // 设置通知类型
            const notificationTypes = user.notification_types || [];
            document.getElementById('notifyFeedback').checked = notificationTypes.includes('feedback');
            document.getElementById('notifyStatusChange').checked = notificationTypes.includes('status_change');
            document.getElementById('notifySystem').checked = notificationTypes.includes('system');
            
            // 设置门店权限
            renderStorePermissionsForm(user.store_permissions || []);
            
            const modal = new bootstrap.Modal(document.getElementById('userModal'));
            modal.show();
        } else {
            throw new Error(data.message);
        }
    } catch (error) {
        console.error('编辑用户失败:', error);
        showAlert('获取用户信息失败: ' + error.message, 'danger');
    }
}

/**
 * 渲染门店权限表单
 */
function renderStorePermissionsForm(permissions) {
    const container = document.getElementById('storePermissions');
    container.innerHTML = '';

    permissions.forEach((perm, index) => {
        addStorePermissionItem(perm, index);
    });
}

/**
 * 添加门店权限项
 */
function addStorePermission() {
    const container = document.getElementById('storePermissions');
    const index = container.children.length;
    addStorePermissionItem({}, index);
}

/**
 * 添加门店权限项目
 */
function addStorePermissionItem(permission = {}, index) {
    const container = document.getElementById('storePermissions');

    const storeOptions = stores.map(store =>
        `<option value="${store.id}" ${permission.store_id === store.id ? 'selected' : ''}>${store.name}</option>`
    ).join('');

    const html = `
        <div class="store-permission-item" data-index="${index}">
            <div class="row">
                <div class="col-md-6">
                    <select class="form-select" name="store_permissions[${index}][store_id]" required>
                        <option value="">选择门店</option>
                        ${storeOptions}
                    </select>
                </div>
                <div class="col-md-4">
                    <select class="form-select" name="store_permissions[${index}][role]">
                        <option value="user" ${permission.role === 'user' ? 'selected' : ''}>普通权限</option>
                        <option value="admin" ${permission.role === 'admin' ? 'selected' : ''}>管理权限</option>
                    </select>
                </div>
                <div class="col-md-2">
                    <button type="button" class="btn btn-outline-danger btn-sm" onclick="removeStorePermission(${index})">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `;

    container.insertAdjacentHTML('beforeend', html);
}

/**
 * 移除门店权限项
 */
function removeStorePermission(index) {
    const item = document.querySelector(`[data-index="${index}"]`);
    if (item) {
        item.remove();
    }
}

/**
 * 保存用户
 */
async function saveUser() {
    try {
        const form = document.getElementById('userForm');
        const formData = new FormData(form);

        // 构建用户数据
        const userData = {
            openid: formData.get('openid'),
            nickname: formData.get('nickname'),
            real_name: formData.get('real_name'),
            phone: formData.get('phone'),
            email: formData.get('email'),
            role: formData.get('role'),
            status: formData.get('status'),
            receive_notifications: document.getElementById('receiveNotifications').checked
        };

        // 处理门店权限
        const storePermissions = [];
        const storePermissionItems = document.querySelectorAll('.store-permission-item');
        storePermissionItems.forEach(item => {
            const storeId = item.querySelector('select[name*="store_id"]').value;
            const role = item.querySelector('select[name*="role"]').value;
            if (storeId) {
                storePermissions.push({
                    store_id: parseInt(storeId),
                    role: role
                });
            }
        });
        userData.store_permissions = storePermissions;

        // 处理通知类型
        const notificationTypes = [];
        if (document.getElementById('notifyFeedback').checked) notificationTypes.push('feedback');
        if (document.getElementById('notifyStatusChange').checked) notificationTypes.push('status_change');
        if (document.getElementById('notifySystem').checked) notificationTypes.push('system');
        userData.notification_types = notificationTypes;

        const userId = document.getElementById('userId').value;
        const isEdit = userId && userId !== '';

        const url = isEdit ? `/api/wechat-users/${userId}` : '/api/wechat-users';
        const method = isEdit ? 'PUT' : 'POST';

        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(userData)
        });

        const data = await response.json();

        if (data.success) {
            showAlert(data.message, 'success');

            // 关闭模态框
            const modal = bootstrap.Modal.getInstance(document.getElementById('userModal'));
            modal.hide();

            // 刷新列表
            loadUsers(currentPage);
            loadStatistics();
        } else {
            throw new Error(data.message);
        }
    } catch (error) {
        console.error('保存用户失败:', error);
        showAlert('保存用户失败: ' + error.message, 'danger');
    }
}

/**
 * 删除用户
 */
async function deleteUser(userId) {
    if (!confirm('确定要删除这个用户吗？此操作不可恢复。')) {
        return;
    }

    try {
        const response = await fetch(`/api/wechat-users/${userId}`, {
            method: 'DELETE'
        });

        const data = await response.json();

        if (data.success) {
            showAlert(data.message, 'success');
            loadUsers(currentPage);
            loadStatistics();
        } else {
            throw new Error(data.message);
        }
    } catch (error) {
        console.error('删除用户失败:', error);
        showAlert('删除用户失败: ' + error.message, 'danger');
    }
}

/**
 * 查看用户详情
 */
function viewUserDetails(userId) {
    // 这里可以实现用户详情查看功能
    // 暂时使用编辑功能代替
    editUser(userId);
}
