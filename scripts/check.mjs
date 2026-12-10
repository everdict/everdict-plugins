#!/usr/bin/env node
// The repository's one check: the manifests parse and agree, every tool the plugins' markdown names is one
// everdict-api serves at the pinned commit (pin/everdict-api-tools.json), and every variable an MCP config reads is
// documented in its plugin's setup skill. The old plugin drifted because nothing held its operation names to the
// service; this does. One plugin folder serves several agents, each through its own manifest and MCP config, so each
// is held to the same name, version and variables.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const failures = [];
const fail = (where, message) => failures.push(`${relative(root, where)}: ${message}`);

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    fail(path, `does not parse: ${error.message}`);
    return undefined;
  }
}

function filesUnder(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

const pinPath = join(root, "pin/everdict-api-tools.json");
const pin = readJson(pinPath);
const served = new Set(pin?.tools ?? []);
if (served.size === 0) fail(pinPath, "names no tool: an empty pin would pass every name");

const exists = (path) => {
  try {
    statSync(path);
    return true;
  } catch {
    return false;
  }
};

// Claude Code's marketplace lists the plugins; Codex's must list the same ones from the same folders.
const marketplacePath = join(root, ".claude-plugin/marketplace.json");
const marketplace = readJson(marketplacePath);
const codexMarketplacePath = join(root, ".agents/plugins/marketplace.json");
const codexMarketplace = readJson(codexMarketplacePath);
const codexSources = new Map(
  (codexMarketplace?.plugins ?? []).map((entry) => [entry.name, entry.source?.path ?? entry.source]),
);
for (const entry of marketplace?.plugins ?? []) {
  if (codexSources.get(entry.name) !== entry.source) {
    fail(codexMarketplacePath, `does not list ${entry.name} at ${entry.source}, as .claude-plugin/marketplace.json does`);
  }
}
if (codexSources.size !== (marketplace?.plugins ?? []).length) {
  fail(codexMarketplacePath, "lists a plugin .claude-plugin/marketplace.json does not");
}

// Every agent's manifest a plugin carries: Claude Code's, the Agent Plugins one Codex reads, Antigravity's.
const MANIFESTS = [".claude-plugin/plugin.json", "plugin.json", ".antigravity-plugin/plugin.json"];
// Every agent's MCP config a plugin carries: Claude Code's, Antigravity's.
const MCP_CONFIGS = [".mcp.json", "mcp_config.json"];

for (const entry of marketplace?.plugins ?? []) {
  const dir = join(root, entry.source);
  const versions = new Set();
  for (const name of MANIFESTS) {
    const manifestPath = join(dir, name);
    if (!exists(manifestPath)) {
      fail(dir, `has no ${name}: every agent the plugin serves reads its own manifest`);
      continue;
    }
    const manifest = readJson(manifestPath);
    if (manifest === undefined) continue;
    if (manifest.name !== entry.name) fail(manifestPath, `is named ${manifest.name}, the marketplace lists ${entry.name}`);
    if (!/^\d+\.\d+\.\d+$/.test(manifest.version ?? "")) fail(manifestPath, "has no x.y.z version");
    versions.add(manifest.version);
  }
  if (versions.size > 1) fail(dir, `has manifests at different versions: ${[...versions].join(", ")}`);

  const markdown = filesUnder(dir).filter((path) => path.endsWith(".md"));
  if (markdown.length === 0) fail(dir, "has no markdown to check: an empty corpus would pass");
  for (const path of markdown) {
    const text = readFileSync(path, "utf8");
    // A tool is named in backticks, alone or as the tail of its Claude Code name.
    for (const [, name] of text.matchAll(/`(?:mcp__plugin_[a-z]+_[a-z]+__)?([a-z]+(?:_[a-z]+)+)`/g)) {
      if (!served.has(name)) fail(path, `names \`${name}\`, which everdict-api does not serve at the pin`);
    }
  }

  const setupPath = join(dir, "skills/setup/SKILL.md");
  const setup = exists(setupPath) ? readFileSync(setupPath, "utf8") : "";
  for (const name of MCP_CONFIGS) {
    const mcpPath = join(dir, name);
    if (!exists(mcpPath)) continue;
    if (!setup) fail(dir, `has ${name} and no skills/setup/SKILL.md saying how to fill it`);
    readJson(mcpPath);
    const mcpText = readFileSync(mcpPath, "utf8");
    for (const [, variable] of mcpText.matchAll(/\$\{([A-Z_][A-Z0-9_]*)(?::-[^}]*)?\}/g)) {
      if (setup && !setup.includes(variable)) fail(setupPath, `does not say how to set ${variable}, which ${name} reads`);
    }
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log(`ok: ${marketplace.plugins.length} plugin(s), tool names checked against ${served.size} served at ${pin.commit.slice(0, 9)}`);
