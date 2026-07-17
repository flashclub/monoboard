export type PlanId = 'free' | 'pro';

export interface Plan {
  id: PlanId;
  name: string;
  priceLabel: string;
  features: string[];
}

/**
 * Plan definitions. The Stripe price_id is read from env at call sites,
 * not stored here, so the template works before the user sets up Stripe.
 */
export const PLANS = {
  free: {
    id: 'free' as const,
    name: 'Free',
    priceLabel: '$0/mo',
    features: ['Up to 100 items', 'Community support'],
  },
  pro: {
    id: 'pro' as const,
    name: 'Pro',
    priceLabel: '$19/mo',
    features: ['Unlimited items', 'Priority support', 'Advanced analytics'],
  },
} satisfies Record<PlanId, Plan>;

export const PLAN_ORDER: PlanId[] = ['free', 'pro'];

export function isProPlan(plan: string | null | undefined): boolean {
  return plan === 'pro';
}
