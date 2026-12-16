const express = require('express');
const ctrl = require('../controllers/bookingController');
const { authenticate, authorize } = require('../middleware/auth'); //log in and role checks

const router = express.Router();

router.post('/', authenticate, ctrl.create); //any logged in user can create a booking
router.get('/my', authenticate, ctrl.getMine); //any logged in user can view their bookings
router.get('/resource/:id/slots', authenticate, ctrl.getSlots); //any logged in user can view the busy times of a resource
router.get('/', authenticate, authorize('Admin'), ctrl.getAll); //only admin can view all bookings
router.get('/:id', authenticate, ctrl.getOne); //any logged in user can view their own booking, admin can view any booking
router.patch('/:id/cancel', authenticate, ctrl.cancel); //any logged in user can cancel their own booking, admin can cancel any booking
router.patch('/:id/review', authenticate, authorize('Admin'), ctrl.review); //only admin can review a booking

module.exports = router;