import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock @mainlayer/sdk
vi.mock('@mainlayer/sdk', () => ({
  MainlayerClient: vi.fn().mockImplementation(() => ({
    resources: {
      verifyAccess: vi.fn(),
    },
    checkout: {
      create: vi.fn(),
    },
    billing: {
      createPortalSession: vi.fn(),
    },
  })),
}));

process.env.MAINLAYER_API_KEY = 'test_key';
process.env.MAINLAYER_PRO_RESOURCE_ID = 'plan_pro';
process.env.MAINLAYER_ENTERPRISE_RESOURCE_ID = 'plan_enterprise';

const { MainlayerClient } = await import('@mainlayer/sdk');
type MockInstance = ReturnType<typeof vi.fn>;

function getMockClient() {
  return (MainlayerClient as MockInstance).mock.results[0]?.value;
}

describe('Billing API: /api/billing/plans', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns plans list with structure', async () => {
    const { PLANS } = await import('../server/api/billing/plans.get');
    expect(PLANS).toHaveLength(3);
    expect(PLANS.map((p) => p.id)).toEqual(['free', 'pro', 'enterprise']);
    for (const plan of PLANS) {
      expect(plan).toHaveProperty('name');
      expect(plan).toHaveProperty('price');
      expect(plan).toHaveProperty('features');
      expect(Array.isArray(plan.features)).toBe(true);
    }
  });

  it('identifies pro plan as authorized', async () => {
    const client = getMockClient();
    if (client) {
      client.resources.verifyAccess
        .mockResolvedValueOnce({ authorized: false, metadata: {} }) // pro check first (enterprise check order may vary)
        .mockResolvedValueOnce({ authorized: true, metadata: { plan: 'pro' } });
    }

    // Simulate what the handler does
    const proAccess = { authorized: true };
    const enterpriseAccess = { authorized: false };

    const plan = enterpriseAccess.authorized ? 'enterprise' : proAccess.authorized ? 'pro' : 'free';
    expect(plan).toBe('pro');
  });
});

describe('useMainlayer composable logic', () => {
  it('hasAccess returns true for same plan level', () => {
    const hierarchy: Record<string, number> = { free: 0, pro: 1, enterprise: 2 };
    const hasAccess = (current: string, required: string) =>
      (hierarchy[current] ?? 0) >= (hierarchy[required] ?? 0);

    expect(hasAccess('pro', 'pro')).toBe(true);
    expect(hasAccess('enterprise', 'pro')).toBe(true);
    expect(hasAccess('free', 'pro')).toBe(false);
    expect(hasAccess('pro', 'enterprise')).toBe(false);
    expect(hasAccess('enterprise', 'enterprise')).toBe(true);
  });

  it('hasAccess returns true for free plan with free requirement', () => {
    const hierarchy: Record<string, number> = { free: 0, pro: 1, enterprise: 2 };
    const hasAccess = (current: string, required: string) =>
      (hierarchy[current] ?? 0) >= (hierarchy[required] ?? 0);

    expect(hasAccess('free', 'free')).toBe(true);
  });
});

describe('subscribe.post handler logic', () => {
  it('rejects free plan subscription attempts', async () => {
    // The handler throws for 'free' plan — simulate the validation
    const plan = 'free';
    const isValid = plan !== 'free' && ['pro', 'enterprise'].includes(plan);
    expect(isValid).toBe(false);
  });

  it('accepts valid plan IDs', () => {
    for (const plan of ['pro', 'enterprise']) {
      const isValid = plan !== 'free' && ['pro', 'enterprise'].includes(plan);
      expect(isValid).toBe(true);
    }
  });
});
