#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
富米内部系统 - 用户交互脚本
用于交互式人物循环和用户反馈收集
"""

import sys
import os

def get_user_input():
    """获取用户输入并处理退出条件"""
    print("\n" + "="*60)
    print("🎯 用户反馈交互界面")
    print("="*60)
    print("请告诉我您想做什么：")
    print()
    print("💡 建议操作:")
    print("  1. 测试反馈提交功能")
    print("  2. 配置微信公众号")
    print("  3. 查看系统状态")
    print("  4. 修复某个问题")
    print("  5. 添加新功能")
    print()
    print("💭 直接描述您的需求，我会帮您实现...")
    print("⚠️  输入 'stop' 退出程序")
    print("-"*60)
    
    try:
        user_input = input("👤 您的需求: ").strip()
        
        # 检查退出条件
        if user_input.lower() == 'stop':
            print("\n✋ 程序已停止，感谢使用！")
            return 'STOP'
        
        if not user_input:
            print("\n⚠️ 输入不能为空，请重新输入...")
            return get_user_input()
        
        return user_input
        
    except KeyboardInterrupt:
        print("\n\n✋ 收到中断信号，程序退出...")
        return 'STOP'
    except EOFError:
        print("\n\n✋ 输入结束，程序退出...")
        return 'STOP'

def save_user_input(user_input):
    """保存用户输入到文件"""
    try:
        with open('user_feedback.txt', 'w', encoding='utf-8') as f:
            f.write(user_input)
        print(f"\n✅ 用户输入已保存: {user_input}")
    except Exception as e:
        print(f"\n❌ 保存用户输入失败: {e}")

def main():
    """主函数"""
    print("🚀 启动用户输入界面...")
    
    # 检查是否在正确的工作目录
    if not os.path.exists('app.js'):
        print("⚠️ 警告: 未在正确的项目目录中运行")
        print("   请确保在包含app.js的项目根目录运行此脚本")
    
    while True:
        user_input = get_user_input()
        
        if user_input == 'STOP':
            sys.exit(0)
        
        save_user_input(user_input)
        
        print("\n🔄 准备处理您的请求...")
        print("   请等待AI助手响应...")
        
        # 这里会返回到AI助手进行处理
        break

if __name__ == "__main__":
    main() 