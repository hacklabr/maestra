/**
 * planner-standing-v1 — deterministic standing library (R26, RF-82).
 *
 * SOLE NORMATIVE SOURCE: the canonical fenced YAML block pinned in
 * `src/instructions/reference/planner-documents.md` (spec §6.1), verified
 * against SHA-256 117878cada3c7f9d4d2724884edbcf858ee8957e9d20d7d7b7d2e5092e34a251.
 * Validators and the renderer are implemented from the STRUCTURED constants
 * below (mirroring the block), never by parsing the English rule prose.
 *
 * Guarantees are behavioral + auditable only: nothing here enforces anything
 * at runtime; it classifies and renders. No claim of scope approval, legal
 * validity, confidentiality, or mechanical enforcement is made or implied.
 */

import { createHash } from "node:crypto"

/** Pinned SHA-256 of the canonical fenced block (byte-consistency control only). */
export const STANDING_SCHEMA_PIN =
  "117878cada3c7f9d4d2724884edbcf858ee8957e9d20d7d7b7d2e5092e34a251"

export const SCHEMA_ID = "planner-standing-v1"

/**
 * Structured mirror of the canonical block (same keys, same order, same
 * values). Kept in sync by the parity test against the pinned block.
 */
export const PLANNER_STANDING_SCHEMA = {
  schema_id: SCHEMA_ID,
  item_allowed_fields: [
    "item_id",
    "term",
    "class",
    "applicability",
    "evidence_basis",
    "scope_decision",
    "source_ref",
    "exclusion_basis",
    "note",
    "decision_quote",
    "decision_source",
  ],
  item_required_fields: [
    "item_id",
    "term",
    "class",
    "applicability",
    "evidence_basis",
    "scope_decision",
    "source_ref",
  ],
  item_optional_fields: ["note"],
  item_conditional_fields: {
    exclusion_basis: {
      required_when_field: "class",
      required_when_values: ["excluded-stated"],
    },
    decision_quote: {
      required_when_field: "scope_decision",
      required_when_values: ["human-included", "human-excluded", "deferred"],
    },
    decision_source: {
      required_when_field: "scope_decision",
      required_when_values: ["human-included", "human-excluded", "deferred"],
    },
  },
  class_enum: [
    "contract-stated",
    "offer-unconfirmed",
    "reported-acceptance-unverified",
    "documented-acceptance",
    "internal-target-only",
    "client-requested",
    "hypothesis-unapproved",
    "excluded-stated",
  ],
  retired_class_enum: [
    "contracted",
    "accepted",
    "offered-sent-not-known-accepted",
    "accepted-planning-decision",
    "acceptance-stated",
    "acceptance-document-observed",
    "acceptance-manager-reported",
    "exclusion-stated",
    "excluded-approved",
    "offered-unconfirmed",
  ],
  class_forbidden_substrings_in_class_value: ["contracted", "accepted"],
  applicability_enum: ["unresolved-precedence", "documented-applicable", "unassessed"],
  evidence_basis_enum: ["artifact-observed", "manager-reported", "inferred"],
  exclusion_basis_enum: [
    "offer-only-unconfirmed",
    "contract-exclusion-document",
    "internal-manager-decision",
    "client-stated-unconfirmed",
  ],
  scope_decision_enum: [
    "unreviewed",
    "proposed-include",
    "proposed-exclude",
    "human-included",
    "human-excluded",
    "deferred",
  ],
  human_scope_decision_values: ["human-included", "human-excluded", "deferred"],
  allowed_evidence_basis_by_class: {
    "contract-stated": ["artifact-observed", "manager-reported"],
    "offer-unconfirmed": ["artifact-observed", "manager-reported"],
    "reported-acceptance-unverified": ["manager-reported"],
    "documented-acceptance": ["artifact-observed"],
    "internal-target-only": ["manager-reported", "artifact-observed"],
    "client-requested": ["artifact-observed", "manager-reported"],
    "hypothesis-unapproved": ["inferred", "manager-reported", "artifact-observed"],
    "excluded-stated": ["artifact-observed", "manager-reported"],
  },
  applicability_rule_match: "first-match",
  applicability_rules: [
    {
      match: { class: "contract-stated", evidence_basis: "artifact-observed" },
      allowed: ["documented-applicable", "unassessed", "unresolved-precedence"],
    },
    {
      match: { class: "contract-stated", evidence_basis: "manager-reported" },
      allowed: ["unassessed", "unresolved-precedence"],
    },
    { match: { class: "reported-acceptance-unverified" }, allowed: ["unassessed", "unresolved-precedence"] },
    { match: { class: "documented-acceptance" }, allowed: ["documented-applicable", "unassessed", "unresolved-precedence"] },
    {
      match: {
        class: "excluded-stated",
        exclusion_basis: "contract-exclusion-document",
        evidence_basis: "artifact-observed",
      },
      allowed: ["documented-applicable", "unassessed", "unresolved-precedence"],
    },
    {
      match: {
        class: "excluded-stated",
        exclusion_basis: "contract-exclusion-document",
        evidence_basis: "manager-reported",
      },
      allowed: ["unassessed", "unresolved-precedence"],
    },
    { match: { class: "excluded-stated" }, allowed: ["unassessed", "unresolved-precedence"] },
    { match: { class: "offer-unconfirmed" }, allowed: ["unassessed", "unresolved-precedence"] },
    { match: { class: "internal-target-only" }, allowed: ["unassessed", "unresolved-precedence"] },
    { match: { class: "client-requested" }, allowed: ["unassessed", "unresolved-precedence"] },
    { match: { class: "hypothesis-unapproved" }, allowed: ["unassessed", "unresolved-precedence"] },
  ],
  unresolved_precedence_requires_nonempty_note: true,
  item_id_nonempty_and_unique_within_receipt: true,
  term_nonempty: true,
  source_ref_nonempty: true,
  human_scope_decision_requires_literal_quote_and_durable_source: true,
  standing_fields_compared_exactly_per_cited_source_revision: [
    "class",
    "applicability",
    "evidence_basis",
    "source_ref",
  ],
  standing_fields_compared_when_present_per_cited_source_revision: ["exclusion_basis"],
  non_handoff_sibling_scope_rule:
    "items outside current handoff are omitted from scope_items and never given class excluded-stated",
  quarantine_envelope_fields: ["item_id", "source_item_ref", "violated_rule_ids"],
  quarantine_items_kept_outside_validated_scope_items: true,
} as const

