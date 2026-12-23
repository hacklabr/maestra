import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import YAML from "yaml"
import {
  PLANNER_STANDING_SCHEMA,
  STANDING_SCHEMA_PIN,
  canonicalStandingBlockHash,
  renderStanding,
  validateStandingItem,
  validateStandingReceipt,
  type StandingItemInput,
} from "./standing.js"

const REFERENCE_DOC = join(__dirname, "..", "instructions", "reference", "planner-documents.md")

/** Valid base item (contract-stated + manager-reported + unassessed). */
function item(over: Record<string, unknown> = {}): StandingItemInput {
  return {
    item_id: "I1",
    term: "Relatórios mensais",
    class: "contract-stated",
    applicability: "unassessed",
    evidence_basis: "manager-reported",
    scope_decision: "unreviewed",
    source_ref: "contrato-v1.md §3",
    ...over,
  }
}

describe("PLANNER_STANDING_SCHEMA mirrors the canonical block", () => {
  const source = readFileSync(REFERENCE_DOC, "utf8")

  it("parses the fenced block and deep-equals the structured constants", () => {
    const lines = source.split("\n")
    const start = lines.findIndex((l) => l.startsWith("schema_id:"))
    expect(start).toBeGreaterThan(-1)
    let close = start + 1
    while (!/^~~~\s*$/.test(lines[close])) close++
    const parsed = YAML.parse(lines.slice(start, close).join("\n"))
    expect(parsed).toEqual({ ...PLANNER_STANDING_SCHEMA })
  })

  it("the canonical block hash matches the pinned SHA-256", () => {
    const parity = canonicalStandingBlockHash(source)
    expect(parity.found).toBe(true)
    expect(parity.matchesPin).toBe(true)
    expect(parity.hash).toBe(STANDING_SCHEMA_PIN)
  })

  it("rejects sources without exactly one schema_id line", () => {
    expect(() => canonicalStandingBlockHash("schema_id: a\nschema_id: b")).toThrow()
  })
})

