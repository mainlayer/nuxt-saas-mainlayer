/**
 * Basic Mainlayer integration example for Nuxt 3.
 *
 * This demonstrates server-side usage outside of the full SaaS context.
 * Can be run with: npx tsx examples/basic-setup.ts
 */
import { MainlayerClient } from '@mainlayer/sdk';

const mainlayer = new MainlayerClient({
  apiKey: process.env.MAINLAYER_API_KEY!,
});

async function main() {
  const userId = 'user_demo_123';
  const proResourceId = process.env.MAINLAYER_PRO_RESOURCE_ID ?? 'plan_pro';

  // 1. Check subscription
  console.log('Checking Pro subscription...');
  const access = await mainlayer.resources.verifyAccess(proResourceId, userId);
  console.log('Result:', { authorized: access.authorized, plan: access.metadata?.plan ?? 'free' });

  // 2. Create checkout if not subscribed
  if (!access.authorized) {
    console.log('\nCreating checkout session...');
    const session = await mainlayer.checkout.create({
      resourceId: proResourceId,
      userId,
      successUrl: 'https://yourapp.com/billing?success=true',
      cancelUrl: 'https://yourapp.com/billing?canceled=true',
    });
    console.log('Checkout URL:', session.url);
  }
}

main().catch(console.error);
