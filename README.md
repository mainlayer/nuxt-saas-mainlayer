![License](https://img.shields.io/badge/license-MIT-blue.svg)

# Nuxt 3 + Mainlayer SaaS Starter

A modern SaaS boilerplate built with Nuxt 3 and integrated with Mainlayer payment infrastructure for subscription billing.

## Features

- **Nuxt 3** with Vue 3 Composition API
- **TypeScript** throughout for type safety
- **Server API Routes** for backend integration
- **Mainlayer Integration** with subscription management
- **Three-tier Plans** (Free, Pro, Enterprise)
- **Reactive Composable** for billing state management
- **Route Middleware** for plan-based access control
- **SSR Compatible** with proper data fetching
- **Vitest Suite** for testing

## Quick Start

### 1. Clone and Install

```bash
git clone <repo-url> my-saas
cd my-saas
npm install
```

### 2. Environment Setup

```bash
cp .env.example .env.local
```

Configure these environment variables:

```env
# Mainlayer API
MAINLAYER_API_KEY="your-api-key-from-dashboard.mainlayer.fr"
MAINLAYER_API_URL="https://api.mainlayer.fr"

# Resource IDs (from https://dashboard.mainlayer.fr/resources)
MAINLAYER_RESOURCE_FREE="res_free_xxx"
MAINLAYER_RESOURCE_PRO="res_pro_xxx"
MAINLAYER_RESOURCE_ENTERPRISE="res_enterprise_xxx"
```

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Project Structure

```
app.vue                          # Root layout
pages/
  ├── index.vue                  # Landing page
  ├── billing.vue                # Billing & plans page
  └── dashboard/
      └── index.vue              # Protected dashboard

composables/
  └── useMainlayer.ts            # Billing state composable

middleware/
  └── requirePlan.ts             # Plan-based route protection

server/
  ├── api/
  │   └── billing/
  │       ├── plans.get.ts       # List plans & check status
  │       └── subscribe.post.ts  # Create subscription
  └── utils/
      └── mainlayer.ts           # API client utilities
```

## Key Files

### Server Utils (`server/utils/mainlayer.ts`)

Type-safe Mainlayer API client:

```typescript
// Get available plans
const plans = getPlans();

// Check subscription status
const isActive = await checkSubscription(userId, 'pro');

// Create subscription
const subscription = await createSubscription(userId, 'pro');

// Get current plan
const plan = await getCurrentPlan(userId);
```

### API Routes

#### `GET /api/billing/plans`
Returns available plans and user's current plan.

Response:
```json
{
  "plans": [
    {
      "id": "free",
      "name": "Free",
      "price_usd_cents": 0,
      "features": [...]
    }
  ],
  "currentPlan": "free"
}
```

#### `POST /api/billing/subscribe`
Create a subscription for authenticated user.

Request body:
```json
{
  "plan": "pro",
  "successUrl": "/billing?success=true",
  "cancelUrl": "/billing?canceled=true"
}
```

Response:
```json
{
  "success": true,
  "subscription": {
    "subscription_id": "sub_123",
    "status": "active",
    "current_period_start": "2024-01-01T00:00:00Z"
  }
}
```

### useMainlayer Composable

Reactive billing state management:

```typescript
const {
  currentPlan,      // User's current plan tier
  plans,            // Available plans
  loading,          // Loading state
  error,            // Error message
  fetchPlans,       // Fetch plans from server
  subscribeToPlan,  // Create subscription
  hasAccess,        // Check if user can access feature
  formatPrice,      // Format price for display
} = useMainlayer();
```

## Usage Examples

### Fetch Plans on Mount

```vue
<script setup lang="ts">
const { plans, currentPlan, fetchPlans, loading } = useMainlayer();

onMounted(() => {
  fetchPlans();
});
</script>

<template>
  <div v-if="loading">Loading plans...</div>
  <div v-else>
    <p>Current plan: {{ currentPlan }}</p>
    <div v-for="plan in plans" :key="plan.id">
      {{ plan.name }}
    </div>
  </div>
</template>
```

### Display Feature Based on Plan

```vue
<script setup lang="ts">
const { hasAccess } = useMainlayer();
const canUseAdvancedAnalytics = computed(() => hasAccess('pro'));
</script>

<template>
  <div v-if="canUseAdvancedAnalytics">
    <AdvancedAnalytics />
  </div>
  <div v-else>
    <p><NuxtLink to="/billing">Upgrade to Pro</NuxtLink></p>
  </div>
</template>
```

### Protect Routes

```typescript
// middleware/requirePlan.ts
export default defineRouteMiddleware((to, from) => {
  const { currentPlan, hasAccess } = useMainlayer();

  const requiredPlan = to.meta.requirePlan as string;
  if (requiredPlan && !hasAccess(requiredPlan as Plan)) {
    return navigateTo('/billing');
  }
});
```

In your page:
```typescript
defineRouteRules({
  middleware: 'requirePlan',
  meta: {
    requirePlan: 'pro',
  },
});
```

### Subscribe to Plan

```vue
<script setup lang="ts">
const { subscribeToPlan, loading, error } = useMainlayer();

async function upgrade() {
  const subscription = await subscribeToPlan('pro');
  if (subscription) {
    console.log('Subscription created!', subscription);
  }
}
</script>

<template>
  <button @click="upgrade" :disabled="loading">
    {{ loading ? 'Creating subscription...' : 'Upgrade to Pro' }}
  </button>
  <p v-if="error" class="error">{{ error }}</p>
</template>
```

## Plan Configuration

Plans are defined in `server/utils/mainlayer.ts`:

```typescript
export const PLANS: Record<PlanId, PlanConfig> = {
  free: {
    id: 'free',
    name: 'Free',
    price_usd_cents: 0,
    features: ['Up to 100 API calls/month', ...],
    resource_id: process.env.MAINLAYER_RESOURCE_FREE!,
  },
  // ... pro and enterprise
};
```

Update `MAINLAYER_RESOURCE_*` environment variables with your actual resource IDs.

## Testing

```bash
# Run tests
npm test

# Watch mode
npm test -- --watch

# Coverage
npm test -- --coverage
```

## Deployment

### Environment Variables

Set these on your hosting platform (Vercel, Netlify, etc.):

```
MAINLAYER_API_KEY
MAINLAYER_API_URL
MAINLAYER_RESOURCE_FREE
MAINLAYER_RESOURCE_PRO
MAINLAYER_RESOURCE_ENTERPRISE
```

### Build

```bash
npm run build
npm run preview
```

### Vercel

```bash
# Deploy with Vercel CLI
vercel
```

The project is configured for Vercel with serverless functions.

## Security Considerations

- **API Keys**: Never commit `.env.local` — use `.env.example` as template
- **User Authentication**: Implement proper auth integration in API routes
- **Server-side Checks**: Always validate subscription server-side, not client-side
- **HTTPS**: Always use HTTPS in production
- **Rate Limiting**: Consider implementing rate limiting based on plan tiers

## Troubleshooting

### "MAINLAYER_API_KEY environment variable is required"

Ensure `MAINLAYER_API_KEY` is set in `.env.local`. Get it from [https://dashboard.mainlayer.fr/settings/api-keys](https://dashboard.mainlayer.fr/settings/api-keys)

### Plans not loading

Verify that:
1. `MAINLAYER_API_KEY` is valid
2. `MAINLAYER_RESOURCE_*` variables match your actual resource IDs
3. Network requests to `/api/billing/plans` are succeeding (check Network tab)

### "Unauthorized" on subscribe endpoint

Implement proper user authentication in `server/api/billing/subscribe.post.ts`. Currently uses cookie — adjust to your auth system.

## Support

- **Mainlayer Docs**: https://docs.mainlayer.fr
- **Nuxt Docs**: https://nuxt.com
- **Vue 3 Docs**: https://vuejs.org
- **Mainlayer Support**: https://support.mainlayer.fr

## License

MIT
