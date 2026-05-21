const stripe = require('../config/stripe');
const prisma = require('../lib/prisma');

const stripeWebhookController = async (req, res) => {
  const sig = req.headers['stripe-signature'];

  let event;

  try {
    // Validar que el webhook venga realmente de Stripe
    event = stripe.webhooks.constructEvent(
      req.body, // req.body es un Buffer gracias a express.raw()
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error('⚠️  Error verificando webhook:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Aquí el webhook ya fue validado. Procesamos el tipo de evento
  switch (event.type) {
    case 'checkout.session.completed':
      const session = event.data.object;

      // Actualizar el estado del pago
      await prisma.payments.updateMany({
        where: {
          payment_service_id: session.id,
        },
        data: {
          payment_status: 'completed',
          payment_response: session, // Guardamos todo el objeto session
          updated_at: new Date(),
        },
      });

      // Buscar el registro de payment para obtener campaign_id y amount
      const paymentRecord = await prisma.payments.findFirst({
        where: {
          payment_service_id: session.id,
        },
        select: {
          campaign_id: true,
          amount: true,
        },
      });

      if (paymentRecord) {
        // Actualizar el current_amount de la campaña sumando el nuevo pago
        await prisma.funding_campaigns.update({
          where: {
            campaign_id: paymentRecord.campaign_id,
          },
          data: {
            current_amount: {
              increment: paymentRecord.amount,
            },
            updated_at: new Date(),
          },
        });

        console.log(`✅ Payment and funding campaign updated for session: ${session.id}`);
      } else {
        console.error('⚠️ No se encontró payment record para session:', session.id);
      }

      break;

    case 'checkout.session.expired':
      const expiredSession = event.data.object;

      await prisma.payments.updateMany({
        where: {
          payment_service_id: expiredSession.id,
        },
        data: {
          payment_status: 'expired',
          payment_response: expiredSession,
          updated_at: new Date(),
        },
      });

      console.log(`⚠️ Payment expired for session: ${expiredSession.id}`);
      break;

    default:
      console.log(`Unhandled event type: ${event.type}`);
  }

  // Stripe necesita que respondas 200 para considerar que recibiste bien el evento
  res.status(200).json({ received: true });
};

module.exports = stripeWebhookController;
