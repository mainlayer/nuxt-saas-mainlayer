// composables/useMainlayer.ts
//
// Vue composable for subscription status and billing actions.
// Uses the Nuxt useFetch/useAsyncData helpers for SSR-compatible data fetching.

export type Plan = 'free' | 'pro' | 'enterprise';

export interface PlanInfo {
  id: Plan;
  name: string;
  price: string;
  description: string;
  features: string[];
}

export interface BillingState {
  plans: PlanInfo[];
  currentPlan: Plan;
  loading: boolean;
  error: string | null;
}

export function useMainlayer() {
  const currentPlan = useState<Plan>('mainlayer:plan', () => 'free');
  const plans = useState<PlanInfo[]>('mainlayer:plans', () => []);
  const loading = useState<boolean>('mainlayer:loading', () => false);
  const error = useState<string | null>('mainlayer:error', () => null);

  /**
   * Fetch available plans and the user's current plan from the server.
   */
  async function fetchPlans(userId?: string) {
    loading.value = true;
    error.value = null;
    try {
      const headers: Record<string, string> = {};
      if (userId) headers['x-user-id'] = userId;

      const data = await $fetch<{ plans: PlanInfo[]; currentPlan: Plan }>(
        '/api/billing/plans',
        { headers },
      );
      plans.value = data.plans;
      currentPlan.value = data.currentPlan;
    } catch (err: unknown) {
      error.value = err instanceof Error ? err.message : 'Failed to fetch plans';
    } finally {
      loading.value = false;
    }
  }

  /**
   * Start a checkout session for the given plan.
   * Redirects the user to the Mainlayer checkout page.
   */
  async function subscribeToPlan(
    plan: Plan,
    userId: string,
    options?: { successUrl?: string; cancelUrl?: string },
  ): Promise<void> {
    if (plan === 'free') return;

    loading.value = true;
    error.value = null;
    try {
      const data = await $fetch<{ checkoutUrl: string }>('/api/billing/subscribe', {
        method: 'POST',
        headers: { 'x-user-id': userId },
        body: { plan, ...options },
      });
      // Redirect to Mainlayer checkout
      window.location.href = data.checkoutUrl;
    } catch (err: unknown) {
      error.value = err instanceof Error ? err.message : 'Checkout failed';
      loading.value = false;
    }
  }

  /** True if the user has at least the given plan. */
  function hasAccess(requiredPlan: Plan): boolean {
    const hierarchy: Record<Plan, number> = { free: 0, pro: 1, enterprise: 2 };
    return (hierarchy[currentPlan.value] ?? 0) >= (hierarchy[requiredPlan] ?? 0);
  }

  return {
    currentPlan: readonly(currentPlan),
    plans: readonly(plans),
    loading: readonly(loading),
    error: readonly(error),
    fetchPlans,
    subscribeToPlan,
    hasAccess,
  };
}
