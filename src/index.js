const express = require('express');
const dotenv = require('dotenv');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const photoRoutes = require('./routes/photoRoutes');
const checkoutRoutes = require('./routes/checkoutRoutes');
const cookieParser = require('cookie-parser');

// Cargar variables de entorno
dotenv.config();

// Crear instancia de express
const app = express();

// 👉 Importar tu webhook controller de Stripe
const stripeWebhookController = require('./controllers/stripeWebhookController');

// Stripe webhook (primero, antes de los middlewares normales que usan express.json)
app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), stripeWebhookController);

// Middlewares generales
app.use(express.json());
app.use(cookieParser());

// Tus rutas normales
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/photos', photoRoutes);
app.use('/api/checkout', checkoutRoutes);

// Puerto
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
