const express = require('express');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const {
  bookParcel,
  getMyParcels,
  getAllParcels,
  cancelParcel,
  updateParcelStatus,
} = require('../controllers/parcelController');

const router = express.Router();

router.get('/', authGuard, authorize('agent'), getAllParcels);
router.post('/', authGuard, authorize('customer'), validateParcel, bookParcel);
router.get('/my', authGuard, authorize('customer'), getMyParcels);
router.patch('/:id/cancel', authGuard, authorize('customer'), cancelParcel);
router.patch('/:id/status', authGuard, authorize('agent'), updateParcelStatus);

module.exports = router;
