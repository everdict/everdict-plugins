#!/usr/bin/env node
// Records the tools an everdict-api serves into pin/everdict-api-tools.json, with the commit it was built from, so
// `pnpm check` holds the plugins' markdown to them. Reads EVERDICT_MCP_URL and EVERDICT_API_KEY, as the plugin does;
// the key's permissions do not narrow the list, every tool is listed to every key.
import { writeFileSync } from "node:fs";

const url = process.env.EVERDICT_MCP_URL;
const key = process.env.EVERDICT_API_KEY;
if (!url || !key) {
  console.error("set EVERDICT_MCP_URL and EVERDICT_API_KEY first");
  process.exit(2);
}

async function call(id, method, params) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${method}: ${response.status} ${text.slice(0, 300)}`);
  // A Streamable HTTP answer is JSON or one SSE event carrying it.
  const json = text.startsWith("{") ? text : text.match(/^data: (.*)$/m)?.[1];
  const answer = JSON.parse(json ?? "null");
  if (answer?.error) throw new Error(`${method}: ${JSON.stringify(answer.error)}`);
  return answer.result;
}

const listed = await call(1, "tools/list", {});
const deployment = await call(2, "tools/call", { name: "get_deployment", arguments: {} });
const pin = {
  service: "everdict-api",
  endpoint: "POST /mcp",
  commit: deployment.structuredContent.commit,
  recordedOn: new Date().toISOString().slice(0, 10),
  recordedFrom: `tools/list at ${new URL(url).host}, a personal key`,
  tools: listed.tools.map((tool) => tool.name).sort(),
};
writeFileSync(new URL("../pin/everdict-api-tools.json", import.meta.url), `${JSON.stringify(pin, null, 2)}\n`);
console.log(`pinned ${pin.tools.length} tools at ${pin.commit.slice(0, 9)}`);
