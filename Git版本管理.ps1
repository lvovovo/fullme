# 富米内部系统 - Git版本管理脚本
# 功能：初始化Git仓库并创建版本标签

param(
    [string]$Action = "init",  # init, tag, branch, status
    [string]$TagName = "v1.2.0-fixed",
    [string]$BranchName = "stable-v1.2.0-fixed",
    [string]$CommitMessage = "完整修复版本 - 反馈系统所有问题已解决"
)

Write-Host "🔧 富米内部系统 - Git版本管理" -ForegroundColor Green
Write-Host "=" * 50
Write-Host ""

# 检查Git是否安装
try {
    $gitVersion = git --version
    Write-Host "✅ Git已安装: $gitVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Git未安装，请先安装Git" -ForegroundColor Red
    Write-Host "下载地址: https://git-scm.com/download/windows" -ForegroundColor Yellow
    exit 1
}

Write-Host ""
Write-Host "📋 操作配置:" -ForegroundColor Cyan
Write-Host "  操作类型: $Action"
Write-Host "  标签名称: $TagName"
Write-Host "  分支名称: $BranchName"
Write-Host ""

switch ($Action.ToLower()) {
    "init" {
        Write-Host "🚀 初始化Git仓库..." -ForegroundColor Blue
        
        # 检查是否已经是Git仓库
        if (Test-Path ".git") {
            Write-Host "⚠️ 当前目录已经是Git仓库" -ForegroundColor Yellow
            $reinit = Read-Host "是否重新初始化? (y/N)"
            if ($reinit -ne "y" -and $reinit -ne "Y") {
                Write-Host "❌ 操作已取消" -ForegroundColor Red
                exit
            }
            Remove-Item ".git" -Recurse -Force
        }

        # 初始化Git仓库
        git init
        Write-Host "✅ Git仓库已初始化" -ForegroundColor Green

        # 创建.gitignore文件
        $gitignoreContent = @"
# Node.js
node_modules/
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# 环境配置
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# 日志文件
logs/
*.log

# 数据库文件
*.db
*.sqlite
*.sqlite3

# 临时文件
temp_*
tmp/

# 备份文件
backups/
*.backup
*.bak

# SSH密钥
*.pem
*.key

# 系统文件
.DS_Store
Thumbs.db
desktop.ini

# IDE文件
.vscode/
.idea/
*.swp
*.swo

# 测试文件
test-*.js
check-*.js
fix-*.js

# 部署脚本
deploy-*.ps1
deploy-*.cmd

# 压缩文件
*.zip
*.tar.gz
*.rar

# 上传文件
public/uploads/*
!public/uploads/.gitkeep
"@

        $gitignoreContent | Out-File -FilePath ".gitignore" -Encoding UTF8
        Write-Host "✅ .gitignore文件已创建" -ForegroundColor Green

        # 创建README.md
        $readmeContent = @"
# 富米内部系统

## 项目简介
富米内部系统是一个基于Node.js的客房服务管理系统，包含反馈管理、房间管理、二维码生成等功能。

## 版本信息
- 当前版本: $TagName
- 最后更新: $(Get-Date -Format "yyyy-MM-dd")

## 功能特性
- ✅ 客房反馈管理
- ✅ 房间信息管理  
- ✅ 二维码生成与管理
- ✅ 微信公众号集成
- ✅ 用户权限管理

## 技术栈
- **后端**: Node.js + Express
- **数据库**: SQLite
- **前端**: Bootstrap + jQuery
- **模板引擎**: EJS
- **进程管理**: PM2

## 快速开始

### 本地开发
\`\`\`bash
# 安装依赖
npm install

# 启动开发服务器
npm start

# 访问应用
http://localhost:8001
\`\`\`

### 生产部署
\`\`\`bash
# 使用PM2启动
pm2 start ecosystem.config.js --env production

# 或使用一键部署脚本
.\一键部署修复版.ps1
\`\`\`

## 配置说明

### 环境变量
复制 \`.env.example\` 为 \`.env\` 并配置相应参数：

\`\`\`env
NODE_ENV=production
PORT=3000
SESSION_SECRET=your-session-secret
BASE_URL=http://your-domain.com
DB_TYPE=sqlite
\`\`\`

### 微信公众号配置
\`\`\`env
WECHAT_APP_ID=your-app-id
WECHAT_APP_SECRET=your-app-secret
WECHAT_TOKEN=your-token
\`\`\`

## 部署指南
详细部署说明请参考：
- [阿里云部署修复版.md](阿里云部署修复版.md)
- [版本保存和回滚指南.md](版本保存和回滚指南.md)

## 版本历史
- v1.2.0-fixed: 完整修复版本，解决所有已知问题
- v1.1.0: 基础功能版本
- v1.0.0: 初始版本

## 支持联系
如有问题请联系技术支持团队。
"@

        $readmeContent | Out-File -FilePath "README.md" -Encoding UTF8
        Write-Host "✅ README.md文件已创建" -ForegroundColor Green

        # 添加所有文件
        git add .
        Write-Host "✅ 文件已添加到暂存区" -ForegroundColor Green

        # 提交初始版本
        git commit -m "Initial commit - $CommitMessage"
        Write-Host "✅ 初始提交已完成" -ForegroundColor Green

        Write-Host ""
        Write-Host "🎉 Git仓库初始化完成！" -ForegroundColor Green
    }

    "tag" {
        Write-Host "🏷️ 创建版本标签..." -ForegroundColor Blue
        
        # 检查是否是Git仓库
        if (-not (Test-Path ".git")) {
            Write-Host "❌ 当前目录不是Git仓库，请先运行初始化" -ForegroundColor Red
            exit 1
        }

        # 检查是否有未提交的更改
        $status = git status --porcelain
        if ($status) {
            Write-Host "⚠️ 发现未提交的更改:" -ForegroundColor Yellow
            git status --short
            
            $commit = Read-Host "是否提交这些更改? (y/N)"
            if ($commit -eq "y" -or $commit -eq "Y") {
                git add .
                git commit -m $CommitMessage
                Write-Host "✅ 更改已提交" -ForegroundColor Green
            } else {
                Write-Host "❌ 请先提交或撤销更改" -ForegroundColor Red
                exit 1
            }
        }

        # 检查标签是否已存在
        $existingTag = git tag -l $TagName
        if ($existingTag) {
            Write-Host "⚠️ 标签 $TagName 已存在" -ForegroundColor Yellow
            $overwrite = Read-Host "是否覆盖现有标签? (y/N)"
            if ($overwrite -eq "y" -or $overwrite -eq "Y") {
                git tag -d $TagName
                Write-Host "✅ 现有标签已删除" -ForegroundColor Green
            } else {
                Write-Host "❌ 操作已取消" -ForegroundColor Red
                exit
            }
        }

        # 创建带注释的标签
        git tag -a $TagName -m $CommitMessage
        Write-Host "✅ 标签 $TagName 已创建" -ForegroundColor Green

        # 显示标签信息
        Write-Host ""
        Write-Host "📋 标签信息:" -ForegroundColor Cyan
        git show $TagName --no-patch --format="  提交者: %an%n  提交时间: %ad%n  提交信息: %s"
    }

    "branch" {
        Write-Host "🌿 创建稳定分支..." -ForegroundColor Blue
        
        # 检查是否是Git仓库
        if (-not (Test-Path ".git")) {
            Write-Host "❌ 当前目录不是Git仓库，请先运行初始化" -ForegroundColor Red
            exit 1
        }

        # 检查分支是否已存在
        $existingBranch = git branch --list $BranchName
        if ($existingBranch) {
            Write-Host "⚠️ 分支 $BranchName 已存在" -ForegroundColor Yellow
            $switch = Read-Host "是否切换到该分支? (y/N)"
            if ($switch -eq "y" -or $switch -eq "Y") {
                git checkout $BranchName
                Write-Host "✅ 已切换到分支 $BranchName" -ForegroundColor Green
            }
        } else {
            # 创建并切换到新分支
            git checkout -b $BranchName
            Write-Host "✅ 分支 $BranchName 已创建并切换" -ForegroundColor Green
        }

        # 显示当前分支
        Write-Host ""
        Write-Host "📋 当前分支:" -ForegroundColor Cyan
        git branch --show-current
    }

    "status" {
        Write-Host "📊 Git仓库状态..." -ForegroundColor Blue
        
        # 检查是否是Git仓库
        if (-not (Test-Path ".git")) {
            Write-Host "❌ 当前目录不是Git仓库" -ForegroundColor Red
            exit 1
        }

        Write-Host ""
        Write-Host "📋 仓库信息:" -ForegroundColor Cyan
        
        # 当前分支
        $currentBranch = git branch --show-current
        Write-Host "  当前分支: $currentBranch" -ForegroundColor Gray
        
        # 最后提交
        $lastCommit = git log -1 --format="%h - %s (%cr)"
        Write-Host "  最后提交: $lastCommit" -ForegroundColor Gray
        
        # 标签列表
        $tags = git tag -l
        if ($tags) {
            Write-Host "  版本标签: $($tags -join ', ')" -ForegroundColor Gray
        } else {
            Write-Host "  版本标签: 无" -ForegroundColor Gray
        }

        Write-Host ""
        Write-Host "📋 工作区状态:" -ForegroundColor Cyan
        git status --short

        Write-Host ""
        Write-Host "📋 分支列表:" -ForegroundColor Cyan
        git branch -a

        Write-Host ""
        Write-Host "📋 最近提交:" -ForegroundColor Cyan
        git log --oneline -5
    }

    default {
        Write-Host "❌ 未知操作: $Action" -ForegroundColor Red
        Write-Host ""
        Write-Host "📋 可用操作:" -ForegroundColor Yellow
        Write-Host "  init   - 初始化Git仓库"
        Write-Host "  tag    - 创建版本标签"
        Write-Host "  branch - 创建稳定分支"
        Write-Host "  status - 查看仓库状态"
        Write-Host ""
        Write-Host "📋 使用示例:" -ForegroundColor Gray
        Write-Host "  .\Git版本管理.ps1 -Action init"
        Write-Host "  .\Git版本管理.ps1 -Action tag -TagName v1.2.0-fixed"
        Write-Host "  .\Git版本管理.ps1 -Action branch -BranchName stable-v1.2.0"
        Write-Host "  .\Git版本管理.ps1 -Action status"
        exit 1
    }
}

Write-Host ""
Write-Host "🎯 操作完成！" -ForegroundColor Green
