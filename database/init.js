const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const path = require('path');
const fs = require('fs');

console.log('🗄️ 开始初始化数据库...');

// 确保data目录存在
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
    console.log('✅ 创建data目录');
}

const dbPath = path.join(dataDir, 'fumi_service.db');
const db = new sqlite3.Database(dbPath);

console.log('📊 创建数据库表...');

// 创建表结构
const createTables = () => {
    return new Promise((resolve, reject) => {
        const tables = [
            // 用户表
            `CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username VARCHAR(50) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                email VARCHAR(100),
                role VARCHAR(20) DEFAULT 'staff',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`,
            
            // 门店表
            `CREATE TABLE IF NOT EXISTS stores (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name VARCHAR(100) NOT NULL,
                address TEXT,
                phone VARCHAR(20),
                manager VARCHAR(50),
                status VARCHAR(20) DEFAULT 'active',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`,
            
            // 房间表
            `CREATE TABLE IF NOT EXISTS rooms (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                store_id INTEGER,
                room_number VARCHAR(20) NOT NULL,
                room_type VARCHAR(50),
                status VARCHAR(20) DEFAULT 'available',
                price DECIMAL(10,2),
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (store_id) REFERENCES stores(id)
            )`,
            
            // 反馈表
            `CREATE TABLE IF NOT EXISTS feedback (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                store_id INTEGER,
                room_id INTEGER,
                customer_name VARCHAR(100),
                contact VARCHAR(100),
                content TEXT NOT NULL,
                status VARCHAR(20) DEFAULT 'received',
                priority VARCHAR(20) DEFAULT 'normal',
                response TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (store_id) REFERENCES stores(id),
                FOREIGN KEY (room_id) REFERENCES rooms(id)
            )`,
            
            // 反馈更新表
            `CREATE TABLE IF NOT EXISTS feedback_updates (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                feedback_id INTEGER,
                status VARCHAR(20),
                comment TEXT,
                updated_by INTEGER,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (feedback_id) REFERENCES feedback(id),
                FOREIGN KEY (updated_by) REFERENCES users(id)
            )`,
            
            // 公司表
            `CREATE TABLE IF NOT EXISTS companies (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name VARCHAR(100) NOT NULL,
                code VARCHAR(20) UNIQUE,
                address TEXT,
                contact_person VARCHAR(50),
                phone VARCHAR(20),
                email VARCHAR(100),
                status VARCHAR(20) DEFAULT 'active',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`,
            
            // 股东表
            `CREATE TABLE IF NOT EXISTS shareholders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                company_id INTEGER,
                name VARCHAR(100) NOT NULL,
                share_percentage DECIMAL(5,2),
                investment_amount DECIMAL(15,2),
                join_date DATE,
                status VARCHAR(20) DEFAULT 'active',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (company_id) REFERENCES companies(id)
            )`,
            
            // 交易表
            `CREATE TABLE IF NOT EXISTS transactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                company_id INTEGER,
                type VARCHAR(50),
                amount DECIMAL(15,2),
                description TEXT,
                transaction_date DATE,
                status VARCHAR(20) DEFAULT 'completed',
                created_by INTEGER,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (company_id) REFERENCES companies(id),
                FOREIGN KEY (created_by) REFERENCES users(id)
            )`
        ];
        
        let completed = 0;
        tables.forEach((sql, index) => {
            db.run(sql, (err) => {
                if (err) {
                    console.error(`❌ 创建表失败 ${index + 1}:`, err.message);
                    reject(err);
                } else {
                    completed++;
                    if (completed === tables.length) {
                        console.log('✅ 所有数据库表创建完成');
                        resolve();
                    }
                }
            });
        });
    });
};

