# Build and Refactor Lifecycle

Use this lifecycle for authorized multi-stage builds, core rewrites, changes affecting behavior or data contracts across independent responsibilities, or execution-time coupling and patch loops. Skip it for isolated simple edits without those signals. This lifecycle does not require or automatically invoke a pre-change audit.

## 1. Evidence reuse and product truth

- Reuse applicable evidence, red lines, disproved assumptions, and verification gates from prior audits or investigations. Fill only missing, changed, or newly relevant evidence.
- Anchor on the central user journey before expanding scope:
  - **Greenfield:** establish the smallest complete end-to-end journey through the real entry point.
  - **Brownfield / refactor:** identify existing working journeys to preserve, plus the target change (and failing journey when fixing a defect); use behavior-equivalence checks for pure structural refactors.
  - When aligning with a reference system, state which behaviors must match and which differences are intentionally accepted.
- Defer secondary or peripheral mechanics until the central journey works end-to-end unless they are direct dependencies or explicitly prioritized by the user.

## 2. Data contracts and structural preparation

- Establish single authority per semantic fact and represent valid states and outcomes explicitly at external boundaries before coding feature logic. Avoid heuristic text or regex patches compensating for missing domain structure.
- Separate behavior-preserving structural preparation from behavioral changes when existing coupling obstructs independent implementation or verification. Verify preserved behavior before adding new behavior.
- When a bounded subsystem has an inverted core data representation or foundational invariant and successive fixes keep regressing siblings, consider a scoped Greenfield rewrite (preserving healthy foundations) within authorized scope, or escalate if it exceeds current authorization.

## 3. Single-slice execution and verification

- Deliver one independently verifiable behavioral slice per pass: cut vertically through only the relevant layers, implementing bottom-up within that slice.
- Before implementing consequential slices, derive positive examples and cross-feature interaction counterexamples from external authorities (requirements, reference behavior, recorded failures).
- Verify contract, integration, and real entry point before stacking the next slice (checking target behavior, affected existing behavior, and interaction counterexamples). Distinguish deterministic wiring/payload checks from live model-quality evaluation.
- Once a slice passes, continue autonomously within authorized scope unless the user asked to review design or slices before coding. If core verification fails, stop stacking subsequent features until resolved.
- When a project allows tests, distinct regression risk spans slices or sessions, and no prior decision exists, ask once at startup whether to keep a small retained contract/replay test set. Skip asking when already approved, declined, or forbidden by repo rules; if declined, continue with cleaned-up temporary checks and never block authorized work.

## 4. Structural reconsideration and continuity

- Stop stacking local exceptions when any structural defect appears:
  - a semantic fact acquires multiple authorities;
  - a fix requires mirroring state across additional locations;
  - callers repeatedly interpret the same data differently;
  - fixing one valid scenario regresses a sibling scenario;
  - successive fixes pile special cases onto the same concept without closing the failure class.
- Triage structural findings by authorization:
  - **Within authorized scope and clear ownership:** pause local patching, redesign the owning contract, and continue implementation and verification.
  - **Review-only tasks:** report the structural root cause and recommendation while staying strictly read-only.
  - **Scope expansion, external user-visible contract change, added cost, or major product trade-off:** pause and escalate to the user with concrete options (optionally suggesting a pre-change audit when independent evidence would help).
- Keep cross-session and worker handoffs compact in replies or delegation prompts (goal/journey, authoritative reference pointers, accepted differences, contracts, disproved assumptions, verified/unverified state, next slice). Re-read accessible primary sources on resumption instead of re-asking the user; never auto-create persistent progress ledger files in target repositories.
- During long or multi-agent runs, report concrete completed milestones, current activity, and remaining dependencies; avoid fabricated progress percentages and unexplained silence.