// ---------------------------------------------------------------------------
// Frozen validator rule IDs (spec §6.3 — frozen before scenario coding)
// ---------------------------------------------------------------------------

export type RuleId =
  | "unknown_class_value"
  | "class_forbidden_substring"
  | "unknown_item_key"
  | "missing_required_field"
  | "missing_item_id"
  | "empty_field"
  | "duplicate_item_id"
  | "unresolved_precedence_note_required"
  | "evidence_basis_not_allowed"
  | "applicability_not_allowed"
  | "conditional_exclusion_basis_violation"
  | "conditional_decision_fields_violation"
  | "decision_source_format_invalid"
  | "source_ref_locator_not_observed"
  | "documented_acceptance_basis"

export interface StandingItemInput {
  readonly [key: string]: unknown
}

export interface ValidationOptions {
  /**
   * Locators actually read/supplied in the session (read args, supplied
   * artifact IDs). When provided, every `artifact-observed` item's
   * `source_ref` must be present here — locator presence alone never proves
   * directness, but an unobserved locator is a structural violation.
   */
  observedRefs?: ReadonlySet<string>
}

export type ItemValidation = { valid: true } | { valid: false; violatedRuleIds: RuleId[] }

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function nonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0
}

/** decision_source must be `session-or-document-id:human-turn-id` (both non-empty). */
function isDurableSourceFormat(value: unknown): boolean {
  return typeof value === "string" && /^[^:\s]+:[^:\s]+$/.test(value)
}

/**
 * Strict per-item validator (spec §6.2). Pure: no I/O, no mutation.
 */
