"use client";
import Link from "next/link";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  MetaState,
  ShiftConfig,
  ShiftRewardDelta,
  SimulationState,
} from "@/types";
import {
  SHIFT_BLOCKED_REASON,
  applyShiftResult,
  buildShiftConfig,
  createInitialMeta,
  leagueFor,
  repositionBuilding,
  shiftOutcomeFrom,
  startUpgrade,
  tickMeta,
} from "@/meta/metaEngine";
import { clearMeta, loadMeta, saveMeta } from "@/persistence/metaStore";
import { LocalLoop } from "@/network/LocalLoop";
import { SoundEngine } from "@/audio/SoundEngine";
import { CanvasRenderer } from "@/renderer/CanvasRenderer";
import { ProductBoardRenderer } from "@/renderer/ProductBoardRenderer";
import { WorldMapRenderer } from "@/renderer/WorldMapRenderer";
import { HqRenderer, type HqUiState } from "@/renderer/HqRenderer";
import { attachInput } from "@/renderer/input";
import { attachBoardInput } from "@/renderer/boardInput";
import { attachWorldInput } from "@/renderer/worldInput";
import { attachHqInput } from "@/renderer/hqInput";
import { Hud } from "@/renderer/ui/Hud";
import { TitleScreen } from "@/renderer/ui/TitleScreen";
import { ViewTabs, type ViewKind } from "@/renderer/ui/ViewTabs";

type Screen = "title" | "hq" | "shift";

function IconSound({ muted }: { muted: boolean }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 9v6h4l5 4V5L8 9H4z" />
      {muted ? (
        <>
          <path d="M16 9l5 6" />
          <path d="M21 9l-5 6" />
        </>
      ) : (
        <>
          <path d="M16.5 8.5a5 5 0 0 1 0 7" />
          <path d="M19 6a8.5 8.5 0 0 1 0 12" />
        </>
      )}
    </svg>
  );
}

