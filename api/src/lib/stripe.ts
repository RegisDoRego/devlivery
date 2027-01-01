import Stripe from "stripe";

const key = process.env.STRIPE_SECRET_KEY;
if (!key?.startsWith("sk_test_")) throw new Error("Stripe test key required");
export const stripe = new Stripe(key);

const secret = process.env.STRIPE_WEBHOOK_SECRET;
if (!secret) throw new Error("Stripe webhook secret required");
export const webhookSecret: string = secret;