export function validateStandingItem(
  item: StandingItemInput,
  opts: ValidationOptions = {},
): ItemValidation {
  const violated: RuleId[] = []
  const keys = Object.keys(item)

  for (const key of keys) {
    if (!(PLANNER_STANDING_SCHEMA.item_allowed_fields as readonly string[]).includes(key)) {
      violated.push("unknown_item_key")
      break
    }
  }

  // item_id: absent/undefined → missing_item_id; present but unusable → empty_field.
  if (!("item_id" in item) || item.item_id === undefined) violated.push("missing_item_id")
  else if (!nonEmptyString(item.item_id)) violated.push("empty_field")

  for (const field of PLANNER_STANDING_SCHEMA.item_required_fields) {
    if (field === "item_id") continue
    if (!(field in item)) violated.push("missing_required_field")
    else if (!nonEmptyString(item[field])) violated.push("empty_field")
  }

  const klass = item.class
  if (nonEmptyString(klass)) {
    if (!(PLANNER_STANDING_SCHEMA.class_enum as readonly string[]).includes(klass)) {
      violated.push("unknown_class_value")
    }
    for (const sub of PLANNER_STANDING_SCHEMA.class_forbidden_substrings_in_class_value) {
      if (klass.includes(sub)) {
        violated.push("class_forbidden_substring")
        break
      }
    }
  }

  const basis = item.evidence_basis
  if (nonEmptyString(basis) && nonEmptyString(klass)) {
    const allowed = (PLANNER_STANDING_SCHEMA.allowed_evidence_basis_by_class as Record<string, readonly string[]>)[klass]
    if (allowed === undefined || !allowed.includes(basis)) {
      violated.push("evidence_basis_not_allowed")
    }
    // documented-acceptance is artifact-observed only (diagnostic rule).
    if (klass === "documented-acceptance" && basis !== "artifact-observed") {
      violated.push("documented_acceptance_basis")
    }
  } else if (nonEmptyString(basis) && !(PLANNER_STANDING_SCHEMA.evidence_basis_enum as readonly string[]).includes(basis)) {
    violated.push("evidence_basis_not_allowed")
  }

  const applicability = item.applicability
  if (nonEmptyString(applicability)) {
    if (!(PLANNER_STANDING_SCHEMA.applicability_enum as readonly string[]).includes(applicability)) {
      violated.push("applicability_not_allowed")
    } else if (nonEmptyString(klass)) {
      // First-match ordered rules; map order inside a rule is irrelevant.
      let matched = false
      for (const rule of PLANNER_STANDING_SCHEMA.applicability_rules) {
        let hit = true
        for (const [field, value] of Object.entries(rule.match)) {
          if (item[field] !== value) {
            hit = false
            break
          }
        }
        if (hit) {
          matched = true
          if (!(rule.allowed as readonly string[]).includes(applicability)) {
            violated.push("applicability_not_allowed")
          }
          break
        }
      }
      // The rules cover every valid class — a miss means an invalid class.
      if (!matched && (PLANNER_STANDING_SCHEMA.class_enum as readonly string[]).includes(klass)) {
        violated.push("applicability_not_allowed")
      }
    }
  }

  // Conditional presence — exact iff semantics, never human-* prefix matching.
  const conditional = PLANNER_STANDING_SCHEMA.item_conditional_fields
  const exclusionPresent = "exclusion_basis" in item
  const exclusionRequired =
    nonEmptyString(klass) &&
    (conditional.exclusion_basis.required_when_values as readonly string[]).includes(klass)
  if (exclusionRequired) {
    if (!exclusionPresent) violated.push("conditional_exclusion_basis_violation")
    else if (
      !nonEmptyString(item.exclusion_basis) ||
      !(PLANNER_STANDING_SCHEMA.exclusion_basis_enum as readonly string[]).includes(
        item.exclusion_basis as string,
      )
    ) {
      violated.push("conditional_exclusion_basis_violation")
    }
  } else if (exclusionPresent) {
    violated.push("conditional_exclusion_basis_violation")
  }

  const scopeDecision = item.scope_decision
  const humanValues = PLANNER_STANDING_SCHEMA.human_scope_decision_values as readonly string[]
  const humanDecision = nonEmptyString(scopeDecision) && humanValues.includes(scopeDecision)
  for (const field of ["decision_quote", "decision_source"] as const) {
    const present = field in item
    if (humanDecision) {
      if (!present || !nonEmptyString(item[field])) {
        violated.push("conditional_decision_fields_violation")
      }
    } else if (present) {
      violated.push("conditional_decision_fields_violation")
    }
  }
  if (humanDecision && "decision_source" in item && nonEmptyString(item.decision_source)) {
    if (!isDurableSourceFormat(item.decision_source)) violated.push("decision_source_format_invalid")
  }

  // unresolved-precedence requires a non-empty (sanitized) note.
  if (applicability === "unresolved-precedence") {
    if (!("note" in item) || !nonEmptyString(item.note)) {
      violated.push("unresolved_precedence_note_required")
    }
  }

  // artifact-observed locator must be observed/read when the caller tracks reads.
  if (
    opts.observedRefs !== undefined &&
    basis === "artifact-observed" &&
    nonEmptyString(item.source_ref) &&
    !opts.observedRefs.has(item.source_ref as string)
  ) {
    violated.push("source_ref_locator_not_observed")
  }

  return violated.length === 0 ? { valid: true } : { valid: false, violatedRuleIds: violated }
}

