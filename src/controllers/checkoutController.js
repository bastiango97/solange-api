// src/controllers/checkoutController.js
const { createCheckoutSession } = require('../services/stripeService');
const prisma = require('../lib/prisma');

const createCheckoutSessionController = async (req, res) => {
  try {
    const { campaignId, tierId, amount, currency } = req.body;
    const { user_id, email } = req.user; // viene del token (middleware verifyToken)

    if (!campaignId || !tierId || !amount || !currency) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Crear Checkout Session con Stripe
    const session = await createCheckoutSession({
      amount,
      currency,
      userEmail: email,
    });

    // Guardar el pago como pending en la base de datos
    await prisma.payments.create({
      data: {
        user_id: user_id,
        campaign_id: campaignId,
        tier_id: tierId,
        amount: amount,
        currency: currency.toUpperCase(), // Guardarlo normalizado tipo 'MXN', 'USD'
        payment_service: 'stripe',
        payment_service_id: session.id,
        payment_status: 'pending',
      },
    });

    // Responder al frontend con el sessionId
    return res.status(200).json({ sessionId: session.id });

  } catch (error) {
    console.error('Error creating checkout session:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  createCheckoutSessionController,
};
