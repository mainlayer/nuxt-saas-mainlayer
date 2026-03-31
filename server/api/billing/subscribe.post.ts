/**
 * POST /api/billing/subscribe
 * Creates a subscription for the authenticated user.
 *
 * Request body:
 * {
 *   plan: 'pro' | 'enterprise',
 *   successUrl?: string,  // URL to redirect after successful subscription
 *   cancelUrl?: string    // URL to redirect after cancellation
 * }
 *
 * Response:
 * {
 *   success: boolean,
 *   subscription?: { subscription_id, resource_id, status, ... },
 *   error?: string
 * }
 */

import {
  createSubscription,
  getPlan,
  getCurrentPlan,
  type PlanId,
} from '~/server/utils/mainlayer';

export default defineEventHandler(async (event) => {
  // Get authenticated user ID (implement per your auth strategy)
  const userId = getCookie(event, 'user_id');
  if (!userId) {
    throw createError({
      statusCode: 401,
      message: 'Unauthorized — please log in first',
    });
  }

  const body = await readBody<{
    plan: string;
    successUrl?: string;
    cancelUrl?: string;
  }>(event);

  const planId = body.plan as PlanId;
  const planConfig = getPlan(planId);

  if (!planConfig || planId === 'free') {
    throw createError({
      statusCode: 400,
      message: 'Invalid plan selected',
    });
  }

  try {
    // Check if user already has this subscription
    const currentPlan = await getCurrentPlan(userId);
    const planHierarchy = { free: 0, pro: 1, enterprise: 2 };

    if (
      planHierarchy[currentPlan as PlanId] >= planHierarchy[planId]
    ) {
      throw createError({
        statusCode: 409,
        message: `You already have access to ${planId} or a higher tier plan`,
      });
    }

    // Create the subscription
    const subscription = await createSubscription(userId, planId);

    return {
      success: true,
      subscription: {
        subscription_id: subscription.subscription_id,
        status: subscription.status,
        current_period_start: subscription.current_period_start,
        current_period_end: subscription.current_period_end,
      },
    };
  } catch (error) {
    if (error instanceof Error && 'statusCode' in error) {
      throw error;
    }

    const message =
      error instanceof Error ? error.message : 'Subscription creation failed';

    throw createError({
      statusCode: 500,
      message,
    });
  }
});
