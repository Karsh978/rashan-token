const express = require('express');
const router = express.Router();
const webhookController = require('../controllers/webhookController');

// Meta verification (GET)
router.get('/', webhookController.verifyWebhook);

// Handling messages (POST)
router.post('/', webhookController.handleMessage);

module.exports = router;