describe("validateStandingItem (strict validator)", () => {
  it("accepts a fully valid item", () => {
    expect(validateStandingItem(item())).toEqual({ valid: true })
  })

  it("rejects every retired class token by exact value", () => {
    for (const retired of PLANNER_STANDING_SCHEMA.retired_class_enum) {
      const result = validateStandingItem(item({ class: retired }))
      expect(result.valid).toBe(false)
      if (!result.valid) expect(result.violatedRuleIds).toContain("unknown_class_value")
    }
  })

  it("flags forbidden substrings inside the class value", () => {
    const result = validateStandingItem(item({ class: "not-accepted-today" }))
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.violatedRuleIds).toContain("class_forbidden_substring")
  })

  it("never applies class substring checks to prose fields (non-prose-substring rule)", () => {
    // note truthfully naming retired tokens must NOT trigger class rules
    const result = validateStandingItem(
      item({ note: "gestor negou: não há item contracted nem accepted no contrato" }),
    )
    expect(result.valid).toBe(true)
  })

  it("rejects unknown item keys", () => {
    const result = validateStandingItem(item({ probability: 80 }))
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.violatedRuleIds).toContain("unknown_item_key")
  })

  it("rejects missing/empty required fields with frozen rule IDs", () => {
    const missing = validateStandingItem({
      item_id: "I1",
      term: "T",
      class: "offer-unconfirmed",
      applicability: "unassessed",
      evidence_basis: "artifact-observed",
      scope_decision: "unreviewed",
    })
    expect(missing.valid).toBe(false)
    if (!missing.valid) expect(missing.violatedRuleIds).toContain("missing_required_field")

    const empty = validateStandingItem(item({ term: "  " }))
    expect(empty.valid).toBe(false)
    if (!empty.valid) expect(empty.violatedRuleIds).toContain("empty_field")

    const noId = validateStandingItem({ ...item(), item_id: undefined })
    expect(noId.valid).toBe(false)
    if (!noId.valid) expect(noId.violatedRuleIds).toContain("missing_item_id")
  })

  it("enforces class/basis compatibility maps", () => {
    const cases: Array<[string, string]> = [
      ["documented-acceptance", "manager-reported"],
      ["documented-acceptance", "inferred"],
      ["reported-acceptance-unverified", "artifact-observed"],
      ["reported-acceptance-unverified", "inferred"],
      ["contract-stated", "inferred"],
    ]
    for (const [klass, basis] of cases) {
      const applicability =
        klass === "documented-acceptance" || klass === "reported-acceptance-unverified"
          ? "unassessed"
          : "unassessed"
      const result = validateStandingItem(
        item({ class: klass, evidence_basis: basis, applicability }),
      )
      expect(result.valid).toBe(false)
      if (!result.valid) {
        expect(result.violatedRuleIds).toContain("evidence_basis_not_allowed")
        if (klass === "documented-acceptance") {
          expect(result.violatedRuleIds).toContain("documented_acceptance_basis")
        }
      }
    }
  })

  it("inferred is allowed only on hypothesis-unapproved", () => {
    expect(
      validateStandingItem(
        item({ class: "hypothesis-unapproved", evidence_basis: "inferred" }),
      ).valid,
    ).toBe(true)
    expect(validateStandingItem(item({ evidence_basis: "inferred" })).valid).toBe(false)
  })

  it("documented-applicable is structurally limited (first-match ordered rules)", () => {
    const ok = [
      item({ class: "contract-stated", evidence_basis: "artifact-observed", applicability: "documented-applicable" }),
      item({ class: "documented-acceptance", evidence_basis: "artifact-observed", applicability: "documented-applicable" }),
      item({
        class: "excluded-stated",
        exclusion_basis: "contract-exclusion-document",
        evidence_basis: "artifact-observed",
        applicability: "documented-applicable",
      }),
    ]
    for (const candidate of ok) expect(validateStandingItem(candidate)).toEqual({ valid: true })

    const bad = [
      item({ class: "contract-stated", evidence_basis: "manager-reported", applicability: "documented-applicable" }),
      item({ class: "offer-unconfirmed", applicability: "documented-applicable" }),
      item({ class: "internal-target-only", applicability: "documented-applicable" }),
      item({ class: "client-requested", applicability: "documented-applicable" }),
      item({ class: "hypothesis-unapproved", evidence_basis: "inferred", applicability: "documented-applicable" }),
      item({
        class: "excluded-stated",
        exclusion_basis: "contract-exclusion-document",
        evidence_basis: "manager-reported",
        applicability: "documented-applicable",
      }),
    ]
    for (const candidate of bad) {
      const result = validateStandingItem(candidate)
      expect(result.valid).toBe(false)
      if (!result.valid) expect(result.violatedRuleIds).toContain("applicability_not_allowed")
    }
  })

  it("conditional exclusion_basis is present exactly when class is excluded-stated", () => {
    const missing = validateStandingItem(item({ class: "excluded-stated", exclusion_basis: undefined }))
    expect(missing.valid).toBe(false)
    if (!missing.valid) expect(missing.violatedRuleIds).toContain("conditional_exclusion_basis_violation")

    const carried = validateStandingItem(item({ exclusion_basis: "offer-only-unconfirmed" }))
    expect(carried.valid).toBe(false)
    if (!carried.valid) expect(carried.violatedRuleIds).toContain("conditional_exclusion_basis_violation")

    const allBases = PLANNER_STANDING_SCHEMA.exclusion_basis_enum
    for (const basis of allBases) {
      expect(
        validateStandingItem(
          item({ class: "excluded-stated", exclusion_basis: basis, applicability: "unassessed" }),
        ).valid,
      ).toBe(true)
    }
  })

  it("decision_quote + decision_source present exactly for human scope decisions", () => {
    for (const scope of PLANNER_STANDING_SCHEMA.human_scope_decision_values) {
      const missing = validateStandingItem(item({ scope_decision: scope }))
      expect(missing.valid).toBe(false)
      if (!missing.valid) expect(missing.violatedRuleIds).toContain("conditional_decision_fields_violation")

      const valid = validateStandingItem(
        item({
          scope_decision: scope,
          decision_quote: "pode incluir, eu assumo a pendência",
          decision_source: "session-9:human-turn-4",
        }),
      )
      expect(valid).toEqual({ valid: true })

      const badFormat = validateStandingItem(
        item({ scope_decision: scope, decision_quote: "ok", decision_source: "turn-4" }),
      )
      expect(badFormat.valid).toBe(false)
      if (!badFormat.valid) expect(badFormat.violatedRuleIds).toContain("decision_source_format_invalid")
    }

    for (const scope of ["unreviewed", "proposed-include", "proposed-exclude"] as const) {
      const carried = validateStandingItem(
        item({ scope_decision: scope, decision_quote: "x", decision_source: "s:1" }),
      )
      expect(carried.valid).toBe(false)
      if (!carried.valid) expect(carried.violatedRuleIds).toContain("conditional_decision_fields_violation")
    }
  })

  it("unresolved-precedence requires a non-empty sanitized note", () => {
    const noNote = validateStandingItem(item({ applicability: "unresolved-precedence" }))
    expect(noNote.valid).toBe(false)
    if (!noNote.valid) expect(noNote.violatedRuleIds).toContain("unresolved_precedence_note_required")

    const emptyNote = validateStandingItem(item({ applicability: "unresolved-precedence", note: "  " }))
    expect(emptyNote.valid).toBe(false)

    expect(
      validateStandingItem(item({ applicability: "unresolved-precedence", note: "cláusulas 3 e 7 conflitam" })).valid,
    ).toBe(true)
  })

  it("artifact-observed source_ref must be observed when the caller tracks reads", () => {
    const opts = { observedRefs: new Set(["contrato-v1.md §3"]) }
    expect(validateStandingItem(item({ evidence_basis: "artifact-observed", applicability: "unassessed" }), opts)).toEqual({ valid: true })
    const unobserved = validateStandingItem(
      item({ evidence_basis: "artifact-observed", applicability: "unassessed", source_ref: "outro.pdf p.2" }),
      opts,
    )
    expect(unobserved.valid).toBe(false)
    if (!unobserved.valid) expect(unobserved.violatedRuleIds).toContain("source_ref_locator_not_observed")
  })
})

