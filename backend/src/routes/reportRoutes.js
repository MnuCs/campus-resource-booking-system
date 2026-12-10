const express = require('express');
const ctrl = require('../controllers/reportControllers');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, authorize('Admin')); //evry report route is admin only

router.get('/most-used', ctrl.mostUsed);
router.get('/stats', ctrl.stats);
router.get('/utilization', ctrl.utilization);

module.exports = router;