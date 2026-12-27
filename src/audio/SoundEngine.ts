export type SoundName =
  | "click"
  | "place"
  | "remove"
  | "absorb"
  | "fail"
  | "warning"
  | "fire"
  | "crash"
  | "surge"
  | "surgeEnd"
  | "demand"
  | "buildStart"
  | "buildComplete"
  | "ship"
  | "bugFiled"
  | "bugFixed"
  | "bugEscaped"
  | "campaignStart"
  | "contractOffer"
  | "contractComplete"
  | "contractFail"
  | "rivalCampaign"
  | "upgradeStart"
  | "upgradeComplete"
  | "deny"
  | "trust"
  | "victory"
  | "defeat";

const MIN_INTERVAL: Partial<Record<SoundName, number>> = {
  absorb: 70,
  fail: 90,
  trust: 220,
  bugFiled: 150,
  deny: 150,
};

const STORAGE_KEY = "orgbattles.muted";

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private muted = false;
  private lastPlayed: Partial<Record<SoundName, number>> = {};

  constructor() {
    if (typeof window !== "undefined") {
      this.muted = window.localStorage.getItem(STORAGE_KEY) === "1";
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, muted ? "1" : "0");
    }
  }

  unlock(): void {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.45;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
  }

  play(name: SoundName): void {
    if (this.muted || !this.ctx || !this.master) return;
    const now = performance.now();
    const minInterval = MIN_INTERVAL[name] ?? 0;
    const last = this.lastPlayed[name];
    if (minInterval > 0 && last !== undefined && now - last < minInterval) return;
    this.lastPlayed[name] = now;

    switch (name) {
      case "click":
        this.tone(660, 0.05, { type: "square", gain: 0.04, slideTo: 880 });
        break;
      case "place":
        this.tone(200, 0.1, { type: "triangle", gain: 0.16, slideTo: 340 });
        break;
      case "remove":
        this.tone(320, 0.09, { type: "triangle", gain: 0.1, slideTo: 150 });
        break;
      case "absorb":
        this.tone(880, 0.07, { type: "sine", gain: 0.05, slideTo: 1380 });
        break;
      case "fail":
        this.tone(150, 0.09, { type: "sawtooth", gain: 0.07, slideTo: 85 });
        break;
      case "warning":
        this.tone(880, 0.16, { type: "square", gain: 0.05 });
        this.tone(660, 0.16, { type: "square", gain: 0.05, delay: 0.2 });
        this.tone(880, 0.16, { type: "square", gain: 0.05, delay: 0.4 });
        break;
      case "fire":
        this.noise(0.5, { gain: 0.14, filter: 500 });
        this.tone(120, 0.55, { type: "sawtooth", gain: 0.12, slideTo: 45 });
        break;
      case "crash":
        this.noise(0.8, { gain: 0.2, filter: 240 });
        this.tone(75, 0.9, { type: "sawtooth", gain: 0.18, slideTo: 30 });
        break;
      case "surge":
        this.tone(180, 0.5, { type: "sawtooth", gain: 0.06, slideTo: 740 });
        break;
      case "surgeEnd":
        this.tone(620, 0.4, { type: "sine", gain: 0.05, slideTo: 280 });
        break;
      case "demand":
        this.tone(880, 0.18, { type: "sine", gain: 0.09 });
        this.tone(1175, 0.26, { type: "sine", gain: 0.09, delay: 0.13 });
        break;
      case "buildStart":
        this.tone(440, 0.08, { type: "square", gain: 0.05, slideTo: 560 });
        break;
      case "buildComplete":
        this.tone(523, 0.12, { type: "triangle", gain: 0.1 });
        this.tone(659, 0.12, { type: "triangle", gain: 0.1, delay: 0.09 });
        this.tone(784, 0.2, { type: "triangle", gain: 0.11, delay: 0.18 });
        break;
      case "ship":
        this.tone(523, 0.1, { type: "triangle", gain: 0.1 });
        this.tone(659, 0.1, { type: "triangle", gain: 0.1, delay: 0.08 });
        this.tone(784, 0.1, { type: "triangle", gain: 0.1, delay: 0.16 });
        this.tone(1046, 0.3, { type: "triangle", gain: 0.12, delay: 0.24 });
        this.tone(1318, 0.36, { type: "sine", gain: 0.06, delay: 0.3 });
        break;
      case "bugFiled":
        this.tone(190, 0.12, { type: "square", gain: 0.07, slideTo: 130 });
        break;
      case "bugFixed":
        this.tone(520, 0.08, { type: "triangle", gain: 0.1, slideTo: 880 });
        this.tone(990, 0.1, { type: "sine", gain: 0.07, delay: 0.07 });
        break;
      case "bugEscaped":
        this.tone(340, 0.32, { type: "sawtooth", gain: 0.1, slideTo: 110 });
        break;
      case "campaignStart":
        this.tone(170, 0.4, { type: "sawtooth", gain: 0.07, slideTo: 560 });
        this.noise(0.28, { gain: 0.05, filter: 1100 });
        break;
      case "contractOffer":
        this.tone(740, 0.14, { type: "sine", gain: 0.08 });
        this.tone(988, 0.24, { type: "sine", gain: 0.08, delay: 0.11 });
        break;
      case "contractComplete":
        this.tone(660, 0.09, { type: "triangle", gain: 0.1 });
        this.tone(880, 0.09, { type: "triangle", gain: 0.1, delay: 0.07 });
        this.tone(1100, 0.24, { type: "triangle", gain: 0.12, delay: 0.14 });
        this.tone(1320, 0.3, { type: "sine", gain: 0.06, delay: 0.2 });
        break;
      case "contractFail":
        this.tone(220, 0.26, { type: "sawtooth", gain: 0.09, slideTo: 90 });
        break;
      case "rivalCampaign":
        this.tone(130, 0.32, { type: "square", gain: 0.04 });
        this.tone(104, 0.42, { type: "square", gain: 0.045, delay: 0.2 });
        break;
      case "upgradeStart":
        this.tone(220, 0.08, { type: "triangle", gain: 0.14, slideTo: 140 });
        this.tone(180, 0.1, { type: "triangle", gain: 0.12, delay: 0.09 });
        break;
      case "upgradeComplete":
        this.tone(523, 0.12, { type: "triangle", gain: 0.1 });
        this.tone(659, 0.12, { type: "triangle", gain: 0.1, delay: 0.09 });
        this.tone(784, 0.22, { type: "triangle", gain: 0.12, delay: 0.18 });
        break;
      case "deny":
        this.tone(130, 0.12, { type: "square", gain: 0.05, slideTo: 90 });
        break;
      case "trust":
        this.tone(120, 0.11, { type: "sine", gain: 0.1, slideTo: 70 });
        break;
      case "victory":
        this.tone(523, 0.13, { type: "triangle", gain: 0.11 });
        this.tone(659, 0.13, { type: "triangle", gain: 0.11, delay: 0.12 });
        this.tone(784, 0.13, { type: "triangle", gain: 0.11, delay: 0.24 });
        this.tone(1046, 0.42, { type: "triangle", gain: 0.13, delay: 0.36 });
        this.tone(1318, 0.5, { type: "sine", gain: 0.07, delay: 0.42 });
        break;
      case "defeat":
        this.tone(220, 0.45, { type: "sawtooth", gain: 0.07 });
        this.tone(196, 0.45, { type: "sawtooth", gain: 0.07, delay: 0.28 });
        this.tone(165, 0.8, { type: "sawtooth", gain: 0.08, delay: 0.56 });
        break;
    }
  }

  private tone(
    freq: number,
    dur: number,
    opts: { type?: OscillatorType; gain?: number; slideTo?: number; delay?: number } = {},
  ): void {
    if (!this.ctx || !this.master) return;
    const { type = "sine", gain = 0.1, slideTo, delay = 0 } = opts;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  private noise(dur: number, opts: { gain?: number; filter?: number; delay?: number } = {}): void {
    if (!this.ctx || !this.master) return;
    const { gain = 0.12, filter = 800, delay = 0 } = opts;
    const t0 = this.ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = filter;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }
}
