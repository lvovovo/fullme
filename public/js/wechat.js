/**
 * 微信页面通用交互脚本
 */

// 工具函数
const WechatUtils = {
    
    /**
     * 显示模态框
     * @param {string} modalId 模态框ID
     */
    showModal: function(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'flex';
            // 防止背景滚动
            document.body.style.overflow = 'hidden';
        }
    },

    /**
     * 隐藏模态框
     * @param {string} modalId 模态框ID
     */
    hideModal: function(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'none';
            // 恢复背景滚动
            document.body.style.overflow = 'auto';
        }
    },

    /**
     * 显示加载状态
     */
    showLoading: function() {
        const overlay = document.getElementById('loadingOverlay');
        if (overlay) {
            overlay.style.display = 'flex';
        }
    },

    /**
     * 隐藏加载状态
     */
    hideLoading: function() {
        const overlay = document.getElementById('loadingOverlay');
        if (overlay) {
            overlay.style.display = 'none';
        }
    },

    /**
     * 显示提示信息
     * @param {string} message 提示信息
     * @param {string} type 提示类型 success/error/warning/info
     */
    showToast: function(message, type = 'info') {
        // 移除已存在的toast
        const existingToast = document.querySelector('.toast');
        if (existingToast) {
            existingToast.remove();
        }

        // 创建toast元素
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <div class="toast-content">
                ${this.getToastIcon(type)}
                <span class="toast-message">${message}</span>
            </div>
        `;

        // 添加样式
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            z-index: 9999;
            background: white;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.2);
            padding: 12px 16px;
            font-size: 14px;
            max-width: 300px;
            opacity: 0;
            transition: all 0.3s ease;
        `;

        // 添加类型样式
        const colors = {
            success: '#28a745',
            error: '#dc3545',
            warning: '#ffc107',
            info: '#007bff'
        };
        toast.style.borderLeft = `4px solid ${colors[type] || colors.info}`;

        document.body.appendChild(toast);

        // 显示动画
        setTimeout(() => {
            toast.style.opacity = '1';
            toast.style.transform = 'translateX(-50%) translateY(0)';
        }, 100);

        // 自动隐藏
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(-50%) translateY(-20px)';
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, 3000);
    },

    /**
     * 获取toast图标
     * @param {string} type 
     */
    getToastIcon: function(type) {
        const icons = {
            success: '✓',
            error: '✗',
            warning: '⚠',
            info: 'ℹ'
        };
        return `<span class="toast-icon" style="margin-right: 8px; font-weight: bold;">${icons[type] || icons.info}</span>`;
    },

    /**
     * 确认对话框
     * @param {string} message 确认信息
     * @param {Function} onConfirm 确认回调
     * @param {Function} onCancel 取消回调
     */
    confirm: function(message, onConfirm, onCancel) {
        const confirmModal = document.createElement('div');
        confirmModal.className = 'modal';
        confirmModal.style.display = 'flex';
        confirmModal.innerHTML = `
            <div class="modal-content">
                <h3>确认</h3>
                <p style="margin: 15px 0;">${message}</p>
                <div class="modal-actions">
                    <button class="btn btn-secondary" id="cancelBtn">取消</button>
                    <button class="btn btn-primary" id="confirmBtn">确认</button>
                </div>
            </div>
        `;

        document.body.appendChild(confirmModal);
        document.body.style.overflow = 'hidden';

        // 绑定事件
        confirmModal.querySelector('#confirmBtn').onclick = () => {
            document.body.removeChild(confirmModal);
            document.body.style.overflow = 'auto';
            if (onConfirm) onConfirm();
        };

        confirmModal.querySelector('#cancelBtn').onclick = () => {
            document.body.removeChild(confirmModal);
            document.body.style.overflow = 'auto';
            if (onCancel) onCancel();
        };

        // 点击背景关闭
        confirmModal.onclick = (e) => {
            if (e.target === confirmModal) {
                document.body.removeChild(confirmModal);
                document.body.style.overflow = 'auto';
                if (onCancel) onCancel();
            }
        };
    },

    /**
     * HTTP请求封装
     * @param {string} url 请求URL
     * @param {Object} options 请求选项
     */
    request: async function(url, options = {}) {
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json'
            }
        };

        const finalOptions = { ...defaultOptions, ...options };

        try {
            const response = await fetch(url, finalOptions);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || `HTTP error! status: ${response.status}`);
            }

            return data;
        } catch (error) {
            console.error('Request failed:', error);
            throw error;
        }
    },

    /**
     * 格式化日期时间
     * @param {string|Date} date 日期
     * @param {string} format 格式 'datetime'|'date'|'time'
     */
    formatDate: function(date, format = 'datetime') {
        const d = new Date(date);
        if (isNaN(d.getTime())) return '';

        const options = {
            datetime: { 
                year: 'numeric', 
                month: '2-digit', 
                day: '2-digit', 
                hour: '2-digit', 
                minute: '2-digit' 
            },
            date: { 
                year: 'numeric', 
                month: '2-digit', 
                day: '2-digit' 
            },
            time: { 
                hour: '2-digit', 
                minute: '2-digit' 
            }
        };

        const optionsWithTimezone = { ...options[format] || options.datetime, timeZone: 'Asia/Shanghai' }; return d.toLocaleString('zh-CN', optionsWithTimezone);
    },

    /**
     * 防抖函数
     * @param {Function} func 要防抖的函数
     * @param {number} wait 等待时间
     */
    debounce: function(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    /**
     * 节流函数
     * @param {Function} func 要节流的函数
     * @param {number} limit 时间限制
     */
    throttle: function(func, limit) {
        let inThrottle;
        return function() {
            const args = arguments;
            const context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    },

    /**
     * 获取URL参数
     * @param {string} name 参数名
     */
    getUrlParam: function(name) {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get(name);
    },

    /**
     * 复制文本到剪贴板
     * @param {string} text 要复制的文本
     */
    copyToClipboard: function(text) {
        if (navigator.clipboard && window.isSecureContext) {
            return navigator.clipboard.writeText(text).then(() => {
                this.showToast('已复制到剪贴板', 'success');
            }).catch(() => {
                this.fallbackCopyTextToClipboard(text);
            });
        } else {
            this.fallbackCopyTextToClipboard(text);
        }
    },

    /**
     * 降级的复制文本方法
     * @param {string} text 要复制的文本
     */
    fallbackCopyTextToClipboard: function(text) {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();

        try {
            const successful = document.execCommand('copy');
            if (successful) {
                this.showToast('已复制到剪贴板', 'success');
            } else {
                this.showToast('复制失败', 'error');
            }
        } catch (err) {
            console.error('复制失败:', err);
            this.showToast('复制失败', 'error');
        }

        document.body.removeChild(textArea);
    },

    /**
     * 验证手机号
     * @param {string} phone 手机号
     */
    validatePhone: function(phone) {
        const phoneRegex = /^1[3-9]\d{9}$/;
        return phoneRegex.test(phone);
    },

    /**
     * 验证邮箱
     * @param {string} email 邮箱
     */
    validateEmail: function(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    },

    /**
     * 图片预览
     * @param {string} src 图片URL
     */
    previewImage: function(src) {
        let modal = document.getElementById('imagePreviewModal');
        
        // 如果不存在预览模态框，创建一个
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'imagePreviewModal';
            modal.className = 'modal';
            modal.innerHTML = `
                <div class="modal-content image-preview">
                    <span class="close" onclick="WechatUtils.hideModal('imagePreviewModal')">&times;</span>
                    <img id="previewImage" src="" alt="图片预览">
                </div>
            `;
            document.body.appendChild(modal);
        }

        const previewImg = modal.querySelector('#previewImage');
        if (previewImg) {
            previewImg.src = src;
        }

        this.showModal('imagePreviewModal');
    },

    /**
     * 初始化页面
     */
    init: function() {
        // 全局点击模态框外部关闭
        document.addEventListener('click', (event) => {
            const modals = document.querySelectorAll('.modal');
            modals.forEach(modal => {
                if (event.target === modal) {
                    modal.style.display = 'none';
                    document.body.style.overflow = 'auto';
                }
            });
        });

        // 全局ESC键关闭模态框
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') {
                const visibleModals = document.querySelectorAll('.modal[style*="flex"]');
                visibleModals.forEach(modal => {
                    modal.style.display = 'none';
                    document.body.style.overflow = 'auto';
                });
            }
        });

        // 阻止长按选中文本（移动端优化）
        document.addEventListener('selectstart', (e) => {
            if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
                e.preventDefault();
            }
        });

        // 微信浏览器优化
        if (this.isWeChatBrowser()) {
            document.body.classList.add('wechat-browser');
            
            // 禁用微信默认的长按菜单
            document.addEventListener('contextmenu', (e) => {
                e.preventDefault();
            });
        }

        console.log('WechatUtils initialized');
    },

    /**
     * 检测是否为微信浏览器
     */
    isWeChatBrowser: function() {
        const ua = navigator.userAgent.toLowerCase();
        return ua.includes('micromessenger');
    },

    /**
     * 微信分享配置（需要后端配合）
     * @param {Object} config 分享配置
     */
    configWeChatShare: function(config) {
        if (typeof wx !== 'undefined') {
            wx.config({
                debug: false,
                appId: config.appId,
                timestamp: config.timestamp,
                nonceStr: config.nonceStr,
                signature: config.signature,
                jsApiList: ['onMenuShareTimeline', 'onMenuShareAppMessage']
            });

            wx.ready(() => {
                // 分享到朋友圈
                wx.onMenuShareTimeline({
                    title: config.title,
                    link: config.link,
                    imgUrl: config.imgUrl,
                    success: () => {
                        console.log('分享到朋友圈成功');
                    }
                });

                // 分享给朋友
                wx.onMenuShareAppMessage({
                    title: config.title,
                    desc: config.desc,
                    link: config.link,
                    imgUrl: config.imgUrl,
                    success: () => {
                        console.log('分享给朋友成功');
                    }
                });
            });
        }
    }
};

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    WechatUtils.init();
});

// 暴露全局变量
window.WechatUtils = WechatUtils;

// 兼容性：为已有页面提供的全局函数
window.showModal = WechatUtils.showModal.bind(WechatUtils);
window.closeModal = WechatUtils.hideModal.bind(WechatUtils);
window.showLoading = WechatUtils.showLoading.bind(WechatUtils);
window.hideLoading = WechatUtils.hideLoading.bind(WechatUtils);
window.previewImage = WechatUtils.previewImage.bind(WechatUtils); 