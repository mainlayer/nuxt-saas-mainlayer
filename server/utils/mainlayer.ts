/**
 * Mainlayer API client for server-side operations.
 * Handles subscription management and billing operations.
 */

const API_URL = process.env.MAINLAYER_API_URL ?? 'https://api.mainlayer.fr';
const API_KEY = process.env.MAINLAYER_API_KEY;

if (!API_KEY) {
  throw new Error('MAINLAYER_API_KEY environment variable is required');
}

export type PlanId = 'free' | 'pro' | 'enterprise';

export interface PlanConfig {
  id: PlanId;
  name: string;
  price_usd_cents: number;
  interval: 'month' | 'year';
  features: string[];
  resource_id: string;
}

export interface Subscription {
  subscription_id: string;
  resource_id: string;
  status: 'active' | 'pending' | 'canceled' | 'past_due' | 'trialing';
  current_period_start: string;
  current_period_end?: string;
  canceled_at?: string;
}

export const PLANS: Record<PlanId, PlanConfig> = {
  free: {
    id: 'free',
    name: 'Free',
    price_usd_cents: 0,
    interval: 'month',
    features: [
      'Up to 100 API calls per month',
      'Basic analytics',
      'Email support',
    ],
    resource_id: process.env.MAINLAYER_RESOURCE_FREE ?? 'res_free',
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    price_usd_cents: 2900,
    interval: 'month',
    features: [
      'Up to 50,000 API calls per month',
      'Advanced analytics',
      'Priority support',
      'Custom webhooks',
    ],
    resource_id: process.env.MAINLAYER_RESOURCE_PRO ?? 'res_pro',
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise',
    price_usd_cents: 9900,
    interval: 'month',
    features: [
      'Unlimited API calls',
      'Dedicated account manager',
      'Custom integrations',
      'SLA guarantee',
    ],
    resource_id: process.env.MAINLAYER_RESOURCE_ENTERPRISE ?? 'res_enterprise',
  },
};

/**
 * Make an authenticated request to the Mainlayer API.
 */
async function apiRequest<T>(
  method: string,
  path: string,
  body?: Record<string, any>
): Promise<T> {
  const url = new URL(path, API_URL);
  const response = await fetch(url.toString(), {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(
      `Mainlayer API error ${response.status}: ${error}`
    );
  }

  return response.json() as Promise<T>;
}

/**
 * Get list of available plans.
 */
export function getPlans(): PlanConfig[] {
  return Object.values(PLANS);
}

/**
 * Get a specific plan by ID.
 */
export function getPlan(planId: PlanId): PlanConfig | undefined {
  return PLANS[planId];
}

/**
 * Create a subscription for a user.
 */
export async function createSubscription(
  userId: string,
  planId: PlanId
): Promise<Subscription> {
  const plan = getPlan(planId);
  if (!plan) {
    throw new Error(`Unknown plan: ${planId}`);
  }

  return apiRequest<Subscription>('/subscriptions/approve', 'POST', {
    resource_id: plan.resource_id,
    user_id: userId,
  });
}

/**
 * Get subscription status for a user and plan.
 */
export async function getSubscription(
  userId: string,
  resourceId: string
): Promise<Subscription | null> {
  try {
    const query = new URLSearchParams({
      resource_id: resourceId,
      user_id: userId,
    });

    const url = `/subscriptions/status?${query.toString()}`;
    return await apiRequest<Subscription>(url, 'GET');
  } catch (error) {
    if (error instanceof Error && error.message.includes('404')) {
      return null;
    }
    throw error;
  }
}

/**
 * Check if a user has an active subscription for a plan.
 */
export async function checkSubscription(
  userId: string,
  planId: PlanId
): Promise<boolean> {
  try {
    const plan = getPlan(planId);
    if (!plan) return false;

    const subscription = await getSubscription(userId, plan.resource_id);
    return subscription?.status === 'active';
  } catch (error) {
    console.error('[Mainlayer] checkSubscription error:', error);
    return false;
  }
}

/**
 * Get the highest tier plan a user has access to.
 */
export async function getCurrentPlan(userId: string): Promise<PlanId> {
  try {
    if (await checkSubscription(userId, 'enterprise')) return 'enterprise';
    if (await checkSubscription(userId, 'pro')) return 'pro';
    return 'free';
  } catch (error) {
    console.error('[Mainlayer] getCurrentPlan error:', error);
    return 'free';
  }
}

/**
 * Cancel a subscription.
 */
export async function cancelSubscription(
  subscriptionId: string
): Promise<Subscription> {
  return apiRequest<Subscription>('/subscriptions/cancel', 'POST', {
    subscription_id: subscriptionId,
  });
}
