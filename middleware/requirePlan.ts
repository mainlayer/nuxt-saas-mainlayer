// middleware/requirePlan.ts
//
// Route middleware that gates access based on Mainlayer subscription plan.
//
// Usage in a page:
//   definePageMeta({
//     middleware: [
//       () => requirePlanMiddleware('pro'),
//     ],
//   });
//
// Or use the named factory below for cleaner syntax:
//   definePageMeta({ middleware: ['require-plan-pro'] })
//   // then register in nuxt.config.ts routeRules or via plugin

import type { Plan } from '~/composables/useMainlayer';

/**
 * Nuxt route middleware factory.
 * Creates a middleware that redirects unauthenticated or underprivileged users.
 */
export function requirePlanMiddleware(minimumPlan: Plan) {
  return defineNuxtRouteMiddleware(async (to) => {
    const { currentPlan, fetchPlans, hasAccess } = useMainlayer();

    // Fetch plan if not yet loaded
    if (currentPlan.value === 'free') {
      // Retrieve userId from session/cookie in a real app
      const userId = useCookie('userId').value;
      if (!userId) {
        return navigateTo(`/login?redirect=${encodeURIComponent(to.fullPath)}`);
      }
      await fetchPlans(userId);
    }

    if (!hasAccess(minimumPlan)) {
      return navigateTo('/billing?upgrade=true');
    }
  });
}

/**
 * Default export: middleware that requires at least the "pro" plan.
 * Register as 'require-plan' in nuxt.config.ts middleware.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  const { currentPlan, fetchPlans, hasAccess } = useMainlayer();

  if (currentPlan.value === 'free') {
    const userId = useCookie('userId').value;
    if (!userId) {
      return navigateTo(`/login?redirect=${encodeURIComponent(to.fullPath)}`);
    }
    await fetchPlans(userId);
  }

  if (!hasAccess('pro')) {
    return navigateTo('/billing?upgrade=true');
  }
});
