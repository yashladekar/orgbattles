import {
  balance,
  parts,
  forecast,
  type Operation,
  type Product,
} from "./products";
export function ProductLab({
  state: s,
  profit,
  act,
  lead = true,
  shared = false,
}: {
  state: Product;
  profit: number;
  act: (op: Operation) => void;
  lead?: boolean;
  shared?: boolean;
}) {
  const cash = balance(s, profit),
    f = forecast(s),
    gap = f.build + f.care - cash;
  const tile = (id: number) => {
    const item = parts[id];
    return (
      <button
        key={id}
        aria-pressed={s.draft.includes(id)}
        onClick={() => act({ kind: "toggle", id })}
      >
        <b>
          {item.icon} {item.name}
        </b>
        <span>
          {s.owned.includes(id) ? "Owned" : "$" + item.cost} · ${item.care}/mo
        </span>
        <small>{item.benefit}</small>
      </button>
    );
  };
  return (
    <article className="productLab">
      <div className="capital">
        <b>
          {shared ? "Guild" : "Studio"} · ${cash} cash
        </b>
        <span>$300 seed + ${profit} client profit</span>
        <span>
          Built ${s.spent} · Maintained ${s.upkeep} · Sales ${s.revenue}
        </span>
      </div>
      <p>
        {shared
          ? "Everyone edits this draft. Only the lead spends guild funds."
          : "Pick a core product and connect upgrades. Client deliveries fund your studio."}{" "}
        Pay once to own each part. Only active parts cost upkeep.
      </p>
      <div className="cores">{[0, 1, 2].map(tile)}</div>
      <div className="simMap">
        <small>
          {s.live.length ? "Live · " + parts[s.live[0]].name : "Pre-launch"} ·
          Month {s.month + 1} forecast · {f.season}
        </small>
        <div className="pipeline">
          <span>
            <b>{f.demand}</b> interested
          </span>
          <i>→</i>
          <span>
            <b>
              {f.clients} / {f.capacity}
            </b>{" "}
            hosted
          </span>
          <i>→</i>
          <span>
            <b>${f.price} each</b> ${f.revenue} sales
          </span>
        </div>
        <div className="plugline">
          {s.draft.map((id) => (
            <button
              key={id}
              disabled={id < 3}
              onClick={() => act({ kind: "toggle", id })}
            >
              {parts[id].name}
              {id >= 3 ? " ×" : ""}
            </button>
          ))}
        </div>
        <div className="capacityDots">
          {Array.from({ length: Math.max(f.capacity, f.demand) }, (_, i) => (
            <i
              key={i}
              style={{
                background:
                  i >= f.capacity
                    ? "#ff887f"
                    : i < f.clients
                      ? "#86eacf"
                      : "#4f4868",
              }}
            />
          ))}
        </div>
        <p>
          {f.demand > f.capacity
            ? f.demand -
              f.capacity +
              " clients have no space. " +
              (f.capacity === 10
                ? "Connect an extra server."
                : "Both servers are full.")
            : "All interested clients fit."}{" "}
          Monthly net ${f.revenue - f.care} before construction.
        </p>
      </div>
      <div className="extras">{[3, 4, 5, 6, 7].map(tile)}</div>
      <div className="capital">
        <b>
          Build ${f.build} · Upkeep ${f.care}/mo
        </b>
        {f.changed && (
          <button onClick={() => act({ kind: "reset" })}>Reset draft</button>
        )}
        {lead && (
          <button
            className="gold"
            disabled={gap > 0}
            onClick={() => act({ kind: f.changed ? "launch" : "month" })}
          >
            {f.changed
              ? (s.live.length ? "Deploy changes" : "Launch product") +
                " · $" +
                f.build
              : "Run month " + (s.month + 1) + " →"}
          </button>
        )}
      </div>
      {gap > 0 && (
        <p className="failure">
          Short by ${gap} including one month of upkeep. Disconnect upgrades or
          earn client profit.
        </p>
      )}
      <p aria-live="polite">
        {s.last || "No costs until launch."} · Nothing runs while you’re away.
      </p>
    </article>
  );
}
