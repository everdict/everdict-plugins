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

// The owner's rule that a change to a repository is made through an evolution (EVE-713) is held by these sentences:
// a plugin whose skills lost one would send an agent back to fixing by hand. Whitespace is collapsed, since the
// markdown wraps its lines. `min` is how many times the sentence stands in the file.
const PINNED = [
  {
    file: "skills/everdict/SKILL.md",
    sentences: [
      { text: "An issue that changes a repository is solved through an evolution, whatever its size", min: 2 },
      {
        text: "The only exceptions are the owner saying in that conversation to put it in by hand, and a stalled landing the owner allowed.",
        min: 2,
      },
      { text: "Being small, knowing the fix and being in a hurry are not exceptions.", min: 1 },
      { text: "A session that has run for days reads this skill again before it opens an evolution", min: 1 },
    ],
  },
  {
    file: "skills/everdict/references/issues.md",
    sentences: [{ text: "Do not leave a defect a person could meet only in a comment or a report", min: 1 }],
  },
  // EVE-1059: the file-issue skill is loaded before every issue, by whatever door, and a blank says why.
  {
    file: "skills/file-issue/SKILL.md",
    sentences: [
      { text: "Load it every time, just before the issue is created, even when the `everdict` skill is already loaded.", min: 1 },
      { text: "The same holds for an issue a script files and for a direct `POST /issues`.", min: 1 },
      { text: "An issue left with no project or no assignee says why in the brief's `why`.", min: 1 },
    ],
  },
  // EVE-2072: a refused shape no real code has is no finding; the holes stay findings, so neither half goes alone.
  {
    file: "skills/everdict-review/references/findings.md",
    sentences: [
      { text: "A shape that is not in the repository's real code and is **refused** is not a finding.", min: 1 },
      { text: "It is still a finding when an accepted shape lets wrong code pass.", min: 1 },
      { text: "It is still a finding when a right shape that is in the repository's real code is refused.", min: 1 },
      { text: "It is still a finding when a shape outside the list passes without being refused", min: 1 },
      // EVE-2379: an answered point comes back only when the code differs from the answer.
      { text: "is a finding only when the landed code differs from that answer", min: 1 },
    ],
  },
  {
    file: "skills/everdict-review/SKILL.md",
    sentences: [
      { text: "do not raise again what is answered for that place or criterion, unless the landed code differs", min: 1 },
    ],
  },
  {
    file: "skills/setup/SKILL.md",
    sentences: [{ text: "never renews itself", min: 1 }],
  },
];
for (const entry of marketplace?.plugins ?? []) {
  if (entry.name !== "everdict") continue;
  for (const { file, sentences } of PINNED) {
    const path = join(root, entry.source, file);
    const text = exists(path) ? readFileSync(path, "utf8").replace(/\s+/g, " ") : "";
    for (const { text: sentence, min } of sentences) {
      if (text.split(sentence).length - 1 < min) {
        fail(path, `lacks the pinned sentence (${min}x): "${sentence}"`);
      }
    }
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log(`ok: ${marketplace.plugins.length} plugin(s), tool names checked against ${served.size} served at ${pin.commit.slice(0, 9)}`);
