---
description: Connect this Claude Code to your Everdict workspace, or find out why it is not connected
allowed-tools: Bash
---

Connect this session to the person's Everdict workspace. Work through the steps in order, stop at the first one that
fails, and tell the person exactly what to do next. Never print, echo or write the API key's value, and never ask the
person to paste it into the chat.

## 1. Already connected?
If a tool `mcp__plugin_everdict_everdict__get_me` is available (search for `get_me` if tools load on demand), call it.
If it answers, report who the key acts as, the workspace, and the permissions in `actions`, then go to step 5.

## 2. Are the two settings there?
The plugin's MCP server reads two environment variables when Claude Code starts:

| Variable | Is |
|---|---|
| `EVERDICT_MCP_URL` | the Everdict API's MCP address, ending in `/mcp` (for a local stack, `http://localhost:8800/mcp`) |
| `EVERDICT_API_KEY` | a personal API key, `ak_…`, minted in the web app |

Check which are set without showing their values:

```bash
echo "EVERDICT_MCP_URL=${EVERDICT_MCP_URL:-(unset)}"; if [ -n "${EVERDICT_API_KEY:-}" ]; then echo "EVERDICT_API_KEY is set"; else echo "EVERDICT_API_KEY is unset"; fi
```

If the key is unset, guide the person to mint one:
1. In the Everdict web app, open **Settings › API keys** and create a key.
2. Give it the permissions the work needs. A key with no permission named only reads members:
   - look around: `products`, `evaluations`, `datasets`, `judges`, `issues`, `knowledge` at `read`
   - run evaluations and record verdicts: `evaluations` at `write`
   - register datasets or judges, file issues: `datasets`, `judges`, `issues` at `write`
3. Copy the secret; it is shown once.

Then have them set both variables where Claude Code starts from, and restart Claude Code. Either in their shell
profile (`~/.bashrc`, `~/.zshrc`):

```bash
export EVERDICT_MCP_URL="https://<everdict-api-host>/mcp"
export EVERDICT_API_KEY="ak_…"
```

or in `~/.claude/settings.json`, which keeps them to Claude Code:

```json
{ "env": { "EVERDICT_MCP_URL": "https://<everdict-api-host>/mcp", "EVERDICT_API_KEY": "ak_…" } }
```

Offer to add the `env` entry to `~/.claude/settings.json` for them only if they paste nothing into the chat: they edit
the key in themselves.

## 3. Does the address answer?
Both are set but the server did not connect. Ask the server who the key is, without printing the key:

```bash
curl -sS -m 10 -X POST "$EVERDICT_MCP_URL" \
  -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' \
  -H "authorization: Bearer $EVERDICT_API_KEY" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_me","arguments":{}}}' | head -c 600
```

Read the answer:
- a connection error or timeout: the address is wrong or not reachable from this machine
- `401` with `token-missing`, `token-invalid` or an expired key: mint a new key (step 2)
- `403`: the key works but lacks the permission; mint one with it
- a `result` naming the person: the settings are right; Claude Code was started before they were set, so restart it

## 4. Still not connected after a restart?
Run `/mcp` and look at the `plugin:everdict:everdict` server's status and error, and report it as it reads.

## 5. Done
Say in two lines, in the person's language, what they can now ask: their latest evaluations, a comparison of two
evaluations, an evaluation of a product's agent at a commit. The `everdict` skill carries how.
