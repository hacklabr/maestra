# Deviations of round R26 — Maestra-Planner

## Deviation 1 — Variant executed as Minimal instead of Full

- **Planned:** objective criteria pointed to Full (several capabilities/sub-features).
- **Implemented:** Minimal/direct execution of the full approved implementation scope.
- **Reason:** "eu estou na maestra direct e quero implementar tudo aqui em uma única sessão. você coordenará os trabalhos até a conclusão e criação da tag no repositório! dito isso o resto é irrelevante"
- **Decision registered at:** override + Event D on epic [#68](https://github.com/hacklabr/maestra/issues/68).
- **Reference document updated:** `docs/rounds/R26-2026-12-maestra-planner/scope.md` (variant and out-of-scope boundary).

## Deviation 2 — Pilot execution and live verification not performed

- **Planned:** the approved specification defines ordered Gates H/B/P/C including HP-01..HP-20, live tier-1/tier-2 verification and the real three-use pilot.
- **Implemented:** implementation slices, deterministic CI, unit/smoke/dry-eval verification and behavioral instruction integration; pilot and live evidence explicitly excluded from this round.
- **Reason:** human approved the round scope with pilot execution outside it because real uses cannot be fabricated in this session.
- **Decision registered at:** epic [#68](https://github.com/hacklabr/maestra/issues/68), technical design comment and round scope approval.
- **Reference document updated:** `README.md` documents behavioral-only guarantees and does not claim pilot/live results.

## Deviation 3 — Host switch carryover not runtime-verified

- **Planned:** the specification requires implementation verification of exact host carryover on agent switch (OI-T3/HP-16).
- **Implemented:** Planner handoff instructions define the manager-content contract; no live host runtime experiment was executed.
- **Reason:** live host verification belongs to the pending live-verification gate and was excluded from this implementation round.
- **Decision registered at:** epic [#68](https://github.com/hacklabr/maestra/issues/68), technical design comment and round scope approval.
- **Reference document updated:** `README.md` keeps the Planner guarantee behavioral-plus-audited and does not claim host-enforced handoff mechanics.

## Deviation 4 — Bounded journey integration, not all eight journeys

- **Planned:** specification §8 describes consumption across all receiving stages.
- **Implemented:** J1 origin/receipt persistence, J2 attach/read/dispatch contract, J3 receipt-driven discovery, J11 open+closed dedup; J4–J8 keep their existing guards untouched.
- **Reason:** the approved round acceptance criterion named J1/J2/J3/J11 without parser/state regressions; broader per-journey prose changes would expand the release surface beyond the approved scope.
- **Decision registered at:** epic [#68](https://github.com/hacklabr/maestra/issues/68), approved round scope and acceptance criteria.
- **Reference document updated:** `src/instructions/journeys/j1-triage.md`, `j2-resume.md`, `j3-stage1.md`, `j11-quick-capture.md`.
