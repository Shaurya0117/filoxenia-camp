const express = require('express');
const {
  getActivities,
  createActivity,
  createParentPostcard,
  deleteActivity,
  getAttendance,
  recordAttendance,
} = require('../controllers/activities.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

const router = express.Router();

router.use(auth);

router.get('/', getActivities);
router.post('/', roleCheck(['admin', 'staff']), createActivity);
router.post('/postcard', roleCheck(['parent', 'admin', 'staff']), createParentPostcard);
router.delete('/:id', roleCheck(['admin', 'staff']), deleteActivity);

router.get('/attendance', getAttendance);
router.post('/attendance', roleCheck(['admin', 'staff']), recordAttendance);

module.exports = router;
