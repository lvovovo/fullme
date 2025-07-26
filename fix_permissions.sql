
-- 微信权限修复SQL
DELETE FROM wechat_permissions WHERE openid LIKE '%opN8Q5_BzQt-7Muy-jtsUjpd-JSc%';

INSERT INTO wechat_permissions (openid, store_id, real_name, phone, reason, status, applied_at) VALUES 
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store1', 1, '罗威-珠海鹏瑞店', '13800138000', '超级管理员权限', 'approved', datetime('now')),
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store3', 3, '罗威-珠海商都店', '13800138000', '超级管理员权限', 'approved', datetime('now')),
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store4', 4, '罗威-珠海海印店', '13800138000', '超级管理员权限', 'approved', datetime('now')),
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store13', 13, '罗威-肇庆星湖店', '13800138000', '超级管理员权限', 'approved', datetime('now')),
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store19', 19, '罗威-富米酒店总店', '13800138000', '超级管理员权限', 'approved', datetime('now')),
('opN8Q5_BzQt-7Muy-jtsUjpd-JSc_store20', 20, '罗威-富米酒店分店', '13800138000', '超级管理员权限', 'approved', datetime('now'));

UPDATE wechat_permissions SET store_id = 3 WHERE openid = 'opN8Q5wPFuAQeuqaPfykeMxhiGCo';

-- 验证权限配置
SELECT openid, store_id, real_name, status FROM wechat_permissions WHERE status = 'approved';
