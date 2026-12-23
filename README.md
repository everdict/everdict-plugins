# everdict-plugins

Everdict's plugin for coding agents. One plugin today, [`everdict`](plugins/everdict/README.md): it connects a Claude
Code, Codex, Antigravity or Cursor session to an Everdict workspace over everdict-api's MCP endpoint with a personal
API key, and teaches the session, through the `everdict`, `file-issue`, `everdict-review` and `setup` skills, how to evaluate an agent, compare two evaluations, file what it found, fix it through
an evolution loop, and keep the workspace current while several people work in it at once.

```bash
claude plugin marketplace add everdict/everdict-plugins && claude plugin install everdict@everdict   # Claude Code
codex plugin marketplace add everdict/everdict-plugins                                              # Codex
agy plugin install ./plugins/everdict                                                               # Antigravity
```

The repository is a marketplace for Claude Code (`.claude-plugin/marketplace.json`) and Codex
(`.agents/plugins/marketplace.json`); the plugin folder carries each agent's manifest and MCP config.

## How it stays true
The plugin names everdict-api's tools in its skill and command. `pin/everdict-api-tools.json` records the tools an
everdict-api serves, with the commit it was built from, and `pnpm check` fails when the markdown names a tool not in
it, when the manifests or the two marketplaces disagree, or when an MCP config reads a variable the setup skill does not
explain. Re-pin against a deployment with `EVERDICT_MCP_URL=… EVERDICT_API_KEY=… pnpm pin`, then run `pnpm check`.

## Keeping a copy current
A plugin read from a local checkout (`claude --plugin-dir`, `agy plugin install ./…`, copied `skills/`) does not renew
itself: it stays at the commit it was taken from, so its skills can lag behind the rules the owner has set since. Bring
it level with `git pull` in the checkout and a restart of the agent (copied skills: copy the folders again); a
marketplace install is updated or installed again (`claude plugin update everdict@everdict`). A session that has run
for days reads the `everdict` skill again before it opens an evolution. The `setup` skill walks through it.

## Developing
```bash
claude --plugin-dir plugins/everdict      # a session with the working copy
pnpm check                                 # the check above, then `claude plugin validate`
```

This replaces the monolith's `plugin/` and `plugin-lite/` (everdict/everdict, last at 0.3.185): their REST door named
operations the split everdict-api no longer serves, and their hooks refused edits in any checkout not linked to a
workspace. The plugin carries no hooks; its one script is the `everdict-review` skill's check of `REVIEW.json` (the owner asked for it,
EVE-606); the server is the contract.
