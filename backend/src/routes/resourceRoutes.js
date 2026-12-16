const express = require('express');
const ctrl = require('../controllers/resourceController');
const { authenticate, authorize } = require('../middleware/auth');
const uploadPhoto = require('../middleware/upload');

const router = express.Router();

router.get('/', authenticate, ctrl.getAll); //any logged in user can browse
router.get('/:id', authenticate, ctrl.getOne); //any logged in user can view a resource
router.post('/' , authenticate, authorize('Admin'), uploadPhoto, ctrl.create); //only admin can create a resource
router.put('/:id', authenticate, authorize('Admin'), uploadPhoto, ctrl.update); //only admin can update a resource
router.delete('/:id', authenticate, authorize('Admin'), ctrl.remove); //only admin can delete a resource

module.exports = router;