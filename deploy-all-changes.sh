#\!/bin/bash

# 阿里云完整部署脚本 - 所有本地修改同步
# 服务器: 8.138.197.23:3000

set -e

# 配置变量
SERVER_IP="8.138.197.23"
SERVER_USER="root"
PROJECT_PATH="/root/feedback_new"
BACKUP_DIR="/root/backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
SSH_KEY_PATH="~/temp_key.pem"

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# 日志函数
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 设置SSH密钥权限
setup_ssh() {
    log_info "设置SSH密钥权限..."
    
    # 复制密钥到home目录
    cp public/fullme-zhfumi-key.pem ~/temp_key.pem
    chmod 600 ~/temp_key.pem
    SSH_KEY_PATH="~/temp_key.pem"
    
    log_success "SSH密钥权限设置完成"
}

# 连接测试
test_connection() {
    log_info "测试服务器连接..."
    
    if ssh -i "$SSH_KEY_PATH" -o ConnectTimeout=10 -o BatchMode=yes $SERVER_USER@$SERVER_IP "echo 'Connection test successful'" > /dev/null 2>&1; then
        log_success "服务器连接正常"
    else
        log_error "无法连接到服务器 $SERVER_IP"
        log_warning "请检查SSH密钥和网络连接"
        exit 1
    fi
}

# 创建备份
create_backup() {
    log_info "创建服务器备份..."
    
    ssh -i "$SSH_KEY_PATH" $SERVER_USER@$SERVER_IP "
        mkdir -p $BACKUP_DIR/$TIMESTAMP
        
        pm2 stop all || pkill -f 'node.*app.js' || true
        sleep 2
        
        if [[ -d $PROJECT_PATH ]]; then
            tar -czf $BACKUP_DIR/$TIMESTAMP/feedback_backup_$TIMESTAMP.tar.gz -C $PROJECT_PATH .
            echo '项目备份完成'
        fi
    "
    
    log_success "备份创建完成"
}

# 上传文件
upload_files() {
    log_info "同步修改的文件到服务器..."
    
    # 使用rsync同步文件
    rsync -avz --delete \
        -e "ssh -i $SSH_KEY_PATH" \
        --exclude='.git' \
        --exclude='node_modules' \
        --exclude='sessions' \
        --exclude='*.log' \
        --exclude='*.tmp' \
        --exclude='aliyun-key.pem' \
        --exclude='deploy-*.sh' \
        --exclude='*.tar.gz' \
        --exclude='*.zip' \
        ./ $SERVER_USER@$SERVER_IP:$PROJECT_PATH/
    
    log_success "文件同步完成"
}

# 重启服务
restart_service() {
    log_info "重启服务..."
    
    ssh -i "$SSH_KEY_PATH" $SERVER_USER@$SERVER_IP "
        cd $PROJECT_PATH
        
        if [[ -f package.json ]]; then
            npm install --production
        fi
        
        if \! command -v pm2 &> /dev/null; then
            npm install -g pm2
        fi
        
        mkdir -p database
        
        pm2 stop all || true
        sleep 3
        pm2 start app.js --name 'fumi-system' || pm2 restart fumi-system
        sleep 5
        pm2 status
    "
    
    log_success "服务重启完成"
}

# 验证部署
verify_deployment() {
    log_info "验证部署结果..."
    
    sleep 10
    
    if curl -s --connect-timeout 15 http://$SERVER_IP:3000/ > /dev/null; then
        log_success "✅ 主页访问正常"
    else
        log_warning "❌ 主页访问失败"
    fi
    
    ssh -i "$SSH_KEY_PATH" $SERVER_USER@$SERVER_IP "
        cd $PROJECT_PATH
        echo '检查关键文件:'
        [[ -f controllers/financeController.js ]] && echo '✅ financeController.js' || echo '❌ financeController.js'
        [[ -f controllers/adminController.js ]] && echo '✅ adminController.js' || echo '❌ adminController.js'
        [[ -f views/finance/companies.ejs ]] && echo '✅ companies.ejs' || echo '❌ companies.ejs'
    "
}

# 显示结果
show_result() {
    log_success "🎉 部署完成！"
    echo ""
    echo "📋 部署摘要:"
    echo "  服务器: $SERVER_IP:3000"
    echo "  备份位置: $BACKUP_DIR/$TIMESTAMP"
    echo "  部署时间: $(date)"
    echo ""
    echo "🌐 访问地址:"
    echo "  系统首页: http://$SERVER_IP:3000/"
    echo "  登录页面: http://$SERVER_IP:3000/auth/login"
    echo "  公司管理: http://$SERVER_IP:3000/finance/companies"
    echo "  添加管理员: http://$SERVER_IP:3000/admin/add-manager"
    echo ""
    echo "✅ 更新功能:"
    echo "  - 公司管理增加法人代表字段"
    echo "  - 交易管理页面修复"
    echo "  - 微信管理员添加支持ID绑定"
    echo "  - 批量导入功能优化"
    echo ""
    log_warning "请测试以上功能确认部署效果！"
}

# 主函数
main() {
    echo "🚀 开始完整部署到阿里云..."
    echo "服务器: $SERVER_IP:3000"
    echo "时间: $(date)"
    echo ""
    
    setup_ssh
    test_connection
    create_backup
    upload_files
    restart_service
    verify_deployment
    show_result
    
    log_success "🎉 部署成功完成！"
}

# 执行主函数
main "$@"
EOF < /dev/null
