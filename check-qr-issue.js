const sqlite3 = require('sqlite3').verbose();
const path = require('path');

async function checkQRIssue() {
    return new Promise((resolve, reject) => {
        // 使用服务器上的数据库路径
        const dbPath = '/root/feedback_new_complete/data/fumi.db';
        const db = new sqlite3.Database(dbPath);

        console.log('=== 检查房间111的二维码问题 ===\n');

        // 1. 检查房间111是否存在
        db.get("SELECT * FROM rooms WHERE room_number = '111'", (err, room) => {
            if (err) {
                console.error('查询房间失败:', err);
                db.close();
                reject(err);
                return;
            }

            if (!room) {
                console.log('❌ 房间111不存在');
                db.close();
                resolve();
                return;
            }

            console.log('✅ 房间111存在:');
            console.log(`   - ID: ${room.id}`);
            console.log(`   - 房间号: ${room.room_number}`);
            console.log(`   - 门店ID: ${room.store_id}`);
            console.log();

            // 2. 检查房间111的二维码记录
            db.all("SELECT * FROM qr_codes WHERE room_id = ?", [room.id], (err, qrCodes) => {
                if (err) {
                    console.error('查询二维码失败:', err);
                    db.close();
                    reject(err);
                    return;
                }

                console.log(`📱 房间111的二维码记录 (${qrCodes.length}条):`);
                if (qrCodes.length === 0) {
                    console.log('❌ 没有找到二维码记录');
                    console.log('\n🔧 需要为房间111生成二维码');
                } else {
                    qrCodes.forEach((qr, index) => {
                        console.log(`   ${index + 1}. QR码: ${qr.qr_code}`);
                        console.log(`      状态: ${qr.status}`);
                        console.log(`      创建时间: ${qr.created_at}`);
                        console.log(`      过期时间: ${qr.expires_at}`);
                        console.log();
                    });
                }

                // 3. 检查最近的反馈记录
                db.all("SELECT * FROM feedback WHERE room_id = ? ORDER BY created_at DESC LIMIT 5", [room.id], (err, feedbacks) => {
                    if (err) {
                        console.error('查询反馈失败:', err);
                        db.close();
                        reject(err);
                        return;
                    }

                    console.log(`📝 房间111的最近反馈记录 (${feedbacks.length}条):`);
                    if (feedbacks.length === 0) {
                        console.log('   暂无反馈记录');
                    } else {
                        feedbacks.forEach((feedback, index) => {
                            console.log(`   ${index + 1}. ID: ${feedback.id}`);
                            console.log(`      内容: ${feedback.content.substring(0, 50)}...`);
                            console.log(`      状态: ${feedback.status}`);
                            console.log(`      时间: ${feedback.created_at}`);
                            console.log();
                        });
                    }

                    db.close();
                    resolve();
                });
            });
        });
    });
}

// 如果是直接运行此脚本
if (require.main === module) {
    checkQRIssue().catch(console.error);
}

module.exports = { checkQRIssue }; 