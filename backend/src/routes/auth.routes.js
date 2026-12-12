const express = require('express');
const { register, login, demoLogin } = require('../controllers/auth.controller');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/demo', demoLogin);

module.exports = router;
