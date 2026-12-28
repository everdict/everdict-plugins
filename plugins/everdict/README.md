# Everdict for coding agents

Connects an agent session to your Everdict workspace. Ask in plain words to see your latest evaluations, compare two
of them, run an evaluation of a product's agent at a commit, file an issue about a failing case, or fix it through an
evolution loop, and the session does it through Everdict's MCP server, acting as you with the permissions your API key
carries. When several people work the same workspace, each from their own agent, the session writes its work into
Everdict as it goes, so the others see it.

What it brings, to every agent:
- the `everdict` MCP server: everdict-api's tools at `/mcp`, authenticated with your personal API key
- the `everdict` skill: Everdict's words, the workflows that use them, the order an evolution is worked in, and how
  to work alongside others (`skills/everdict/references/working-together.md`), how large an issue is
  (`references/issues.md`), how people and agents work toward the same goals, whatever the work is
  (`references/goals.md`), and how gates are written and rounds supervised (`references/gates.md`,
  `references/supervising-evolutions.md`)
- the `file-issue` skill: loaded just before every issue the session creates, to settle its project and assignee
- the `everdict-review` skill: the one way Everdict reviews a resolved issue, in two stages (the code first, the
  repository's harness only when the code has problems), what blocks a deploy, and the `REVIEW.json` it writes, with `scripts/check-review-json.mjs`, the check the review runs on the file before it
  finishes (Node only)
- the `setup` skill: checks the connection and walks you through what is missing

One folder serves each agent through its own manifest:

| Agent | Manifest | MCP server |
|---|---|---|
| Claude Code | `.claude-plugin/plugin.json` | `.mcp.json`, from `EVERDICT_MCP_URL` and `EVERDICT_API_KEY` in the environment |
| Codex | `plugin.json` (Agent Plugins 1.0) | `~/.codex/config.toml`, by hand: a Codex plugin cannot take the address from you |
| Antigravity | `.antigravity-plugin/plugin.json` | `mcp_config.json`, which asks for the address and the key when the plugin is enabled |
| Everdict bot | `plugin.json`, installed for its team from `https://github.com/everdict/everdict-plugins/tree/main/plugins/everdict` | none needed: a bot has Everdict's tools already. An install stays at its commit; remove it and install again for a newer one |
| Cursor, others | none | by hand; copy `skills/` where the agent reads skills |

## Setup
1. In the Everdict web app, open **Settings › API keys** and create a key. If the window offers a purpose, choose
   **Connect a coding agent**. Otherwise, or to give less, pick the permissions for what the session will do (look
   around, also run evaluations, or everything including issues and evolutions) as listed in step 2 of the
   [setup skill](skills/setup/SKILL.md#2-mint-a-key). A key can only carry what its maker's role can do: if the app
   refuses a permission, leave it out or ask someone who can. With `files` at `read`, `write_file` is refused. Each
   person mints their own: a shared key makes everyone's work read as one person's.
2. Install for your agent:
   ```bash
   # Claude Code: set EVERDICT_MCP_URL and EVERDICT_API_KEY in your shell profile or ~/.claude/settings.json "env"
   claude plugin marketplace add everdict/everdict-plugins
   claude plugin install everdict@everdict

   # Codex: add the server to ~/.codex/config.toml (the setup skill shows how), export EVERDICT_API_KEY, then
   codex plugin marketplace add everdict/everdict-plugins
   # and install Everdict from the Plugins directory

   # Antigravity
   git clone https://github.com/everdict/everdict-plugins && agy plugin install ./everdict-plugins/plugins/everdict
   agy plugin enable everdict      # asks for the address and the key
   ```
3. Restart the agent and ask it to set up Everdict (`/everdict:setup` in Claude Code) to confirm who the session
   acts as.

A copy read from a local checkout (`--plugin-dir`, `agy plugin install ./…`, copied `skills/`) does not renew itself:
`git pull` in the checkout and restart the agent to bring it level, and in a session that has run for days read the
`everdict` skill again before opening an evolution. The `setup` skill (step 5) says how to tell an old copy.

The key acts only in the workspace it was minted in. Revoke it in the same settings page; the session then answers
401 until you set a new one. Antigravity keeps what you type into its setup dialog itself; it marks no field secret.
