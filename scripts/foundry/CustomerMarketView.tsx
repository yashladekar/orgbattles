import { marketSize, nextDemand, type CustomerMarket } from "./customers";
import { serviceFee } from "./service";
export function CustomerMarketView({
  market,
  run,
}: {
  market: CustomerMarket;
  run: () => void;
}) {
  const { ours, rival, last } = market;
  const open = marketSize - ours - rival;
  return (
    <section className="customerMarket" aria-label="Customer market">
      <header>
        <b>Customer market</b>
        <span>Day {market.day}</span>
      </header>
      <div className="marketSeats" aria-hidden="true">
        {Array.from({ length: marketSize }, (_, i) => (
          <i
            key={i}
            data-owner={
              i < ours ? "studio" : i < ours + rival ? "rival" : "open"
            }
          />
        ))}
      </div>
      <div className="marketLegend">
        <span>{ours} yours</span>
        <span>{rival} with rival</span>
        <span>{open} undecided</span>
      </div>
      <div aria-live="polite">
        {last ? (
          <>
            <p>
              {last.retained} stayed · {last.switched} switched to the rival
              {last.trial
                ? last.acquired
                  ? last.trialFromRival
                    ? " · 1 won back"
                    : " · 1 new customer"
                  : last.trialFromRival
                    ? " · trial stayed with rival"
                    : " · trial chose rival"
                : ""}
              .
            </p>
            {last.fault && <p>Service issue · {last.fault}</p>}
            <p>
              Earned ${ours * serviceFee} today · ${market.receipts} to date
            </p>
          </>
        ) : (
          <p>
            Serve your first customer and a visitor. A successful trial brings
            the visitor back tomorrow. A failed request sends the customer to
            the rival.
          </p>
        )}
      </div>
      <button className="go" onClick={run}>
        Open day {market.day + 1} · {nextDemand(market)} requests
      </button>
    </section>
  );
}
