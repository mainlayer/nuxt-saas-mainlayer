/**
 * useMainlayer composable
 *
 * Provides reactive access to billing state and subscription management.
 * Integrates with server-side Mainlayer API routes.
 */

export type Plan = 'free' | 'pro' | 'enterprise';

export interface PlanInfo {
  id: Plan;
  name: string;
  price_usd_cents: number;
  description: string;
  features: string[];
  interval: 'month' | 'year';
}

export interface Subscription {
  subscription_id: string;
  status: 'active' | 'pending' | 'canceled' | 'past_due' | 'trialing';
  current_period_start: string;
  current_period_end?: string;
}

export interface BillingState {
  plans: PlanInfo[];
  currentPlan: Plan;
  loading: boolean;
  error: string | null;
  subscription?: Subscription;
}

export function useMainlayer() {
  const currentPlan = useState<Plan>('mainlayer:plan', () => 'free');
  const plans = useState<PlanInfo[]>('mainlayer:plans', () => []);
  const subscription = useState<Subscription | undefined>('mainlayer:subscription', () => undefined);
  const loading = useState<boolean>('mainlayer:loading', () => false);
  const error = useState<string | null>('mainlayer:error', () => null);

  /**
   * Fetch available plans and the user's current plan.
   * Should be called on component mount or when user authentication state changes.
   */
  async function fetchPlans() {
    loading.value = true;
    error.value = null;

    try {
      const { data, error: fetchError } = await useFetch<{
        plans: PlanInfo[];
        currentPlan: Plan;
      }>('/api/billing/plans');

      if (fetchError.value) {
        throw new Error(fetchError.value.message || 'Failed to fetch plans');
      }

      if (data.value) {
        plans.value = data.value.plans;
        currentPlan.value = data.value.currentPlan;
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to fetch plans';
    } finally {
      loading.value = false;
    }
  }

  /**
   * Create a subscription for the given plan.
   */
  async function subscribeToPlan(
    plan: Plan,
    options?: { successUrl?: string; cancelUrl?: string }
  ): Promise<Subscription | null> {
    if (plan === 'free') {
      error.value = 'Cannot subscribe to free plan';
      return null;
    }

    loading.value = true;
    error.value = null;

    try {
      const response = await $fetch<{
        success: boolean;
        subscription?: Subscription;
        error?: string;
      }>('/api/billing/subscribe', {
        method: 'POST',
        body: { plan, ...options },
      });

      if (!response.success) {
        throw new Error(response.error || 'Subscription creation failed');
      }

      if (response.subscription) {
        subscription.value = response.subscription;
        currentPlan.value = plan;
        return response.subscription;
      }

      return null;
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Subscription failed';
      return null;
    } finally {
      loading.value = false;
    }
  }

  /**
   * Check if user has at least the given plan tier.
   */
  function hasAccess(requiredPlan: Plan): boolean {
    const hierarchy: Record<Plan, number> = {
      free: 0,
      pro: 1,
      enterprise: 2,
    };

    return (hierarchy[currentPlan.value] ?? 0) >= (hierarchy[requiredPlan] ?? 0);
  }

  /**
   * Format price for display.
   */
  function formatPrice(plan: PlanInfo): string {
    if (plan.price_usd_cents === 0) {
      return 'Free';
    }

    const price = (plan.price_usd_cents / 100).toFixed(2);
    return `$${price}/${plan.interval === 'year' ? 'year' : 'month'}`;
  }

  /**
   * Get a specific plan by ID.
   */
  function getPlanById(planId: Plan): PlanInfo | undefined {
    return plans.value.find(p => p.id === planId);
  }

  return {
    // State
    currentPlan: readonly(currentPlan),
    plans: readonly(plans),
    subscription: readonly(subscription),
    loading: readonly(loading),
    error: readonly(error),

    // Methods
    fetchPlans,
    subscribeToPlan,
    hasAccess,
    formatPrice,
    getPlanById,
  };
}
