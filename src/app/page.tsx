"use client";

import { useEffect, useRef, useState } from "react";
import type { SimulationState } from "@/types";
import { LocalLoop } from "@/network/LocalLoop";
import { CanvasRenderer } from "@/renderer/CanvasRenderer";
import { attachInput } from "@/renderer/input";
import { Hud } from "@/renderer/ui/Hud";

export default function GamePage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<LocalLoop | null>(null);
  const [snapshot, setSnapshot] = useState<SimulationState | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const loop = new LocalLoop(Date.now() & 0xffffffff);
    loopRef.current = loop;
    const renderer = new CanvasRenderer(canvas, loop.events);
    const input = attachInput(canvas, {
      getSnapshot: () => loop.state,
      dispatch: (command) => loop.dispatch(command),
    });

    loop.start((state) => {
      renderer.draw(state, input.drag);
      setSnapshot(state);
    });

    return () => {
      loop.stop();
      input.detach();
      renderer.destroy();
      loopRef.current = null;
    };
  }, []);

  return (
    <main className="game-shell">
      <div className="game-title">
        <h1>ORGBATTLES</h1>
        <span>Heat &amp; Rescue — keep production alive for 60 seconds</span>
      </div>
      <div className="canvas-wrap">
        <canvas ref={canvasRef} width={960} height={540} className="game-canvas" />
        {snapshot && (
          <Hud
            snapshot={snapshot}
            onShip={() => loopRef.current?.dispatch({ type: "SHIP_FEATURE" })}
            onRestart={() => loopRef.current?.restart()}
          />
        )}
      </div>
      <div className="role-strip">
        <span>
          <b>ARCHITECT</b> — drag Cache / Load Balancer onto the pipe
        </span>
        <span>
          <b>PM</b> — ship the feature when market demand appears
        </span>
      </div>
    </main>
  );
}