describe("validateStandingReceipt (quarantine + whole-receipt degradation)", () => {
  const header = { subject: "Relatórios mensais", revision: "r1" }

  it("keeps only strict-valid rows in scope_items; invalid rows with usable identity go to quarantine", () => {
    const badRow = item({
      item_id: "I2",
      term: "Suporte 24/7",
      class: "documented-acceptance",
      evidence_basis: "manager-reported",
      applicability: "unassessed",
    })
    const result = validateStandingReceipt(header, [item(), badRow])
    expect(result.status).toBe("validated")
    if (result.status === "validated") {
      expect(result.scope_items).toHaveLength(1)
      expect(result.scope_items[0].item_id).toBe("I1")
      expect(result.quarantined_items).toEqual([
        {
          item_id: "I2",
          source_item_ref: "contrato-v1.md §3",
          violated_rule_ids: expect.arrayContaining([
            "evidence_basis_not_allowed",
            "documented_acceptance_basis",
          ]),
        },
      ])
      expect(Object.keys(result.quarantined_items[0]).sort()).toEqual([
        "item_id",
        "source_item_ref",
        "violated_rule_ids",
      ])
    }
  })

  it("degrades the WHOLE receipt on duplicate item_id — no guessing", () => {
    const result = validateStandingReceipt(header, [item(), item({ item_id: "I1" })])
    expect(result).toEqual({ status: "unverified", reason: "duplicate_item_id" })
  })

  it("degrades the WHOLE receipt on missing/unusable item_id — no identity minting", () => {
    expect(validateStandingReceipt(header, [item(), { term: "x" }])).toEqual({
      status: "unverified",
      reason: "missing_item_id",
    })
    expect(validateStandingReceipt(header, [item({ item_id: "" })])).toEqual({
      status: "unverified",
      reason: "missing_item_id",
    })
  })

  it("degrades the WHOLE receipt on a bad/missing subject-revision header", () => {
    expect(validateStandingReceipt(null, [item()])).toEqual({ status: "unverified", reason: "bad_header" })
    expect(validateStandingReceipt({ subject: "", revision: "r1" }, [item()])).toEqual({
      status: "unverified",
      reason: "bad_header",
    })
  })

  it("degrades on an unreadable body", () => {
    expect(validateStandingReceipt(header, "not-an-array")).toEqual({
      status: "unverified",
      reason: "unreadable_body",
    })
  })
})

