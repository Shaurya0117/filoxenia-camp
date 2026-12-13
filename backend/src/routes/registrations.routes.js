const express = require('express');
const {
  getRegistrations,
  createRegistration,
  updateRegistrationStatus,
  updateMyRegistration,
  cancelMyRegistration,
} = require('../controllers/registrations.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

const router = express.Router();

router.use(auth);

router.get('/', getRegistrations);
router.post('/', roleCheck(['admin', 'staff']), createRegistration);
router.put('/:id/status', roleCheck(['admin', 'staff']), updateRegistrationStatus);
router.put('/:id/parent', roleCheck(['admin', 'staff', 'parent']), updateMyRegistration);
router.put('/:id/cancel', roleCheck(['admin', 'staff', 'parent']), cancelMyRegistration);

module.exports = router;
