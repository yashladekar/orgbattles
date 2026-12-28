"use client";
import { Base } from "./Base";
import { freshGuild } from "./forecast";
import type { ReactNode } from "react";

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
import { attachInput } from "@/renderer/input";
import { attachBoardInput } from "@/renderer/boardInput";
import { attachWorldInput } from "@/renderer/worldInput";
import { Hud } from "@/renderer/ui/Hud";
import { ViewTabs, type ViewKind } from "@/renderer/ui/ViewTabs";

type Screen = "hq" | "shift";

function IconSound({ muted }: { muted: boolean }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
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

export function GuildGame({ office }: { office: ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<LocalLoop | null>(null);
  const rendererRef = useRef<CanvasRenderer | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);
  const peakHeatRef = useRef(0);
  const metaRef = useRef<MetaState | null>(null);
  const screenRef = useRef<Screen>("hq");
  const viewRef = useRef<ViewKind>("server-room");
  const resultAppliedRef = useRef(false);
  const shiftConfigRef = useRef<ShiftConfig | null>(null);

  const [round, newRound] = useState(0);
  const [screen, setScreen] = useState<Screen>("hq");
  const [meta, setMeta] = useState<MetaState | null>(null);
  useEffect(() => {
    const loaded = loadMeta(),
      now = Date.now();
    const next = loaded ? tickMeta(loaded, now) : freshGuild(now);
    const timer = setTimeout(() => {
      metaRef.current = next;
      setMeta(next);
    }, 0);
    return () => clearTimeout(timer);
  }, []);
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
    const ready = tickMeta(cur, Date.now());
    const config = buildShiftConfig(ready);
    if (!config) {
      getSound().play("deny");
      setShiftBlocked(true);
      return;
    }
    shiftConfigRef.current = config;
    setShiftBlocked(false);
    commitMeta(ready);
    setSnapshot(null);
    getSound().unlock();
    getSound().play("click");
    setView("server-room");
    viewRef.current = "server-room";
    screenRef.current = "shift";
    setScreen("shift");
    newRound((v) => v + 1);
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
            tickMeta(cur, Date.now()),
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
  }, [screen, getSound, commitMeta, round]);

  const handleRestart = () => {
    startShift();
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

  const sound = (
    <button
      className="mute-button"
      onClick={handleToggleMute}
      aria-label={muted ? "Unmute sound" : "Mute sound"}
    >
      <IconSound muted={muted} />
    </button>
  );
  if (screen === "hq")
    return meta ? (
      <Base
        meta={meta}
        office={office}
        sound={sound}
        blocked={shiftBlocked ? SHIFT_BLOCKED_REASON : ""}
        run={startShift}
        reset={() => {
          clearMeta();
          commitMeta(freshGuild(Date.now()));
          setShiftBlocked(false);
        }}
        upgrade={(id) => {
          const now = Date.now(),
            cur = metaRef.current;
          if (!cur) return;
          const result = startUpgrade(tickMeta(cur, now), id, now);
          getSound().unlock();
          getSound().play(result.ok ? "upgradeStart" : "deny");
          commitMeta(result.meta);
        }}
        move={(id, x, y) => {
          const cur = metaRef.current;
          if (cur) commitMeta(repositionBuilding(cur, id, x, y));
        }}
      />
    ) : (
      <main className="guild" />
    );
  return (
    <main className="game-shell liveShift">
      <div className="top-controls">
        <ViewTabs view={view} onChange={handleViewChange} snapshot={snapshot} />
        {sound}
      </div>
      <div className="canvas-wrap">
        <canvas
          ref={canvasRef}
          width={960}
          height={540}
          className="game-canvas"
        />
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

      <div className="shiftHelp">
        {view === "server-room"
          ? "Tap a module to disconnect it. Drag its card onto the pipe to restore it."
          : view === "product-board"
            ? "Build and ship requested features. Clear bugs before they escape."
            : "Launch campaigns and close contracts to gain users."}
      </div>
    </main>
  );
}
