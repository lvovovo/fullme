# 阿里云服务器状态检查脚本

param(
    [string]$ServerIP = "8.138.197.23",
    [string]$SSHUser = "root",
    [string]$SSHKey = "public/fullme-zhfumi-key.pem"
)

Write-Host "🔍 阿里云服务器状态检查" -ForegroundColor Green
Write-Host "=" * 50
Write-Host ""

# 检查SSH密钥
if (-not (Test-Path $SSHKey)) {
    Write-Host "❌ SSH密钥文件不存在: $SSHKey" -ForegroundColor Red
    exit 1
}

$sshCmd = "ssh -i $SSHKey -o StrictHostKeyChecking=no $SSHUser@$ServerIP"

Write-Host "🔗 连接服务器: $ServerIP" -ForegroundColor Blue
Write-Host ""

try {
    # 1. 测试SSH连接
    Write-Host "1. 测试SSH连接..." -ForegroundColor Cyan
    $result = Invoke-Expression "$sshCmd 'echo SSH连接成功'"
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✅ SSH连接正常" -ForegroundColor Green
    } else {
        Write-Host "   ❌ SSH连接失败" -ForegroundColor Red
        exit 1
    }

    # 2. 检查系统信息
    Write-Host ""
    Write-Host "2. 系统信息..." -ForegroundColor Cyan
    Invoke-Expression "$sshCmd 'echo \"   操作系统: \$(cat /etc/os-release | grep PRETTY_NAME | cut -d= -f2 | tr -d \\\")\"'"
    Invoke-Expression "$sshCmd 'echo \"   内核版本: \$(uname -r)\"'"
    Invoke-Expression "$sshCmd 'echo \"   系统时间: \$(date)\"'"

    # 3. 检查资源使用
    Write-Host ""
    Write-Host "3. 资源使用情况..." -ForegroundColor Cyan
    Invoke-Expression "$sshCmd 'echo \"   CPU使用率: \$(top -bn1 | grep \"Cpu(s)\" | awk \"{print \\\$2}\" | cut -d% -f1)%\"'"
    Invoke-Expression "$sshCmd 'echo \"   内存使用: \$(free -h | grep Mem | awk \"{print \\\$3\"/\"\\\$2}\")\"'"
    Invoke-Expression "$sshCmd 'echo \"   磁盘使用: \$(df -h / | tail -1 | awk \"{print \\\$5}\")\"'"

    # 4. 检查Node.js环境
    Write-Host ""
    Write-Host "4. Node.js环境..." -ForegroundColor Cyan
    Invoke-Expression "$sshCmd 'if command -v node >/dev/null 2>&1; then echo \"   ✅ Node.js版本: \$(node -v)\"; else echo \"   ❌ Node.js未安装\"; fi'"
    Invoke-Expression "$sshCmd 'if command -v npm >/dev/null 2>&1; then echo \"   ✅ NPM版本: \$(npm -v)\"; else echo \"   ❌ NPM未安装\"; fi'"
    Invoke-Expression "$sshCmd 'if command -v pm2 >/dev/null 2>&1; then echo \"   ✅ PM2版本: \$(pm2 -v)\"; else echo \"   ❌ PM2未安装\"; fi'"

    # 5. 检查PM2进程
    Write-Host ""
    Write-Host "5. PM2进程状态..." -ForegroundColor Cyan
    Invoke-Expression "$sshCmd 'pm2 list 2>/dev/null || echo \"   ❌ 没有运行的PM2进程\"'"

    # 6. 检查端口监听
    Write-Host ""
    Write-Host "6. 端口监听状态..." -ForegroundColor Cyan
    Invoke-Expression "$sshCmd 'if netstat -tlnp | grep :3000 >/dev/null 2>&1; then echo \"   ✅ 端口3000正在监听\"; else echo \"   ❌ 端口3000未监听\"; fi'"
    Invoke-Expression "$sshCmd 'if netstat -tlnp | grep :22 >/dev/null 2>&1; then echo \"   ✅ SSH端口22正在监听\"; else echo \"   ❌ SSH端口22未监听\"; fi'"

    # 7. 检查防火墙状态
    Write-Host ""
    Write-Host "7. 防火墙状态..." -ForegroundColor Cyan
    Invoke-Expression "$sshCmd 'if systemctl is-active firewalld >/dev/null 2>&1; then echo \"   ✅ 防火墙服务运行中\"; firewall-cmd --list-ports 2>/dev/null | grep -q 3000 && echo \"   ✅ 端口3000已开放\" || echo \"   ⚠️ 端口3000未开放\"; else echo \"   ❌ 防火墙服务未运行\"; fi'"

    # 8. 检查项目文件
    Write-Host ""
    Write-Host "8. 项目文件状态..." -ForegroundColor Cyan
    Invoke-Expression "$sshCmd 'if [ -d /opt/feedback_new ]; then echo \"   ✅ 项目目录存在\"; else echo \"   ❌ 项目目录不存在\"; fi'"
    Invoke-Expression "$sshCmd 'if [ -f /opt/feedback_new/app.js ]; then echo \"   ✅ 主应用文件存在\"; else echo \"   ❌ 主应用文件不存在\"; fi'"
    Invoke-Expression "$sshCmd 'if [ -f /opt/feedback_new/package.json ]; then echo \"   ✅ package.json存在\"; else echo \"   ❌ package.json不存在\"; fi'"
    Invoke-Expression "$sshCmd 'if [ -d /opt/feedback_new/node_modules ]; then echo \"   ✅ 依赖包已安装\"; else echo \"   ❌ 依赖包未安装\"; fi'"

    # 9. 检查数据库
    Write-Host ""
    Write-Host "9. 数据库状态..." -ForegroundColor Cyan
    Invoke-Expression "$sshCmd 'if [ -f /opt/feedback_new/data/fumi.db ]; then echo \"   ✅ 数据库文件存在\"; ls -lh /opt/feedback_new/data/fumi.db | awk \"{print \\\"   📊 数据库大小: \\\" \\\$5}\"; else echo \"   ❌ 数据库文件不存在\"; fi'"

    # 10. 检查日志
    Write-Host ""
    Write-Host "10. 应用日志..." -ForegroundColor Cyan
    Invoke-Expression "$sshCmd 'if [ -f /opt/feedback_new/app.log ]; then echo \"   ✅ 应用日志存在\"; tail -3 /opt/feedback_new/app.log 2>/dev/null | sed \"s/^/   /\"; else echo \"   ❌ 应用日志不存在\"; fi'"

    # 11. 网络连通性测试
    Write-Host ""
    Write-Host "11. 网络连通性..." -ForegroundColor Cyan
    Write-Host "    测试网站访问..." -ForegroundColor Gray
    
    try {
        $webResponse = Invoke-WebRequest -Uri "http://$ServerIP:3000" -TimeoutSec 10 -UseBasicParsing
        if ($webResponse.StatusCode -eq 200) {
            Write-Host "   ✅ 网站访问正常 (状态码: $($webResponse.StatusCode))" -ForegroundColor Green
        } else {
            Write-Host "   ⚠️ 网站访问异常 (状态码: $($webResponse.StatusCode))" -ForegroundColor Yellow
        }
    } catch {
        Write-Host "   ❌ 网站无法访问: $($_.Exception.Message)" -ForegroundColor Red
    }

    Write-Host ""
    Write-Host "🎯 检查完成！" -ForegroundColor Green
    Write-Host ""
    Write-Host "🔗 访问地址:" -ForegroundColor Cyan
    Write-Host "   网站首页: http://$ServerIP:3000"
    Write-Host "   管理后台: http://$ServerIP:3000/auth/login"
    Write-Host "   微信接口: http://$ServerIP:3000/wechat"
    Write-Host ""
    Write-Host "🛠️ 常用管理命令:" -ForegroundColor Yellow
    Write-Host "   查看PM2进程: ssh -i $SSHKey $SSHUser@$ServerIP 'pm2 list'"
    Write-Host "   查看应用日志: ssh -i $SSHKey $SSHUser@$ServerIP 'pm2 logs'"
    Write-Host "   重启应用: ssh -i $SSHKey $SSHUser@$ServerIP 'pm2 restart all'"
    Write-Host "   连接服务器: ssh -i $SSHKey $SSHUser@$ServerIP"

} catch {
    Write-Host "❌ 检查过程中出现错误: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ""
    Write-Host "💡 可能的原因:" -ForegroundColor Yellow
    Write-Host "   1. SSH连接失败"
    Write-Host "   2. 服务器未响应"
    Write-Host "   3. 网络连接问题"
    Write-Host "   4. SSH密钥权限问题"
}
