// src/services/stripeService.js
const stripe = require('../config/stripe');

async function createCheckoutSession({ amount, currency, userEmail }) {
  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      customer_email: userEmail,
      line_items: [
        {
          price_data: {
            currency: currency.toLowerCase(), // stripe requiere minúsculas tipo 'usd', 'mxn'
            product_data: {
              name: 'Contribución a Campaña',
            },
            unit_amount: Math.round(amount * 100), // Stripe trabaja en centavos
          },
          quantity: 1,
        },
      ],
      success_url: `${process.env.FRONTEND_URL}/payment-success`,
      cancel_url: `${process.env.FRONTEND_URL}/payment-cancelled`,
    });

    return session;
  } catch (error) {
    console.error('Error creating Stripe Checkout Session:', error);
    throw error;
  }
}

module.exports = {
  createCheckoutSession,
};
