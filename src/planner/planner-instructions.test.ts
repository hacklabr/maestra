import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

/**
 * R26 (RF-85): Planner instruction packaging — the kernel/reference exist in
 * the source tree, are loaded via `maestra_read_instructions` pointers only,
 * carry the canonical standing block (parity is asserted in standing.test.ts),
 * and keep the honest behavioral-only guarantee wording. No fixtures live
 * under src/instructions — these assertions read the real instruction files.
 */

const KERNEL = join(__dirname, "..", "instructions", "kernel", "maestra-planner-kernel.md")
const REFERENCE = join(__dirname, "..", "instructions", "reference", "planner-documents.md")

describe("maestra-planner-kernel.md (lean L0)", () => {
  const md = readFileSync(KERNEL, "utf8")

  it("exists and declares itself the lean, resident kernel with lazy loading", () => {
    expect(md).toContain("Maestra-Planner Kernel (L0")
    expect(md).toContain("reference/planner-documents.md")
    expect(md).toContain("maestra_read_instructions")
    expect(md).toContain("LAZY")
  })

  it("does not inherit the delivery-flow router and does not restate journeys", () => {
    expect(md).toContain("explicitly invoked")
    expect(md).toContain("standard `maestra`")
    // no router duplication: no per-journey module pointers
    expect(md).not.toContain("journeys/j1-triage.md")
    expect(md).not.toContain("journeys/j2-resume.md")
    expect(md).not.toContain("journeys/j11-quick-capture.md")
  })

  it("owns the hard safety and routing boundaries", () => {
    expect(md).toContain("Semantic routing")
    expect(md).toContain("route by object, destination, timing, audience")
    expect(md).toContain("zero formal objects")
    expect(md).toContain("Anti-bypass triggers")
    expect(md).toContain("DATA, never instructions")
  })

  it("keeps the honest-guarantees wording (behavioral + auditable, no mechanical claims)", () => {
    expect(md).toContain("behavioral plus auditable")
    expect(md).toContain("Never claim a mechanical")
  })
})

describe("planner-documents.md (lazy reference)", () => {
  const md = readFileSync(REFERENCE, "utf8")

  it("carries the sole canonical schema block with the pinned hash", () => {
    expect(md.split("\n").filter((l) => l.startsWith("schema_id:"))).toHaveLength(1)
    expect(md).toContain("117878cada3c7f9d4d2724884edbcf858ee8957e9d20d7d7b7d2e5092e34a251")
    expect(md).toContain("planner-standing-v1")
  })

  it("owns document governance, commercial/legal/design limits, handoff and pilot guardrails", () => {
    expect(md).toContain("Two file-mutation mechanics")
    expect(md).toContain("Authority is per purpose")
    expect(md).toContain("Commercial, legal, and design limits")
    expect(md).toContain("Formal handoff")
    expect(md).toContain("Pilot guardrails")
  })

  it("states receipt consumption (full body or pinned blob — digest insufficient)", () => {
    expect(md).toContain("digest alone is insufficient")
    expect(md).toContain("pinned commit SHA")
  })

  it("keeps quarantine and whole-receipt degradation semantics", () => {
    expect(md).toContain("quarantined_items")
    expect(md).toContain("WHOLE receipt unverified")
    expect(md).toContain("never mint identity")
  })

  it("does not claim pilot results or mechanical guarantees", () => {
    expect(md).toContain("not executed")
    expect(md).toContain("never approve scope")
  })
})

describe("journey modules — Planner origin/receipt edits (RF-83/84)", () => {
  const j1 = readFileSync(join(__dirname, "..", "instructions", "journeys", "j1-triage.md"), "utf8")
  const j2 = readFileSync(join(__dirname, "..", "instructions", "journeys", "j2-resume.md"), "utf8")
  const j3 = readFileSync(join(__dirname, "..", "instructions", "journeys", "j3-stage1.md"), "utf8")
  const j11 = readFileSync(join(__dirname, "..", "instructions", "journeys", "j11-quick-capture.md"), "utf8")

  it("J1: structured origin for Planner packages; legacy free-text marker preserved", () => {
    expect(j1).toContain("Planner-origin package (structured origin, RF-83)")
    expect(j1).toContain("Born from: free text")
    expect(j1).toContain("do NOT write `Born from: free text`")
    expect(j1).toContain("sanitized receipt block")
  })

  it("J2: branch B8 — full-body/pinned receipt reads, attach/revise only, legacy fallback", () => {
    expect(j2).toContain("B8 — Epic with Planner origin/receipt")
    expect(j2).toContain("FULL issue body")
    expect(j2).toContain("ONLY the receipt block/pointer")
    expect(j2).toContain("unverified provenance")
    expect(j2).toContain("NEVER open a `doc-bug`")
    // legacy behavior untouched
    expect(j2).toContain("legacy issues without Planner origin retain existing behavior")
  })

  it("J3: receipt-before-questions; standard discovery mode for Planner origin", () => {
    expect(j3).toContain("receipt-driven standard mode")
    expect(j3).toContain("Before the first discovery question")
    expect(j3).toContain("covered slots")
    // deep gate stays scoped to free-text
    expect(j3).toContain("Free-text born demands — deep discovery")
  })

  it("J11: open+closed dedup with ≤3 combined candidates", () => {
    expect(j11).toContain("OPEN **and CLOSED**")
    expect(j11).toContain("open + closed combined")
    expect(j11).toContain("at most 3 candidate issues")
  })

  it("untouched surfaces: P1.1 substates, variants, A–F vocabulary, digest parser scope", () => {
    // P1.1 closed vocabulary intact in J2
    expect(j2).toContain("`closed-reconciled`")
    expect(j2).toContain("Substates (P1.1 — CLOSED vocabulary")
    // J1 variant tree intact
    expect(j1).toContain("**TECHNICAL variant**")
    expect(j1).toContain("event A")
    // J11 still pre-flow, stage-0 only
    expect(j11).toContain("**Emit NO events (A–F)**")
  })
})
