---
name: setup
description: Connect this agent session (Claude Code, Codex, Antigravity, Cursor or another MCP client) to the person's Everdict workspace, or find out why it is not connected. Use when the person asks to set up, connect or install Everdict, when the `everdict` MCP server is missing or failed, or when an Everdict tool answers 401.
---

# Connect to Everdict

Connect this session to the person's Everdict workspace. Work through the steps in order, stop at the first one that
fails, and tell the person exactly what to do next. Never print, echo or write the API key's value, and never ask the
person to paste it into the chat.

## 1. Already connected?
If a tool named `get_me` from the `everdict` MCP server is available (search for it if tools load on demand), call it.
If it answers, report who the key acts as, the workspace, and the permissions in `actions`, then go to step 5
(is the copy current?), then step 6.

## 2. Mint a key
The server needs two things, the same in every agent:

| Setting | Is |
|---|---|
| `EVERDICT_MCP_URL` | the Everdict API's MCP address, ending in `/mcp` (for a local stack, `http://localhost:8800/mcp`) |
| `EVERDICT_API_KEY` | a personal API key, `ak_…`, minted in the web app |

If the person has no key yet:
1. In the Everdict web app, open **Settings › API keys** and create a key.
2. Give it the permissions the work needs. A key with no permission named only reads members. If the new-key window
   offers a purpose, **Connect a coding agent** (Korean: **코딩 에이전트 연결**) picks everything below. If it does not,
   or the person needs less, pick the permissions by hand:
   - look around: `issues`, `comments`, `products`, `evaluations`, `datasets`, `judges`, `evolutions`, `views`,
     `knowledge`, `files`, `teams`, `rubrics`, `workspace`, `members`, `models` at `read`
   - also run evaluations and record verdicts: the same, with `evaluations` at `write`
   - everything, issues, evolutions and knowledge included: `issues`, `comments`, `products`, `evaluations`,
     `datasets`, `judges`, `evolutions`, `views`, `knowledge`, `files` at `write`; `teams`, `rubrics`, `workspace`,
     `members`, `models` at `read`

   A key can only carry what its maker's role can do: if the app refuses a permission, leave it out or ask someone who
   can. With `files` at `read`, `write_file`, which uploads a spec, is refused.
3. Copy the secret; it is shown once.

Each person mints their own key. A shared key makes every write read as one person, and the others' work can no
longer be told apart.

## 3. Put the settings where this agent reads them
Work out which agent this session runs in, and follow its part only.

**Claude Code.** The plugin's server reads both as environment variables when Claude Code starts. Check them without
showing the key:

```bash
echo "EVERDICT_MCP_URL=${EVERDICT_MCP_URL:-(unset)}"; if [ -n "${EVERDICT_API_KEY:-}" ]; then echo "EVERDICT_API_KEY is set"; else echo "EVERDICT_API_KEY is unset"; fi
```

Have the person set what is missing in their shell profile (`~/.bashrc`, `~/.zshrc`) or in `~/.claude/settings.json`
as `{ "env": { "EVERDICT_MCP_URL": "…", "EVERDICT_API_KEY": "ak_…" } }`, then restart Claude Code.

A repository can turn the plugin on for everyone who works in it, so nobody copies these skills into it. Its
`.claude/settings.json` names the marketplace and the plugin. The address and the key stay in each person's own
environment, never in the repository:

```json
{
  "extraKnownMarketplaces": { "everdict": { "source": { "source": "github", "repo": "everdict/everdict-plugins" } } },
  "enabledPlugins": { "everdict@everdict": true }
}
```

**Codex.** The plugin brings the skills; the server is added once in `~/.codex/config.toml`, because a plugin cannot
take the address or the key from the person:

```toml
[mcp_servers.everdict]
url = "https://<everdict-api-host>/mcp"
bearer_token_env_var = "EVERDICT_API_KEY"
```

`EVERDICT_API_KEY` is exported in the shell Codex starts from. Then restart Codex.

**Antigravity.** The plugin's server asks for `EVERDICT_MCP_URL` and `EVERDICT_API_KEY` when it is enabled. If the
plugin shows as disabled, have the person run `agy plugin enable everdict` (or `/plugin`) and fill both in.

**Cursor, or any other MCP client.** Add a Streamable HTTP server named `everdict` at the address, with the header
`Authorization: Bearer <key>`, taking the key from the environment where the client can. In Cursor
(`~/.cursor/mcp.json`):

```json
{ "mcpServers": { "everdict": { "url": "https://<everdict-api-host>/mcp", "headers": { "Authorization": "Bearer ${env:EVERDICT_API_KEY}" } } } }
```

and copy this plugin's `skills/` folders where the client reads skills (`~/.agents/skills/` for most).

Offer to write a config entry for the person only if they paste nothing into the chat: they put the key in
themselves.

## 4. Does the address answer?
The settings are there but the server did not connect. Ask the server who the key is, without printing the key:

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
- a `result` naming the person: the settings are right; the agent was started before they were set, so restart it

If it still does not connect after a restart, read the agent's own MCP status (`/mcp` in Claude Code and Codex, the
MCP panel in Antigravity and Cursor) and report the `everdict` server's error as it reads.

## 5. Is this copy of the plugin current?
A plugin read from a local checkout (`claude --plugin-dir`, `agy plugin install ./…`, skills copied into
`~/.agents/skills/`) never renews itself: it stays at the commit it was taken from, and its skills can say less than
the owner's rules say today. A copy installed from a marketplace or for a bot stays at its version too. Tell the
person how to bring it level:
- compare the `version` in the plugin's manifest (`plugins/everdict/.claude-plugin/plugin.json`, or the installed
  copy's) with the one on `main` of `everdict/everdict-plugins`
- a checkout: `git pull` in it, then restart the agent (copied skills: copy the `skills/` folders again)
- a marketplace install: update it (`claude plugin update everdict@everdict` in Claude Code), or remove the plugin and
  install it again, then restart the agent
- a session that has run for days has the old skill in its context even after the plugin is renewed: it reads the
  `everdict` skill again before it opens an evolution

## 6. Done
Say in two lines, in the person's language, what they can now ask: their latest evaluations, a comparison of two
evaluations, the issues the team is working on. The `everdict` skill carries how, and how to keep the others in the
workspace up to date while they work.
