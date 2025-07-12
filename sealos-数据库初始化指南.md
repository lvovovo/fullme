# 🗄️ 数据库初始化指南

## 数据库信息确认

**您的数据库连接信息：**
- **内网地址**：`fumi-mysql.ns-hf6m04l7.svc`
- **外网地址**：`dbconn.sealoshzh.site`
- **端口**：3306
- **数据库名**：需要创建 `fumi_system`
- **用户名**：root  
- **密码**：FuMi2024MySQL8Password

## 第一步：连接数据库

1. 在Sealos控制台中，找到您的数据库 `fumi-mysql`
2. 点击 **"详情"** 按钮
3. 点击 **"一键连接"** 打开数据库管理界面

## 第二步：创建数据库

在数据库管理界面的SQL执行器中，先执行：

```sql
-- 创建数据库
CREATE DATABASE IF NOT EXISTS fumi_system 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

-- 使用数据库
USE fumi_system;

-- 验证数据库创建
SHOW DATABASES;
```

## 第三步：初始化数据库结构

复制以下完整的初始化SQL到SQL执行器中：

```sql
-- 富米内部系统 MySQL 初始化脚本
-- 创建日期: 2024-12-19

-- 设置字符编码
SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;

-- 删除已存在的表（按依赖关系倒序）
DROP TABLE IF EXISTS `transactions`;
DROP TABLE IF EXISTS `shareholders`;
DROP TABLE IF EXISTS `companies`;
DROP TABLE IF EXISTS `feedback`;
DROP TABLE IF EXISTS `rooms`;
DROP TABLE IF EXISTS `stores`;
DROP TABLE IF EXISTS `users`;

-- 创建用户表
CREATE TABLE `users` (
    `id` int NOT NULL AUTO_INCREMENT,
    `username` varchar(50) NOT NULL UNIQUE,
    `password` varchar(255) NOT NULL,
    `role` enum('admin', 'manager', 'staff') NOT NULL DEFAULT 'staff',
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 创建门店表
CREATE TABLE `stores` (
    `id` int NOT NULL AUTO_INCREMENT,
    `name` varchar(100) NOT NULL,
    `address` text,
    `phone` varchar(20),
    `manager` varchar(50),
    `status` enum('active', 'inactive') NOT NULL DEFAULT 'active',
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 创建房间表
CREATE TABLE `rooms` (
    `id` int NOT NULL AUTO_INCREMENT,
    `store_id` int NOT NULL,
    `room_number` varchar(20) NOT NULL,
    `qr_code_url` varchar(255),
    `status` enum('available', 'occupied', 'maintenance', 'out_of_order') NOT NULL DEFAULT 'available',
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_store_id` (`store_id`),
    KEY `idx_room_number` (`room_number`),
    UNIQUE KEY `unique_store_room` (`store_id`, `room_number`),
    CONSTRAINT `fk_rooms_store` FOREIGN KEY (`store_id`) REFERENCES `stores` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 创建反馈表
