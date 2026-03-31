<script setup lang="ts">
definePageMeta({
  title: 'Dashboard',
  middleware: ['require-plan'],
});

const { currentPlan, hasAccess, fetchPlans } = useMainlayer();
const userId = useCookie('userId');

onMounted(async () => {
  if (userId.value) {
    await fetchPlans(userId.value);
  }
});
</script>

<template>
  <div class="min-h-screen bg-gray-50">
    <nav class="bg-white border-b px-8 py-4 flex items-center justify-between">
      <NuxtLink to="/" class="font-bold text-lg">Nuxt SaaS</NuxtLink>
      <NuxtLink to="/billing" class="text-sm text-gray-600 hover:text-gray-900">
        Billing
      </NuxtLink>
    </nav>

    <main class="max-w-4xl mx-auto px-8 py-10 space-y-8">
      <div>
        <h1 class="text-2xl font-bold">Dashboard</h1>
        <p class="text-gray-500 mt-1">
          Current plan:
          <span class="font-semibold capitalize">{{ currentPlan }}</span>
        </p>
      </div>

      <div class="grid grid-cols-2 gap-6">
        <div class="bg-white rounded-lg border p-6">
          <h3 class="font-semibold">Pro Features</h3>
          <p v-if="hasAccess('pro')" class="text-sm text-green-600 mt-2">
            ✓ Unlocked
          </p>
          <p v-else class="text-sm text-gray-400 mt-2">
            Requires Pro plan.
            <NuxtLink to="/billing" class="text-blue-600 underline">Upgrade</NuxtLink>
          </p>
        </div>

        <div class="bg-white rounded-lg border p-6">
          <h3 class="font-semibold">Enterprise Features</h3>
          <p v-if="hasAccess('enterprise')" class="text-sm text-green-600 mt-2">
            ✓ Unlocked
          </p>
          <p v-else class="text-sm text-gray-400 mt-2">
            Requires Enterprise plan.
            <NuxtLink to="/billing" class="text-blue-600 underline">Upgrade</NuxtLink>
          </p>
        </div>
      </div>
    </main>
  </div>
</template>