// 插入初始数据
const insertInitialData = () => {
    return new Promise((resolve, reject) => {
        console.log('📝 插入初始数据...');
        
        // 创建管理员用户
        bcrypt.hash('admin123', 10, (err, hash) => {
            if (err) {
                reject(err);
                return;
            }
            
            const initialData = [
                // 用户数据
                {
                    sql: `INSERT OR IGNORE INTO users (id, username, password, email, role) VALUES (?, ?, ?, ?, ?)`,
                    params: [1, 'admin', hash, 'admin@fumi.com', 'admin']
                },
                {
                    sql: `INSERT OR IGNORE INTO users (id, username, password, email, role) VALUES (?, ?, ?, ?, ?)`,
                    params: [2, 'manager', hash, 'manager@fumi.com', 'manager']
                },
                
                // 门店数据
                {
                    sql: `INSERT OR IGNORE INTO stores (id, name, address, phone, manager, status) VALUES (?, ?, ?, ?, ?, ?)`,
                    params: [1, '富米总店', '北京市朝阳区商业街123号', '010-12345678', '张经理', 'active']
                },
                {
                    sql: `INSERT OR IGNORE INTO stores (id, name, address, phone, manager, status) VALUES (?, ?, ?, ?, ?, ?)`,
                    params: [2, '富米分店', '北京市海淀区科技园456号', '010-87654321', '李经理', 'active']
                },
                
                // 房间数据
                {
                    sql: `INSERT OR IGNORE INTO rooms (id, store_id, room_number, room_type, status, price) VALUES (?, ?, ?, ?, ?, ?)`,
                    params: [1, 1, '101', 'standard', 'available', 200.00]
                },
                {
                    sql: `INSERT OR IGNORE INTO rooms (id, store_id, room_number, room_type, status, price) VALUES (?, ?, ?, ?, ?, ?)`,
                    params: [2, 1, '102', 'deluxe', 'occupied', 300.00]
                },
                {
                    sql: `INSERT OR IGNORE INTO rooms (id, store_id, room_number, room_type, status, price) VALUES (?, ?, ?, ?, ?, ?)`,
                    params: [3, 1, '103', 'suite', 'maintenance', 500.00]
                },
                {
                    sql: `INSERT OR IGNORE INTO rooms (id, store_id, room_number, room_type, status, price) VALUES (?, ?, ?, ?, ?, ?)`,
                    params: [4, 2, '201', 'standard', 'available', 180.00]
                },
                {
                    sql: `INSERT OR IGNORE INTO rooms (id, store_id, room_number, room_type, status, price) VALUES (?, ?, ?, ?, ?, ?)`,
                    params: [5, 2, '202', 'deluxe', 'available', 280.00]
                },
                
                // 反馈数据
                {
                    sql: `INSERT OR IGNORE INTO feedback (id, store_id, room_id, customer_name, contact, content, status, priority) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                    params: [1, 1, 1, '张三', '13800138000', '房间很干净，服务很好！', 'completed', 'normal']
                },
                {
                    sql: `INSERT OR IGNORE INTO feedback (id, store_id, room_id, customer_name, contact, content, status, priority) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                    params: [2, 1, 2, '李四', '13900139000', '空调有点响，希望能修一下', 'processing', 'high']
                },
                {
                    sql: `INSERT OR IGNORE INTO feedback (id, store_id, room_id, customer_name, contact, content, status, priority) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                    params: [3, 2, 4, '王五', '13700137000', '前台服务态度很好', 'received', 'normal']
                },
                
                // 公司数据
                {
                    sql: `INSERT OR IGNORE INTO companies (id, name, code, address, contact_person, phone, email) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                    params: [1, '富米科技有限公司', 'FUMI001', '北京市朝阳区', '刘总', '010-11111111', 'liu@fumi.com']
                }
            ];
            
            let completed = 0;
            initialData.forEach((item, index) => {
                db.run(item.sql, item.params, function(err) {
                    if (err && !err.message.includes('UNIQUE constraint failed')) {
                        console.error(`❌ 插入数据失败 ${index + 1}:`, err.message);
                    }
                    completed++;
                    if (completed === initialData.length) {
                        console.log('✅ 初始数据插入完成');
                        resolve();
                    }
                });
            });
        });
    });
};

// 主函数
async function initializeDatabase() {
    try {
        await createTables();
        await insertInitialData();
        
        console.log('\n📊 数据库初始化完成！');
        console.log('─'.repeat(40));
        console.log('🔑 默认登录账户:');
        console.log('用户名: admin');
        console.log('密码: admin123');
        console.log('─'.repeat(40));
        
        // 验证数据
        db.all("SELECT COUNT(*) as count FROM users", (err, result) => {
            if (!err) {
                console.log(`👥 用户数量: ${result[0].count}`);
            }
        });
        
        db.all("SELECT COUNT(*) as count FROM stores", (err, result) => {
            if (!err) {
                console.log(`🏪 门店数量: ${result[0].count}`);
            }
        });
        
        db.all("SELECT COUNT(*) as count FROM rooms", (err, result) => {
            if (!err) {
                console.log(`🏠 房间数量: ${result[0].count}`);
            }
        });
        
        db.all("SELECT COUNT(*) as count FROM feedback", (err, result) => {
            if (!err) {
                console.log(`💬 反馈数量: ${result[0].count}`);
                db.close(() => {
                    console.log('✅ 数据库连接已关闭');
                });
            }
        });
        
    } catch (error) {
        console.error('❌ 数据库初始化失败:', error);
        db.close();
        process.exit(1);
    }
}

// 如果直接运行此文件
if (require.main === module) {
    initializeDatabase();
}

module.exports = { initializeDatabase }; 