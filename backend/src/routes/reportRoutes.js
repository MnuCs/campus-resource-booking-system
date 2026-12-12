const express = require('express');
const ctrl = require('../controllers/reportController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, authorize('Admin')); //every report route is admin only

router.get('/getMostUsed', ctrl.getMostUsed);
router.get('/most-used', ctrl.getMostUsed);
router.get('/stats', ctrl.stats);
router.get('/utilization', ctrl.utilization);

module.exports = router;