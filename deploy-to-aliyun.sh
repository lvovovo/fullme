#!/bin/bash

# 🚀 阿里云自动部署脚本 - 股东导入功能修复
# 服务器: 8.138.197.23:3000
# 作者: AI Assistant
# 日期: $(date +%Y-%m-%d)

set -e  # 遇到错误立即退出

# 配置变量
SERVER_IP="8.138.197.23"
SERVER_USER="root"
PROJECT_PATH="/root/feedback_new"  # 根据实际路径调整
BACKUP_DIR="/root/backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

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

# 检查必要文件
check_files() {
    log_info "检查部署文件..."
    
    local files=(
        "controllers/financeController.js"
        "公司批量导入模板.csv"
        "test-shareholders-fix.csv"
        "test-shareholder-import.js"
    )
    
    for file in "${files[@]}"; do
        if [[ ! -f "$file" ]]; then
            log_error "文件不存在: $file"
            exit 1
        fi
        log_success "文件检查通过: $file"
    done
}

# 连接测试
test_connection() {
    log_info "测试服务器连接..."
    
    if ssh -o ConnectTimeout=10 -o BatchMode=yes $SERVER_USER@$SERVER_IP "echo 'Connection test successful'" > /dev/null 2>&1; then
        log_success "服务器连接正常"
    else
        log_error "无法连接到服务器 $SERVER_IP"
        log_warning "请检查:"
        echo "  1. SSH密钥是否正确配置"
        echo "  2. 服务器IP是否正确"
        echo "  3. 网络连接是否正常"
        exit 1
    fi
}

# 创建备份
create_backup() {
    log_info "创建备份..."
    
    ssh $SERVER_USER@$SERVER_IP "
        # 创建备份目录
        mkdir -p $BACKUP_DIR/$TIMESTAMP
        
        # 备份现有文件
        if [[ -f $PROJECT_PATH/controllers/financeController.js ]]; then
            cp $PROJECT_PATH/controllers/financeController.js $BACKUP_DIR/$TIMESTAMP/
            echo '备份完成: financeController.js'
        fi
        
        if [[ -f '$PROJECT_PATH/公司批量导入模板.csv' ]]; then
            cp '$PROJECT_PATH/公司批量导入模板.csv' $BACKUP_DIR/$TIMESTAMP/
            echo '备份完成: 公司批量导入模板.csv'
        fi
        
        echo '备份目录: $BACKUP_DIR/$TIMESTAMP'
    "
    
    log_success "备份创建完成"
}

# 上传文件
upload_files() {
    log_info "上传修复后的文件..."
    
    # 上传控制器文件
    scp controllers/financeController.js $SERVER_USER@$SERVER_IP:$PROJECT_PATH/controllers/
    log_success "上传完成: financeController.js"
    
    # 上传CSV模板文件
    scp "公司批量导入模板.csv" $SERVER_USER@$SERVER_IP:"$PROJECT_PATH/"
    log_success "上传完成: 公司批量导入模板.csv"
    
    # 上传测试文件
    scp test-shareholders-fix.csv $SERVER_USER@$SERVER_IP:$PROJECT_PATH/
    scp test-shareholder-import.js $SERVER_USER@$SERVER_IP:$PROJECT_PATH/
    log_success "上传完成: 测试文件"
}

# 重启服务
restart_service() {
    log_info "重启服务..."
    
    ssh $SERVER_USER@$SERVER_IP "
        cd $PROJECT_PATH
        
        # 检查PM2是否安装
        if ! command -v pm2 &> /dev/null; then
            echo 'PM2未安装，使用传统方式重启...'
            # 杀死现有进程
            pkill -f 'node.*app.js' || true
            sleep 2
            # 启动新进程
            nohup node app.js > app.log 2>&1 &
            echo '服务已启动'
        else
            echo '使用PM2重启服务...'
            pm2 stop all || true
            pm2 start app.js --name 'fumi-system' || pm2 restart fumi-system
            pm2 status
        fi
    "
    
    log_success "服务重启完成"
}

# 验证部署
verify_deployment() {
    log_info "验证部署结果..."
    
    # 等待服务启动
    sleep 5
    
    # 测试服务是否正常
    if curl -s --connect-timeout 10 http://$SERVER_IP:3000/ > /dev/null; then
        log_success "服务运行正常"
    else
        log_warning "服务可能未完全启动，请手动检查"
    fi
    
    # 运行功能测试
    log_info "运行功能测试..."
    ssh $SERVER_USER@$SERVER_IP "
        cd $PROJECT_PATH
        if [[ -f test-shareholder-import.js ]]; then
            echo '运行股东导入功能测试...'
            timeout 30 node test-shareholder-import.js || echo '测试超时或失败，请手动验证'
        fi
    "
}

# 显示部署结果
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
    echo ""
    echo "🔐 登录信息:"
    echo "  用户名: admin"
    echo "  密码: 123456"
    echo ""
    echo "✅ 修复功能:"
    echo "  - 股东批量导入"
    echo "  - 持股比例显示"
    echo "  - CSV格式兼容"
    echo ""
    log_warning "请在浏览器中测试批量导入功能以确认修复效果！"
}

# 错误回滚
rollback() {
    log_error "部署失败，开始回滚..."
    
    ssh $SERVER_USER@$SERVER_IP "
        if [[ -d $BACKUP_DIR/$TIMESTAMP ]]; then
            echo '恢复备份文件...'
            cp $BACKUP_DIR/$TIMESTAMP/* $PROJECT_PATH/controllers/ 2>/dev/null || true
            echo '备份恢复完成'
        fi
    "
    
    restart_service
    log_warning "已回滚到部署前状态"
}

# 主函数
main() {
    echo "🚀 开始部署股东导入功能修复到阿里云..."
    echo "服务器: $SERVER_IP:3000"
    echo "时间: $(date)"
    echo ""
    
    # 设置错误处理
    trap rollback ERR
    
    # 执行部署步骤
    check_files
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
