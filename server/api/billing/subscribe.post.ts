// server/api/billing/subscribe.post.ts
//
// POST /api/billing/subscribe
// Body: { plan: 'pro' | 'enterprise', successUrl: string, cancelUrl: string }
// Returns: { checkoutUrl: string }

import { MainlayerClient } from '@mainlayer/sdk';
import { PLANS } from './plans.get';

const mainlayer = new MainlayerClient({
  apiKey: process.env.MAINLAYER_API_KEY!,
});

export default defineEventHandler(async (event) => {
  const userId = getHeader(event, 'x-user-id');
  if (!userId) {
    throw createError({ statusCode: 401, message: 'Unauthorized' });
  }

  const body = await readBody<{
    plan: string;
    successUrl?: string;
    cancelUrl?: string;
  }>(event);

  const planConfig = PLANS.find((p) => p.id === body.plan);
  if (!planConfig || body.plan === 'free') {
    throw createError({ statusCode: 400, message: 'Invalid plan selected.' });
  }

  const origin = getRequestURL(event).origin;
  const successUrl = body.successUrl ?? `${origin}/billing?success=true`;
  const cancelUrl = body.cancelUrl ?? `${origin}/billing?canceled=true`;

  try {
    const session = await mainlayer.checkout.create({
      resourceId: planConfig.resourceId,
      userId,
      successUrl,
      cancelUrl,
    });

    return { checkoutUrl: session.url };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Checkout creation failed';
    throw createError({ statusCode: 502, message });
  }
});
