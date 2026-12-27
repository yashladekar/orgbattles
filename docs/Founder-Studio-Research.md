# OrgBattles • Founder Studio research and playtest guide

## Decision

Start with a customer reporting a specific failure. The player can reproduce it on demand, change an executable workflow, and replay the same inputs. Nobody has to answer a trivia question or beat a clock. Time exists in the project plan, so choosing to add a specialist still matters. Keep the legacy shift available as an optional arcade mode.

This is a design synthesis and engineering prototype. We have automated evidence about the rules and interface. We have no measured evidence yet that students learn more or professionals enjoy it. In particular, all economic constants, scoring weights and demand curves are invented for the game. They are not production sizing or hiring advice.

## What the evidence changed

| Evidence | Interpretation for OrgBattles | Implemented or proposed |
|---|---|---|
| [Factorio player discussion about optimization paralysis](https://www.reddit.com/r/factorio/comments/1i0i4zn) and [crafting discussion about automation](https://www.reddit.com/r/gamedesign/comments/1ylc1f0/how_much_automation_do_you_want_in_crafting_and/) | Some participants experience pressure to perfect the whole system at once. Others value time to plan between actions. These are qualitative anecdotes from self-selected participants. | Implemented one highlighted next desk, reversible edits, no timers and optional optimization after acceptance. |
| [An engineer's onboarding account and discussion](https://www.reddit.com/r/ExperiencedDevs/comments/1e0jr0o) | Pairing and the quality of a handoff can affect how quickly a new teammate can investigate an unfamiliar system. One thread cannot define a universal onboarding sequence. | Implemented a reproducible ticket, version log and sign-off gate. Proposed mentor replay with a senior teammate's notes. |
| [Factorio playtesting notes](https://www.factorio.com/blog/post/fff-160) and [undo history design](https://www.factorio.com/blog/post/fff-412) | Teach the shortcut when it matters. Make experimentation reversible. | Implemented desk-specific explanations and undo. Next experiment is a before/after diff for blueprint imports. |
| [Zachtronics design interview](https://www.gamedeveloper.com/business/dev-q-a-zachtronics-team-on-building-personality-into-puzzles) | A working solution can be intrinsically rewarding. Optimization and comparison can come after the first success. | Acceptance is separate from the optional shared challenge. Both reservation + issue and indivisible claim + issue can solve the first case. |
| [Wouters and colleagues, meta-analysis](https://research-portal.uu.nl/en/publications/a-meta-analysis-of-the-cognitive-and-motivational-effects-of-seri/) | Instructional support, multiple sessions and group work deserve testing. Game mechanics alone do not guarantee motivation. | Implemented concrete feedback, later recurrence and team play. Proposed transfer tests below. |
| [PostgreSQL row locks](https://www.postgresql.org/docs/current/explicit-locking.html) | A read can become stale. Conflicting operations on one item require coordination. | The toy simulator interleaves two buyers step by step. A per-seat hold excludes a conflicting sale. It does not emulate transactions, isolation levels, deadlocks or all possible interleavings. |
| [Stripe on idempotency](https://stripe.com/blog/idempotency) | A server can succeed before its response reaches the client. The repeat request should recover the same result. | Arena replays a lost response. For this fixture a buyer and seat identify one order. A real application would need a distinct operation identifier. |
| [Google SRE on overload](https://sre.google/sre-book/handling-overload/) and [testing beyond capacity](https://sre.google/sre-book/service-best-practices/) | A queue buys time and can still overflow. Adding a worker may leave the shared constraint in place. | Finite queues, per-wave loss and a shared data tier. The cache only models repeat reads. Seat writes must still go through the booking rules. |
| [GitHub's October 2018 incident analysis](https://github.blog/news-insights/company-news/oct21-post-incident-analysis/) | Regional promotion, latency and delayed work complicate recovery. An incident can outlast the triggering event. | Proposed follow-up where a second venue initially looks recovered but still has a backlog. Decide when to reopen sales and explain why. |
| [Incident response roles](https://sre.google/workbook/incident-response/) and [postmortem culture](https://sre.google/sre-book/postmortem-culture/) | A coordinator, operator and communicator need a shared incident picture. Review the conditions that made failure possible. | Implemented separated responsibilities and evidence for each failed trace. Dedicated communications and a structured post-incident review remain future work. |
| [DORA work-in-process limits](https://dora.dev/capabilities/wip-limits/) | A staffing decision should change which tasks can proceed in parallel. Splitting every task between more people does not automatically improve throughput. | A specialist changes the schedule by overlapping work. No always-on shifts or attendance penalties. |
| [SPACE developer productivity research](https://www.microsoft.com/en-us/research/publication/the-space-of-developer-productivity-theres-more-to-it-than-you-think/) | Avoid treating activity count as evidence of effective work. | No points for clicks, hours or churn. Project scoring separates value to the customer, costs, time, behavior and planning. The scores are design choices, not employee assessments. |

### X research limitations

Searches for automation playtests, factory game quality-of-life, puzzle difficulty and blameless incident reviews on X mostly surfaced unrelated trends or profile summaries. [An automation developer profile](https://x.com/GSGBen/with_replies) is a lead for future interviews only. No relevant post thread was verifiable enough to attribute a player preference to X. Do not treat search ranking, likes or a profile bio as evidence of demand.

## Worked examples for reviewers

1. **Concurrency.** Run the inherited lookup → issue workflow. Asha and Dev both read A12 as free before either issues. Both receive a ticket. Replace the lookup with a reservation before issuing, or use an indivisible claim. Replay the distinct-seat trace to guard against refusing every sale.
2. **Regression.** A previously adequate reservation can block an expired checkout. Recover the original receipt before rejecting a repeat request. Run every earlier trace after editing. The code tests outcomes instead of comparing the visible block list against a single solution.
3. **Launch.** At national scale an app serves four requests per wave. Three apps give 12, but without the read cache the database allows only six. With the cache the effective ceiling is 12. Waves of 13, 15 and 12 produce waiting counts of 1, 4 and 4 when four places are available. Later slack drains them. A fourth app is another viable, more expensive design. The closing wave discards anything still waiting.
4. **Delivery.** The first chapter using reserve → issue with a solo founder, one app, no cache, no queue, an $800 quote and an eight-day promise costs $265 and leaves $535. Unaccepted work earns zero. Career invoices can be collected once. Practice has no financial penalty.
5. **Handoff.** Assign Developer, Operations and QA. Have the lead publish a new bid after QA approval. The prior approval becomes stale. Require a new review. The lead covers absent specialists, a concession to small groups.

## Balance questions and next playtests

Before work on additional professions, recruit a small mixed group of beginners and working engineers. Watch first, then ask what they expected. Do not ask participants to disclose confidential employer incidents. Measure trends separately for both groups.

| Trial | Observe | What would justify a change |
|---|---|---|
| First play without instruction | Time to a first replay, where users hesitate, whether they can identify who got which ticket | If players guess without watching, slow down the conflict and mark both claims in the same trace. |
| Transfer one day later | Give a new problem with two couriers claiming the same parcel. Ask players to build a fix and demonstrate independent orders. | If they can copy a sequence but cannot explain the conflict, add an alternate interleaving and fewer hints. |
| Optimization after acceptance | Does the player voluntarily try a cheaper design? Can they explain the tradeoff? | If a single design always dominates, tune cost, reliability or scope instead of adding mandatory grinding. |
| Friendly co-op | Observe wrong-revision sign-offs, idle time and how players explain handoffs. | If reviewers wait, let them prepare cases while developers work. |
| Relaxed play | Ask players what felt like work, whether stopping mid-project felt safe and whether they would return without daily rewards. | Prioritize draft recovery, clarity and optional challenge before streaks or rank systems. |

## Remaining product backlog

1. Add client-specific support and recovery, a new demand trace, an explicit rollback and a debrief. Make incident communications an artifact customers actually react to.
2. Add a project manager dependency board, talent interviews and mentoring, understandable payroll, sales negotiation and a balance sheet across multiple projects. Current staffing and fee controls are simplified.
3. Transfer core skills to delivery tracking, subscriptions and other industries. Expand automation from saved plans to reusable tested modules. Add visual design and analytics workstations and sandbox inventions.
4. Add persistent organizations, owner/deputy permissions separate from professional roles, asynchronous cover, specialist tournaments and member portfolios that survive changing guilds. Current rooms are transient.
5. Explore player software licensing, shared libraries, technical conferences, incubators, acquisitions, international offices and a shared virtual economy after moderation, fairness and persistence are designed. These features do not ship in this branch.
6. Revisit the existing HQ arcade economy separately. Its idle-upgrade timing is corrected here, but shift cash and studio earnings remain distinct. Changing old victory conditions and migrating old saves deserve their own playtest.
