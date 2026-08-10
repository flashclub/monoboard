import { NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { getStripe } from '@/lib/stripe';
import { getDb } from '@/lib/db';

/**
 * POST /api/stripe/webhook
 * Public route — NOT behind auth middleware (Stripe has no session cookie).
 * Excluded in middleware matcher.
 *
 * Verifies the raw body, then updates the User's `plan` field based on the
 * Stripe event. Idempotent.
 */
export async function POST(req: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 500 });
  }

  const stripe = await getStripe();

  // Stripe requires the RAW body for signature verification.
  // req.text() preserves the raw bytes; req.json() would break the signature.
  const body = await req.text();
  const signature = req.headers.get('stripe-signature');
  if (!signature) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: `Invalid signature: ${message}` }, { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutCompleted(event);
        break;
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        await handleSubscriptionChange(event);
        break;
      default:
        // Unhandled events are acknowledged but not acted on.
        break;
    }
  } catch (err) {
    // Log but return 200 to avoid Stripe retry storms; investigate via logs.
    console.error('Webhook handler error', err);
  }

  return NextResponse.json({ received: true });
}

async function handleCheckoutCompleted(event: Stripe.Event) {
  const session = event.data.object as Stripe.Checkout.Session;
  const db = await getDb();

  const email = session.customer_email ?? session.metadata?.user_email;
  if (!email) {
    console.warn('checkout.session.completed missing email', { session });
    return;
  }

  // Look up our User by email and set plan to 'pro'.
  await db.user.updateMany({
    where: { email },
    data: { plan: 'pro' },
  });
}

async function handleSubscriptionChange(event: Stripe.Event) {
  const subscription = event.data.object as Stripe.Subscription;
  const stripeCustomerId =
    typeof subscription.customer === 'string' ? subscription.customer : subscription.customer?.id;
  if (!stripeCustomerId) return;

  const db = await getDb();
  // Canceled/deleted → free; active/trialing → pro.
  const isActive = subscription.status === 'active' || subscription.status === 'trialing';
  const plan = isActive ? 'pro' : 'free';

  // We don't store stripeCustomerId on User (simplified schema), so we rely on
  // the metadata from checkout to find the user. In practice, the subscription
  // events carry the customer email in metadata if set during checkout.
  const email = subscription.metadata?.user_email;
  if (email) {
    await db.user.updateMany({
      where: { email },
      data: { plan },
    });
  }
}
