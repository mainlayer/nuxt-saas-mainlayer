// server/api/billing/plans.get.ts
//
// GET /api/billing/plans
// Returns the available subscription plans and the user's current plan.

import { MainlayerClient } from '@mainlayer/sdk';

const mainlayer = new MainlayerClient({
  apiKey: process.env.MAINLAYER_API_KEY!,
});

export interface Plan {
  id: 'free' | 'pro' | 'enterprise';
  name: string;
  price: string;
  description: string;
  features: string[];
  resourceId: string;
}

export const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    price: '$0/month',
    description: 'Get started for free.',
    features: ['5 projects', '1 GB storage', 'Community support'],
    resourceId: process.env.MAINLAYER_FREE_RESOURCE_ID ?? 'plan_free',
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '$29/month',
    description: 'Everything you need to scale.',
    features: ['Unlimited projects', '50 GB storage', 'Priority support', 'Analytics'],
    resourceId: process.env.MAINLAYER_PRO_RESOURCE_ID ?? 'plan_pro',
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 'Custom',
    description: 'For large teams with advanced needs.',
    features: ['Everything in Pro', 'SSO', 'Audit logs', 'SLA'],
    resourceId: process.env.MAINLAYER_ENTERPRISE_RESOURCE_ID ?? 'plan_enterprise',
  },
];

export default defineEventHandler(async (event) => {
  // In production, get userId from session/auth token
  const userId = getHeader(event, 'x-user-id') ?? 'anonymous';

  let currentPlan: 'free' | 'pro' | 'enterprise' = 'free';

  if (userId !== 'anonymous') {
    try {
      const [proAccess, enterpriseAccess] = await Promise.all([
        mainlayer.resources.verifyAccess(
          process.env.MAINLAYER_PRO_RESOURCE_ID ?? 'plan_pro',
          userId,
        ),
        mainlayer.resources.verifyAccess(
          process.env.MAINLAYER_ENTERPRISE_RESOURCE_ID ?? 'plan_enterprise',
          userId,
        ),
      ]);

      if (enterpriseAccess.authorized) currentPlan = 'enterprise';
      else if (proAccess.authorized) currentPlan = 'pro';
    } catch (err) {
      console.error('[Mainlayer] plans.get error:', err);
    }
  }

  return {
    plans: PLANS.map(({ resourceId: _, ...p }) => p), // strip internal resourceId
    currentPlan,
  };
});
