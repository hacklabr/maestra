#!/usr/bin/env node
import { existsSync, mkdirSync, cpSync, readFileSync, writeFileSync, rmSync } from "node:fs"
import { homedir } from "node:os"
import { join, dirname, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { buildAgentMarkdown, buildDirectAgentMarkdown, buildIssueWriterAgentMarkdown, buildPlannerAgentMarkdown, type HostId } from "../agents/maestra-agent.js"
import { buildShellAgentMarkdown, SHELL_AGENT_FILENAME } from "../agents/specialists.js"
import { buildOpsAgentMarkdown, OPS_AGENT_FILENAME } from "../agents/ops.js"

interface HostSpec {
  id: HostId
  configDir: string
  configFile: string
}

const HOSTS: Record<HostId, HostSpec> = {
  opencode: {
    id: "opencode",
    configDir: join(homedir(), ".config", "opencode"),
    configFile: "opencode.json",
  },
  mimocode: {
    id: "mimocode",
    configDir: join(homedir(), ".config", "mimocode"),
    configFile: "mimocode.json",
  },
}

const PKG_DIST = dirname(fileURLToPath(import.meta.url)) // <pkg>/dist/installer
const INSTRUCTIONS_SRC = join(PKG_DIST, "..", "instructions")
const CATALOG_SRC = join(PKG_DIST, "..", "catalog", "agency-agents")

/** Subdirectory namespacing (Mesa pattern): agents/maestra/<id>.md → spawnable as "maestra/<id>". */
const AGENTS_SUBDIR = "maestra"

function parseHostFlag(argv: string[]): HostId | "both" | null {
  const idx = argv.indexOf("--host")
  if (idx === -1) return null
  const value = argv[idx + 1]
  if (value === "opencode" || value === "mimocode" || value === "both") return value
  console.error(`Invalid --host value: "${value}". Use opencode | mimocode | both.`)
  process.exit(2)
}

function detectHosts(flag: HostId | "both" | null): HostSpec[] {
  if (flag === "both") return Object.values(HOSTS)
  if (flag) return [HOSTS[flag]]
  const detected = Object.values(HOSTS).filter((h) => existsSync(h.configDir))
  if (detected.length === 0) {
    console.error("No host config dir found (~/.config/opencode or ~/.config/mimocode).")
    console.error("Re-run with --host opencode | mimocode | both.")
    process.exit(2)
  }
  return detected
}

function installForHost(host: HostSpec): void {
  if (host.id === "mimocode") {
    console.warn(
      "[maestra] DEPRECATION: Mimo Code support is deprecated (R25) — untested as of " +
        "the OpenCode V2 migration and scheduled for removal; OpenCode is the primary host.",
    )
  }
  const instructionsDir = join(host.configDir, "maestra", "instructions")
  mkdirSync(instructionsDir, { recursive: true })
  cpSync(INSTRUCTIONS_SRC, instructionsDir, { recursive: true })

  // Greppable full catalog (search substrate, design A): all personas
  // available for selection via grep/glob in the instructions dir
  const catalogDir = join(instructionsDir, "catalog")
  rmSync(catalogDir, { recursive: true, force: true })
  cpSync(CATALOG_SRC, catalogDir, {
    recursive: true,
    filter: (src) => !src.includes(`${"/"}.git`),
  })

  const agentsDir = join(host.configDir, "agents")
  mkdirSync(agentsDir, { recursive: true })
  const agentPath = join(agentsDir, "maestra.md")
  writeFileSync(agentPath, buildAgentMarkdown(host.id), "utf-8")

  // Direct-mode agent (modo direto): top-level primary agent that runs the
  // Minimal flow in a single session. Same directory as maestra.md — NOT
  // inside the maestra/ subdirectory.
  const directAgentPath = join(agentsDir, "maestra-direct.md")
  writeFileSync(directAgentPath, buildDirectAgentMarkdown(host.id), "utf-8")

  // Issue-writer agent (capture-only): publishes quick-capture issues
  // (label stage-0) without traversing the standard kernel's entry router.
  const issueWriterAgentPath = join(agentsDir, "maestra-issue-writer.md")
  writeFileSync(issueWriterAgentPath, buildIssueWriterAgentMarkdown(host.id), "utf-8")

  // Planner agent (R26): explicitly invoked, non-linear planning/documentation
  // agent — top-level primary agent, same directory as maestra.md.
  const plannerAgentPath = join(agentsDir, "maestra-planner.md")
  writeFileSync(plannerAgentPath, buildPlannerAgentMarkdown(host.id), "utf-8")

  // ONE shell specialist subagent (design A): agents/maestra/especialista.md →
  // spawnable as "maestra/especialista"; persona injected in the task/actor
  // prompt from the greppable catalog. Replaces the 12 curated agents.
  const subagentsDir = join(agentsDir, AGENTS_SUBDIR)
  rmSync(subagentsDir, { recursive: true, force: true })
  mkdirSync(subagentsDir, { recursive: true })
  const shellPath = join(subagentsDir, SHELL_AGENT_FILENAME)
  writeFileSync(shellPath, buildShellAgentMarkdown(host.id), "utf-8")

  // Ops subagent: git + issue-platform CLI mechanics, delegated by the
  // facilitator; returns distilled results only.
  const opsPath = join(subagentsDir, OPS_AGENT_FILENAME)
  writeFileSync(opsPath, buildOpsAgentMarkdown(host.id), "utf-8")

  console.log(`[maestra] ${host.id}: instructions → ${instructionsDir}`)
  console.log(`[maestra] ${host.id}: catalog      → ${catalogDir} (greppable)`)
  console.log(`[maestra] ${host.id}: agent        → ${agentPath}`)
  console.log(`[maestra] ${host.id}: direct agent → ${directAgentPath}`)
  console.log(`[maestra] ${host.id}: issue-writer  → ${issueWriterAgentPath}`)
  console.log(`[maestra] ${host.id}: planner     → ${plannerAgentPath}`)
  console.log(`[maestra] ${host.id}: shell        → ${shellPath} (persona on demand)`)
  console.log(`[maestra] ${host.id}: ops          → ${opsPath}`)

  registerPlugin(host)
}

function registerPlugin(host: HostSpec): void {
  const pkgRoot = resolve(PKG_DIST, "..")
  const isNpmInstall = pkgRoot.includes("node_modules")
  // npm-installed package → registry spec; local dev checkout → absolute file URL
  const pluginSpec = isNpmInstall ? "maestra" : pathToFileURL(join(pkgRoot, "index.js")).href

  // OpenCode V2 (F054/R25): the legacy `plugin` key entry (a FILE url) is
  // rejected by V2 ("configured plugin path must be a directory") and a
  // `plugins` directory entry is silently ignored — but V2 DISCOVERS direct
  // .js files under <config>/plugins/. A one-line shim there re-exports the
  // dual-generation entrypoint and loads in V2; the config key below keeps
  // V1 (and npm-package installs, where the bare name passes both) working.
  if (host.id === "opencode" && !isNpmInstall) {
    const discoveryDir = join(host.configDir, "plugins")
    mkdirSync(discoveryDir, { recursive: true })
    const shimPath = join(discoveryDir, "maestra.js")
    writeFileSync(
      shimPath,
      [
        "// Managed by the maestra installer — OpenCode V2 discovery entry (R25).",
        `export { default } from ${JSON.stringify(pluginSpec)}`,
        "",
      ].join("\n"),
      "utf-8",
    )
    console.log(`[maestra] ${host.id}: v2 discovery  → ${shimPath}`)
  }

  const configPath = join(host.configDir, host.configFile)
  let config: Record<string, unknown> = {}
  if (existsSync(configPath)) {
    try {
      config = JSON.parse(readFileSync(configPath, "utf-8")) as Record<string, unknown>
    } catch {
      console.warn(`[maestra] ${host.id}: could not parse ${configPath} (JSONC?). Add manually:`)
      console.warn(`  "plugin": ["${pluginSpec}"]`)
      return
    }
  }

  // Dedup across BOTH config keys: we keep writing the V1 `plugin` key (V2
  // normalizes it automatically — one key serves V1, V2 and Mimo), but a user
  // who migrated to `plugins` manually must not get a duplicate registration.
  const specOf = (p: unknown): string | undefined => {
    if (typeof p === "string") return p
    if (Array.isArray(p)) return typeof p[0] === "string" ? p[0] : undefined
    if (p && typeof p === "object" && "package" in p) {
      const pkg = (p as { package?: unknown }).package
      return typeof pkg === "string" ? pkg : undefined
    }
    return undefined
  }
  const isMaestra = (p: unknown): boolean => {
    const spec = specOf(p)
    return spec !== undefined && (spec === pluginSpec || spec.includes("maestra"))
  }
  const alreadyRegistered =
    (Array.isArray(config.plugin) && (config.plugin as unknown[]).some(isMaestra)) ||
    (Array.isArray(config.plugins) && (config.plugins as unknown[]).some(isMaestra))

  const plugins = Array.isArray(config.plugin) ? [...(config.plugin as unknown[])] : []
  if (!alreadyRegistered) plugins.push(pluginSpec)
  config.plugin = plugins

  mkdirSync(host.configDir, { recursive: true })
  writeFileSync(configPath, JSON.stringify(config, null, 2) + "\n", "utf-8")
  console.log(`[maestra] ${host.id}: plugin       → ${configPath} (${pluginSpec})`)
}

function main(): void {
  const hosts = detectHosts(parseHostFlag(process.argv.slice(2)))
  if (!existsSync(INSTRUCTIONS_SRC)) {
    console.error(`Instructions dir not found: ${INSTRUCTIONS_SRC} — run "npm run build" first.`)
    process.exit(1)
  }
  if (!existsSync(CATALOG_SRC)) {
    console.error(`Catalog dir not found: ${CATALOG_SRC} — run "git submodule update --init --recursive" and "npm run build".`)
    process.exit(1)
  }
  for (const host of hosts) installForHost(host)
  console.log("[maestra] Done. Restart the host to load the plugin and the maestra agent.")
}

main()
