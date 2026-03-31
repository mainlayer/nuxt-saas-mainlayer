<script setup lang="ts">
import type { Plan } from '~/composables/useMainlayer';

definePageMeta({ title: 'Billing' });

const { currentPlan, plans, loading, error, fetchPlans, subscribeToPlan } = useMainlayer();
const userId = useCookie('userId');

onMounted(async () => {
  await fetchPlans(userId.value ?? undefined);
});

async function handleSubscribe(plan: Plan) {
  if (!userId.value) {
    navigateTo('/login');
    return;
  }
  await subscribeToPlan(plan, userId.value);
}

const planColors: Record<Plan, string> = {
  free: 'border-gray-200',
  pro: 'border-blue-400 ring-2 ring-blue-100',
  enterprise: 'border-purple-400 ring-2 ring-purple-100',
};
</script>

<template>
  <div class="min-h-screen bg-gray-50">
    <nav class="bg-white border-b px-8 py-4 flex items-center gap-4">
      <NuxtLink to="/dashboard" class="text-sm text-gray-500 hover:text-gray-800">
        ← Dashboard
      </NuxtLink>
      <span class="font-bold text-lg">Billing</span>
    </nav>

    <main class="max-w-4xl mx-auto px-8 py-10 space-y-8">
      <h1 class="text-2xl font-bold">Plans &amp; Billing</h1>

      <div v-if="error" class="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4">
        {{ error }}
      </div>

      <div v-if="loading" class="text-center py-12 text-gray-400">
        Loading plans...
      </div>

      <div v-else class="grid grid-cols-3 gap-6">
        <div
          v-for="plan in plans"
          :key="plan.id"
          class="bg-white rounded-lg border p-6 transition-shadow"
          :class="currentPlan === plan.id ? planColors[plan.id as Plan] : 'border-gray-200'"
        >
          <h3 class="font-semibold text-lg">{{ plan.name }}</h3>
          <p class="text-2xl font-bold mt-1">{{ plan.price }}</p>
          <p class="text-sm text-gray-500 mt-1">{{ plan.description }}</p>
          <ul class="mt-4 space-y-2 text-sm text-gray-600">
            <li v-for="feature in plan.features" :key="feature">✓ {{ feature }}</li>
          </ul>
          <div class="mt-6">
            <span
              v-if="currentPlan === plan.id"
              class="block text-center text-sm font-medium text-blue-600"
            >
              Current Plan
            </span>
            <a
              v-else-if="plan.id === 'enterprise'"
              href="mailto:sales@mainlayer.fr"
              class="block text-center px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50"
            >
              Contact Sales
            </a>
            <button
              v-else
              class="w-full px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-60"
              :disabled="loading"
              @click="handleSubscribe(plan.id as Plan)"
            >
              Upgrade to {{ plan.name }}
            </button>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>
