export interface EntitlementService {
  hasFeature(userId: string, featureKey: string): boolean;
}

export const FEATURE_KEYS = {
  THEMES: "cosmetic.themes",
  GUILD_PRO_TIER: "guild.pro",
  SCENARIO_PACKS: "packs.scenario",
} as const;

export type FeatureKey = (typeof FEATURE_KEYS)[keyof typeof FEATURE_KEYS];

export class LocalEntitlementService implements EntitlementService {
  private granted = new Set<string>();

  constructor(granted: string[] = []) {
    for (const key of granted) {
      this.granted.add(key);
    }
  }

  hasFeature(_userId: string, featureKey: string): boolean {
    return this.granted.has(featureKey);
  }
}

export const entitlements: EntitlementService = new LocalEntitlementService();
