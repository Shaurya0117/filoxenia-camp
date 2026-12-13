const express = require('express');
const {
  getNotifications,
  getActionReminders,
  dispatchReminders,
  createBroadcast,
  deleteNotification,
} = require('../controllers/notifications.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

const router = express.Router();

router.use(auth);

router.get('/', getNotifications);
router.get('/reminders', getActionReminders);
router.post('/reminders', roleCheck(['admin', 'staff']), dispatchReminders);
router.post('/broadcast', roleCheck(['admin', 'staff']), createBroadcast);
router.delete('/:id', roleCheck(['admin', 'staff']), deleteNotification);

module.exports = router;
