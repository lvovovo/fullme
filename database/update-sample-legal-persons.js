const path = require('path');
const sqlite3 = require('sqlite3').verbose();

/**
 * 为现有公司添加示例法人信息
 */

async function updateSampleLegalPersons() {
  console.log('👤 为现有公司添加示例法人信息...');
  
  const dbPath = path.join(__dirname, '../data/fumi.db');
  
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('❌ 数据库连接失败:', err);
        reject(err);
        return;
      }
    });
    
    // 示例法人名单
    const legalPersons = [
      '张伟', '李明', '王强', '刘芳', '陈杰',
      '杨丽', '赵敏', '孙涛', '周静', '吴勇',
      '郑华', '王丽', '李强', '张敏'
    ];
    
    db.serialize(() => {
      // 获取所有没有法人的公司
      db.all("SELECT id, name FROM companies WHERE legal_person IS NULL ORDER BY id", (err, companies) => {
        if (err) {
          console.error('❌ 查询公司失败:', err);
          reject(err);
          return;
        }
        
        console.log(`📊 找到 ${companies.length} 家需要设置法人的公司`);
        
        if (companies.length === 0) {
          console.log('✅ 所有公司都已设置法人');
          db.close();
          resolve();
          return;
        }
        
        let updateCount = 0;
        const totalUpdates = companies.length;
        
        companies.forEach((company, index) => {
          const legalPerson = legalPersons[index % legalPersons.length];
          
          db.run(
            "UPDATE companies SET legal_person = ? WHERE id = ?",
            [legalPerson, company.id],
            function(err) {
              if (err) {
                console.error(`❌ 更新公司 ${company.name} 法人失败:`, err);
              } else {
                console.log(`✅ 公司 "${company.name}" 法人设置为: ${legalPerson}`);
              }
              
              updateCount++;
              if (updateCount === totalUpdates) {
                // 验证更新结果
                db.all("SELECT id, name, legal_person FROM companies ORDER BY id", (err, finalCompanies) => {
                  if (err) {
                    console.error('❌ 验证失败:', err);
                    reject(err);
                    return;
                  }
                  
                  console.log('\n📊 更新后的公司法人信息:');
                  finalCompanies.forEach(company => {
                    console.log(`  - ${company.name}: ${company.legal_person || '(未设置)'}`);
                  });
                  
                  const withLegalPerson = finalCompanies.filter(c => c.legal_person).length;
                  console.log(`\n✅ 成功设置 ${withLegalPerson}/${finalCompanies.length} 家公司的法人信息`);
                  
                  db.close((err) => {
                    if (err) {
                      console.error('❌ 关闭数据库失败:', err);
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
}

// 如果直接运行此脚本
if (require.main === module) {
  updateSampleLegalPersons()
    .then(() => {
      console.log('✅ 法人信息更新完成');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ 法人信息更新失败:', error);
      process.exit(1);
    });
}

module.exports = updateSampleLegalPersons;