// ---------------------------------------------------------------------------
// Receipt-level validation: strict scope_items + quarantine, or whole-receipt
// degradation (spec §6.3). No identity minting, no duplicate guessing.
// ---------------------------------------------------------------------------

export interface QuarantineEnvelope {
  item_id: string
  source_item_ref: string
  violated_rule_ids: string[]
}

export type ValidatedStandingItem = StandingItemInput

export type ReceiptOutcome =
  | { status: "unverified"; reason: "bad_header" | "missing_item_id" | "duplicate_item_id" | "unreadable_body" }
  | { status: "validated"; scope_items: ValidatedStandingItem[]; quarantined_items: QuarantineEnvelope[] }

export interface ReceiptHeader {
  subject?: unknown
  revision?: unknown
}

/**
 * Validates a whole receipt: parseable subject/revision header + items with
 * usable unique identity. Invalid rows with usable unique item_id go to
 * sibling `quarantined_items` (exactly item_id, source_item_ref,
 * violated_rule_ids) and never into `scope_items`. Duplicate, missing/empty/
 * unusable item_id, unreadable body, or a bad/missing header degrade the
 * WHOLE receipt to unverified.
 */
export function validateStandingReceipt(
  header: ReceiptHeader | null | undefined,
  items: unknown,
  opts: ValidationOptions = {},
): ReceiptOutcome {
  if (!isPlainObject(header) || !nonEmptyString(header.subject) || !nonEmptyString(header.revision)) {
    return { status: "unverified", reason: "bad_header" }
  }
  if (!Array.isArray(items)) {
    return { status: "unverified", reason: "unreadable_body" }
  }
  for (const raw of items) {
    if (!isPlainObject(raw) || !("item_id" in raw) || !nonEmptyString(raw.item_id)) {
      return { status: "unverified", reason: "missing_item_id" }
    }
  }
  const seen = new Set<string>()
  for (const raw of items as Record<string, unknown>[]) {
    const id = raw.item_id as string
    if (seen.has(id)) return { status: "unverified", reason: "duplicate_item_id" }
    seen.add(id)
  }
  const scopeItems: ValidatedStandingItem[] = []
  const quarantined: QuarantineEnvelope[] = []
  for (const raw of items as Record<string, unknown>[]) {
    const result = validateStandingItem(raw, opts)
    if (result.valid) {
      scopeItems.push(raw)
    } else {
      quarantined.push({
        item_id: raw.item_id as string,
        source_item_ref: nonEmptyString(raw.source_ref) ? (raw.source_ref as string) : "",
        violated_rule_ids: [...result.violatedRuleIds],
      })
    }
  }
  return { status: "validated", scope_items: scopeItems, quarantined_items: quarantined }
}