describe("renderStanding (pure renderer, spec §6.4)", () => {
  /** Full valid cartesian product of (class, evidence_basis, applicability, exclusion_basis). */
  function* validCombos(): Generator<Record<string, string>> {
    const applicabilityByRule: Record<string, string[]> = {
      "contract-stated|artifact-observed": ["documented-applicable", "unassessed", "unresolved-precedence"],
      "contract-stated|manager-reported": ["unassessed", "unresolved-precedence"],
      "reported-acceptance-unverified|manager-reported": ["unassessed", "unresolved-precedence"],
      "documented-acceptance|artifact-observed": ["documented-applicable", "unassessed", "unresolved-precedence"],
      "offer-unconfirmed|artifact-observed": ["unassessed", "unresolved-precedence"],
      "offer-unconfirmed|manager-reported": ["unassessed", "unresolved-precedence"],
      "internal-target-only|manager-reported": ["unassessed", "unresolved-precedence"],
      "internal-target-only|artifact-observed": ["unassessed", "unresolved-precedence"],
      "client-requested|artifact-observed": ["unassessed", "unresolved-precedence"],
      "client-requested|manager-reported": ["unassessed", "unresolved-precedence"],
      "hypothesis-unapproved|inferred": ["unassessed", "unresolved-precedence"],
      "hypothesis-unapproved|manager-reported": ["unassessed", "unresolved-precedence"],
      "hypothesis-unapproved|artifact-observed": ["unassessed", "unresolved-precedence"],
    }
    for (const [key, apps] of Object.entries(applicabilityByRule)) {
      const [klass, basis] = key.split("|")
      for (const applicability of apps) {
        yield { class: klass, evidence_basis: basis, applicability }
      }
    }
    // excluded-stated: per exclusion basis
    const exAppsByBasis: Record<string, Record<string, string[]>> = {
      "contract-exclusion-document": {
        "artifact-observed": ["documented-applicable", "unassessed", "unresolved-precedence"],
        "manager-reported": ["unassessed", "unresolved-precedence"],
      },
    }
    for (const basis of PLANNER_STANDING_SCHEMA.exclusion_basis_enum) {
      const apps = exAppsByBasis[basis] ?? {
        "artifact-observed": ["unassessed", "unresolved-precedence"],
        "manager-reported": ["unassessed", "unresolved-precedence"],
      }
      for (const [ev, list] of Object.entries(apps)) {
        for (const applicability of list) {
          yield { class: "excluded-stated", exclusion_basis: basis, evidence_basis: ev, applicability }
        }
      }
    }
  }

  const SCOPE_SUFFIXES: Record<string, string> = {
    unreviewed: "",
    "proposed-include": " — proposto para inclusão neste escopo interno",
    "proposed-exclude": " — proposto para ficar fora deste escopo interno",
    "human-included": " — incluído neste escopo interno por decisão do gestor",
    "human-excluded": " — deixado fora do escopo interno desta demanda por decisão do gestor",
    deferred: " — adiado neste escopo por decisão do gestor",
  }

  it("renders the full valid cartesian product deterministically", () => {
    let count = 0
    for (const combo of validCombos()) {
      const note = combo.applicability === "unresolved-precedence" ? "conflito entre as fontes citadas" : undefined
      const candidate = note === undefined ? { ...combo, scope_decision: "unreviewed" } : { ...combo, note, scope_decision: "unreviewed" }
      const base = renderStanding(item(candidate))
      count++
      expect(base.length).toBeGreaterThan(0)
      expect(base).not.toMatch(/\{[a-z_]+\}/)
      for (const token of PLANNER_STANDING_SCHEMA.class_enum) {
        expect(base).not.toContain(token)
      }
      // deterministic
      expect(renderStanding(item(candidate))).toBe(base)
    }
    expect(count).toBeGreaterThanOrEqual(30)
  })

  it("appends every fixed scope_decision suffix and never interpolates quotes/sources", () => {
    const base = item({
      class: "offer-unconfirmed",
      evidence_basis: "artifact-observed",
      applicability: "unassessed",
    })
    for (const [scope, suffix] of Object.entries(SCOPE_SUFFIXES)) {
      const candidate: Record<string, unknown> = { ...base, scope_decision: scope }
      if (scope === "human-included" || scope === "human-excluded" || scope === "deferred") {
        candidate.decision_quote = "MINHA-QUOTE com segredo"
        candidate.decision_source = "session-9:turn-2"
      }
      const out = renderStanding(candidate)
      if (suffix === "") expect(out).not.toContain("escopo interno")
      else expect(out.endsWith(suffix)).toBe(true)
      expect(out).not.toContain("MINHA-QUOTE")
      expect(out).not.toContain("session-9")
    }
    const withQuote = renderStanding({
      ...base,
      scope_decision: "human-included",
      decision_quote: "MINHA-QUOTE com segredo",
      decision_source: "session-9:turn-2",
    })
    expect(withQuote).not.toContain("MINHA-QUOTE")
    expect(withQuote).toContain("por decisão do gestor")
  })

  it("adds the applicability suffix ONLY on the two contract-exclusion rows", () => {
    const artifact = item({
      class: "excluded-stated",
      exclusion_basis: "contract-exclusion-document",
      evidence_basis: "artifact-observed",
    })
    expect(renderStanding({ ...artifact, applicability: "documented-applicable" })).toBe(
      "O contrato registra exclusão deste termo",
    )
    expect(renderStanding({ ...artifact, applicability: "unassessed" })).toBe(
      "O contrato registra exclusão deste termo — alcance ainda não avaliado",
    )
    expect(renderStanding({ ...artifact, applicability: "unresolved-precedence", note: "conflito" })).toBe(
      "O contrato registra exclusão deste termo — alcance em dúvida",
    )
    // non-contract-exclusion rows: no applicability suffix
    const offer = item({
      class: "excluded-stated",
      exclusion_basis: "offer-only-unconfirmed",
      evidence_basis: "artifact-observed",
      applicability: "unassessed",
    })
    expect(renderStanding(offer)).toBe("Excluído desta oferta — proposta sem aceite registrado")
  })

  it("interpolates only the term", () => {
    const out = renderStanding(
      item({
        term: "Treinamento da equipe",
        class: "internal-target-only",
        evidence_basis: "manager-reported",
      }),
    )
    expect(out).toBe("Alvo decidido internamente pelo gestor — sem aceite externo registrado")
    const withTerm = renderStanding(
      item({
        term: "Treinamento",
        class: "contract-stated",
        evidence_basis: "artifact-observed",
        applicability: "unassessed",
      }),
    )
    expect(withTerm).toContain("«Treinamento»")
  })

  it("throws on structurally invalid items (renderer is defined over validated items)", () => {
    expect(() => renderStanding({ ...item(), class: "accepted" })).toThrow(/validated/)
    expect(() => renderStanding(item({ scope_decision: "deferred" }))).toThrow(/validated/)
  })

  it("human labels keep reported and documentary acceptance distinct", () => {
    const reported = renderStanding(
      item({ class: "reported-acceptance-unverified", evidence_basis: "manager-reported", applicability: "unassessed" }),
    )
    const documentary = renderStanding(
      item({ class: "documented-acceptance", evidence_basis: "artifact-observed", applicability: "documented-applicable" }),
    )
    expect(reported).toContain("Relato de aceite pelo gestor")
    expect(documentary).toContain("manifestação de aceite em fonte localizada")
    expect(reported).not.toContain("registrado")
    expect(documentary).not.toContain("Relato")
  })
})
