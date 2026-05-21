// src/routes/checkoutRoutes.js
const express = require('express');
const router = express.Router();

const { createCheckoutSessionController } = require('../controllers/checkoutController');
const verifyToken = require('../middlewares/verifyToken');

// Ruta protegida para crear una sesión de pago
router.post('/create-checkout-session', verifyToken, createCheckoutSessionController);

module.exports = router;
