"use client";

import { useEffect, useRef, useState } from "react";
import type { SimulationState } from "@/types";
import { LocalLoop } from "@/network/LocalLoop";
import { CanvasRenderer } from "@/renderer/CanvasRenderer";
import { ProductBoardRenderer } from "@/renderer/ProductBoardRenderer";
import { attachInput } from "@/renderer/input";
import { attachBoardInput } from "@/renderer/boardInput";
import { Hud } from "@/renderer/ui/Hud";
import { ViewTabs, type ViewKind } from "@/renderer/ui/ViewTabs";

export default function GamePage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<LocalLoop | null>(null);
  const rendererRef = useRef<CanvasRenderer | null>(null);
  const [snapshot, setSnapshot] = useState<SimulationState | null>(null);
  const [view, setView] = useState<ViewKind>("server-room");
  const viewRef = useRef<ViewKind>("server-room");

  useEffect(() => {
    viewRef.current = view;
    if (view !== "server-room") {
      rendererRef.current?.resetEffects();
    }
  }, [view]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const loop = new LocalLoop(Date.now() & 0xffffffff);
    loopRef.current = loop;
    const renderer = new CanvasRenderer(canvas, loop.events);
    rendererRef.current = renderer;
    const board = new ProductBoardRenderer(canvas);
    const input = attachInput(canvas, {
      getSnapshot: () => loop.state,
      dispatch: (command) => loop.dispatch(command),
      isActive: () => viewRef.current === "server-room",
    });
    const boardInput = attachBoardInput(canvas, {
      getSnapshot: () => loop.state,
      dispatch: (command) => loop.dispatch(command),
      isActive: () => viewRef.current === "product-board",
    });

    loop.start((state) => {
      if (viewRef.current === "server-room") {
        renderer.draw(state, input.drag);
      } else {
        board.draw(state, boardInput.drag);
      }
      setSnapshot(state);
    });

    return () => {
      loop.stop();
      input.detach();
      boardInput.detach();
      renderer.destroy();
      loopRef.current = null;
      rendererRef.current = null;
    };
  }, []);

  return (
    <main className="game-shell">
      <div className="game-title">
        <h1>ORGBATTLES</h1>
        <span>Heat &amp; Rescue — keep production alive for 60 seconds</span>
      </div>
      <ViewTabs view={view} onChange={setView} snapshot={snapshot} />
      <div className="canvas-wrap">
        <canvas ref={canvasRef} width={960} height={540} className="game-canvas" />
        {snapshot && <Hud snapshot={snapshot} onRestart={() => loopRef.current?.restart()} />}
      </div>
      <div className="role-strip">
        <span>
          <b>ARCHITECT</b> — drag Cache / Load Balancer onto the pipe
        </span>
        <span>
          <b>PM</b> — build &amp; ship features, squash bugs on the Product Board
        </span>
      </div>
    </main>
  );
}
