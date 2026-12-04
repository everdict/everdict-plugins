#!/usr/bin/env node
// The repository's one check: the manifests parse and agree, every tool the plugins' markdown names is one
// everdict-api serves at the pinned commit (pin/everdict-api-tools.json), and every variable an MCP config reads is
// documented in its plugin's setup command. The old plugin drifted because nothing held its operation names to the
// service; this does.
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

const marketplacePath = join(root, ".claude-plugin/marketplace.json");
const marketplace = readJson(marketplacePath);
for (const entry of marketplace?.plugins ?? []) {
  const dir = join(root, entry.source);
  const manifestPath = join(dir, ".claude-plugin/plugin.json");
  const manifest = readJson(manifestPath);
  if (manifest === undefined) continue;
  if (manifest.name !== entry.name) fail(manifestPath, `is named ${manifest.name}, the marketplace lists ${entry.name}`);
  if (!/^\d+\.\d+\.\d+$/.test(manifest.version ?? "")) fail(manifestPath, "has no x.y.z version");

  const markdown = filesUnder(dir).filter((path) => path.endsWith(".md"));
  if (markdown.length === 0) fail(dir, "has no markdown to check: an empty corpus would pass");
  for (const path of markdown) {
    const text = readFileSync(path, "utf8");
    // A tool is named in backticks, alone or as the tail of its Claude Code name.
    for (const [, name] of text.matchAll(/`(?:mcp__plugin_[a-z]+_[a-z]+__)?([a-z]+(?:_[a-z]+)+)`/g)) {
      if (!served.has(name)) fail(path, `names \`${name}\`, which everdict-api does not serve at the pin`);
    }
  }

  const mcpPath = join(dir, ".mcp.json");
  const setupPath = join(dir, "commands/setup.md");
  let mcpText = "";
  try {
    mcpText = readFileSync(mcpPath, "utf8");
  } catch {
    continue;
  }
  readJson(mcpPath);
  const setup = (() => {
    try {
      return readFileSync(setupPath, "utf8");
    } catch {
      fail(dir, "has an MCP config and no commands/setup.md saying how to fill it");
      return "";
    }
  })();
  for (const [, variable] of mcpText.matchAll(/\$\{([A-Z_][A-Z0-9_]*)(?::-[^}]*)?\}/g)) {
    if (!setup.includes(variable)) fail(setupPath, `does not say how to set ${variable}, which .mcp.json reads`);
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log(`ok: ${marketplace.plugins.length} plugin(s), tool names checked against ${served.size} served at ${pin.commit.slice(0, 9)}`);