export default function GamePage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<LocalLoop | null>(null);
  const rendererRef = useRef<CanvasRenderer | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);
  const peakHeatRef = useRef(0);
  const metaRef = useRef<MetaState | null>(null);
  const screenRef = useRef<Screen>("title");
  const viewRef = useRef<ViewKind>("server-room");
  const resultAppliedRef = useRef(false);
  const shiftConfigRef = useRef<ShiftConfig | null>(null);
  const hqUiRef = useRef<HqUiState>({ selectedId: null, drag: null, newGuildArmed: false });
  const newGuildArmTimerRef = useRef<number | null>(null);

  const [screen, setScreen] = useState<Screen>("title");
  const [meta, setMeta] = useState<MetaState | null>(() => {
    if (typeof window === "undefined") return null;
    const loaded = loadMeta();
    const now = Date.now();
    return loaded ? tickMeta(loaded, now) : createInitialMeta(now);
  });
  const [snapshot, setSnapshot] = useState<SimulationState | null>(null);
  const [peakHeat, setPeakHeat] = useState(0);
  const [view, setView] = useState<ViewKind>("server-room");
  const [muted, setMuted] = useState(false);
  const [lastDelta, setLastDelta] = useState<ShiftRewardDelta | null>(null);
  const [shiftBlocked, setShiftBlocked] = useState(false);

  const getSound = useCallback(() => {
    if (!soundRef.current) soundRef.current = new SoundEngine();
    return soundRef.current;
  }, []);

  const commitMeta = useCallback((next: MetaState) => {
    metaRef.current = next;
    setMeta(next);
  }, []);

  const startShift = useCallback(() => {
    const cur = metaRef.current;
    if (!cur) return;
    const config = buildShiftConfig(cur);
    if (!config) {
      getSound().play("deny");
      setShiftBlocked(true);
      return;
    }
    shiftConfigRef.current = config;
    setShiftBlocked(false);
    commitMeta(tickMeta(cur, Date.now()));
    setView("server-room");
    viewRef.current = "server-room";
    screenRef.current = "shift";
    setScreen("shift");
  }, [commitMeta, getSound]);

  // Keep the ref in sync and persist every guild change.
  useEffect(() => {
    metaRef.current = meta;
    if (meta) saveMeta(meta);
  }, [meta]);

  useEffect(() => {
    setMuted(getSound().isMuted());
  }, [getSound]);

  useEffect(() => {
    screenRef.current = screen;
    if (screen !== "shift") {
      rendererRef.current?.resetEffects();
    }
  }, [screen]);

  useEffect(() => {
    viewRef.current = view;
    if (view !== "server-room") {
      rendererRef.current?.resetEffects();
    }
  }, [view]);

  // Live timer/income tick while on the HQ screen.
  useEffect(() => {
    if (screen !== "hq") return;
    const id = window.setInterval(() => {
      const cur = metaRef.current;
      if (!cur) return;
      const next = tickMeta(cur, Date.now());
      const completed = next.buildings.some(
        (b, i) => b.level > (cur.buildings[i]?.level ?? 0),
      );
      commitMeta(next);
      if (completed) getSound().play("upgradeComplete");
    }, 1000);
    return () => window.clearInterval(id);
  }, [screen, commitMeta, getSound]);

  // HQ screen: renderer + input.
  useEffect(() => {
    if (screen !== "hq") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const sound = getSound();
    const hqRenderer = new HqRenderer(canvas);
    const input = attachHqInput(canvas, {
      ui: hqUiRef.current,
      getMeta: () => metaRef.current,
      onUpgrade: (buildingId) => {
        const cur = metaRef.current;
        if (!cur) return;
        const res = startUpgrade(cur, buildingId, Date.now());
        if (res.ok) {
          sound.play("upgradeStart");
          commitMeta(res.meta);
        } else {
          sound.play("deny");
        }
      },
      onMove: (buildingId, col, row) => {
        const cur = metaRef.current;
        if (!cur) return;
        const next = repositionBuilding(cur, buildingId, col, row);
        if (next !== cur) commitMeta(next);
      },
      onRunShift: () => {
        sound.play("click");
        startShift();
      },
      onNewGuild: () => {
        const ui = hqUiRef.current;
        if (ui.newGuildArmed) {
          ui.newGuildArmed = false;
          if (newGuildArmTimerRef.current) {
            window.clearTimeout(newGuildArmTimerRef.current);
            newGuildArmTimerRef.current = null;
          }
          clearMeta();
          ui.selectedId = null;
          sound.play("remove");
          commitMeta(createInitialMeta(Date.now()));
        } else {
          ui.newGuildArmed = true;
          sound.play("click");
          newGuildArmTimerRef.current = window.setTimeout(() => {
            ui.newGuildArmed = false;
          }, 3000);
        }
      },
      isActive: () => screenRef.current === "hq",
    });
    hqRenderer.start(() => ({ meta: metaRef.current, ui: hqUiRef.current }));

    return () => {
      hqRenderer.stop();
      input.detach();
    };
  }, [screen, getSound, commitMeta, startShift]);

  // Shift screen: live simulation + battle renderers/inputs.
  useEffect(() => {
    if (screen !== "shift") return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const baseMeta = metaRef.current ?? createInitialMeta(Date.now());
    const config = shiftConfigRef.current ?? buildShiftConfig(baseMeta);
    if (!config) return;
    const sound = getSound();
    resultAppliedRef.current = false;
    setLastDelta(null);
    peakHeatRef.current = 0;
    setPeakHeat(0);

    const loop = new LocalLoop(Date.now() & 0xffffffff, config);
    loopRef.current = loop;
    const renderer = new CanvasRenderer(canvas, loop.events);
    rendererRef.current = renderer;
    const board = new ProductBoardRenderer(canvas);
    const world = new WorldMapRenderer(canvas);
    const input = attachInput(canvas, {
      getSnapshot: () => loop.state,
      dispatch: (command) => {
        if (command.type === "PLACE_NODE") sound.play("place");
        if (command.type === "REMOVE_NODE") sound.play("remove");
        loop.dispatch(command);
      },
      isActive: () => viewRef.current === "server-room",
    });
    const boardInput = attachBoardInput(canvas, {
      getSnapshot: () => loop.state,
      dispatch: (command) => loop.dispatch(command),
      isActive: () => viewRef.current === "product-board",
    });
    const worldInput = attachWorldInput(canvas, {
      getSnapshot: () => loop.state,
      dispatch: (command) => loop.dispatch(command),
      isActive: () => viewRef.current === "world-map",
    });

    const events = loop.events;
    const soundUnsubs = [
      events.on("PACKET_ABSORBED", () => sound.play("absorb")),
      events.on("PACKET_FAILED", () => sound.play("fail")),
      events.on("SERVER_WARNING", () => sound.play("warning")),
      events.on("SERVER_ON_FIRE", () => sound.play("fire")),
      events.on("SERVER_CRASHED", () => sound.play("crash")),
      events.on("TRAFFIC_SURGE_STARTED", () => sound.play("surge")),
      events.on("TRAFFIC_SURGE_ENDED", () => sound.play("surgeEnd")),
      events.on("DEMAND_ARRIVED", () => sound.play("demand")),
      events.on("FEATURE_BUILD_STARTED", () => sound.play("buildStart")),
      events.on("FEATURE_BUILD_COMPLETED", () => sound.play("buildComplete")),
      events.on("FEATURE_SHIPPED", () => sound.play("ship")),
      events.on("BUG_FILED", () => sound.play("bugFiled")),
      events.on("BUG_FIXED", () => sound.play("bugFixed")),
      events.on("BUG_ESCAPED", () => sound.play("bugEscaped")),
      events.on("CAMPAIGN_STARTED", () => sound.play("campaignStart")),
      events.on("CONTRACT_OFFERED", () => sound.play("contractOffer")),
      events.on("CONTRACT_COMPLETED", () => sound.play("contractComplete")),
      events.on("CONTRACT_FAILED", () => sound.play("contractFail")),
      events.on("RIVAL_CAMPAIGN_STARTED", () => sound.play("rivalCampaign")),
      events.on("TRUST_CHANGED", () => sound.play("trust")),
      events.on("GAME_VICTORY", () => sound.play("victory")),
      events.on("GAME_DEFEAT", () => sound.play("defeat")),
    ];

    loop.start((state) => {
      if (state.tick === 0) {
        peakHeatRef.current = 0;
      } else {
        peakHeatRef.current = Math.max(peakHeatRef.current, state.server.heat);
      }
      if (viewRef.current === "server-room") {
        renderer.draw(state, input.drag);
      } else if (viewRef.current === "product-board") {
        board.draw(state, boardInput.drag);
      } else {
        world.draw(state);
      }
      setSnapshot(state);
      setPeakHeat(peakHeatRef.current);

      if (state.phase !== "running" && !resultAppliedRef.current) {
        resultAppliedRef.current = true;
        const cur = metaRef.current;
        if (cur) {
          const { meta: next, delta } = applyShiftResult(
            cur,
            shiftOutcomeFrom(state),
            Date.now(),
          );
          commitMeta(next);
          setLastDelta(delta);
        }
      }
    });

    return () => {
      loop.stop();
      input.detach();
      boardInput.detach();
      worldInput.detach();
      renderer.destroy();
      for (const unsub of soundUnsubs) unsub();
      loopRef.current = null;
      rendererRef.current = null;
    };
  }, [screen, getSound, commitMeta]);

  const handleEnterHq = () => {
    const sound = getSound();
    sound.unlock();
    sound.play("click");
    screenRef.current = "hq";
    setScreen("hq");
  };

  const handleRestart = () => {
    getSound().play("click");
    resultAppliedRef.current = false;
    setLastDelta(null);
    loopRef.current?.restart();
  };

  const handleReturnToHq = () => {
    getSound().play("click");
    screenRef.current = "hq";
    setScreen("hq");
  };

  const handleViewChange = (next: ViewKind) => {
    getSound().play("click");
    setView(next);
  };

  const handleToggleMute = () => {
    const sound = getSound();
    sound.setMuted(!sound.isMuted());
    setMuted(sound.isMuted());
    sound.play("click");
  };

  const leagueName = meta ? leagueFor(meta).name : "";

  return (
    <main className="game-shell">
      <div className="game-title">
        <h1>ORGBATTLES</h1>
        <span>Build your guild HQ · keep production alive · outgrow rival clans</span>
      </div>

      {screen !== "title" && (
        <div className="top-controls">
          {screen === "shift" && (
            <ViewTabs view={view} onChange={handleViewChange} snapshot={snapshot} />
          )}
          {screen === "hq" && meta && (
            <><span className="hq-pill">GUILD HQ — {leagueName}</span><Link className="studio-entry" href="/">Founder Studio →</Link></>
          )}
          <button
            className={`mute-button ${muted ? "muted" : ""}`}
            onClick={handleToggleMute}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
          >
            <IconSound muted={muted} />
          </button>
        </div>
      )}

      <div className="canvas-wrap">
        <canvas ref={canvasRef} width={960} height={540} className="game-canvas" />
        {screen === "title" && (
          <TitleScreen onStart={handleEnterHq} muted={muted} onToggleMute={handleToggleMute} />
        )}
        {screen === "shift" && snapshot && (
          <Hud
            snapshot={snapshot}
            onRestart={handleRestart}
            onReturnToHq={handleReturnToHq}
            peakHeat={peakHeat}
            lastDelta={lastDelta}
          />
        )}
      </div>

      {screen === "hq" && (
        <div className="role-strip">
          <span>
            <b>HQ</b> — upgrade buildings with cash; your base fights the next shift
          </span>
          <span>
            <b>OFFLINE</b> — upgrades &amp; idle income keep counting while away
          </span>
          <span>
            <b>RUN SHIFT</b> — earn cash, users &amp; trophies in the 60s defense round
          </span>
          {shiftBlocked && <span className="shift-blocked">{SHIFT_BLOCKED_REASON}</span>}
        </div>
      )}
      {screen === "shift" && (
        <div className="role-strip">
          <span>
            <b>ARCHITECT</b> — your base auto-deploys Cache / Load Balancer
          </span>
          <span>
            <b>PM</b> — build &amp; ship features, squash bugs on the Product Board
          </span>
          <span>
            <b>GROWTH</b> — launch campaigns &amp; close contracts on the World Map
          </span>
        </div>
      )}
    </main>
  );
}
