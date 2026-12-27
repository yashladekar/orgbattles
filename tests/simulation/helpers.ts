import { SimulationEngine } from "@/simulation/engine";

export function seedEngine(seed = 42): SimulationEngine {
  return new SimulationEngine(seed);
}

export function runTicks(engine: SimulationEngine, ticks: number): void {
  for (let i = 0; i < ticks; i++) {
    engine.tick();
  }
}

export function runUntilEnd(engine: SimulationEngine, maxTicks = 6000): void {
  let guard = 0;
  while (engine.state.phase === "running" && guard++ < maxTicks) {
    engine.tick();
  }
}
