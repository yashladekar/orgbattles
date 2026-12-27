import { SimulationEngine } from "@/simulation/engine";
import { TICKS_PER_SEC } from "@/simulation/constants";
import type { ShiftConfig, SimulationState, UserCommand } from "@/types";
import { DEFAULT_SHIFT_CONFIG } from "@/types";
import type { EventBus } from "@/simulation/events";

export class LocalLoop {
  private engine: SimulationEngine;
  private raf = 0;
  private last = 0;
  private acc = 0;
  private running = false;

  constructor(seed: number, config: ShiftConfig = DEFAULT_SHIFT_CONFIG) {
    this.engine = new SimulationEngine(seed, config);
  }

  get state(): SimulationState {
    return this.engine.state;
  }

  get events(): EventBus {
    return this.engine.events;
  }

  start(onSnapshot: (state: SimulationState) => void): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const step = 1000 / TICKS_PER_SEC;

    const frame = (now: number) => {
      if (!this.running) return;
      this.acc += now - this.last;
      this.last = now;
      if (this.acc > 250) this.acc = 250;
      while (this.acc >= step) {
        this.engine.tick();
        this.acc -= step;
      }
      onSnapshot(this.engine.snapshot());
      this.raf = requestAnimationFrame(frame);
    };

    this.raf = requestAnimationFrame(frame);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  dispatch(command: UserCommand): void {
    this.engine.applyCommand(command);
  }

  restart(seed?: number): void {
    this.engine.applyCommand({ type: "RESTART", seed });
  }
}