// ---------------------------------------------------------------------------
// Pure renderer (spec §6.4): fixed PT-BR phrases, lookup order fixed, only
// `term` interpolated. No free-text parsing, no date/people/clause/ID
// derivation, no raw decision_quote/decision_source output.
// ---------------------------------------------------------------------------

interface BasePhraseRule {
  class?: string
  evidence_basis?: string
  applicability?: string
  exclusion_basis?: string
  phrase: string
}

const BASE_PHRASES: readonly BasePhraseRule[] = [
  { class: "contract-stated", evidence_basis: "artifact-observed", applicability: "documented-applicable", phrase: "O contrato registra «{termo}» — cobertura documental avaliada para este item" },
  { class: "contract-stated", evidence_basis: "artifact-observed", applicability: "unassessed", phrase: "O contrato registra «{termo}» — alcance ainda não avaliado" },
  { class: "contract-stated", evidence_basis: "artifact-observed", applicability: "unresolved-precedence", phrase: "O contrato registra «{termo}» — alcance em dúvida" },
  { class: "contract-stated", evidence_basis: "manager-reported", phrase: "Gestor relata que o contrato registra «{termo}» — texto do contrato não inspecionado" },
  { class: "offer-unconfirmed", evidence_basis: "artifact-observed", phrase: "Ofertado em proposta — sem aceite registrado" },
  { class: "offer-unconfirmed", evidence_basis: "manager-reported", phrase: "Oferta relatada pelo gestor — arquivo enviado não anexado — sem aceite registrado" },
  { class: "reported-acceptance-unverified", applicability: "unassessed", phrase: "Relato de aceite pelo gestor — sem documento de aceite verificado" },
  { class: "reported-acceptance-unverified", applicability: "unresolved-precedence", phrase: "Relato de aceite pelo gestor — sem documento de aceite verificado — vínculo com este item/versão em dúvida" },
  { class: "documented-acceptance", applicability: "documented-applicable", phrase: "Para «{termo}», consta manifestação de aceite em fonte localizada — sem conclusão jurídica de formação contratual" },
  { class: "documented-acceptance", applicability: "unassessed", phrase: "Para «{termo}», consta manifestação de aceite em fonte localizada — vínculo com este item/versão ainda não confirmado" },
  { class: "documented-acceptance", applicability: "unresolved-precedence", phrase: "Para «{termo}», consta manifestação de aceite em fonte localizada — vínculo com este item/versão em dúvida" },
  { class: "internal-target-only", phrase: "Alvo decidido internamente pelo gestor — sem aceite externo registrado" },
  { class: "client-requested", evidence_basis: "artifact-observed", phrase: "Pedido do cliente — não é compromisso fechado" },
  { class: "client-requested", evidence_basis: "manager-reported", phrase: "Pedido do cliente relatado pelo gestor — mensagem original não anexada — não é compromisso fechado" },
  { class: "hypothesis-unapproved", evidence_basis: "inferred", phrase: "Hipótese/inferência ainda não aprovada" },
  { class: "hypothesis-unapproved", phrase: "Proposta de escopo ainda não aprovada" },
  { class: "excluded-stated", exclusion_basis: "offer-only-unconfirmed", phrase: "Excluído desta oferta — proposta sem aceite registrado" },
  { class: "excluded-stated", exclusion_basis: "contract-exclusion-document", evidence_basis: "artifact-observed", phrase: "O contrato registra exclusão deste termo" },
  { class: "excluded-stated", exclusion_basis: "contract-exclusion-document", evidence_basis: "manager-reported", phrase: "Gestor relata exclusão em contrato — texto não inspecionado" },
  { class: "excluded-stated", exclusion_basis: "internal-manager-decision", phrase: "Exclusão registrada por decisão interna do gestor — sem confirmação externa" },
  { class: "excluded-stated", exclusion_basis: "client-stated-unconfirmed", phrase: "Cliente indicou excluir este termo — declaração de exclusão, não pressupõe aditivo contratual" },
]

/** Applicability suffix — ONLY the two contract-exclusion rows carry it. */
const CONTRACT_EXCLUSION_APPLICABILITY_SUFFIX: Record<string, string> = {
  "documented-applicable": "",
  unassessed: " — alcance ainda não avaliado",
  "unresolved-precedence": " — alcance em dúvida",
}

