# everdict-plugins

The Claude Code marketplace for Everdict. One plugin today, [`everdict`](plugins/everdict/README.md): it connects a
Claude Code session to an Everdict workspace over everdict-api's MCP endpoint with a personal API key, and teaches the
session how to evaluate an agent, compare two evaluations and file what it found.

```bash
claude plugin marketplace add <this repository>
claude plugin install everdict@everdict
```

## How it stays true
The plugin names everdict-api's tools in its skill and command. `pin/everdict-api-tools.json` records the tools an
everdict-api serves, with the commit it was built from, and `pnpm check` fails when the markdown names a tool not in
it, when the manifests disagree, or when the MCP config reads a variable the setup command does not explain. Re-pin
against a deployment with `EVERDICT_MCP_URL=… EVERDICT_API_KEY=… pnpm pin`, then run `pnpm check`.

## Developing
```bash
claude --plugin-dir plugins/everdict      # a session with the working copy
pnpm check                                 # the check above, then `claude plugin validate`
```

This replaces the monolith's `plugin/` and `plugin-lite/` (everdict/everdict, last at 0.3.185): their REST door named
operations the split everdict-api no longer serves, and their hooks refused edits in any checkout not linked to a
workspace. The plugin now carries no hooks and no script; the server is the contract.
