const express = require('express');
const { register, login, getMe } = require('../controllers/authController');
const { googleRedirect, googleCallback } = require('../controllers/googleAuthController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', authMiddleware, getMe);

// Google OAuth
router.get('/google', googleRedirect);
router.get('/google/callback', googleCallback);

module.exports = router;