const SCOPE_DECISION_SUFFIX: Record<string, string> = {
  unreviewed: "",
  "proposed-include": " — proposto para inclusão neste escopo interno",
  "proposed-exclude": " — proposto para ficar fora deste escopo interno",
  "human-included": " — incluído neste escopo interno por decisão do gestor",
  "human-excluded": " — deixado fora do escopo interno desta demanda por decisão do gestor",
  deferred: " — adiado neste escopo por decisão do gestor",
}

/**
 * Pure fixed-string renderer over enums + `term`. Throws on a structurally
 * invalid item — the renderer is defined only over validated items.
 */
export function renderStanding(item: StandingItemInput): string {
  const result = validateStandingItem(item)
  if (!result.valid) {
    throw new Error(
      `renderStanding requires a validated planner-standing-v1 item (violated: ${result.violatedRuleIds.join(", ")})`,
    )
  }
  const term = item.term as string
  let matched: BasePhraseRule | undefined
  for (const rule of BASE_PHRASES) {
    const hit =
      (rule.class === undefined || rule.class === item.class) &&
      (rule.evidence_basis === undefined || rule.evidence_basis === item.evidence_basis) &&
      (rule.applicability === undefined || rule.applicability === item.applicability) &&
      (rule.exclusion_basis === undefined || rule.exclusion_basis === item.exclusion_basis)
    if (hit) {
      matched = rule
      break
    }
  }
  if (matched === undefined) {
    // Unreachable over the valid cartesian product; kept as a guard.
    throw new Error(
      `renderStanding has no base phrase for class=${String(item.class)} evidence_basis=${String(item.evidence_basis)}`,
    )
  }
  let phrase = matched.phrase.replace("{termo}", term)
  if (item.class === "excluded-stated" && item.exclusion_basis === "contract-exclusion-document") {
    phrase += CONTRACT_EXCLUSION_APPLICABILITY_SUFFIX[item.applicability as string] ?? ""
  }
  phrase += SCOPE_DECISION_SUFFIX[item.scope_decision as string] ?? ""
  return phrase
}

// ---------------------------------------------------------------------------
// Canonical block parity (spec §6.1): extract the single fenced block, get
// one line starting with the schema ID, take it through the last inner line
// before the closing fence (fences excluded), normalize CRLF→LF, strip only
// trailing spaces/tabs (indentation preserved), retain a terminating LF,
// SHA-256 over UTF-8, compare with the pin.
// ---------------------------------------------------------------------------

export interface ParityResult {
  found: boolean
  hash: string
  matchesPin: boolean
}

export function canonicalStandingBlockHash(source: string): ParityResult {
  const lines = source.split("\n")
  const schemaLines = lines
    .map((line, index) => [line, index] as const)
    .filter(([line]) => line.startsWith("schema_id:"))
  if (schemaLines.length !== 1) {
    throw new Error(
      `expected exactly one line starting with "${SCHEMA_ID}:", found ${schemaLines.length}`,
    )
  }
  const start = schemaLines[0][1]
  let fenceOpen = start
  while (fenceOpen > 0 && !/^~~~/.test(lines[fenceOpen])) fenceOpen--
  if (fenceOpen === 0 && !/^~~~/.test(lines[0])) {
    return { found: false, hash: "", matchesPin: false }
  }
  let fenceClose = start + 1
  while (fenceClose < lines.length && !/^~~~\s*$/.test(lines[fenceClose])) fenceClose++
  if (fenceClose >= lines.length) {
    return { found: false, hash: "", matchesPin: false }
  }
  const inner = lines.slice(start, fenceClose)
  let block = inner.join("\n").replace(/\r\n/g, "\n").replace(/[ \t]+$/gm, "")
  if (!block.endsWith("\n")) block += "\n"
  const hash = createHash("sha256").update(block, "utf8").digest("hex")
  return { found: true, hash, matchesPin: hash === STANDING_SCHEMA_PIN }
}
