// 生成房间二维码
router.get('/rooms/:id/qrcode', guestServiceController.generateRoomQR);

// 重新生成房间二维码
router.post('/rooms/:id/regenerate-qr', guestServiceController.regenerateRoomQR);

// 批量生成房间二维码
router.post('/rooms/batch-qrcode', guestServiceController.generateBatchQR); 