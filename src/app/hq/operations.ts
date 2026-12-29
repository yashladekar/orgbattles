// Synthetic incidents only. Every sample is reproducible from the player's choices.
export const cases = [
  {
    name: "Disk at capacity",
    level: "Easy",
    area: "Storage",
    story:
      "Invoice exports stop after the nightly backup. Keep the invoices and leave at least 15 GB free on the 100 GB disk after the next 6 hours.",
    hints: [
      "Compare how much space each file uses. Check how fast the log grows.",
      "Archive the old backup and rotate the growing log to limit its size.",
    ],
    lesson:
      "Archiving frees space once. Rotation limits how much disk a growing log can use.",
  },
  {
    name: "Rush-hour backlog",
    level: "Medium",
    area: "Capacity",
    story:
      "Checkout and search share five workers. Clear both queues by minute 6 without letting either exceed 30 jobs.",
    hints: [
      "Each worker handles 6 jobs per minute. Compare the incoming rates to the worker split.",
      "Move two workers from search to checkout. Recheck both queues.",
    ],
    lesson:
      "Capacity needs to follow demand. Moving too many workers to checkout just shifts the backlog to search.",
  },
  {
    name: "Bad rollout",
    level: "Hard",
    area: "Release",
    story:
      "Customers see errors after a rollout. Complete 100 requests per minute for 6 minutes with zero errors. Keep each replica within capacity.",
    hints: [
      "Compare each replica’s release and failure count. A single healthy replica can serve only 60 requests per minute.",
      "Drain the faulty replica, roll it back to v1, then split traffic evenly.",
    ],
    lesson:
      "Drain traffic before replacing a release. Bring the replica back gradually so its peer is no longer overloaded.",
  },
];
export type Settings = {
  archived: boolean;
  rotate: boolean;
  workers: number;
  share: number;
  rollback: boolean;
};
export const initial: Settings = {
  archived: false,
  rotate: false,
  workers: 1,
  share: 50,
  rollback: false,
};
export function measure(id: number, s: Settings) {
  const readings = Array.from({ length: 7 }, (_, t) => {
    if (id === 0) {
      const log = s.rotate ? 12 : 12 + 4 * t;
      const used = 60 + (s.archived ? 0 : 26) + log;
      return {
        a: Math.min(100, used),
        b: Math.max(0, 100 - used),
        failed: used >= 100,
      };
    }
    if (id === 1) {
      const a = Math.max(0, 12 + t * (16 - 6 * s.workers));
      const b = Math.max(0, 6 + t * (10 - 6 * (5 - s.workers)));
      return { a, b, failed: a > 30 || b > 30 };
    }
    const a = Math.max(0, 100 - s.share - 60);
    const b = s.rollback ? Math.max(0, s.share - 60) : s.share;
    return { a, b, failed: a + b > 0 };
  });
  const last = readings[6];
  const ok =
    !readings.some((r) => r.failed) &&
    (id === 0 ? last.b >= 15 : id === 1 ? last.a + last.b === 0 : true);
  const detail =
    id === 0
      ? last.b + " GB free after 6 hours"
      : id === 1
        ? last.a + " checkout and " + last.b + " search jobs left"
        : (last.a + last.b) * 6 + " failures in 600 requests";
  return { ok, readings, detail };
}
