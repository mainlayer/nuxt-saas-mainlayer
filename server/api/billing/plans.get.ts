/**
 * GET /api/billing/plans
 * Returns available subscription plans and the authenticated user's current plan.
 */

import { getPlans, getCurrentPlan, type PlanId } from '~/server/utils/mainlayer';

export default defineEventHandler(async (event) => {
  // Get user ID from session/auth (implement per your auth strategy)
  // This is a placeholder — integrate with your actual auth system
  const userId = getCookie(event, 'user_id');

  const plans = getPlans().map(plan => ({
    id: plan.id,
    name: plan.name,
    price_usd_cents: plan.price_usd_cents,
    description: `$${(plan.price_usd_cents / 100).toFixed(2)}/month`,
    features: plan.features,
    interval: plan.interval,
  }));

  let currentPlan: PlanId = 'free';

  if (userId) {
    try {
      currentPlan = await getCurrentPlan(userId as string);
    } catch (error) {
      console.error('[Mainlayer] getCurrentPlan error:', error);
    }
  }

  return {
    plans,
    currentPlan,
  };
});
