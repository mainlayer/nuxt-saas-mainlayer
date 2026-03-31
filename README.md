![CI](https://github.com/your-org/nuxt-saas-mainlayer/actions/workflows/ci.yml/badge.svg)
![License](https://img.shields.io/badge/license-MIT-blue.svg)

# nuxt-saas-mainlayer

Nuxt 3 SaaS starter with Mainlayer payments — server-side subscription checks, composables for plan status, and plan-protection middleware built in.

## Installation

```bash
npx nuxi init -t your-org/nuxt-saas-mainlayer my-app
cd my-app && npm install
```

## Quickstart

```bash
cp .env.example .env          # Add MAINLAYER_API_KEY
npm install
npm run dev                   # http://localhost:3000
```

Set the following environment variables:

| Variable | Description |
|---|---|
| `MAINLAYER_API_KEY` | Your Mainlayer secret key |
| `MAINLAYER_PRO_RESOURCE_ID` | Resource ID for Pro plan |
| `MAINLAYER_ENTERPRISE_RESOURCE_ID` | Resource ID for Enterprise plan |

## Features

- Nuxt 3 with TypeScript
- Server API routes for billing (`/api/billing/plans`, `/api/billing/subscribe`)
- `useMainlayer()` composable for reactive plan state
- `requirePlan` route middleware for plan-gated pages
- Billing page with plan cards and upgrade flow
- Vitest test suite

## Running Tests

```bash
npm ci && npm test
```

📚 Docs at [mainlayer.fr](https://mainlayer.fr)
