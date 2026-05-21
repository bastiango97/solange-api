const express = require('express');
const router = express.Router();
const photoController = require('../controllers/photoController');

router.post('/generate-photo-url', photoController.generatePhotoUrl);

module.exports = router;