CREATE TABLE `feedback` (
    `id` int NOT NULL AUTO_INCREMENT,
    `room_id` int NOT NULL,
    `guest_name` varchar(100),
    `guest_phone` varchar(20),
    `content` text NOT NULL,
    `images` json,
    `status` enum('received', 'processing', 'completed') NOT NULL DEFAULT 'received',
    `staff_response` text,
    `processed_by` int,
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_room_id` (`room_id`),
    KEY `idx_status` (`status`),
    KEY `idx_processed_by` (`processed_by`),
    CONSTRAINT `fk_feedback_room` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_feedback_user` FOREIGN KEY (`processed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 创建公司表
CREATE TABLE `companies` (
    `id` int NOT NULL AUTO_INCREMENT,
    `name` varchar(100) NOT NULL,
    `registered_capital` decimal(15,2) NOT NULL DEFAULT '0.00',
    `balance` decimal(15,2) NOT NULL DEFAULT '0.00',
    `registration_number` varchar(50),
    `address` text,
    `legal_representative` varchar(50),
    `established_date` date,
    `status` enum('active', 'inactive', 'dissolved') NOT NULL DEFAULT 'active',
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_name` (`name`),
    KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 创建股东表
CREATE TABLE `shareholders` (
    `id` int NOT NULL AUTO_INCREMENT,
    `company_id` int NOT NULL,
    `name` varchar(100) NOT NULL,
    `id_number` varchar(50),
    `phone` varchar(20),
    `email` varchar(100),
    `shareholding_percentage` decimal(5,2) NOT NULL DEFAULT '0.00',
    `capital_contribution` decimal(15,2) NOT NULL DEFAULT '0.00',
    `paid_in_capital` decimal(15,2) NOT NULL DEFAULT '0.00',
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_company_id` (`company_id`),
    KEY `idx_name` (`name`),
    CONSTRAINT `fk_shareholders_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 创建交易表
CREATE TABLE `transactions` (
    `id` int NOT NULL AUTO_INCREMENT,
    `transaction_type` enum('capital', 'intercompany', 'payable') NOT NULL,
    `from_id` int,
    `to_id` int,
    `shareholder_id` int,
    `amount` decimal(15,2) NOT NULL,
    `description` text,
    `transaction_date` date NOT NULL,
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_transaction_type` (`transaction_type`),
    KEY `idx_from_id` (`from_id`),
    KEY `idx_to_id` (`to_id`),
    KEY `idx_shareholder_id` (`shareholder_id`),
    KEY `idx_transaction_date` (`transaction_date`),
    CONSTRAINT `fk_transactions_from` FOREIGN KEY (`from_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_transactions_to` FOREIGN KEY (`to_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_transactions_shareholder` FOREIGN KEY (`shareholder_id`) REFERENCES `shareholders` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 插入默认管理员用户
INSERT INTO `users` (`username`, `password`, `role`) 
VALUES ('admin', '$2a$10$rOZcSVnCHaYf5wDRQWJOV.3DZOVFbXVGRfn8.Vq3Kx4g6zJzPqKGy', 'admin');

-- 插入示例门店数据
INSERT INTO `stores` (`name`, `address`, `phone`, `manager`) VALUES
('富米大酒店', '上海市浦东新区世纪大道100号', '021-88888888', '张经理'),
('富米商务酒店', '北京市朝阳区建国门外大街1号', '010-66666666', '李经理');

-- 插入示例房间数据
INSERT INTO `rooms` (`store_id`, `room_number`, `status`) VALUES
-- 富米大酒店房间
(1, '101', 'available'),
(1, '102', 'available'),
(1, '103', 'occupied'),
(1, '201', 'available'),
(1, '202', 'maintenance'),
(1, '203', 'available'),
(1, '301', 'available'),
(1, '302', 'available'),
(1, '303', 'available'),
-- 富米商务酒店房间
(2, 'A101', 'available'),
(2, 'A102', 'occupied'),
(2, 'A103', 'available'),
(2, 'B201', 'available'),
(2, 'B202', 'available'),
(2, 'B203', 'maintenance');

-- 插入示例公司数据
INSERT INTO `companies` (`name`, `registered_capital`, `balance`, `registration_number`, `legal_representative`) VALUES
('富米科技有限公司', 1000000.00, 500000.00, '91310000123456789X', '王总'),
('云帆信息技术有限公司', 500000.00, 200000.00, '91110000987654321Y', '刘总'),
('智慧酒店管理有限公司', 2000000.00, 800000.00, '91440000456789123Z', '陈总');

-- 插入示例股东数据
INSERT INTO `shareholders` (`company_id`, `name`, `shareholding_percentage`, `capital_contribution`, `paid_in_capital`) VALUES
-- 富米科技股东
(1, '王总', 60.00, 600000.00, 300000.00),
(1, '张合伙人', 40.00, 400000.00, 200000.00),
-- 云帆信息股东
(2, '刘总', 80.00, 400000.00, 160000.00),
(2, '李合伙人', 20.00, 100000.00, 40000.00),
-- 智慧酒店股东
(3, '陈总', 70.00, 1400000.00, 560000.00),
(3, '周合伙人', 30.00, 600000.00, 240000.00);

-- 插入示例交易数据
INSERT INTO `transactions` (`transaction_type`, `from_id`, `to_id`, `shareholder_id`, `amount`, `description`, `transaction_date`) VALUES
-- 实缴金记录
('capital', NULL, 1, 1, 300000.00, '首次实缴', '2024-01-15'),
('capital', NULL, 1, 2, 200000.00, '首次实缴', '2024-01-15'),
('capital', NULL, 2, 3, 160000.00, '首次实缴', '2024-01-20'),
('capital', NULL, 2, 4, 40000.00, '首次实缴', '2024-01-20'),
-- 公司间往来
('intercompany', 1, 2, NULL, 50000.00, '技术服务费', '2024-02-01'),
('payable', 1, 3, NULL, 30000.00, '酒店管理费', '2024-02-15');

-- 插入示例反馈数据
INSERT INTO `feedback` (`room_id`, `guest_name`, `guest_phone`, `content`, `status`) VALUES
(1, '张先生', '138****1234', '房间空调温度控制不太灵敏，希望能调整一下。', 'received'),
(3, '李女士', '139****5678', '房间WiFi信号较弱，影响办公使用。', 'processing'),
(4, '王先生', '137****9012', '房间服务很好，但是电视遥控器有些按键失灵。', 'completed');

COMMIT;

-- 创建索引以优化查询性能
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_stores_status ON stores(status);
CREATE INDEX idx_rooms_status ON rooms(status);
CREATE INDEX idx_feedback_created_at ON feedback(created_at DESC);
CREATE INDEX idx_companies_created_at ON companies(created_at DESC);
CREATE INDEX idx_transactions_created_at ON transactions(created_at DESC);

-- 显示创建结果
SELECT 'MySQL数据库初始化完成' as status;
SELECT COUNT(*) as user_count FROM users;
SELECT COUNT(*) as store_count FROM stores;
SELECT COUNT(*) as room_count FROM rooms;
SELECT COUNT(*) as company_count FROM companies;
SELECT COUNT(*) as shareholder_count FROM shareholders;
SELECT COUNT(*) as transaction_count FROM transactions;
SELECT COUNT(*) as feedback_count FROM feedback;
```

## 第四步：验证初始化结果

执行完初始化SQL后，您应该看到类似以下的结果：

```
✅ MySQL数据库初始化完成
📊 统计信息：
- 用户数量: 1 (管理员账户: admin)
- 门店数量: 2 
- 房间数量: 15
- 公司数量: 3
- 股东数量: 6
- 交易数量: 6
- 反馈数量: 3
```

## 验证连接测试

执行以下查询验证数据是否正确插入：

```sql
-- 验证管理员用户
SELECT username, role FROM users WHERE username = 'admin';

-- 验证门店数据
SELECT id, name, manager FROM stores;

-- 验证房间数据  
SELECT COUNT(*) as total_rooms FROM rooms;

-- 验证公司数据
SELECT name, registered_capital FROM companies;
```

## 🎉 初始化完成

数据库初始化完成后，您将拥有：

- ✅ **管理员账户**: admin / 123456
- ✅ **示例门店**: 富米大酒店、富米商务酒店  
- ✅ **示例房间**: 15个房间数据
- ✅ **示例公司**: 3家公司完整数据
- ✅ **示例股东**: 6个股东数据
- ✅ **示例交易**: 实缴金和往来交易记录
- ✅ **示例反馈**: 3条客户反馈数据

**下一步**: 继续应用部署流程 