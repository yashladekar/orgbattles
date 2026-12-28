import { useEffect, useRef, useState } from "react";
type Lesson = [string, string, string, () => void];
export function Guide({ area, lessons }: { area: string; lessons: Lesson[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [i, go] = useState(0);
  const [title, help, label, action] = lessons[i];
  const key = "orgbattle.guide." + area;
  useEffect(() => {
    try {
      if (localStorage.getItem(key) || location.hash.includes("duel=")) return;
    } catch {}
    ref.current?.showModal();
  }, [key]);
  return (
    <>
      <button
        aria-label="Open guide"
        onClick={() => {
          go(0);
          ref.current?.showModal();
        }}
      >
        Guide
      </button>
      <dialog
        ref={ref}
        aria-label={area + " guide"}
        className="firstRun"
        onClose={() => {
          try {
            localStorage.setItem(key, "seen");
          } catch {}
        }}
      >
        <style>{`
 dialog.firstRun.firstRun{margin:auto;border:3px solid #221c37;border-radius:24px;background:linear-gradient(#484776,#26203f);box-shadow:inset 0 2px #ffffff44,0 6px #171332,0 16px 60px #1c123780;color:#fff9e7;width:min(430px,94vw);max-height:92dvh;padding:22px;text-align:left;font:700 15px/1.45 system-ui;overflow:auto}
 .firstRun::backdrop{background:#18132e73}
 .firstRun .tourTop,.firstRun .tourBar{display:flex;align-items:center;justify-content:space-between;gap:8px}
 .firstRun .tourTop{color:#a4efde;font-size:13px}
 .firstRun .tourBar{margin:12px 0 18px}
 .firstRun .tourBar span{height:5px;flex:1;border-radius:3px}
 .firstRun.firstRun h2{font:900 25px/1.1 system-ui;margin:0;color:#ffe298}
 .firstRun.firstRun p{font:600 16px/1.5 system-ui;color:#f8f2ff;margin:12px 0 20px}
 .firstRun.firstRun button{padding:9px 12px;font:750 14px system-ui;background:#30294c;color:#fff;border:1px solid #817ca7;border-radius:10px;cursor:pointer}
 .firstRun.firstRun button.primary{background:linear-gradient(#ffdf84,#ff9c37);color:#382236;box-shadow:0 3px #a55024;border:1px solid #f9c866}
 `}</style>
        <div className="tourTop">
          {area} · {i + 1} / {lessons.length}
          <button onClick={() => ref.current?.close()}>Skip guide</button>
        </div>
        <div className="tourBar">
          {lessons.map(([name], n) => (
            <span
              key={name}
              style={{ background: n <= i ? "#85e5c7" : "#646288" }}
            />
          ))}
        </div>
        <div aria-live="polite">
          <h2>{title}</h2>
          <p>{help}</p>
        </div>
        <div className="tourTop">
          {i > 0 && <button onClick={() => go(i - 1)}>Back</button>}
          <button
            className="primary"
            onClick={() => {
              ref.current?.close();
              action();
            }}
          >
            {label}
          </button>
          <button
            onClick={() =>
              i === lessons.length - 1 ? ref.current?.close() : go(i + 1)
            }
          >
            {i === lessons.length - 1 ? "Done" : "Next →"}
          </button>
        </div>
      </dialog>
    </>
  );
}
