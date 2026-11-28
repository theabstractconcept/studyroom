const router = require('express').Router();
const { mySessions } = require('../controllers/sessionController');
const { protect } = require('../middleware/auth');

router.get('/me', protect, mySessions);

module.exports = router;
