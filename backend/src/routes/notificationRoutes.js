const express = require('express');
const ctrl = require('../controllers/notificationController');
const { authenticate, authorize } = require('../middleware/auth'); //log in check

const router = express.Router();

router.use(authenticate); //every route needs a logged in user

router.get('/', ctrl.getMine);
router.get('/unread-count', ctrl.unreadCount);
router.patch('/read-all', ctrl.markAllRead);
router.patch('/:id/read', ctrl.markRead);

module.exports = router;
