const path = require('path');
const sqlite3 = require('sqlite3').verbose();

/**
 * 数据库迁移脚本：为companies表添加legal_person字段
 * 版本：v2.1.2
 * 日期：2025-01-09
 */

async function migrateLegalPersonField() {
  console.log('🔄 开始数据库迁移：添加法人字段...');

  const dbPath = path.join(__dirname, '../data/fumi.db');

  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('❌ 数据库连接失败:', err);
        reject(err);
        return;
      }
      console.log('✅ 数据库连接成功');
    });

    db.serialize(() => {
      // 1. 检查legal_person字段是否已存在
      db.all("PRAGMA table_info(companies)", (err, columns) => {
        if (err) {
          console.error('❌ 检查表结构失败:', err);
          reject(err);
          return;
        }
        
        const hasLegalPersonField = columns.some(col => col.name === 'legal_person');
        
        if (hasLegalPersonField) {
          console.log('✅ legal_person字段已存在，跳过迁移');
          resolve();
          return;
        }
        
        console.log('📊 当前companies表结构:');
        columns.forEach(col => {
          console.log(`  - ${col.name}: ${col.type} ${col.notnull ? 'NOT NULL' : ''}`);
        });
        
        // 2. 添加legal_person字段
        console.log('➕ 添加legal_person字段...');
        db.run("ALTER TABLE companies ADD COLUMN legal_person TEXT", (err) => {
          if (err) {
            console.error('❌ 添加legal_person字段失败:', err);
            reject(err);
            return;
          }
          
          console.log('✅ legal_person字段添加成功');
          
          // 3. 创建法人字段索引
          console.log('📇 创建法人字段索引...');
          db.run("CREATE INDEX IF NOT EXISTS idx_companies_legal_person ON companies(legal_person)", (err) => {
            if (err) {
              console.error('❌ 创建索引失败:', err);
              reject(err);
              return;
            }
            
            console.log('✅ 法人字段索引创建成功');
            
            // 4. 查看当前数据
            console.log('📋 检查现有公司数据...');
            db.all("SELECT id, name, legal_person FROM companies", (err, companies) => {
              if (err) {
                console.error('❌ 查询公司数据失败:', err);
                reject(err);
                return;
              }
              
              console.log(`📊 当前有 ${companies.length} 家公司:`);
              companies.forEach(company => {
                console.log(`  - ID: ${company.id}, 名称: ${company.name}, 法人: ${company.legal_person || '(未设置)'}`);
              });
              
              // 5. 为示例数据添加法人信息
              console.log('👤 为示例公司添加法人信息...');
              const legalPersonUpdates = [
                { id: 1, legal_person: '张伟' },
                { id: 2, legal_person: '李明' },
                { id: 3, legal_person: '王强' }
              ];
              
              let updateCount = 0;
              const totalUpdates = legalPersonUpdates.length;
              
              if (totalUpdates === 0) {
                console.log('✅ 数据库迁移完成！');
                resolve();
                return;
              }
              
              legalPersonUpdates.forEach(update => {
                db.run(
                  "UPDATE companies SET legal_person = ? WHERE id = ? AND legal_person IS NULL",
                  [update.legal_person, update.id],
                  function(err) {
                    if (err) {
                      console.error(`❌ 更新公司 ${update.id} 法人信息失败:`, err);
                    } else if (this.changes > 0) {
                      console.log(`✅ 公司 ${update.id} 法人信息更新为: ${update.legal_person}`);
                    }
                    
                    updateCount++;
                    if (updateCount === totalUpdates) {
                      // 6. 验证迁移结果
                      console.log('🔍 验证迁移结果...');
                      db.all("SELECT id, name, legal_person FROM companies", (err, finalCompanies) => {
                        if (err) {
                          console.error('❌ 验证失败:', err);
                          reject(err);
                          return;
                        }
                        
                        console.log('📊 迁移后的公司数据:');
                        finalCompanies.forEach(company => {
                          console.log(`  - ID: ${company.id}, 名称: ${company.name}, 法人: ${company.legal_person || '(未设置)'}`);
                        });
                        
                        console.log('🎉 数据库迁移完成！');
                        console.log('');
                        console.log('📝 迁移总结:');
                        console.log('  ✅ 添加了legal_person字段');
                        console.log('  ✅ 创建了法人字段索引');
                        console.log('  ✅ 更新了示例数据的法人信息');
                        console.log('');
                        console.log('🔄 下一步: 更新模型和控制器以支持法人字段');

                        db.close((err) => {
                          if (err) {
                            console.error('❌ 关闭数据库连接失败:', err);
                          }
                          resolve();
                        });
                      });
                    }
                  }
                );
              });
            });
          });
        });
      });
    });
  });
}

// 如果直接运行此脚本
if (require.main === module) {
  migrateLegalPersonField()
    .then(() => {
      console.log('✅ 迁移脚本执行完成');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ 迁移脚本执行失败:', error);
      process.exit(1);
    });
}

module.exports = migrateLegalPersonField;
