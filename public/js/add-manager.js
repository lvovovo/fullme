function showQRCode(url) {
    // 隐藏表单，显示二维码
    document.getElementById('storeForm').style.display = 'none';
    document.getElementById('qrSection').style.display = 'block';
    
    // 检查QRCode是否已加载
    if (typeof QRCode === 'undefined') {
        console.warn('QRCode库未加载，尝试加载本地版本...');
        loadLocalQRCode().then(() => {
            generateQRCode(url);
        }).catch(() => {
            showFallbackQR(url);
        });
    } else {
        generateQRCode(url);
    }
}

function generateQRCode(url) {
    // 生成二维码
    const canvas = document.getElementById('qrCanvas');
    console.log('生成二维码URL:', url);
    try {
        QRCode.toCanvas(canvas, url, {
            width: 256,
            margin: 1,
            errorCorrectionLevel: 'M',
            color: {
                dark: '#000000',
                light: '#FFFFFF'
            }
        }, function (error) {
            if (error) {
                console.error('二维码生成失败:', error);
                showFallbackQR(url);
            } else {
                console.log('二维码生成成功');
            }
        });
    } catch (error) {
        console.error('QRCode.toCanvas调用失败:', error);
        showFallbackQR(url);
    }
}

function loadLocalQRCode() {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = '/js/qrcode.min.js';
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
    });
}

function showFallbackQR(url) {
    // 备用方案：显示文本链接
    const canvas = document.getElementById('qrCanvas');
    const ctx = canvas.getContext('2d');
    
    canvas.width = 200;
    canvas.height = 200;
    
    // 绘制背景
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(0, 0, 200, 200);
    
    // 绘制边框
    ctx.strokeStyle = '#dee2e6';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 198, 198);
    
    // 绘制文本
    ctx.fillStyle = '#6c757d';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('二维码生成失败', 100, 80);
    ctx.fillText('请复制以下链接:', 100, 100);
    
    // 显示链接
    const linkElement = document.createElement('div');
    linkElement.style.marginTop = '10px';
    linkElement.innerHTML = `
        <small class="text-muted">请在微信中打开以下链接:</small><br>
        <a href="${url}" target="_blank" class="btn btn-sm btn-outline-primary mt-2">
            打开授权页面
        </a>
    `;
    
    const qrContainer = document.querySelector('.qr-code-container');
    qrContainer.appendChild(linkElement);
}

function showDomainInfo(authUrl) {
    // 显示域名信息
    try {
        const url = new URL(authUrl);
        const domain = url.origin;
        
        document.getElementById('currentDomain').textContent = domain;
        document.getElementById('domainInfo').style.display = 'block';
    } catch (error) {
        console.warn('无法解析域名信息:', error);
    }
}

function startStatusCheck() {
    statusCheckInterval = setInterval(checkStatus, 2000);
}

function stopStatusCheck() {
    if (statusCheckInterval) {
        clearInterval(statusCheckInterval);
        statusCheckInterval = null;
    }
}

async function checkStatus() {
    if (!currentSessionId) return;
    
    try {
        const response = await fetch(`/admin/add-manager/check-status/${currentSessionId}`);
        const result = await response.json();
        
        if (result.success) {
            updateStatus(result.status, result.userInfo);
        } else {
            updateStatus('expired');
            stopStatusCheck();
        }
    } catch (error) {
        console.error('检查状态失败:', error);
    }
}

function updateStatus(status, userInfo = null) {
    const indicator = document.getElementById('statusIndicator');
    const userInfoDiv = document.getElementById('userInfo');
    const selectedStoreSpan = document.getElementById('selectedStore');
    
    // 更新门店信息显示
    if (selectedStoreSpan && currentStoreInfo) {
        selectedStoreSpan.textContent = currentStoreInfo.storeName;
    }
    
    switch (status) {
        case 'waiting':
            indicator.className = 'status-indicator status-waiting';
            indicator.innerHTML = '<div class="spinner-border text-primary me-2" role="status"></div>等待扫码...';
            userInfoDiv.style.display = 'none';
            break;
            
        case 'scanned':
            indicator.className = 'status-indicator status-scanned';
            indicator.innerHTML = '<i class="fas fa-check me-2"></i>扫码成功，等待确认';
            
            if (userInfo) {
                document.getElementById('userNickname').textContent = userInfo.nickname || '未知用户';
                document.getElementById('userAvatar').src = userInfo.headimgurl || '/images/default-avatar.png';
                userInfoDiv.style.display = 'block';
            }
            break;
            
        case 'completed':
            indicator.className = 'status-indicator status-completed';
            indicator.innerHTML = '<i class="fas fa-check-circle me-2"></i>添加完成！';
            userInfoDiv.style.display = 'none';
            stopStatusCheck();
            break;
            
        case 'error':
        case 'expired':
            indicator.className = 'status-indicator status-error';
            indicator.innerHTML = '<i class="fas fa-times me-2"></i>会话已过期，请重新生成';
            userInfoDiv.style.display = 'none';
            stopStatusCheck();
            break;
    }
}

function resetForm() {
    stopStatusCheck();
    currentSessionId = null;
    currentStoreInfo = null;
    
    document.getElementById('storeForm').style.display = 'block';
    document.getElementById('qrSection').style.display = 'none';
    document.getElementById('domainInfo').style.display = 'none';
    document.getElementById('storeSelect').value = '';
    document.getElementById('realNameInput').value = '';
}

// 确认添加管理员
async function confirmAddManager() {
    const realName = document.getElementById('realNameInput').value.trim();
    
    if (!realName) {
        alert('请输入真实姓名');
        return;
    }
    
    if (!currentSessionId) {
        alert('会话信息丢失，请重新生成二维码');
        return;
    }
    
    try {
        const response = await fetch('/admin/add-manager/confirm', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                sessionId: currentSessionId,
                realName: realName
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            updateStatus('completed');
            alert(`管理员添加成功！\n姓名：${result.managerInfo.realName}\n管理范围：${result.managerInfo.storeName}`);
            
            // 3秒后自动返回表单
            setTimeout(() => {
                resetForm();
            }, 3000);
        } else {
            alert('添加管理员失败：' + result.message);
        }
    } catch (error) {
        alert('添加管理员失败：' + error.message);
    }
}

// 取消添加
function cancelAddManager() {
    if (confirm('确定要取消添加这个管理员吗？')) {
        resetForm();
    }
}
