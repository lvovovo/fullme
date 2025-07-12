const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../controllers/authController');
const guestServiceController = require('../controllers/guestServiceController');

// 门店管理路由
router.get('/stores', isAuthenticated, guestServiceController.store.getAll);
router.get('/stores/create', isAuthenticated, guestServiceController.store.createForm);
router.post('/stores/create', isAuthenticated, guestServiceController.store.create);
router.get('/stores/:id', isAuthenticated, guestServiceController.store.getOne);
router.get('/stores/:id/edit', isAuthenticated, guestServiceController.store.editForm);
router.post('/stores/:id/edit', isAuthenticated, guestServiceController.store.update);
router.get('/stores/:id/delete', isAuthenticated, guestServiceController.store.delete);

// 房间管理路由
router.get('/rooms', isAuthenticated, guestServiceController.room.getAll);
router.get('/rooms/create', isAuthenticated, guestServiceController.room.createForm);
router.post('/rooms/create', isAuthenticated, guestServiceController.room.create);
router.get('/rooms/:id', isAuthenticated, guestServiceController.room.getOne);
router.get('/rooms/:id/edit', isAuthenticated, guestServiceController.room.editForm);
router.post('/rooms/:id/edit', isAuthenticated, guestServiceController.room.update);
router.get('/rooms/:id/delete', isAuthenticated, guestServiceController.room.delete);

// 反馈管理路由
router.get('/feedback', isAuthenticated, guestServiceController.feedback.getAll);
router.get('/feedback/:id', isAuthenticated, guestServiceController.feedback.getOne);
router.post('/feedback/:id/status', isAuthenticated, guestServiceController.feedback.updateStatus);
router.get('/feedback/:id/delete', isAuthenticated, guestServiceController.feedback.delete);

module.exports = router; 