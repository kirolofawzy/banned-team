const express = require('express');
const { getRooms } = require('../controllers/roomController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.get('/', protect, getRooms);

module.exports = router;
