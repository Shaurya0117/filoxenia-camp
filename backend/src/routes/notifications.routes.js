const express = require('express');
const {
  getNotifications,
  createBroadcast,
  deleteNotification,
} = require('../controllers/notifications.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

const router = express.Router();

router.use(auth);

router.get('/', getNotifications);
router.post('/broadcast', roleCheck(['admin', 'staff']), createBroadcast);
router.delete('/:id', roleCheck(['admin', 'staff']), deleteNotification);

module.exports = router;
