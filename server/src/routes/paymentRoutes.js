import { Router } from "express";
import Stripe from "stripe";
import Order from "../models/Order.js";

const router = Router();
const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;

router.post("/webhook", async (req, res, next) => {
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) {
    return res.status(503).json({ message: "Stripe webhook is not configured" });
  }
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.headers["stripe-signature"], process.env.STRIPE_WEBHOOK_SECRET);
  } catch (error) {
    return res.status(400).send(`Webhook signature verification failed: ${error.message}`);
  }
  try {
    if (event.type === "payment_intent.succeeded") {
      const intent = event.data.object;
      await Order.findOneAndUpdate(
        { _id: intent.metadata.orderId, paymentIntentId: intent.id, paymentStatus: "pending", orderStatus: { $ne: "cancelled" } },
        { paymentStatus: "paid" }
      );
    }
    res.json({ received: true });
  } catch (error) {
    next(error);
  }
});

export default router;
