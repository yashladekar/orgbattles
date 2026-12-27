export interface WavePhaseSpec {
  name: string;
  untilSec: number;
  intensity: number;
}

export interface TrafficSpikeSpec {
  id: string;
  name: string;
  baseSpawnPerSec: number;
  repeatShare: number;
  minSpeed: number;
  maxSpeed: number;
  phases: WavePhaseSpec[];
  demandOpensAtSec: number;
  demandWindowSec: number;
  featureTrafficBoost: number;
  featureScoreMultiplier: number;
  featureTrustBonus: number;
  trustStart: number;
  trustLossPerFail: number;
  trustRecoverPerTick: number;
  serverPos: number;
  processDelayTicks: number;
}

export const TRAFFIC_SPIKE_SPEC: TrafficSpikeSpec = {
  id: "traffic-spike",
  name: "Viral Surge",
  baseSpawnPerSec: 30,
  repeatShare: 0.45,
  minSpeed: 0.0095,
  maxSpeed: 0.0125,
  phases: [
    { name: "steady", untilSec: 15, intensity: 0.9 },
    { name: "ramp", untilSec: 20, intensity: 1.5 },
    { name: "surge", untilSec: 42, intensity: 2.5 },
    { name: "ramp", untilSec: 46, intensity: 1.5 },
    { name: "steady", untilSec: 60, intensity: 0.9 },
  ],
  demandOpensAtSec: 30,
  demandWindowSec: 15,
  featureTrafficBoost: 0.3,
  featureScoreMultiplier: 1.5,
  featureTrustBonus: 5,
  trustStart: 100,
  trustLossPerFail: 0.08,
  trustRecoverPerTick: 0.01,
  serverPos: 0.55,
  processDelayTicks: 8,
};
