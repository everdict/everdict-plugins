# Everdict for Claude Code

Connects a Claude Code session to your Everdict workspace. Ask in plain words to see your latest evaluations,
compare two of them, run an evaluation of a product's agent at a commit, or file an issue about a failing case, and
the session does it through Everdict's MCP server, acting as you with the permissions your API key carries.

What it brings:
- the `everdict` MCP server: everdict-api's tools at `/mcp`, authenticated with your personal API key
- the `everdict` skill: Everdict's words and the workflows that use them (evaluate, compare, file what you found)
- `/everdict:setup`: checks the connection and walks you through what is missing

## Setup
1. In the Everdict web app, open **Settings › API keys** and create a key with the permissions you want the session
   to have (`evaluations`, `products`, `datasets`, `issues`, … at `read`, or `write` to run and record).
2. Set two variables where Claude Code starts from (your shell profile, or `env` in `~/.claude/settings.json`):
   ```bash
   export EVERDICT_MCP_URL="https://<everdict-api-host>/mcp"
   export EVERDICT_API_KEY="ak_…"
   ```
3. Install and restart Claude Code:
   ```bash
   claude plugin marketplace add <this repository>
   claude plugin install everdict@everdict
   ```
4. Run `/everdict:setup` to confirm who the session acts as.

The key acts only in the workspace it was minted in. Revoke it in the same settings page; the session then answers
401 until you set a new one.
